'use strict';
const range2D=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const headingTo=(a,b)=>atan2(b.x-a.x,a.z-b.z);
const roadName=(a,b)=>street((a.x+b.x)/2,(a.z+b.z)/2);
const approach=(x,y,rate,dt)=>mix(x,y,1-Math.exp(-rate*dt));
const smoothTurn=(a,b,rate,dt)=>a+nearAngle(a,b)*(1-Math.exp(-rate*dt));

// The grid, routing, traffic and the atlas share the same directed segments.
// A bridge is two blocks long. Use physical lengths instead of hop counts.
function makeRoadNetwork(){
  const nodes=[],edges=[],at=new Map();
  for(let x of roadsX){
    const half=x<-500?288:384;
    for(let z=-half;z<=half;z+=N){
      const o={x,z,id:nodes.length,next:[]};
      at.set(x+','+z,o);nodes.push(o);
    }
  }
  const size=nodes.length,cost=nodes.map(()=>new Float64Array(size).fill(Infinity));
  const next=nodes.map(()=>new Int16Array(size).fill(-1));
  for(let a of nodes){
    cost[a.id][a.id]=0;
    for(let [x,z] of [[a.x,a.z+N],[a.x+N,a.z],...(a.x===-576&&bridges.includes(a.z)?[[-384,a.z]]:[])]){
      const b=at.get(x+','+z);
      if(!b)continue;
      const length=range2D(a,b);
      const link={a,b,length,dx:(x-a.x)/length,dz:(z-a.z)/length};
      edges.push(link);
      for(let [u,v] of [[a,b],[b,a]]){
        u.next.push(v);
        cost[u.id][v.id]=length;next[u.id][v.id]=v.id;
      }
    }
  }
  for(let k=0;k<size;k++)for(let i=0;i<size;i++)for(let j=0;j<size;j++){
    const l=cost[i][k]+cost[k][j];
    if(l<cost[i][j]){
      cost[i][j]=l;next[i][j]=next[i][k];
    }
  }
  function project(p){
    let result,lowest=Infinity;
    for(let edge of edges){
      const {a,dx,dz,length}=edge;
      const t=clamp((p.x-a.x)*dx+(p.z-a.z)*dz,0,length);
      const x=a.x+dx*t,z=a.z+dz*t;
      const d=(x-p.x)**2+(z-p.z)**2;
      if(d<lowest){lowest=d;result={x,z,t,edge}}
    }
    return result;
  }
  function path(from,to){
    const p=project(from),q=project(to),line=[{x:p.x,z:p.z}];
    if(p.edge!==q.edge){
      let start,end,lowest=Infinity;
      for(let a of [p.edge.a,p.edge.b])for(let b of [q.edge.a,q.edge.b]){
        const l=range2D(p,a)+cost[a.id][b.id]+range2D(q,b);
        if(l<lowest){start=a;end=b;lowest=l}
      }
      for(let v=start;v;v=v===end?null:nodes[next[v.id][end.id]]){
        if(range2D(line.at(-1),v)>.01)line.push({x:v.x,z:v.z});
      }
    }
    if(range2D(line.at(-1),q)>.01)line.push({x:q.x,z:q.z});
    // Merge collinear runs to make next-turn instructions stable at junctions.
    for(let j=line.length-2;j>0;j--){
      const a=line[j-1],b=line[j],c=line[j+1];
      if(abs(nearAngle(headingTo(a,b),headingTo(b,c)))<.01)line.splice(j,1);
    }
    return line;
  }
  return {nodes,edges,project,path:(from,to)=>parkwayRoute(from,to,path),at};
}

