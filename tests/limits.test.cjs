'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {dt,load,coast,car,step}=require('./simulation.cjs');
const {ground,clamp,makeRoadNetwork,mapLimits,game,worldData,driveVehicle,drivetrain,createCollisionWorld,
  nearAngle,stepWalker,resetWalker,launchCraft,marineDrive,buoyancy,inBay,bayLimits,person,Geometry,
  runnerStride}=load('mapLimits,stepWalker,resetWalker,launchCraft,marineDrive,buoyancy,inBay,bayLimits,person,Geometry,runnerStride');
const city=worldData(),physics=createCollisionWorld(city),network=makeRoadNetwork(),{PI,sin,cos,abs}=Math;
const s={wet:1},limits=mapLimits(s,network,physics);
const free={gas:1,brake:0,steer:0,fast:true};
const world={physics,roster:[],boats:[],pursuit:[],underPier:()=>false,overlapsHull:()=>false,
  sound:{},notify(){},time:0,wet:.45,limits,runner:true};
function foot(x,z,yaw){
  const p={x,z,yaw,y:ground(x,z),swim:false};
  resetWalker(p);return p;
}
function run(p,view,u=free){
  world.time+=dt;limits.start(p);
  stepWalker(p,dt,u,view,world);
  if(s.boundary)view+=clamp(nearAngle(view,p.yaw)*5.4,-2.56,2.56)*dt;
  return view;
}
test('The 40 outer street approaches exclude both working parkway ramps and all bridge mouths',()=>{
  assert.equal(limits.ends.length,40);
  for(const e of limits.ends){
    assert(!(e.dz>0&&(e.x===0||e.x===-672)));
    assert(!(e.dx&&[0,192].includes(abs(e.z))&&[-384,-576].includes(e.x)));
    assert(e.sides.length&&e.sides.every(k=>abs(k)===1));
  }
});
test('Actual wet-road driving redirects every terminal approach without an impact, including late starts',()=>{
  const ctx={collision:physics,wet:1,assist:1,impact(force,b,landed){assert(landed||force<.01)}};
  for(const [kind,offset,distance,side] of [['sport',2.55,78,1],['bike',5.9,69,-1],['sport',2.55,.1,1]]){
    for(const e of limits.ends){
      const {x,z,dx,dz,yaw}=e;
      const p=car(kind,{x:x-dx*distance-dz*offset,z:z-dz*distance+dx*offset,yaw,indicator:side});
      const chosen=e.sides.includes(side)?side:e.sides[0];
      let across=0,alerted=false,stopped=0;
      for(let j=0;j<1550;j++){
        const u={...coast,gas:1};limits.start(p);limits.drive(p,u);
        if(s.boundary)alerted=true;
        const before=p.speed;driveVehicle(p,u,dt,ctx);drivetrain(p,dt);
        if(j>80&&p.speed<1.5)stopped++;
        assert(before-p.speed<.26);
        across=-(p.x-x)*dz+(p.z-z)*dx;
        if(abs(across)>32)break;
      }
      const id=[kind,x,z,dx,dz,distance].join(' ');
      assert(alerted&&across*chosen>=32&&stopped===0,id);
      assert(abs(nearAngle(e.yaw+chosen*PI/2,p.yaw))<.235,id);
      assert(abs((p.x-x)*dx+(p.z-z)*dz+chosen*2.45)<3.55,id);
    }
  }
});
test('A straight sprint avoids the far curb without sticking at any of 200 approaches',()=>{
  let assisted=0,total=0;
  for(const e of limits.ends)for(const k of [2.1,-2.1,5.9,-5.9,0]){
    const {x,z,dx,dz,yaw}=e;
    const p=foot(x-14*dx-k*dz,z-14*dz+k*dx,yaw);
    let view=yaw,slow=0,alert=false;
    for(let n=0;n<432;n++){
      view=run(p,view);
      if(s.boundary)alert=true;
      if(n>174&&p.speed<.7&&!p.swim)slow++;
    }
    assert(slow<=4,[x,z,dx,dz,k,slow].join(' '));
    total++;if(alert)assisted++;
  }
  assert.equal(total,200);
  assert(assisted>100&&assisted<total);
});
test('The real limits leave beach swimming and the Baywalk stairs open, then turn the swimmer inside the buoys',()=>{
  for(const p of [foot(41,37,PI/2),foot(-405.4,144,-PI/2)]){
    for(let n=0;n<215;n++)run(p,p.yaw);
    assert(p.swim);assert(!s.boundary);
  }
  for(const yaw of [0,PI/2,PI,-PI/2]){
    const p=foot((yaw===PI/2?bayLimits.east:yaw===-PI/2?bayLimits.west:127)-sin(yaw)*22,
      (yaw===0?bayLimits.north:yaw===PI?bayLimits.south:173)+cos(yaw)*22,yaw);
    p.swim=true;p.y=-.541;
    let view=yaw,seen=false;
    for(let n=0;n<915;n++){
      view=run(p,view);
      if(s.boundary)seen=true;
      assert(inBay(p.x,p.z));
      if(n>120)assert(p.speed>1);
    }
    assert(seen&&abs(nearAngle(yaw,p.yaw))>1.423);
  }
});
test('A powered boat follows an arc, including at a late oblique approach',()=>{
  for(const type of [true,false])for(const offset of [0,-.54,.54]){
    const yaw=PI/2+offset;
    const p=Object.assign(launchCraft({x:269,z:100,y:-.42,a:PI,g:{kestrel:type}}),{speed:24,yaw});
    let strikes=0,angle=0,alert=false;
    for(let n=0;n<1130;n++){
      const u={...coast,gas:1};
      limits.start(p);limits.sea(p,u);
      if(s.boundary)alert=true;
      marineDrive(p,dt,u,[p],f=>{if(f>.3)strikes++});buoyancy(p,n*dt,.37,dt,true,{});
      assert(inBay(p.x,p.z));
      angle=abs(nearAngle(yaw,p.yaw));
      if(angle>1.46)break;
    }
    assert(alert&&angle>1.46);assert.equal(strikes,0);
  }
});
test('Jog and sprint have distinct cadence, acceleration, braking and direction changes',()=>{
  const p=foot(2,51,0);
  for(let i=0;i<50;i++)run(p,0,{...free,fast:false});
  assert(p.speed>3&&p.speed<3.3&&p.jog>.85&&p.run<.1);
  for(let i=0;i<81;i++)run(p,0);
  assert(p.speed>8.95&&p.speed<9.08&&p.run>.99);
  assert(p.speed*2/runnerStride(p.jog,p.run)<4.67);
  const z=p.z;
  for(let i=0;i<12;i++)run(p,PI);
  assert(p.z<z&&p.vz<0&&p.plant>.5);
  for(let i=0;i<83;i++)run(p,PI);
  assert(p.vz>5&&abs(nearAngle(p.yaw,PI))<.08);
  for(let i=0;i<39;i++)run(p,PI,{...free,gas:0});
  assert.equal(p.speed,0);
});
test('Planted shoes travel with the ground at full sprint and at a jog',()=>{
  for(const [pace,stride] of [[1.5,runnerStride(1,0)],[2,runnerStride(1,1)]]){
    const z=[];
    for(const t of [.032,.06,.088]){
      const g=new Geometry();g.captureRig=true;
      person(g,0,t*PI*2,pace,'walk',true);
      const toe=g.rig.points.toeL;
      assert(toe[1]>.028&&toe[1]<.088);
      z.push(toe[2]-stride*t);
    }
    assert(Math.max(...z)-Math.min(...z)<.013);
  }
});
