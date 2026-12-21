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
  return {nodes,edges,project,path,at};
}

function createNavigation(network,world){
  const sea=waterGraph();
  // The marker may be in a plaza or on the beach. Pick a legal stopping
  // point on the facing street when the pin falls inside a building.
  function destination(x,z,site,player){
    let target=site?{x:site.x,z:site.z}:{x,z};
    const marine=player.swim||player.kind==='boat';
    if(marine){
      const closest=sea.point(target);
      if(!sea.path(player,closest))return null;
      const nearLand=!inWater(target.x,target.z,4.25);
      const label=site?site.name+' shore':nearLand?'Shoreline':zone(closest.x,closest.z);
      return {...closest,name:label,marine:true};
    }
    const q=network.project(target);
    const blocked=world.bounds.some(b=>abs(target.x-b.x)<b.w+1.25&&abs(target.z-b.z)<b.d+1.25);
    const offRoad=range2D(target,q)>11;
    if(!land(target.x,target.z,1)||blocked||(player.kind&&offRoad&&site)){
      const d=range2D(q,target)||1;
      const curb=site?5.8:0;
      target={x:q.x+(target.x-q.x)*curb/d,z:q.z+(target.z-q.z)*curb/d};
    }
    return {...target,name:site?.name||street(target.x,target.z),marine:false};
  }
  function describe(player,target,customPath=null){
    if(!target)return null;
    const direct=target.marine||player.kind==='boat'||player.swim;
    const path=customPath?customPath.slice():direct?sea.path(player,target):network.path(player,target);
    if(!path)return null;
    if(!direct&&!customPath){
      // Only show the off-road connector when actually off the roadway.
      if(range2D(path[0],player)>9.25)path.unshift({x:player.x,z:player.z});
      const d=range2D(path.at(-1),target);
      if(d>9.25||path.length===1)path.push(target);
    }
    let meters=0;
    for(let j=1;j<path.length;j++)meters+=range2D(path[j-1],path[j]);
    let turn='finish',distance=meters,streetName=target.name;
    if(path.length>1){
      const [a,b,c]=path;
      const bearing=headingTo(a,b);
      const carBehind=abs(nearAngle(player.yaw,bearing))>2.28;
      if(carBehind&&range2D(a,b)>8&&!direct){
        turn='uturn';distance=0;streetName='Turn around';
      }else if(c&&!direct){
        const delta=nearAngle(bearing,headingTo(b,c));
        turn=delta>0?'right':'left';
        distance=range2D(a,b);streetName=roadName(b,c);
        if(abs(delta)<.31)turn='straight';
      }else if(direct){
        turn='water';distance=range2D(a,b);
        if(c)streetName='Follow the coast';
      }
    }
    return {path,turn,distance,meters:max(meters,range2D(player,target)),street:streetName};
  }
  return {destination,describe,sea};
}


// Navigable water lies inside the existing world bounds. The three low
// bridges divide the channel into basins. Skirt the *wide* part of the pier
// too, even where the deck extends beyond the walking strip.
const waterBarriers=[
  [-407,49,-419,419],[-801,-543,-321,321],[22,103,-84,-68],[61,99,-96,-56],
  ...bridges.map(z=>[-546,-403,z-10,z+10])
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
