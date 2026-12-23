'use strict';

// Lightweight position-based dynamics. Joint centres use metres in world
// space. The renderer and solver share the exact same bind pose.
function captureFigure(seed,phase=0,pace=0,action='walk'){
  const g=new Geometry(12000);
  g.captureRig=true;
  person(g,seed,phase,pace,action,true);
  return g;
}
const fallRigs=new Map();
function fallRig(seed,helmet=false){
  const id=helmet?'Kite':seed;
  if(fallRigs.has(id))return fallRigs.get(id);
  const g=captureFigure(seed),{points,ranges}=g.rig;
  if(helmet){
    const region=ranges.find(r=>r[2]==='head');
    g.n=region[0];g.pose(...points.head);
    sculpture(g,kiteModel.helmet);g.pose();region[1]=g.n;
  }
  const lengths=[];
  function link(a,b,lo=1,hi=lo,stiffness=1){
    const l=hypot(...sub(points[a],points[b]));
    lengths.push([a,b,lo*l,hi*l,stiffness]);
  }
  // The corset allows a little twist, while the limbs swing independently.
  const core=['hipL','hipR','shoulderL','shoulderR','hips','chest','neck'];
  for(let i=0;i<core.length;i++)for(let j=0;j<i;j++)link(core[i],core[j],1,1,.83);
  link('neck','head');
  link('chest','head',.92,1);
  for(const s of ['L','R']){
    const sh='shoulder'+s,e='elbow'+s,w='wrist'+s,h='hip'+s,k='knee'+s,a='ankle'+s,t='toe'+s;
    link(sh,'head',.78,1.14);
    link(sh,e);link(e,w);link(h,k);link(k,a);link(a,t);
    link(sh,w,.34,1);link(h,a,.34,1);link(k,t,.88,1.12);
    link('chest',e,.63,1.26);link('hips',k,.84,1.12);
    link('hips',w,.69,5);link('head',w,.2,3);link('chest',w,.38,3);
    link('shoulder'+(s==='L'?'R':'L'),e,.76,1.6);
  }
  link('kneeL','kneeR',.77,3.39);link('ankleL','ankleR',.52,4.9);
  // Bake weights only once. Each vertex follows at most two bones.
  const segments=[['hips','neck'],['neck','head']];
  const weights=new Float32Array(g.n/9),primary=new Uint8Array(weights.length),secondary=new Uint8Array(weights.length);
  for(const s of ['L','R'])segments.push(['hip'+s,'knee'+s],['knee'+s,'ankle'+s],
    ['ankle'+s,'toe'+s],['shoulder'+s,'elbow'+s],['elbow'+s,'wrist'+s]);
  for(const [start,end,region] of ranges){
    const side=region.endsWith('L')?2:7;
    const index=region==='body'?0:region==='head'?1:region.startsWith('arm')?side+3:
      region.startsWith('hand')?side+4:region.startsWith('foot')?side+2:side;
    const limb=region.startsWith('arm')||region.startsWith('leg');
    const [a,b]=segments[index].map(name=>points[name]),axis=norm(sub(a,b));
    for(let i=start;i<end;i+=9){
      const j=i/9;
      primary[j]=index;secondary[j]=limb?index+1:index;
      if(helmet){
        // Keep the riding gloves and jacket on the articulated bind pose.
        let paint;
        if(region.startsWith('arm')){
          const elbow=b[1],h=g.raw[i+1];
          paint=h<elbow-.18?'#15958e':h<elbow?'#152331':h<elbow+.118?'#117573':
            h<elbow+.149?'#ffbc58':'#152331';
        }else if(region.startsWith('hand'))paint='#0d141e';
        else if(region.startsWith('foot')&&g.raw[i+1]>.04)paint='#172131';
        if(paint)g.raw.set(colorInfo(paint),i+3);
      }
      if(limb){
        const d=(g.raw[i]-b[0])*axis[0]+(g.raw[i+1]-b[1])*axis[1]+(g.raw[i+2]-b[2])*axis[2];
        weights[j]=ease01(.5-d/(index===side?.168:.116));
      }
    }
  }
  const rig={g,points,lengths,weights,primary,secondary,segments,
    rest:bodyAxes(points),crouch:captureFigure(seed,0,0,'crouch').rig.points};
  fallRigs.set(id,rig);
  return rig;
}
function bodyAxes(q){
  const up=norm(sub(q.neck,q.hips)),back=norm(cross(sub(q.shoulderR,q.shoulderL),up));
  return [cross(up,back),up,back];
}
function newFall(p,hit,c){
  const seed=p.seed||0,rig=fallRig(seed,hit.bikeRider);
  const action=p.airborne?'jump':p.crouch?'crouch':p.dodge>0?'dodge':'walk';
  const phase=p.airborne?clamp(.5-p.vy/11.66)*TAU:p.dodge>0?(1-p.dodge/.55)*TAU:(p.motion??p.phase??0);
  const pace=seed?(p.moving?1:0):p.gait*(1+p.run);
  // Retain the raised arms and actual supporting leg on the first free
  // frame. A walker’s normal cruising pace is not their velocity in a fight.
  const fight=p.defending?.phase==='fight'?p.defending:p.stance;
  const attack=p.counter||p.strike;
  let pose;
  if(attack){
    const u=attack.t<attack.contact?.392*attack.t/attack.contact:
      .392+.608*(attack.t-attack.contact)/(attack.duration-attack.contact);
    pose=captureFigure(seed,TAU*clamp(u),attack.side,attack.hook?'hook':'cross');
  }else if(fight){
    const moving=fight.gait>.42;
    pose=captureFigure(seed,fight.steps,moving?fight.direction||1:0,moving?'shuffle':fight.cover>.5?'cover':'guard');
  }else pose=captureFigure(seed,phase,pace,action);
  const q=pose.rig.points;
  const sn=sin(p.yaw),cs=cos(p.yaw),floorY=seed?ground(p.x,p.z):p.y;
  const speed=hit.closing,side=Math.sign(hit.u)||(seed%2?1:-1);
  const scoop=c&&hit.front&&speed>8.2&&abs(hit.u)<roadVehicles[c.kind].width*.94;
  const nodes=Object.values(q);
  for(const [name,n] of Object.entries(q)){
    const [x,y,z]=n;
    n[0]=p.x+x*cs-z*sn;n[1]=floorY+y;n[2]=p.z+z*cs+x*sn;
    const part=name.replace(/[LR]$/,'');
    n.radius=({hips:.134,chest:.144,hip:.101,head:.138,neck:.097,shoulder:.082,
      wrist:.068,elbow:.065,knee:.084,ankle:.089,toe:.047})[part];
    n.inv=part==='hips'||part==='chest'?.24:part==='hip'||part==='shoulder'?.47:part==='head'?.65:1;
    const factor=clamp(y/1.72),dv=c?min(29,speed)*(scoop?.98-.393*factor:.76-.39*factor):.19+factor*3.7;
    const lateral=c?(scoop?side*min(5.8,1.51+speed*.057):side*.91)*(1.43-.81*factor):x*1.6;
    const speedBefore=fight||attack?0:p.pace;
    const vx=seed?sn*speedBefore:p.vx,vz=seed?-cs*speedBefore:p.vz;
    const lift=c?(scoop?1.32-3.43*factor:min(4.3,1.13+speed*.103)):hit.lift;
    n.v=[vx+hit.nx*dv-hit.nz*lateral,(p.vy||0)+lift,vz+hit.nz*dv+hit.nx*lateral];
    n.old=n.slice();
  }
  const links=rig.lengths.map(([a,b,...limits])=>[q[a],q[b],...limits]);
  return {rig,q,nodes,links,mesh:new Geometry(rig.g.n/9),start:floorY,impact:c,side,
    support:scoop?c:null,quiet:0,cooldown:0};
}
function stick(a,b,lo,hi,strength){
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],d=sqrt(x*x+y*y+z*z);
  if(d<.00001||d>=lo&&d<=hi)return;
  const s=(d-(d<lo?lo:hi))*strength/((a.inv+b.inv)*d);
  const u=a.inv*s,v=b.inv*s;
  a[0]+=u*x;a[1]+=u*y;a[2]+=u*z;
  b[0]-=v*x;b[1]-=v*y;b[2]-=v*z;
}
// Project the hinge into the limb plane. Knees fold forward, elbows back.
function bendLimit(a,b,c,back,sign){
  const span=norm(sub(c,a)),normal=norm(cross(span,cross(back,span)));
  const d=dot(sub(b,a),normal)*sign;
  if(d>=-.015)return;
  for(let j=0;j<3;j++){
    const u=(d+.015)*normal[j]*sign;
    a[j]+=u*.18;b[j]-=u*.57;c[j]+=u*.25;
  }
}
function fallContacts(n,physics,vehicles){
  const r=n.radius;
  let y=physics.elevation(n[0],n[2]);
  for(const b of physics.near(n[0],n[2])){
    if(n[1]-r>b.h)continue;
    const dx=n[0]-b.x,dz=n[2]-b.z,u=b.w+r-abs(dx),v=b.d+r-abs(dz);
    if(u<=0||v<=0)continue;
    if(b.h+r-n[1]<min(u,v))y=max(y,b.h);
    else if(u<v)n[0]+=Math.sign(dx||1)*u;
    else n[2]+=Math.sign(dz||1)*v;
  }
  if(n[1]<y+r){n[1]=y+r;n.ground=true}
  for(const body of vehicles){
    const {c,sn,cs,width,roof,hood}=body;
    const x=n[0]-c.x,z=n[2]-c.z,u=x*cs+z*sn,v=x*sn-z*cs;
    const edge=width+r-abs(u),end=halfBody(c)+r-abs(v);
    if(min(edge,end)<=0||n[1]<c.y-.14)continue;
    const top=c.tip?c.y+.491:c.y+mix(hood,roof,ease01((1.51-abs(v+.08))/.91))+v*c.pitch+u*c.roll;
    if(n[1]>=top+r)continue;
    if(top+r-n[1]<min(edge+.046,end+.039)||n[1]>top-.055){
      n[1]=top+r;n.onCar=c;
    }else{
      const du=edge<end?edge*Math.sign(u||1):0,dv=edge<end?0:end*Math.sign(v||1);
      n[0]+=du*cs+dv*sn;n[2]+=du*sn-dv*cs;
    }
  }
}
function recoverySpot(d,physics,vehicles){
  const {q}=d,[,up,back]=bodyAxes(q);
  const prone=back[1]>0;
  const yaw=abs(up[1])>.79?atan2(-back[0],back[2]):atan2(up[0],-up[2])+(prone?0:PI);
  for(let i=0;i<65;i++){
    const angle=yaw+2.4*i,dist=i?.36+.053*i:0;
    const x=q.hips[0]+sin(angle)*dist,z=q.hips[2]-cos(angle)*dist;
    if(physics.clear(x,z,.36)&&!vehicles.some(({c})=>bodyContact({x,z},c,.41)))
      return {yaw,x,z,prone};
  }
  return null;
}
function guideRecovery(d,dt,physics){
  const {rig,q,target:t}=d;
  const sn=sin(t.yaw),cs=cos(t.yaw),base=physics.elevation(t.x,t.z);
  const k=d.rise,stand=ease01((k-.43)/.53);
  for(const [name,n] of Object.entries(q)){
    const low=rig.crouch[name],rest=rig.points[name];
    const hands=name.startsWith('wrist'),feet=/ankle|toe/.test(name);
    const delay=t.prone?(hands?0:feet?.16:.1):(feet?0:hands?.1:.07);
    const strength=ease01((k-delay)/.36);
    const plant=(1-ease01((k-.26)/.29));
    const u=mix(low[0],rest[0],stand),v=mix(low[2],rest[2],stand)+
      (hands?(t.prone?-.25:.44):feet&&name.endsWith('R')?.203:0)*plant;
    const height=mix(low[1],rest[1],stand);
    const y=hands?mix(height,.067,plant):feet?height:height-.245*plant;
    const goal=[t.x+cs*u-sn*v,base+y,t.z+sn*u+cs*v];
    for(let j=0;j<3;j++){
      const motor=clamp((goal[j]-n[j])*(17+32*stand),-5.3,5.3);
      n.v[j]=mix(n.v[j],motor,strength*min(1,dt*51));
    }
  }
}
function stepFall(p,dt,physics,cars,sound){
  const r=p.reaction,d=r.doll,{q,nodes,links}=d;
  const vehicles=[];
  for(const c of cars)if(abs(c.x-p.x)<5.7&&abs(c.z-p.z)<5.7){
    vehicles.push({c,sn:sin(c.yaw),cs:cos(c.yaw),width:roadVehicles[c.kind].width,
      roof:vehicleRoof(c),hood:hoodHeight(c)});
  }
  if(!p.seed&&!land(p.x,p.z)&&p.y<.18){
    // Crossing the water line hands the actor back to the swim controller.
    p.swim=true;p.wading=false;
    return true;
  }
  if(!d.target&&r.t>r.duration-1.27&&d.quiet>.095){
    d.target=recoverySpot(d,physics,vehicles);
    d.rise=0;
  }
  if(d.target&&vehicles.some(({c})=>bodyContact(d.target,c,.31))){
    d.target=null;d.quiet=0;
  }
  const h=dt/2;
  let landed=0;
  for(let step=0;step<2;step++){
    if(d.target){d.rise+=h/1.19;guideRecovery(d,h,physics)}
    else if(!d.impact&&r.t<.6){
      // A deliberate dive leads with the forearms. Let go on landing so
      // the hands can slide independently and a kerb can turn the body.
      const reach=ease01(r.t/.17)*ease01((.6-r.t)/.18);
      for(const s of ['L','R']){
        const w=q['wrist'+s],sh=q['shoulder'+s],side=s==='L'?-1:1;
        const x=.454*sin(p.yaw)+side*.11*cos(p.yaw),z=-.454*cos(p.yaw)+side*.11*sin(p.yaw);
        w.v[0]+=h*reach*(122*(sh[0]+x-w[0])+12*(sh.v[0]-w.v[0]));
        w.v[1]+=h*reach*(122*(sh[1]-.22-w[1])+12*(sh.v[1]-w.v[1]));
        w.v[2]+=h*reach*(122*(sh[2]+z-w[2])+12*(sh.v[2]-w.v[2]));
      }
    }
    for(const n of nodes){
      n.v[1]-=9.81*h;n.onCar=null;n.ground=false;
      for(let j=0;j<3;j++){n.old[j]=n[j];n[j]+=h*n.v[j]}
    }
    for(let i=0;i<8;i++){
      if(i===1||i===5){
        const back=bodyAxes(q)[2];
        for(const s of ['L','R']){
          bendLimit(q['hip'+s],q['knee'+s],q['ankle'+s],back,-1);
          bendLimit(q['shoulder'+s],q['elbow'+s],q['wrist'+s],back,1);
        }
      }
      for(const l of links)stick(l[0],l[1],l[2],l[3],l[4]);
      if(i%2)for(const n of nodes)fallContacts(n,physics,vehicles);
    }
    let contacts=0;
    for(const n of nodes){
      const v=n.v;
      if(n.ground){landed=max(landed,-v[1]);contacts++}
      // When the body comes to rest across a bonnet or roof, roll to
      // the nearer sill and plant the hands on the street before rising.
      let slideX=0,slideZ=0;
      if(n.onCar&&r.t>.81){
        const c=n.onCar,sn=sin(c.yaw),cs=cos(c.yaw);
        const side=Math.sign((q.hips[0]-c.x)*cs+(q.hips[2]-c.z)*sn)||d.side;
        slideX=side*cs*h*17;slideZ=side*sn*h*17;
      }
      const friction=n.ground?.185:n.onCar?.039:0;
      const carry=n.onCar?velocityAt(n.onCar,n[0],n[2]):null;
      for(let j=0;j<3;j++){
        const speed=clamp((n[j]-n.old[j])/h,-34,34);
        const velocity=carry?(j===0?carry.x:carry.z):0;
        v[j]=j===1?clamp(speed*.996,-11,9):mix(speed*.996,velocity,friction);
      }
      v[0]+=slideX;v[2]+=slideZ;
    }
    if(contacts>=3&&hypot(...q.hips.v)<1.9)d.quiet+=h;
    else d.quiet=0;
  }
  d.cooldown-=dt;
  if(landed>2.45&&d.cooldown<=0){
    sound?.impact?.(clamp(landed*.058),'body');d.cooldown=.29;
  }
  const rise=d.rise||0;
  r.progress=rise?.53+.47*clamp(rise):min(.52,r.t*(d.support?1.05:.655));
  const [x,y,z]=q.hips;
  if(r.car&&(r.t>.57||hypot(x-r.car.x,z-r.car.z)>3.12))r.car=null;
  p.x=x;p.z=z;
  const base=physics.elevation(x,z);
  const high=clamp((q.neck[1]-y)/.6);
  p.y=max(base,min(y-mix(.146,d.rig.points.hips[1],high),q.chest[1]-.144,q.head[1]-.138));
  if(r.t<.113)p.y=mix(d.start,p.y,ease01(r.t/.113));
  if(d.target)p.yaw=smoothTurn(p.yaw,d.target.yaw,9,dt);
  if(rise>=1){
    p.x=d.target.x;p.z=d.target.z;p.yaw=d.target.yaw;
    p.phase=0;if(p.seed)p.motion=0;
    return true;
  }
  return false;
}

