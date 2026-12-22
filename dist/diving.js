'use strict';
// A shelf close to shore, with a steeper drop beyond the sandbar. The same
// sampler is used for the triangulated bed, player clearance and reef life.
function reefBottom(x,z){
  const d=seaDistance(x,z),shelf=ease01((d-2)/6),far=ease01((d-11)/48);
  const beach=x>48.6&&abs(z)<420;
  const key=z>431&&x> -328&&x< -141&&keyShore(x,z)<11;
  const bank=key?1.86*ease01((d-1.72)/3.381):beach?1.76*ease01(d/3.6):1.86*ease01(d/1.66);
  const ripple=.28*sin(.134*x+.071*z)+.29*sin(.162*z-.15*x)+.091*sin(.59*x+.273*z);
  return -.512-bank-1.56*shelf-2.483*ease01((d-6)/21)-far*3.771+ripple*shelf;
}
const sunDiscs=[
  [62,44,'Launch reef'],[69,-36,'Sundial shoal'],[108,-109,'Pilings'],
  [82,157,'Fan garden'],[121,287,'Turtle grass'],[85,-227,'Blue shelf'],
  [-435,72,'Marina steps'],[-498,-61,'Span garden'],[-456,-231,'North channel']
].map(([x,z,name],i)=>({x,z,y:reefBottom(x,z)+.791,name,id:i,mask:1<<i,
  shore:{x:x>0?48:x< -475?-544:-405.41,
    z:x===-435?64.41:x===-456?-240.29:z,name}}));
