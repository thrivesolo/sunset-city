'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {load,step,dt}=require('./simulation.cjs');
const {game,worldData,range2D,outings,boxingClub,boxGap}=load('outings,boxingClub,boxGap');
const city=worldData();
function ring(seed=987){
  const sim=game(city,{},()=>{},undefined,seed),{state:s,boxing:{coach:w,bag}}=sim;
  sim.guide.go(outings.find(q=>q.id==='boxing'));step(sim,.73);
  const p=sim.player();assert(s.coachNear&&p===s.ped);
  return {sim,s,p,w,bag};
}
test('Agreed practice uses the street parry and counter timing without affecting health, witnesses or the record',()=>{
  const {sim,s,p,w}=ring();
  sim.action('KeyH');step(sim,1.94);
  assert(s.sparring?.coach===w&&s.rival===w&&w.counter&&!w.counter.hit);
  step(sim,.319,'Space');assert(s.sparring.parries===1&&s.guarding&&!p.airborne);
  step(sim,.148);sim.action('KeyJ');step(sim,.277);
  assert(s.sparring.touches===1&&s.exchange.text==='Clean counter');
  for(let j=0;j<390;j++){
    sim.snapshot();sim.step(dt);
    if(j%5===0){
      const c=sim.camera(5*dt,16/9,null,1);
      assert(c.pos.every(Number.isFinite)&&!c.hideSubject);
      assert(sim.physics.clear(c.pos[0],c.pos[2],.081,c.pos[1],true));
    }
  }
  assert(w.defending.attacks>=2&&!w.reaction&&!p.reaction&&!s.incident&&!s.call&&!s.heat);
  assert(s.profile.hits===0&&s.health===100);
  sim.action('KeyH');step(sim,.13);
  assert(!s.sparring&&!p.stance&&!w.counter&&!s.rival&&s.remark.text.includes('1 parry and 1 touch'));
});
test('Quitting or an interruption cancels even a buffered second punch',()=>{
  for(const reason of ['hands','dispatch','wall','walk','sprint']){
    const {sim,s,p,w}=ring();
    sim.action('KeyH');step(sim,.84);
    if(reason!=='sprint'){
      sim.action('KeyJ');step(sim,.14);sim.action('KeyJ');
      assert(p.strike?.lesson);
    }
    if(reason==='dispatch')s.heat=1;
    if(reason==='hands')sim.action('KeyH');
    if(reason==='walk')p.z+=4.1;
    if(reason==='wall')sim.physics.indexVolume({x:p.x,z:p.z-.61,w:1.7,h:3.6,d:.033},true);
    if(reason==='sprint')step(sim,.98,'KeyS','ShiftLeft');
    step(sim,1.17);
    assert(!p.strike&&!p.stance&&!s.rival&&!w.counter&&!s.sparring&&!s.guarding,reason);
    assert(!s.profile.hits&&!w.reaction&&!s.incident&&s.health===100,reason);
  }
});
test('A non-practice hit is still an assault even on the exercise mat',()=>{
  const {sim,p,s,w}=ring();
  p.x=w.x;p.z=w.z+1.16;step(sim,.12);
  sim.action('KeyJ');step(sim,.34);
  assert(p.strike?.target===w&&w.reaction&&s.profile.hits===1&&s.incident?.kind==='assault');
  assert(s.rival===w&&!s.sparring&&w.defending&&!w.defending.friendly);
});
test('Both training partners can physically move the same bag. It yields on the return swing',()=>{
  const {sim,s,p,bag,w}=ring();
  step(sim,.73,'KeyW');step(sim,.34);assert(s.bagNear);
  sim.action('KeyJ');step(sim,.16);assert(p.strike.target===bag&&bag.z===boxingClub.z);
  let travel=0;
  for(let j=0;j<265;j++){
    if(j===25)sim.key.add('KeyW');
    if(j===71)sim.key.clear();
    sim.step(dt);travel=Math.max(travel,range2D(bag,boxingClub));
    assert(boxGap(bag,p.x,p.z)>=.322*.322,'bag entered player');
    assert(!sim.physics.clear(bag.x,bag.z,.03,bag.y));
    assert(range2D(p,w)>.69);
  }
  assert(travel>.261&&!s.incident&&!s.profile.hits&&!s.heat&&!s.rival);
  p.z=boxingClub.z+8;let count=0;
  for(let j=0;j<5*90;j++){sim.step(dt);if(w.training?.hit&&range2D(bag,boxingClub)>.114)count++}
  assert(count>4&&w.training&&!s.incident);
  const fresh=ring();
  assert(fresh.bag!==bag&&range2D(fresh.bag,boxingClub)===0);
});
test('After dodging a hazard the coach can return to the bag from all twelve directions',()=>{
  const {sim,p,w,bag}=ring();p.z+=4;
  for(let i=0;i<12;i++){
    const angle=i*Math.PI/6;
    w.x=boxingClub.x+1.4*Math.sin(angle);w.z=boxingClub.z+1.4*Math.cos(angle);
    for(let n=0;n<450;n++){
      sim.boxing.step(p,dt);assert(range2D(w,bag)>.51);
    }
    assert(w.training&&Math.abs(w.x-boxingClub.x)<.1&&w.z>boxingClub.z+.85,'direction '+i);
  }
});
test('Leaving a fight restores the trailing camera. A forward step stays straight and a sprint away goes backward',()=>{
  for(const move of ['idle','forward','retreat','manual']){
    const {sim,s,p}=ring();
    sim.action('KeyH');step(sim,1.28);
    const yaw=p.yaw,x=p.x,z=p.z;
    const difference=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
    if(move!=='retreat')sim.action('KeyH');
    if(move==='manual'){s.dragging=true;s.offset+=.74}
    const before=sim.camera(dt,16/9).yaw;
    if(move==='retreat')step(sim,1.39,'ShiftLeft','KeyS');
    else if(move==='forward'){step(sim,.131);step(sim,.26,'KeyW');step(sim,.89)}
    else step(sim,.99);
    const view=sim.camera(dt,16/9);
    assert(!s.sparring);
    if(move==='manual'){assert(difference(view.yaw,before)<.01);continue}
    assert(difference(p.yaw,view.yaw)<.04,move);
    if(move!=='idle'){
      const angle=Math.atan2(p.x-x,z-p.z);
      assert(difference(angle,move==='forward'?yaw:yaw+Math.PI)<.083,move);
    }
  }
});