// Build one affine transform per bone. A common torso frame keeps the left
// and right sides aligned as the figure turns over. Rotate normals too.
function boneMatrix(from,to,rest,axes,a,b,p){
  function frame(points,basis){
    const up=norm(sub(points[b],points[a]));
    let z=cross(basis[0],up);
    if(dot(z,z)<.0001)z=cross(basis[2],up);
    z=norm(z);
    return [cross(up,z),up,z];
  }
  const src=frame(from,rest),dst=frame(to,axes),start=from[a],end=to[a],m=[];
  for(let j=0;j<3;j++){
    for(let i=0;i<3;i++)m.push(src[0][i]*dst[0][j]+src[1][i]*dst[1][j]+src[2][i]*dst[2][j]);
    m.push(end[j]-p['xyz'[j]]-dot(start,m.slice(-3)));
  }
  return m;
}
function ragMesh(d,p){
  const {rig,q,mesh}=d,{points,weights,primary,secondary}=rig;
  const axes=bodyAxes(q);
  const matrices=rig.segments.map(([a,b])=>boneMatrix(points,q,rig.rest,axes,a,b,p));
  const src=rig.g.raw,dst=mesh.raw;
  if(!mesh.n){
    mesh.n=rig.g.n;mesh.dynamic=true;dst.set(rig.g.data);
  }
  for(let j=0,i=0;i<mesh.n;i+=9,j++){
    const m=matrices[primary[j]],n=matrices[secondary[j]],w=weights[j];
    const x=src[i],y=src[i+1],z=src[i+2];
    for(let k=0;k<3;k++){
      const t=k*4;
      const r=m[t]*x+m[t+1]*y+m[t+2]*z+m[t+3];
      dst[i+k]=w?mix(r,n[t]*x+n[t+1]*y+n[t+2]*z+n[t+3],w):r;
    }
    if(src[i+7]>8){
      const nx=src[i+7]-10,s=Math.sign(src[i+8]),ny=src[i+8]-3*s;
      const nz=s*sqrt(max(0,1-nx*nx-ny*ny)),l=w>.5?n:m;
      dst[i+7]=10+l[0]*nx+l[1]*ny+l[2]*nz;
      dst[i+8]=l[4]*nx+l[5]*ny+l[6]*nz+(l[8]*nx+l[9]*ny+l[10]*nz<0?-3:3);
    }
  }
  return mesh;
}