// A short walking leg joins the street to the actual entrance. Use the
// collision grid for permanent obstacles and include the parked car a player
// just stepped out of. Vehicle navigation still uses the road graph.
function walkingPaths(physics,world,roster,step=1.5,radius=.438){
  const neighbors=[];
  for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++)if(x||z)neighbors.push([x,z,step*hypot(x,z)]);
  function local(a,b,parked=false){
    const cars=[];
    if(parked)for(const c of roster){
      if(c.route||abs(c.x-a.x)>96||abs(c.z-a.z)>96)continue;
      cars.push({x:c.x,z:c.z,sn:sin(c.yaw),cs:cos(c.yaw),car:c});
    }
    function free(x,z){
      if(!physics.clear(x,z,radius,ground(x,z)+.1))return false;
      for(const r of world.ramps)if(abs(x-r.x)<3.88&&abs(z-r.z)<5.41)return false;
      for(const c of cars){
        if(radius<.4){
          if(bodyContact({x,z},c.car,radius))return false;
          continue;
        }
        const dx=x-c.x,dz=z-c.z;
        if(abs(dx*c.cs+dz*c.sn)<1.37&&abs(dx*c.sn-dz*c.cs)<2.69)return false;
      }
      return true;
    }
    function visible(from,to){
      const steps=Math.ceil(range2D(from,to)/.37);
      for(let i=1;i<=steps;i++)if(!free(mix(from.x,to.x,i/steps),mix(from.z,to.z,i/steps)))return false;
      return true;
    }
    const start={x:a.x,z:a.z},finish={x:b.x,z:b.z};
    if(visible(start,finish))return [start,finish];
    if(!free(b.x,b.z)||range2D(a,b)>121)return null;
    // A bounded, slightly goal-biased A* search around planters, parked
    // vehicles and buildings. Pull the resulting path into straight sections.
    const first={...start,i:0,j:0,cost:0,score:0};
    const open=[first],seen=new Map([[0,first]]);
    for(let attempt=0;open.length&&attempt<1400;attempt++){
      let index=0;
      for(let i=1;i<open.length;i++)if(open[i].score<open[index].score)index=i;
      const u=open[index],last=open.pop();
      if(index<open.length)open[index]=last;
      if(u.closed)continue;
      u.closed=true;
      if(range2D(u,b)<3.5&&visible(u,b)){
        const points=[finish];
        for(let q=u;q;q=q.parent)points.push(q);
        const result=[start];
        for(let k=points.length-1;k>0;){
          let i=0;
          while(i<k-1&&!visible(points[k],points[i]))i++;
          result.push({x:points[i].x,z:points[i].z});k=i;
        }
        return result;
      }
      for(const [dx,dz,length] of neighbors){
        const i=u.i+dx,j=u.j+dz,key=i*4096+j,cost=u.cost+length;
        const old=seen.get(key);
        if(old&&(old.closed||old.cost<=cost+.001))continue;
        const v={x:start.x+i*step,z:start.z+j*step,i,j,cost,parent:u};
        if(!visible(u,v))continue;
        if(old)old.closed=true;
        v.score=cost+range2D(v,b)*1.113;
        open.push(v);seen.set(key,v);
      }
    }
    return null;
  }
  // Reuse a solution until the person has moved about one step.
  let previous;
  function route(player,target,roads){
    if(previous&&previous.goal===target&&range2D(previous,player)<.72)return previous.path;
    let path=range2D(player,target)<116?local(player,target,true):null;
    if(!path){
      const first=roads[0],last=roads.at(-1);
      const begin=local(player,first,true)||[player,first];
      const end=local(last,target,true)||[last,target];
      path=[...begin,...roads.slice(1),...end.slice(1)];
    }
    previous={x:player.x,z:player.z,path,goal:target};
    return path;
  }
  return {route,local};
}
function pathLength(line){
  let d=0;
  for(let i=1;i<line.length;i++)d+=range2D(line[i-1],line[i]);
  return d;
}


