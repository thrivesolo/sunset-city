// Exercise real movement, contact and rendering with no browser or saved game.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(__dirname+'/dist/'+file,'utf8');
const files=[...read('index.html').matchAll(/<script src="(.*?)"/g)].map(m=>m[1]);
assert.equal(files.pop(),'ui.js');
const {worldData,game,ground,bodyContact,updateReaction,strikeWalker,range2D,
  Geometry,person}=Function(files.map(read).join('\n;\n')+
  '\nreturn {worldData,game,ground,bodyContact,updateReaction,strikeWalker,range2D,Geometry,person}')();
const city=worldData(),dt=1/90;
function spawn(foot=false){
  const sim=game(city,{},()=>{}),s=sim.state,c=sim.player();
  s.roster.splice(1);
  const run=(ticks,...keys)=>{
    for(const k of keys)sim.key.add(k);
    for(let i=0;i<ticks;i++)sim.step(dt);
    sim.key.clear();
  };
  if(foot){sim.action('KeyF');run(60)}
  return {sim,run,s,c,p:sim.player()};
}
function rendered(sim){
  const cam=sim.camera(dt,16/9,null,.5);
  assert(cam.pos.every(Number.isFinite)&&Number.isFinite(cam.pitch));
  const meshes=sim.scene(.5).filter(o=>o.g.dynamic);
  for(const o of meshes)assert(o.g.data.every(Number.isFinite));
}
{
  const {sim,run,p}=spawn(true);
  run(48,'KeyW','ShiftLeft');assert(p.speed>6&&p.run>.8);
  run(1,'KeyS');assert(p.vz<0,'Direction cannot reverse in one tick');
  run(40);assert.equal(p.speed,0);
  sim.action('KeyX');run(36,'KeyW');
  assert(p.low>.9&&p.speed<1.5);rendered(sim);
  run(4,'KeyW','ShiftLeft');assert(!p.crouch);
  run(40);
  const jump=(held)=>{
    let height=0;
    for(let i=0;i<90;i++){
      run(1,...(i<held?['Space']:[]));
      height=Math.max(height,p.y-ground(p.x,p.z));
      if(i%15===0)rendered(sim);
    }
    assert(!p.airborne&&p.vy===0);
    run(35);return height;
  };
  assert(jump(45)>jump(4)+.18,'Release Space to shorten jump');
  sim.action('KeyT');assert(p.gait===0&&p.look===0&&p.vy===0);
}
{
  const {sim,run,c,p}=spawn(true);
  Object.assign(p,{x:c.x,z:c.z-3.56,yaw:Math.PI});
  run(42,'KeyS','Space');
  run(35,'KeyS');
  assert(p.perch===c,'A well-timed jump should clear the bonnet');
  assert(p.y>c.y+.65);
  run(65,'KeyS');assert(p.y>c.y+1.15,'Walk onto the roof');
  run(125,'KeyA');assert(!p.perch&&!p.airborne);rendered(sim);
}
{
  const {sim,s,run,c}=spawn(true);
  const pin=sim.parkedTarget();
  Object.assign(c,{speed:12,spinRate:.48,recovering:true});
  run(140);
  assert.equal(sim.parkedTarget(),pin);
  assert(range2D(c,s.ped)>4&&range2D(c,pin)<3.4&&!bodyContact(pin,c,.371),
    'A moving parked car must keep a reachable GPS pin beside it');
}
{
  const {sim,s,c,run}=spawn();
  const w=s.crowd[0],pace=w.pace;
  Object.assign(c,{x:5,z:51,speed:26});
  Object.assign(w,{x:5,z:48.41});
  run(3);assert(w.reaction?.car===c);
  const before={x:w.x,z:w.z};
  sim.action('KeyT');run(1);
  assert(range2D(w,before)<.5,'Reset must not teleport a pedestrian');
  run(440);assert(!w.reaction&&w.pace===pace&&w.moving,'Resume walking after recovery');
}
{
  const {sim,s,c,run}=spawn();
  const w=s.crowd[0];
  Object.assign(c,{x:0,z:61.64,speed:20});Object.assign(w,{x:.15,z:56});
  run(34);assert.equal(w.reaction?.action,'impact');
  assert(w.reaction.car===c&&w.reaction.progress>.16&&w.y-c.y<.85);
  assert(!s.heat&&s.incident?.kind==='hit','A strike by itself is not a dispatch');rendered(sim);
  run(55);assert(!w.reaction.car&&w.y<.1,'Return to ground beyond the car');
  run(230);assert(!w.reaction);
}
{
  const {sim,s,c,run}=spawn(),w=s.crowd[0];
  Object.assign(w,{x:c.x+1.5,z:c.z-6});
  sim.action('KeyH');run(1);assert(w.dodge>0&&w.flee>0);
}
{
  const {sim,s,p,c,run}=spawn(true);
  Object.assign(p,{x:c.x,z:c.z-2.52,y:c.y+1});
  c.speed=17;
  const hit=bodyContact(p,c);
  strikeWalker(p,c,hit);const y=p.y;
  updateReaction(p,dt,sim.physics);
  assert(Math.abs(p.y-y)<.08,'Jumping character must not snap to ground');
  sim.action('KeyF');assert(s.ped===p);
  sim.action('KeyT');assert(!p.reaction);
  Object.assign(p,{x:c.x,z:c.z-2.52,y:c.y});
  c.speed=3.6;
  strikeWalker(p,c,bodyContact(p,c));assert.equal(p.reaction.action,'stumble');
  run(72);assert(!p.reaction);
}
for(const seed of [0,1,2,7]){
  const g=new Geometry();
  let size;
  for(const kind of ['idle','walk','jump','land','seat','crouch','impact','stumble','dodge','stand','unfold','swim']){
    // Swimmers stow packs, hats and headsets. Verify every stroke
    // frame blends with the next, separately from the clothed gait.
    if(kind==='swim'&&seed)size=undefined;
    for(let i=0;i<=12;i++){
      g.n=0;
      person(g,seed,i*Math.PI/6,kind==='seat'?-1:kind==='walk'?2:1,kind,true);
      size??=g.n;
      assert(g.data.every(Number.isFinite)&&g.n===size,'Blendable pose '+kind);
      if(kind==='impact'&&i===4){
        let high=0;
        for(let j=1;j<g.n;j+=9)high=Math.max(high,g.raw[j]);
        assert(high<1,'The body is down before get-up');
      }
    }
  }
}
console.log('Gait, crouch, jumps, standing on cars, dodges, impacts, recovery, pose interpolation and reset passed');