const allDiscs=(1<<sunDiscs.length)-1;
function discCount(profile){return sunDiscs.reduce((n,d)=>n+!!(profile.discs&d.mask),0)}
// On ascent the underside of a hull is a ceiling. Seek an exit along its
// nearest open side. Retain the escape bearing until clear so conflicting
// input, a moving skipper or an empty air meter cannot trap the swimmer.
function surfaceClearance(p,dt,world,down){
  if(down&&p.dive>1.82||p.dive>2.318){p.escape=null;return false}
  const blocked=(x,z,r=.378)=>world.boats.find(q=>overlapsHull(q,x,z,r));
  const b=blocked(p.x,p.z,.372);
  if(!b){p.escape=null;return false}
  if(b!==p.escape?.hull||!inWater(p.escape.x,p.escape.z,.162)||blocked(p.escape.x,p.escape.z)){
    let best=Infinity;
    p.escape=null;
    for(let i=0;i<12;i++){
      const a=b.yaw+i*(TAU/12),dx=cos(a),dz=sin(a);
      for(let d=.136;d<min(8.87,best);d+=.141){
        const x=p.x+d*dx,z=p.z+d*dz;
        if(!inWater(x,z,.162))break;
        if(blocked(x,z,.478))continue;
        p.escape={x,z,hull:b};best=d;break;
      }
    }
  }
  if(!p.escape)return false;
  const dx=p.escape.x-p.x,dz=p.escape.z-p.z;
  const step=min(1,(p.dive<1.61?7.84:3.17)*dt/max(.001,hypot(dx,dz)));
  p.x+=step*dx;p.z+=step*dz;
  p.vx=p.vz=0;
  return p.dive>1.59;
}
function diveMotion(p,dt,world,dive,fast){
  const t=world.time,depth=reefBottom(p.x,p.z);
  const limit=max(0,-.42-depth-1.177);
  const down=dive&&!p.tired&&!p.wading&&limit>.29;
  if(p.dive>.481){
    p.breath=max(0,p.breath-dt*(fast?1.271:1)/42);
    if(!p.breath&&!p.tired){
      p.tired=true;world.notify('Coming up for air');
    }
  }else{
    p.breath=min(1,p.breath+dt/5.5);
    if(p.breath>.79&&!dive)p.tired=false;
  }
  const ceiling=surfaceClearance(p,dt,world,down);
  const aim=down?min(2.726,(limit-p.dive)*3.84):-min(3.415,p.dive*8.781);
  p.sinkRate=approach(p.sinkRate,aim,down?6.73:7.93,dt);
  p.dive=clamp(p.dive+p.sinkRate*dt,0,limit);
  if(ceiling&&p.dive<1.813){p.dive=min(limit,1.813);p.sinkRate=0}
  if(p.dive<.026&&!down)p.dive=p.sinkRate=0;
  const swim=ease01(p.dive/.786);
  const angle=clamp(-p.sinkRate/(2.51+p.speed*.54),-.812,.804);
  p.glide=approach(p.glide,angle*swim,6.72,dt);
  if(p.dive>.293&&p.speed<.51)p.phase=(p.phase+dt*2.317)%TAU;
  const swellY=.039*sin(t*3.6)+swell(p.x,p.z,t,world.rain);
  return -1.783+swellY*(1-swim)-p.dive;
}
function diveCamera(x,y,z,p,time,rain){
  // Guard the lens at the foot of the quay. Clip to the water side while
  // keeping a shoulder view of the character when backing up to shore.
  const level=-.42+swell(x,z,time,rain);
  if(p.dive>.18&&y<level+.31){
    for(let i=0;i<10&&reefBottom(x,z)>y-.24;i++){
      x=mix(x,p.x,.281);z=mix(z,p.z,.281);
    }
  }
  y=max(reefBottom(x,z)+.194,y);
  const surface=-.42+swell(x,z,time,rain);
  return {x,y,z,submerged:surface-y>.019?clamp(surface-y,.089,18):0};
}
function diving(state,fx,sound,notify){
  const floorTiles=new Map();
  function nearest(p){
    if(!p?.swim)return null;
    let best=Infinity,goal=null;
    for(const site of sunDiscs){
      if(state.profile.discs&site.mask)continue;
      const range=range2D(p,site);
      if(range>=best)continue;
      const vertical=site.y-p.y-1.381;
      best=range;goal={site,range,vertical,ready:p.dive>.92&&hypot(range,vertical)<2.32};
    }
    return goal;
  }
  function collect(p){
    const next=nearest(p);
    if(!next?.ready)return false;
    state.profile.discs|=next.site.mask;
    const site=next.site;
    for(let i=0;i<25;i++){
      const a=i*2.39996,v=.57+.53*sin(i*7.14);
      fx.particle(site.x,site.y,site.z,v*sin(a),.68+v,v*cos(a),.29,.071,.48+v*.613,[1,.81,.16,.86]);
    }
    const n=discCount(state.profile);
    notify('Sun disc  ·  '+n+' of '+sunDiscs.length+(n===3?'  ·  Reef Blue unlocked':n===sunDiscs.length?'  ·  Full collection':''));
    state.skill.dirty=true;sound.cue?.('best');return true;
  }
  let bubbles=0,entered=false;
  function step(p,dt){
    if(!p.swim){entered=false;return}
    const submerged=p.dive>.518;
    if(submerged!==entered){entered=submerged;sound.step?.('swim',true)}
    state.profile.deepest=max(state.profile.deepest,p.dive);
    if(submerged){
      bubbles-=dt;
      if(bubbles<=0){
        const t=state.elapsed;
        bubbles=.117+.044*sin(t*31);
        const x=p.x+.31*sin(p.yaw),z=p.z-.31*cos(p.yaw);
        fx.particle(x,p.y+1.632,z,.16*sin(t*4),.687,.18*cos(t*1.7),.153,.067,
          min(1.81,p.dive*.828),[.797,1.035,1.132,.74]);
      }
    }
  }
  function draw(out,p,getG,time,cam){
    const underwater=!!cam.submerged;
    const x=cam.pos?.[0]??p.x,z=cam.pos?.[2]??p.z;
    if(underwater){
      for(let i=floor(x/32)-2;i<=floor(x/32)+2;i++){
        for(let j=floor(z/32)-2;j<=floor(z/32)+2;j++){
          const cx=i*32+16,cz=j*32+16,key=i*4096+j;
          if((x-cx)**2+(z-cz)**2>78**2)continue;
          let tile=floorTiles.get(key);
          if(!tile){
            const g=new Geometry(1536);
            for(let a=-16;a<16;a+=2)for(let b=-16;b<16;b+=2){
              const v=(i,j)=>[a+i,reefBottom(cx+a+i,cz+b+j),b+j];
              g.quad(v(0,0),v(2,0),v(2,2),v(0,2),'l#d3b985');
            }
            tile=baseObject(g,cx,cz,0,0,24,78);tile.flat=tile.sub=true;
            if(floorTiles.size>=41)floorTiles.delete(floorTiles.keys().next().value);
            floorTiles.set(key,tile);
          }
          out.push(tile);
        }
      }
      for(let i=floor(x/9)-4;i<=floor(x/9)+4;i++){
        for(let j=floor(z/9)-4;j<=floor(z/9)+4;j++){
          const random=rng(Math.imul(i,164719)^Math.imul(j,78463)^83605);
          const u=i*9+random()*6.2,v=j*9+random()*6.2;
          if(hypot(u-x,v-z)>34||seaDistance(u,v)<3.91)continue;
          const variety=floor(random()*9);
          const garden=getG('reef'+variety,g=>reefGarden(g,variety));
          const cluster=baseObject(garden,u,v,random()*TAU,reefBottom(u,v)-.17,4.8,37);
          cluster.sub=true;out.push(cluster);
          if(variety%4===1)shoal(out,getG,u,v,time,random()*8,x,z);
        }
      }
    }
    for(const d of sunDiscs){
      if(hypot(d.x-x,d.z-z)>(underwater?38:121))continue;
      if(underwater){
        seaTurtle(out,getG,d.x,d.z,time,d.id);
        shoal(out,getG,d.x,d.z,time,d.id,x,z);
      }
      if(state.profile.discs&d.mask)continue;
      if(!underwater){
        const float=baseObject(getG('dive marker',diveMarker),d.x,d.z,.21,-.42+swell(d.x,d.z,time,state.rain)+(p.surf?surfHeight(d.x,d.z,state.visit.wave):0),2,121);
        float.motion=[0,0,.043*sin(time*2.61),.126*sin(time*1.901+d.id)];out.push(float);
      }else{
        const relic=baseObject(getG('sun disc',sunDisc),d.x,d.z,time*.76,d.y+.127*sin(time*2.01),1,39);
        relic.sub=true;out.push(relic);
        const string=getG('marker line'+d.id,g=>{
          const anchor=d.y-.88;
          g.rod([.68,anchor,0],[0,-.53,0],.015,.011,'#ffda93',5);
          g.rod([.68,anchor-.257,0],[.68,anchor+.291,0],.206,.121,',#b9a16c',6);
          g.rod([0,-.99,0],[0,-.037,0],.122,.219,'#e4571e',9);
        });
        const cord=baseObject(string,d.x,d.z,0,0,2.8,33);
        cord.sub=true;out.push(cord);
      }
    }
    if(underwater&&cam.sparks){
      // A few drifting particles in a three-dimensional grid. Anchor the
      // cells to the water so the glints show parallax while swimming.
      const cell=5.4,i=floor(x/cell),j=floor(z/cell),y=cam.pos[1];
      for(let u=i-2;u<=i+2;u++)for(let v=j-2;v<=j+2;v++){
        const r=rng(Math.imul(u,234679)^Math.imul(v,329349)^531912);
        for(let k=0;k<16;k++){
          const a=TAU*r()+time*.414;
          const px=(u+r())*cell+.41*cos(a),pz=(v+r())*cell+.35*sin(a);
          const py=-.71-r()*8.851+.219*sin(a*1.239);
          const d=hypot(px-x,pz-z,py-y);
          if(d>9.4||d<.74)continue;
          const amp=(1-ease01((d-5)/4.4))*(.145+.394*pow(.5+.5*sin(a*4),5));
          cam.sparks.push([px,py,pz,-.031,.83,1.15,1.03,amp]);
        }
      }
    }
    if(x>15)pod(out,getG,time,x,z,underwater,state.rain);
  }
  return {step,draw,nearest,collect};
}