function createNavigation(network,world,physics=createCollisionWorld(world),roster=[],boats=[]){
  const sea=waterGraph(),foot=walkingPaths(physics,world,roster),entrances=new Map();
  function entrance(site){
    if(entrances.has(site))return entrances.get(site);
    const q=network.project(site),gap=range2D(q,site);
    if(gap<11)return null;
    // A pier visit ends at the boarding point. Both garden markers sit
    // over fountains, so stop just short of the water on the paved walk.
    const curb={x:mix(q.x,site.x,5.8/gap),z:mix(q.z,site.z,5.8/gap)};
    const end={x:site===poi[1]?62:site.x,z:site.z};
    for(let i=0;i<gap&&!physics.clear(end.x,end.z,.85,.1);i++){
      end.x+=(q.x-site.x)/gap;end.z+=(q.z-site.z)/gap;
    }
    const leg=foot.local(curb,end);
    if(!leg)return null;
    const dest={...end,name:site.name,marine:false,driveEnd:curb,leg,walk:pathLength(leg)};
    entrances.set(site,dest);return dest;
  }
  // The marker may be in a plaza or on the beach. Pick a legal stopping
  // point on the facing street when the pin falls inside a building.
  function destination(x,z,site,player){
    let target=site?{x:site.x,z:site.z}:{x,z};
    if(player.flight&&(player.airborne||player.rotor||player.flight.paved))return {...target,name:site?.name||zone(target.x,target.z),marine:true};
    const marine=player.swim||player.kind==='boat';
    if(marine){
      const closest=sea.point(target);
      if(!sea.path(player,closest))return null;
      const nearLand=!inWater(target.x,target.z,4.25);
      if(site?.shore)return {...closest,name:site.name,marine:true,diveSite:site};
      const label=site?site.name+' shore':nearLand?'Shoreline':zone(closest.x,closest.z);
      return {...closest,name:label,marine:true};
    }
    // Leave stunt areas drivable right up to the marker. The remaining
    // off-street landmarks include a short, marked walk from the curb.
    if(site?.shore){
      const {x,z}=site.shore;
      const land=destination(x,z,site.shore,player);
      return {...land,diveSite:site};
    }
    if(onParkway(x,z)||onKey(x,z)){
      if(onKey(x,z)&&player.kind&&!site?.parkway){
        const stop={x:pelicanKey.x,z:473},leg=foot.local(stop,target,true);
        if(leg)return {...target,driveEnd:stop,walk:pathLength(leg),leg,name:site?.name||'Pelican Key',marine:false};
      }
      return {...target,name:site?.name||street(x,z),marine:false,parkway:true};
    }
    const plaza=site===poi[5]||site===poi[6];
    if(site===sudsStop)return {...target,name:site.name,marine:false};
    if(site&&!plaza){
      const door=entrance(site);
      if(door)return door;
    }
    const q=network.project(target);
    const blocked=world.bounds.some(b=>abs(target.x-b.x)<b.w+1.25&&abs(target.z-b.z)<b.d+1.25);
    const offRoad=range2D(target,q)>11;
    if(!land(target.x,target.z,1)||blocked||(player.kind&&offRoad&&site&&!plaza)){
      const d=range2D(q,target)||1;
      const curb=site?5.8:0;
      target={x:q.x+(target.x-q.x)*curb/d,z:q.z+(target.z-q.z)*curb/d};
    }
    return {...target,name:site?.name||street(target.x,target.z),marine:false};
  }
  function describe(player,target,customPath=null){
    if(!target)return null;
    if(player.flight&&(player.airborne||player.flight.paved||target.gate!==undefined))return airRoute(player,target);
    const direct=target.marine||player.kind==='boat'||player.swim;
    const stop=!direct&&!customPath&&player.kind&&target.driveEnd?target.driveEnd:target;
    const path=customPath?customPath.slice():direct?sea.path(player,target):network.path(player,stop);
    if(path&&player.kind==='boat'&&player.spec)fairway(path,player,boats,sea.clear);
    if(!path)return null;
    if(!direct&&!customPath&&!player.kind){
      const line=foot.route(player,target,path),meters=pathLength(line);
      return {path:line,turn:'walk',distance:meters,meters,street:target.name};
    }
    if(stop!==target&&range2D(player,stop)<12){
      const leg=foot.local(player,target)||target.leg,meters=pathLength(leg);
      return {path:[],leg,turn:'park',distance:meters,meters,walk:meters,street:target.name};
    }
    if(!direct&&!customPath&&stop===target&&range2D(player,target)<65&&range2D(path.at(-1),target)>9.25){
      // Inside an open plaza, point at the goal instead of turning the
      // driver back towards the street they just left.
      const meters=range2D(player,target);
      return {path:[{x:player.x,z:player.z},target],turn:'finish',distance:meters,meters,street:target.name};
    }
    if(!direct&&!customPath){
      // Only show the off-road connector when actually off the roadway.
      if(range2D(path[0],player)>9.25)path.unshift({x:player.x,z:player.z});
      const d=range2D(path.at(-1),stop);
      if(d>9.25||path.length===1||stop!==target)path.push(stop);
    }
    const meters=pathLength(path);
    const walk=stop!==target||target.landGoal?target.walk:0;
    let turn='finish',distance=meters,streetName=target.name;
    if(path.length>1){
      const [a,b,c]=path;
      const bearing=headingTo(a,b);
      const carBehind=abs(nearAngle(player.yaw,bearing))>2.28;
      if(carBehind&&range2D(a,b)>8&&!direct){
        turn='uturn';distance=0;streetName='Turn around';
      }else if(c&&!direct&&!(walk&&c===stop)){
        const delta=nearAngle(bearing,headingTo(b,c));
        turn=delta>0?'right':'left';
        distance=range2D(a,b);streetName=b.parkway!=null&&c.parkway!=null?'Pelican Parkway':roadName(b,c);
        if(abs(delta)<.31)turn='straight';
      }else if(direct){
        turn='water';distance=range2D(a,b);
        if(c)streetName='Follow the coast';
      }
    }
    if(!direct&&path[0]?.parkway!=null)
      ({turn,distance,street:streetName}=parkwayDirections(path,player,turn,distance,streetName));
    return {path,turn,distance,meters:max(meters,range2D(player,stop))+walk,street:streetName,
      walk,leg:walk?target.leg:null};
  }
  return {destination,describe,sea};
}


