'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {load,step,dt}=require('./simulation.cjs');
const {game,worldData,range2D,driverHistory,changeCash,person,Geometry}=load('changeCash,person,Geometry');
const city=worldData();
function setup(nerve=.35,space=1.45){
  const events=[];
  const sim=game(city,{},msg=>events.push(msg)),s=sim.state;
  s.roster.splice(1);s.crowd.splice(1);s.guests.length=0;
  sim.action('KeyF');step(sim,.75);
  const p=sim.player(),w=s.crowd[0];
  Object.assign(p,{x:14.72,z:45,y:.08,yaw:0});
  Object.assign(w,{x:p.x,z:p.z-space,yaw:Math.PI,base:p.x,dir:1,wait:4,pace:1.38});
  const wallet=sim.encounters.details(w);
  wallet.nerve=nerve;
  step(sim,.11);
  return {sim,s,p,w,wallet,events};
}
function draw(sim){
  sim.camera(1/60,16/9,null,.61);
  const actors=sim.scene(.61).filter(o=>o.g.dynamic);
  assert(actors.length>0);for(const o of actors)assert(o.g.data.every(Number.isFinite));
}
test('Hands do not make contact at wind-up. A second buffered punch can knock someone down',()=>{
  const {sim,s,p,w}=setup();
  sim.action('KeyJ');step(sim,.134);
  assert(p.strike&&!w.reaction&&!s.incident);draw(sim);
  step(sim,.071);assert.equal(w.reaction.action,'stumble');assert.equal(s.profile.hits,1);
  assert(!s.heat);const first=p.strike.side;
  step(sim,.131);sim.action('KeyJ');step(sim,.236);
  assert.equal(p.strike.side,-first);draw(sim);
  step(sim,.34);assert(w.reaction?.doll&&s.profile.hits===2);
  const before={x:w.x,z:w.z};step(sim,.721);
  assert(range2D(before,w)>.05);draw(sim);
  assert(['take','loot'].includes(s.focus?.kind));
  const money=s.profile.cash;
  step(sim,.95,'KeyR');assert(s.profile.cash>money);assert.equal(s.profile.loots,1);draw(sim);
  const paid=s.profile.cash;
  step(sim,.914,'KeyR');assert.equal(s.profile.cash,paid);
  step(sim,6);assert(!w.reaction);assert(Number.isFinite(w.yaw));
});
test('A miss is harmless. Facing the wrong way, distance and a thin wall all prevent punching and robbery',()=>{
  for(const kind of ['behind','far','wall','moved']){
    const {sim,s,p,w}=setup(.23,kind==='far'?4:1.38);
    if(kind==='behind')w.z=p.z+1.38;
    if(kind==='wall')sim.physics.indexVolume({x:p.x,z:p.z-.74,w:3,d:.036,h:2.13});
    sim.action('KeyJ');
    if(kind==='moved'){step(sim,.087);w.x+=4;w.base=w.x}
    step(sim,.724);assert(!s.incident&&!w.reaction&&!s.profile.hits,kind);
    step(sim,1.85,'KeyR');assert.equal(s.profile.cash,25);assert(!s.heat&&!s.call);
  }
});
test('Releasing the hold or walking away pays nothing and releases the target',()=>{
  for(const move of [false,true]){
    const {sim,s,p,w}=setup();
    step(sim,.531,'KeyR');assert(w.threat&&s.interaction);draw(sim);
    if(move){p.z+=6;step(sim,.19,'KeyR')}else step(sim,.19);
    assert(!w.threat&&!s.interaction);assert.equal(s.profile.cash,25);
  }
});
test('Holding up a person pays their own wallet exactly once, then they can call',()=>{
  const {sim,s,p,w,wallet}=setup();
  step(sim,.122,'KeyR');step(sim,.12);
  assert(!s.incident&&!s.call&&!w.threat);
  step(sim,.97,'KeyR');assert(w.threat&&!s.heat&&!s.call);draw(sim);
  step(sim,1.06,'KeyR');
  assert.equal(s.profile.cash,25+wallet.cash);assert(wallet.drained);
  assert(s.call?.witness===w&&!s.heat);assert(!s.interaction);
  assert.equal(sim.encounters.focus(p,p.yaw),null);
  step(sim,2,'KeyR');assert.equal(s.profile.loots,1);draw(sim);
});
test('Some locals resist. Counterattacks have a wind-up, can be dodged and deal damage at contact only',()=>{
  for(const evade of [false,true]){
    const {sim,s,p,w}=setup(.93);
    step(sim,1.1,'KeyR');assert(w.defending&&!w.threat);
    assert.equal(s.profile.cash,25);assert.equal(s.health,100);
    for(let n=0;n<143&&!w.counter;n++)sim.step(dt);
    assert(w.counter);draw(sim);
    if(evade)step(sim,.57,'KeyS','ShiftLeft');else step(sim,.57);
    assert.equal(s.health===100,evade);assert(!p.consume);
  }
});
test('Item pickup is separate, leaves no duplicate, expires unattended and confiscation preserves earned cash',()=>{
  const {sim,s,p}=setup(.2,9);
  changeCash(s,74);
  sim.encounters.dropCash({x:p.x,z:p.z-1.27},163,true);
  step(sim,.55);assert.equal(s.focus.kind,'take');
  step(sim,.517,'KeyR');assert.equal(s.profile.cash,262);
  assert.equal(s.profile.taken,163);assert.equal(s.drops.length,0);
  assert.equal(sim.encounters.caught(),163);assert.equal(s.profile.cash,99);
  const left=sim.encounters.dropCash(p,50);
  s.elapsed=left.until+.037;sim.step(dt);assert.equal(s.drops.length,0);
});
test('Action poses keep stable geometry, connected arms and the wrist in front at impact',()=>{
  for(const action of ['punch','guard','hands','drawer','demand','pickup','refresh','reach']){
    for(const seed of [0,5]){
      const g=new Geometry();let size;g.captureRig=true;
      for(const t of [0,.1,.39,.59,.82,1]){
        g.n=0;person(g,seed,t*Math.PI*2,1,action,true);
        size??=g.n;assert.equal(g.n,size);assert(g.data.every(Number.isFinite));
        const r=g.rig.points;
        for(const hand of ['L','R']){
          const a=r['elbow'+hand],b=r['wrist'+hand];
          assert(Math.hypot(...a.map((x,j)=>x-b[j]))<.329);
        }
        if(t===.39&&action==='punch')assert(r.wristR[2]<-.769);
      }
    }
  }
});
test('The local wallet ignores unknown or unsafe amounts in an imported log',()=>{
  assert.equal(driverHistory({cash:-50}).cash,25);
  assert.equal(driverHistory({cash:1e15}).cash,25);
  assert.equal(driverHistory({cash:132.8}).cash,132);
  assert.equal(driverHistory({cash:0}).cash,0);
  assert.equal(driverHistory({owner:'never'}).owner,undefined);
});
