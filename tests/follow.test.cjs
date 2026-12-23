'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {load,dt,step}=require('./simulation.cjs');
const {game,worldData,ground,nearAngle,walkingView,sightLength,orientBounds}=
  load('walkingView,sightLength,orientBounds');
const city=worldData(),pi=Math.PI;
const close=(a,b,limit=.015)=>assert(Math.abs(nearAngle(a,b))<limit,
  'expected '+a.toFixed(3)+' to be near '+b.toFixed(3));
function walker(mode=0,chase=0){
  const sim=game(city,{},()=>{}),s=sim.state;
  s.crowd.length=s.guests.length=s.staff.length=0;s.roster.splice(1);
  sim.action('KeyF');step(sim,.8);
  const p=sim.player();
  Object.assign(p,{x:-192,z:0,y:ground(-192,0),yaw:0});
  Object.assign(s,{mode,chase,offset:0});
  return {sim,p,s,view:()=>sim.camera(dt,16/9)};
}
test('A held turn stays straight in world space, eases behind the runner, then accepts forward',()=>{
  for(const [mode,chase] of [[0,0],[1,0],[0,1]]){
    const {sim,p,view}=walker(mode,chase);
    sim.key.add('KeyD');
    let last=0,arrived=0,peak=0;
    for(let i=1;i<=150;i++){
      sim.snapshot();sim.step(dt);
      const cam=view(),err=nearAngle(cam.yaw,p.yaw);
      if(!arrived&&i>8&&Math.abs(err)<pi/36)arrived=i;
      peak=Math.max(peak,Math.abs(nearAngle(last,cam.yaw))/dt);
      last=cam.yaw;
    }
    assert(peak<(chase?5.79:3.74)&&arrived>12&&arrived<(chase?48:64));
    assert(Math.abs(p.z)<.01&&p.x> -187.4);
    close(p.yaw,pi/2);close(p.yaw,last);
    sim.key.clear();const x=p.x;step(sim,.83,'KeyW','ShiftLeft');
    assert(p.x>x+4.35&&Math.abs(p.z)<.07);
    step(sim,1.73,'KeyS');close(view().yaw,p.yaw);
    close(p.yaw,-pi/2,.036);
  }
});
test('A tap, a held glance, a dragged camera and a pause do not fight the player',()=>{
  const {sim,s,p,view}=walker();
  step(sim,.96,'KeyW');step(sim,.074,'KeyD');step(sim,.41);
  close(view().yaw,0,.021);
  sim.key.add('KeyV');step(sim,.95,'KeyW');
  close(view().yaw,pi);sim.key.clear();close(view().yaw,0);
  s.dragging=true;s.offset=.81;s.tilt=-.28;s.looking=.7;
  step(sim,.91,'KeyD');close(view().yaw,.81);
  assert.equal(s.tilt,-.28);
  s.dragging=false;step(sim,1.09,'KeyD');close(view().yaw,p.yaw);
  assert(Math.abs(s.tilt)<.014);
  const a=view().yaw;
  step(sim,.46,'KeyE');close(view().yaw,a+.96,.037);
  const b=view().yaw;step(sim,1.28);close(b,view().yaw);
  const before=view().pos;
  const photo=sim.camera(dt,16/9,{tilt:.1,yaw:b+1,height:.7,distance:4,fov:.91});
  close(photo.yaw,b+1);close(view().yaw,b);
  assert(Math.hypot(...view().pos.map((c,i)=>c-before[i]))<.08);
});
test('First person and manual look preserve strafing while reduced motion limits yaw speed',()=>{
  for(const [mode,chase] of [[2,0],[0,2]]){
    const {sim,view,p}=walker(mode,chase);
    step(sim,1.44,'KeyA');close(view().yaw,0);close(p.yaw,-pi/2);
    assert.equal(view().firstPerson,mode===2);
  }
  const {sim,s,view,p}=walker();
  s.reduceMotion=true;s.analog.x=.73;s.analog.y=-.73;
  let last=0;
  for(let i=0;i<103;i++){
    sim.step(dt);const a=view().yaw;
    assert(Math.abs(nearAngle(last,a))<=1.945*dt);
    last=a;
  }
  close(last,pi/4);close(last,p.yaw);assert(Math.abs(p.x+192+p.z)<.016);
});
test('On-foot travel and aim are independent of render frequency',()=>{
  let ref=null;
  for(const hz of [30,60,120]){
    const {sim,p}=walker();let n=0;
    sim.key.add('KeyW');sim.key.add('KeyD');
    for(let i=1;i<=hz;i++){
      const limit=i*90/hz;
      while(n<Math.floor(limit)){sim.snapshot();sim.step(dt);n++}
      sim.camera(1/hz,1.5,null,limit-n);
    }
    const cam=sim.camera(1/hz,1.5,null,1);
    const result=[p.x,p.z,p.yaw,cam.yaw];
    if(ref)assert.deepEqual(result,ref);
    ref=result;
  }
});
test('Thin and angled obstacles stop the camera, with clearance above and beneath raised objects',()=>{
  const b=orientBounds({x:1,y:0,z:2,low:.7,h:3},.308,.34,.16);
  const line=(y,dx=0)=>sightLength(b,1,y,0,dx,0,1,5,.117);
  assert(line(1.41)>1.6&&line(1.41)<1.85);
  assert.equal(line(3.5),5);assert.equal(line(.44),5);assert.equal(line(1.2,.74),5);
});
test('Following either shoulder through every street entrance keeps the whole line of sight clear',()=>{
  const {sim,s,p,view}=walker(),world=sim.physics;
  for(const room of city.rooms)for(const sign of [-1,1])for(const lane of [-.46,.46]){
    p.yaw=s.offset=sign===1?pi-room.a:-room.a;
    for(let i=-31;i<=86;i++){
      const {x,z}=room.point(lane,room.F-.32+sign*2.32*(Math.max(0,i)/43-1));
      p.x=x;p.z=z;p.y=world.elevation(x,z);
      const cam=view(),[a,b,c]=cam.pos;
      if(i<0)continue;
      assert(!cam.hideSubject&&world.clear(a,c,.084,b,true),room.kind+' jamb '+i);
      for(let j=1;j<8;j++){
        const k=j/8;
        assert(world.clear(x+(a-x)*k,z+(c-z)*k,.048,(p.y+1.34)*(1-k)+k*b,true));
      }
    }
  }
});
test('A sliding shoulder clears a parallel wall without forcing a first-person cut',()=>{
  const {sim,p,view}=walker();
  const remove=sim.physics.indexVolume({x:-191.458,z:-.12,w:.179,d:12,h:8},true);
  for(let i=0;i<167;i++){
    p.z=5-.055*i;
    const cam=view(),[x,y,z]=cam.pos;
    assert(!cam.hideSubject&&sim.physics.clear(x,z,.092,y,true));
    if(i>38)assert(z-p.z>2.4&&x-p.x<.215);
  }
  remove();for(let i=0;i<60;i++)view();
  assert(view().pos[0]-p.x>.42);
});
test('Close, wide and photo cameras pass below the cloth on every mainland and island parasol',()=>{
  const {sim,s,p}=walker();
  let samples=0;
  for(const o of city.objects.filter(o=>o.g.parasol)){
    const x=o.x-.45*Math.sin(o.a),z=o.z-.45*Math.cos(o.a);
    for(const mode of [0,1,2])for(let i=0;i<24;i++){
      const a=i*pi/12,d=mode===0?3.31:5.624;
      p.x=x+Math.sin(a)*d;p.z=z-Math.cos(a)*d;p.yaw=s.offset=a;
      p.y=sim.physics.elevation(p.x,p.z);s.mode=mode%2;
      if(!sim.physics.clear(p.x,p.z,.32,p.y))continue;
      const photo=mode===2?{yaw:a,tilt:-.13,height:.49,distance:6.02,fov:.82}:null;
      const cam=sim.camera(.261,16/9,photo);
      assert(!cam.hideSubject&&sim.physics.clear(cam.pos[0],cam.pos[2],.086,cam.pos[1],true));
      for(let j=0;j<=34;j++){
        const t=j/34,q=p.y+(photo?.98:1.27);
        const u=p.x+(cam.pos[0]-p.x)*t,v=p.z+(cam.pos[2]-p.z)*t;
        const h=q*(1-t)+cam.pos[1]*t-o.y;
        const gap=Math.hypot(u-x,v-z);
        assert(gap>.087||h>2.59,'pole');
        assert(gap>1.91||h<1.70||h>2.69,'shade');
      }
      samples++;
    }
  }
  assert(samples>4800);
});
test('A tight wall eases the player out of view, and only a person actually between the lens and the player softens',()=>{
  const {shoulderOpacity}=load('shoulderOpacity');
  const {p,sim,s,view}=walker();
  const seen=[];
  for(const gap of [1.54,1.236,1.064,.981,.875,.822,.67]){
    const release=sim.physics.indexVolume({x:p.x,z:p.z+gap+.056,w:4,d:.056,h:4},true);
    const cam=view();
    const body=sim.scene(1).find(o=>o.self&&o.g.dynamic);
    seen.push(cam.hideSubject?0:body?.lensAlpha??1);
    release();
  }
  assert.equal(seen[0],1);
  assert(seen[3]>0&&seen[3]<1&&seen.at(-1)===0);
  for(let i=1;i<seen.length;i++)assert(seen[i]<=seen[i-1]);
  const cam={onFootArm:3,pos:[0,1.75,3],subject:[0,1.32,0]};
  const opacity=(x,y,z)=>shoulderOpacity(cam,{x,y,z},false);
  assert(opacity(0,0,2)<.33);
  assert.equal(opacity(0,0,-.61),1);
  assert.equal(opacity(.84,0,2),1);
  assert.equal(opacity(0,-1.3,2),1);
  s.mode=2;assert.equal(shoulderOpacity(view(),p,true),1);
  const photo=sim.camera(dt,16/9,{distance:.88,tilt:.03,height:.42,yaw:0,fov:.9},1);
  assert.equal(shoulderOpacity(photo,p,true),1);
});