// Add short tangent legs around anchored vessels. The main visibility graph
// stays independent of movable objects. Leave room to aim at another boat
// intentionally and never put a detour across a jetty or low bridge.
function fairway(path,p,boats,clear){
  const taken=new Set();
  for(let i=1;i<path.length&&taken.size<12;i++){
    const a=path[i-1],b=path[i],len=range2D(a,b);
    if(len<4)continue;
    const dx=(b.x-a.x)/len,dz=(b.z-a.z)/len;
    const blockers=[];
    for(const o of boats){
      if(o===p||o.crew||taken.has(o))continue;
      const x=o.x-a.x,z=o.z-a.z,t=x*dx+z*dz,across=z*dx-x*dz;
      const r=p.spec.beam+o.spec.length+1.613;
      if(t<=0||t>=len||abs(across)>=r||range2D(o,a)<r||range2D(o,b)<r)continue;
      blockers.push({o,t,across,r});
    }
    if(!blockers.length)continue;
    const {o,t,across,r}=blockers.sort((a,b)=>a.t-b.t)[0];
    taken.add(o);
    const point=(u,v)=>({x:o.x+dx*u-dz*v,z:o.z+dz*u+dx*v});
    let best=null,value=Infinity;
    for(const sign of [-1,1]){
      const side=sign*(r+2.63);
      const front=point(-min(t*.429,r*1.2),side),back=point(min((len-t)*.429,r*1.2),side);
      if(!clear(a,front)||!clear(front,back)||!clear(back,b))continue;
      if(!inWater(front.x,front.z,4.27)||!inWater(back.x,back.z,4.27))continue;
      const cost=abs(across+side)+.37*abs(nearAngle(p.yaw,headingTo(a,front)));
      if(cost<value){best=[front,back];value=cost}
    }
    if(best){path.splice(i,0,...best);i--}
  }
  return path;
}

