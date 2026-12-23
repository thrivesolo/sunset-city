'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {load,dt,step}=require('./simulation.cjs');
const {game,worldData,range2D,roomAt,patrolCanSee,identificationRange,visibleDoors}=load(
  'roomAt,patrolCanSee,identificationRange,visibleDoors');
const city=worldData();
function robbery(name,seed=987){
  const events=[];
  const sim=game(city,{},msg=>events.push(msg),undefined,seed),s=sim.state;
  sim.action('KeyF');step(sim,.72);
  const p=s.ped,shop=sim.market.shops.find(q=>q.title===name),{front,room,clerk}=shop;
  p.x=front.x+shop.sn*1.111;p.z=front.z+shop.cs*1.111;
  p.y=sim.physics.elevation(p.x,p.z);p.yaw=-shop.a;
  s.offset=p.yaw;s.hour=14;s.dayCycle=false;step(sim,.18);sim.camera(dt,16/9);
  assert(s.focus?.kind==='till'&&clerk===s.focus.target);
  step(sim,2.81,'KeyR');
  assert(!s.heat&&!s.pursuit.length);
  assert(s.interaction?.started&&shop.drawer>.8);
  step(sim,.58,'KeyR');step(sim,.153);
  const bag=s.drops[0];
  assert(bag?.counter&&bag.bag&&bag.y>=shop.till.y&&range2D(bag,shop.till)<1.31);
  assert(s.call?.witness===clerk);
  const note={...s.call.note};
  step(sim,.596,'KeyR');
  assert(!s.drops.length&&s.profile.cash===25+bag.amount&&!s.heat&&!s.pursuit.length);
  return {sim,s,p,shop,room,note,events};
}
test('A clerk reports an indoor robbery. A patrol arrives on the street and an officer enters to make an arrest',()=>{
  const {sim,s,room,events,shop}=robbery('Grove Deli');
  let car=false,foot=false,entered=false,confirmed=false,paid=false;
  for(let i=0;i<90*34;i++){
    sim.step(dt);
    car||=s.pursuit.length>0;
    if(s.seen)confirmed=true;
    for(const c of s.pursuit){
      assert(!roomAt(city,c.x,c.y,c.z));
      const w=c.walker;
      if(!w||w.exit<1)continue;
      foot=true;
      if(roomAt(city,w.x,w.y,w.z)===room){
        entered=true;assert(range2D(c,w)>12);
      }
    }
    if(s.pinned>1)paid=s.profile.cash>25;
    if(car&&!s.heat)break;
  }
  assert(car&&foot&&entered&&confirmed&&paid);
  assert(events.at(-1).startsWith('Caught'));
  assert.equal(s.profile.cash,25);assert(!s.heat&&!s.pursuit.length&&!s.report);
  assert(shop.until>s.elapsed);
});
for(const chase of [0,2])test('Lose patrol after leaving before the call finishes, '+(chase?'manual':'follow')+' camera',()=>{
  const {sim,s,p,note,events,room}=robbery('Grove Deli');
  s.chase=chase;
  let responded=false,investigated=false;
  // The only inputs after taking the bag are movement and sprint.
  for(let i=0;i<90*29;i++){
    const t=i*dt;
    sim.key.clear();
    if(t<10.9){
      // The follow camera has turned around by the time we step outside.
      sim.key.add(chase?(t<1.081?'KeyS':t<6.64?'KeyD':'KeyW'):(t<1.126?'KeyS':'KeyA'));
      sim.key.add('ShiftLeft');
    }
    sim.step(dt);
    if(s.report){
      assert.equal(s.report.source,'witness');
      assert(range2D(s.report,note)<.01&&!s.seen);
    }
    if(s.pursuit.length){
      responded=true;
      for(const c of s.pursuit){
        const w=c.walker;
        if(w&&roomAt(city,w.x,w.y,w.z)===room)investigated=true;
      }
    }
  }
  assert(responded&&investigated&&range2D(p,note)>45);
  assert(!s.heat&&!s.report&&!s.seen&&s.profile.cash>25);
  assert(events.includes('Pursuit evaded'));
});
test('Door panels respond to an approaching officer and leave their source geometry alone',()=>{
  const room=city.rooms.find(r=>r.shop),p=room.point(0,room.rear+1);
  const out=[],copy={...room.panels[0].panel};
  visibleDoors(out,[room],p,null,[{walker:{...room.door}}]);
  assert(range2D(out[0],copy)>room.opening);
  assert(range2D(room.panels[0].panel,copy)===0);
  const shut=[];visibleDoors(shut,[room],p,null);
  assert(range2D(shut[0],copy)===0);
});
test('A phone description needs closer recognition than a direct sighting, and shorter still at night',()=>{
  const sim=game(city,{},()=>{}),s=sim.state;
  s.roster.length=0;s.rain=0;s.hour=12;s.elapsed=10;
  const a={x:1.5,z:73,yaw:0,y:0},p={x:1.5,z:19,yaw:0,y:0};
  s.report={source:'witness',when:10};
  assert(!patrolCanSee(sim.physics,a,p,s));
  assert(identificationRange(s,{kind:'sport'})>identificationRange(s,p));
  s.report.source='patrol';assert(patrolCanSee(sim.physics,a,p,s));
  s.elapsed+=4;assert(!patrolCanSee(sim.physics,a,p,s));
  p.z=35;assert(patrolCanSee(sim.physics,a,p,s));
  s.hour=22;assert(!patrolCanSee(sim.physics,a,p,s));
});