function diveMarker(g){
  // Red and white diver-down cloth on a narrow float. Amber lenses mark
  // uncollected sites, without placing labels across the horizon.
  g.rod([0,-.37,0],[0,.244,0],.254,.208,'#e64b1e',10);
  g.rod([0,.071,0],[0,.153,0],.241,.229,'#f7f6d1',10);
  g.rod([0,.207,0],[0,1.29,0],.024,.015,',#b7cacf',7);
  g.ball(0,1.328,0,.077,.116,.077,'!#ffb829',7,5);
  const pt=(i,k)=>[i*.646,.78+k*.436-.037*sin(PI*i),.046*sin(i*TAU)];
  for(let i=0;i<6;i++){
    const a=i/6,b=(i+1)/6;
    const w=v=>clamp(1.089-v),u=v=>clamp(.842-v);
    g.quad(pt(a,0),pt(a,u(a)),pt(b,u(b)),pt(b,0),'#ee3226');
    g.quad(pt(a,u(a)),pt(a,w(a)),pt(b,w(b)),pt(b,u(b)),'#fff9d8');
    g.quad(pt(a,w(a)),pt(a,1),pt(b,1),pt(b,w(b)),'#ee3226');
  }
  g.bulbs=[[0,1.33,0,2.711,1,.514,.063,1]];
}
function sunDisc(g){
  const brass=',#e4a046';
  g.rod([0,0,-.047],[0,0,.047],.272,.272,brass,28);
  for(const s of [-1,1]){
    g.rod([0,0,.047*s],[0,0,.058*s],.242,.242,'#125670',28);
    g.rod([0,0,.056*s],[0,0,.065*s],.114,.114,'!#ffd445',20);
    for(let i=0;i<12;i++){
      const pt=(r,a)=>[r*sin(a),r*cos(a),.068*s],a=i*TAU/12;
      g.tri(pt(.125,a-.196),pt(i%2?.193:.228,a),pt(.125,a+.196),'!#ffad39');
      g.ball(.259*sin(a),.259*cos(a),.048*s,.011,.011,.015,'*#ffda6e',5,3);
    }
  }
  g.bulbs=[[0,0,0,2.497,1,.544,.227,.91]];
}
// Small boulder fields break up into brain coral, tube sponges, fans,
// branching antlers and blades of turtle grass at the edge.
function reefGarden(g,index){
  const random=rng(9143+index*63851),type=index%3;
  const stone=['#8f8163','#928565','#7d745b','#898b6a'];
  const color='c'+['#ff6357','#f75899','#ff9731','#fcd356','#ff624d','#eb392d','#c981f7','#fc5b89','#ffb086'][index];
  const scale=.81+random()*.424;
  function rock(x,z,r){
    const h=r*(.47+random()*.31);
    const paint=stone[floor(4*random())];
    let row;
    for(let j=0;j<5;j++){
      const band=[];
      for(let i=0;i<9;i++){
        const t=TAU*i/9+j*.213;
        const w=r*[.76,1,.93,.68,.21][j]*(.78+random()*.425);
        const y=.081+h*[-1.43,-.29,.461,.859,1.08][j]+r*.128*(random()-.5);
        band.push([x+cos(t)*w,y,z+sin(t)*w*.817]);
      }
      if(row)for(let i=0;i<9;i++)g.quad(row[i],band[i],band[(i+1)%9],row[(i+1)%9],paint);
      row=band;
    }
    for(let i=0;i<9;i++)g.tri(row[i],[x,.126+h*1.103,z],row[(i+1)%9],paint);
    return .111+h;
  }
  // A reticulate sea fan. Branches share a stem. Open cells between the
  // ribs let the camera see small fish darting behind each colony.
  function fan(x,y,z,breadth,angle,tint){
    const sn=sin(angle),cs=cos(angle);
    const point=(a,r)=>{
      const u=breadth*r*sin(a)*(.91+.151*sin(a*8)*r);
      const h=breadth*r*(cos(a)*.693+.406+.091*sin(a*7.1));
      const v=breadth*(r*r*.257+.116*sin(a*5.784)*r);
      return [x+u*cs-v*sn,y+h,z+u*sn+v*cs];
    };
    g.rod([x,y-.19,z],[x,y+.126,z],.078,.041,tint,6);
    for(let i=0;i<19;i++){
      const a=(i-9)*.132;
      let p=point(a,0);
      for(let j=1;j<=5;j++){
        const r=j/5,q=point(a,r),w=breadth*(.027-.013*r);
        g.rod(p,q,w,w*.737,j<5?tint:'c#ffab76',4);
        if(i<18&&j>1&&(i+j)%3!==0)g.rod(q,point(a+.132,r-.071),.011,.007,tint,3);
        p=q;
      }
    }
  }
  function coral(origin,length,dir,lift,width,depth,turn){
    const x=origin[0]+length*sin(dir)*cos(lift),z=origin[2]+length*cos(dir)*cos(lift);
    const top=[x,origin[1]+length*sin(lift),z];
    g.rod(origin,top,width,width*.691,depth?color:'c#ffbb82',5);
    if(depth){
      coral(top,length*.71,dir+turn,lift*.55+.142,width*.68,depth-1,-turn);
      coral(top,length*.779,dir-turn*.97,1.271+random()*.413,width*.671,depth-1,turn);
    }else g.ball(...top,width*.908,width,width*.81,'#fcc193',5,3);
  }
  for(let n=0;n<7;n++){
    const a=n*TAU/7,r=n===0?0:random()*1.846+.47;
    const x=r*cos(a),z=r*sin(a),w=n===0?1.267:.288+random()*.731;
    const h=rock(x,z,w);
    if(n===0&&type===2||n===1&&type!==1){
      const angle=random()*TAU;
      fan(x,h*.788,z,scale*.94,angle,color);
      fan(x-.186,h*.781,z+.13,scale*.584,angle+1.24,'c#f0523e');
    }else if(n===0&&type!==2||n===2&&type===1){
      for(let i=0;i<4;i++){
        coral([x+.32*sin(i*1.57),h*.731,z+.23*cos(i*1.57)],scale*(.329+.296*random()),i*1.57,.944+random()*.66,
          .064,3,1.509+random()*.134);
      }
    }else if((n+type)%3===0){
      for(let i=0;i<6;i++){
        const u=i*TAU/6,thick=.076+random()*.113;
        const px=x+.283*sin(u),pz=z+.234*cos(u),top=h+.139+random()*.48;
        g.rod([x,h*.624,z],[px,top,pz],thick*.574,thick,color,8);
        g.rod([px,top,pz],[px,top+.047,pz],thick,thick*.913,'#ffce8f',8);
        g.rod([px,top+.047,pz],[px,top+.052,pz],thick*.731,thick*.762,'#4b2a49',8);
      }
    }else{
      const tint=n%2?'c#e1ac49':color;
      for(let i=0;i<3;i++){
        const y=h*.961+i*.086,t=w*(.613-i*.093);
        g.rod([x,y-.051,z],[x+.063*i,y,z],t*.44,t,tint,9);
        g.rod([x+.063*i,y,z],[x+.073*i,y+.018,z],t,t*.852,'c#ffcf99',9);
      }
    }
  }
  for(let j=0;j<44;j++){
    const a=TAU*random(),r=1.39+random()*2.96;
    const px=r*cos(a),pz=r*sin(a),w=.317+random()*.483;
    if(j%5===0){rock(px,pz,.136+random()*.234);continue}
    for(let i=0;i<9;i++){
      const t=i*TAU/9,dx=sin(t),dz=cos(t),l=w*(.83+random()*.317);
      const leaf=['a#57a668','a#259671','a#85b737','a#bbcb5a'][i%4];
      const point=(u,d)=>[px+dx*u-dz*d,-.073+l*(u-.044)*2.111,pz+dz*u+dx*d];
      g.quad(point(.04,.041),point(.04,-.041),point(.336,-.033),point(.336,.033),leaf);
      g.tri(point(.336,.033),point(.336,-.033),point(.538,0),leaf);
    }
  }
}
function shoal(out,getG,x,z,time,seed,eyeX,eyeZ){
  if(hypot(x-eyeX,z-eyeZ)>28)return;
  const fill=[{}, {'#ffb714':'#fed456','#037dba':'#fa5025','#fff4ce':'#f5dd91'},
    {'#ffb714':'#76f4cf','#037dba':'#3154b3','#fff4ce':'#41acd8'}];
  const id=floor(seed)%3;
  const g=getG('butterflyfish'+id,g=>g.animate(21,[0,0,0],()=>sculpture(g,wildlifeMeshes.tang,fill[id])));
  const count=7+floor(seed)%5;
  for(let i=0;i<count;i++){
    const t=time*(.46+.021*sin(seed))+seed*3.45+i*.163;
    const length=3.86+.62*sin(i*2.66)+.28*sin(time*.78+i),width=2.139+.422*cos(i*7);
    let u=x+length*cos(t),v=z+width*sin(t);
    const face=atan2(-length*sin(t),-width*cos(t));
    const dist=max(.007,hypot(u-eyeX,v-eyeZ)),avoid=1-ease01((dist-.35)/2.38);
    u+=(u-eyeX)/dist*avoid*1.53;v+=(v-eyeZ)/dist*avoid*1.53;
    const y=clamp(reefBottom(x,z)+1.932+.456*sin(i*4.688)+.39*cos(t*1.987+seed),reefBottom(u,v)+.531,-1.138);
    const o=baseObject(g,u,v,-face,y,.69,31);
    o.motion=[time*(11.17+avoid*4.63)+i*1.842,.84+.144*sin(i*11),.132*sin(t*2),.093*cos(t)];
    o.sub=true;out.push(o);
  }
}
function seaTurtle(out,getG,x,z,time,seed){
  const g=getG('turtle',g=>{
    sculpture(g,wildlifeMeshes.turtle);
    g.animate(23,[0,-.061,-.294],()=>sculpture(g,wildlifeMeshes.paddles));
  });
  const a=time*.157+seed*.737,u=x+4.131*cos(a),v=z+3.593*sin(a);
  const y=clamp(reefBottom(x,z)+2.244+.417*sin(a*1.73),reefBottom(u,v)+.83,-1.02);
  const o=baseObject(g,u,v,atan2(4.131*sin(a),-3.593*cos(a)),y,1.3,47);
  o.motion=[time*2.463+seed,0,.079*cos(a)+.051*sin(time*2.463),-.113*sin(a)];
  o.sub=true;out.push(o);
}
function pod(out,getG,time,x,z,below,rain){
  for(let k=-1;k<=1;k++){
    const angle=time*.049+k*4.109;
    if(abs(z-k*253)>254)continue;
    for(let i=0;i<3;i++){
      const a=angle+.0437*i;
      const u=183+(78+3*i)*cos(a),v=k*253+(119+3*i)*sin(a);
      if(hypot(x-u,z-v)>(below?37:158))continue;
      // Follow a ballistic arc at the surface and pass smoothly into a
      // shallower underwater return stroke, offset between members.
      const age=(time+6.236+i*.79+k*2.773)%6.236-2.781;
      const flight=1.174-.5*9.81*age*age;
      const blend=ease01((abs(age)-.478)/.51);
      const y=-.42+swell(u,v,time,rain)*.584+mix(flight,-1.718-.327*sin(2*a),blend);
      if(y< -1.61&&!below)continue;
      const pitch=atan2(-9.81*age,5.21)*(1-blend);
      const g=getG('bottlenose',g=>g.animate(22,[0,0,0],()=>sculpture(g,wildlifeMeshes.dolphin)));
      const o=baseObject(g,u,v,atan2(78*sin(a),-119*cos(a)),y,1.8,161);
      o.motion=[time*5.64+i,0,pitch,.167*sin(a*4)];o.sub=true;out.push(o);
    }
  }
}