// Only the central fairway clears a Marlin. The two lower bridges still
// divide the outer basins. Keep the fender piles out of the GPS corridor.
const waterBarriers=[
  ...keyBanks.obstacles,...gannetQuay,[bell.x-1.143,bell.x+1.143,bell.z-1.143,bell.z+1.143],
  [-407,49,-419,419],[-801,-543,-321,321],[22,103,-84,-68],[61,99,-96,-56],
  ...bridges.filter(Boolean).map(z=>[-546,-403,z-10,z+10]),
  [-546,-496,-12,12],[-464,-403,-12,12],[-501,-496,-21,21],[-464,-459,-21,21]
];
function inWater(x,z,pad=0){
  return inBay(x,z)&&!waterBarriers.some(b=>x>=b[0]-pad&&x<=b[1]+pad&&z>=b[2]-pad&&z<=b[3]+pad);
}
function waterGraph(){
  const radius=4.25,pad=radius+.82;
  const rects=waterBarriers.map(([l,r,t,b])=>[l-radius,r+radius,t-radius,b+radius]);
  const ready=p=>inWater(p.x,p.z,radius);
  function clear(a,b){
    for(const box of rects){
      let near=0,far=1;
      for(let i=0;i<4;i+=2){
        const key=i?'z':'x',d=b[key]-a[key];
        if(abs(d)<1e-8){
          if(a[key]<box[i]||a[key]>box[i+1]){near=2;break}
        }else{
          const t0=(box[i]-a[key])/d,t1=(box[i+1]-a[key])/d;
          near=max(near,min(t0,t1));far=min(far,max(t0,t1));
        }
      }
      if(near<=far)return false;
    }
    return true;
  }
  const corners=[];
  for(let [l,r,t,b] of waterBarriers)for(let x of [l-pad,r+pad])for(let z of [t-pad,b+pad]){
    if(ready({x,z}))corners.push({x,z});
  }
  const edges=corners.map(a=>corners.map(b=>clear(a,b)?range2D(a,b):Infinity));
  function shoreline(p){
    const options=corners.slice();
    for(let [l,r,t,b] of waterBarriers){
      for(let x of [l-pad,r+pad])options.push({x,z:clamp(p.z,t-pad,b+pad)});
      for(let z of [t-pad,b+pad])options.push({x:clamp(p.x,l-pad,r+pad),z});
    }
    return options.filter(ready).sort((a,b)=>range2D(a,p)-range2D(b,p));
  }
  function point(p){
    const q={x:clamp(p.x,-948,298),z:clamp(p.z,-578,578)};
    return ready(q)?q:shoreline(q)[0];
  }
  function path(from,to){
    const a=point(from),b=point(to);
    if(clear(a,b))return [a,b];
    const costs=corners.map(c=>clear(a,c)?range2D(a,c):Infinity);
    const back=corners.map(()=>-1),open=new Set(corners.keys());
    let best=Infinity,end=-1;
    while(open.size){
      let node=-1,d=Infinity;
      for(const k of open)if(costs[k]<d){d=costs[k];node=k}
      if(node===-1||d>best)break;
      open.delete(node);
      const candidate=d+range2D(corners[node],b);
      if(candidate<best&&clear(corners[node],b)){end=node;best=candidate}
      for(let j of open){
        const next=d+edges[node][j];
        if(next<costs[j]){costs[j]=next;back[j]=node}
      }
    }
    if(end<0)return null;
    const line=[b];
    for(let j=end;j>=0;j=back[j])line.unshift(corners[j]);
    return [a,...line];
  }
  return {point,path,shoreline,clear};
}
