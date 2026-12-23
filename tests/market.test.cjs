'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {load,step,dt}=require('./simulation.cjs');
const {game,worldData,marketSites,range2D,roomAt,streetSight,headingTo,Geometry,person,labelList}=load(
  'marketSites,roomAt,streetSight,Geometry,person,labelList');
const city=worldData();
function visit(name='Grove Deli',street=false,seed){
  const events=[],sim=game(city,{},msg=>events.push(msg),undefined,seed),s=sim.state;
  if(!street){s.roster.splice(1);s.crowd.length=s.guests.length=0}
  sim.action('KeyF');step(sim,.712);
  const p=s.ped,shop=sim.market.shops.find(q=>q.title===name),{front,room,clerk}=shop;
  function go(where,angle){
    Object.assign(p,where,{yaw:angle,y:sim.physics.elevation(where.x,where.z),vx:0,vz:0,speed:0});
    s.offset=angle;step(sim,.162);
  }
  const till=(d=1.224)=>go({x:front.x+shop.sn*d,z:front.z+shop.cs*d},-shop.a);
  function shelf(q=shop.goods[0]){
    const loc={x:q.spot.x-q.side*shop.cs*.982,z:q.spot.z+q.side*shop.sn*.982};
    go(loc,headingTo(loc,q.spot));
  }
  return {sim,s,p,clerk,events,shop,room,go,till,shelf};
}
test('All four shops accept a street approach, a continuous walk through the doors and a return to daylight',()=>{
  for(const site of marketSites){
    const {sim,s,go,p,room,clerk}=visit(site.title);
    assert(room.shop===site&&roomAt(city,clerk.x,clerk.y,clerk.z)===room);
    go({x:site.pin[0],z:site.pin[1]},-room.a);
    assert(!s.inside&&sim.physics.clear(p.x,p.z,.32,p.y));
    step(sim,2.771,'KeyW');step(sim,.173);
    assert(s.inside===room,site.title);
    assert.equal(s.focus?.kind,'till',site.title);
    assert(s.focus.target===clerk);
    assert(sim.camera(1/60,1.778).indoor);
    assert(sim.physics.clear(p.x,p.z,.311,p.y));
    step(sim,4,'KeyS');
    assert(!s.inside&&range2D(p,room.door)>1.43,site.title);
  }
});
test('The four open-air store counters have clear service positions and a reachable bag on the pavement',()=>{
  for(const name of ['MOKA','SUNDAE','MAMBO','TIDELINE']){
    const {sim,s,p,till,clerk,shop}=visit(name,true);till(.849);
    assert(sim.physics.clear(p.x,p.z,.322,p.y));
    assert(sim.physics.clear(shop.bag.x,shop.bag.z,.317,p.y));
    assert.equal(s.focus?.kind,'till');
    assert(s.focus.target===clerk&&s.staff.includes(clerk)&&!s.guests.includes(clerk));
    assert(streetSight(sim.physics,s,p,clerk));
    sim.action('KeyF');assert(p.consume&&s.profile.cash<25);
    assert(!s.incident&&!s.heat);
  }
});
test('Every shelf bottle lines up, can be bought only once and remains gone on the next aisle visit',()=>{
  for(const site of marketSites){
    const {sim,s,p,shelf,shop}=visit(site.title);
    s.health=27;
    for(const item of shop.goods){
      shelf(item);assert(sim.physics.clear(p.x,p.z,.317,p.y));
      assert.equal(s.focus?.kind,'shelf');
      assert(s.focus.target===item&&range2D(item.spot,item.bottle)<.28);
      const {cash}=s.profile,{health}=s;
      sim.action('KeyF');sim.action('KeyF');
      assert.equal(s.profile.cash,cash-item.item.price);
      assert.equal(s.health,health+item.item.health);
      assert(p.consume&&item.until>s.elapsed);
      step(sim,1.64);assert(!s.focus&&!p.consume);
    }
    shelf();assert(!s.focus);
    assert.equal(s.profile.snacks,2);
    assert(!s.incident&&!s.heat&&!s.call);
  }
});
test('Insufficient cash, walking away and acting from the back of a shelf cannot complete a purchase',()=>{
  const {sim,s,p,go,shelf,shop}=visit();
  s.profile.cash=1;shelf();
  const {item}=s.focus,q=s.focus;
  assert(item.price>1);sim.action('KeyF');
  assert(!p.consume&&!s.incident&&!q.target.until);
  assert.equal(s.profile.cash,1);
  s.profile.cash=120;
  p.x+=5;
  assert(!sim.encounters.buy()&&!q.target.until);
  go(shop.room.point(q.target.side*5.354,shop.room.F-5.296),-shop.a-q.target.side*1.571);
  assert(!s.focus&&sim.physics.clear(p.x,p.z,.322,p.y));
  assert(!streetSight(sim.physics,s,p,q.spot));
});
test('An unseen theft can stay private. An observing clerk uses a real phone before dispatch',()=>{
  for(const watch of [false,true]){
    const {sim,s,p,shelf,shop,clerk}=visit();
    shelf();
    if(!watch){
      // Force the witness to face the back wall without rotating the shelf.
      clerk.homeYaw=Math.PI;clerk.yaw=Math.PI;
    }
    const product=s.focus.target;
    step(sim,.811,'KeyR');
    assert.equal(s.incident?.kind,'shoplift');
    assert(product.until>s.elapsed&&p.consume);
    assert.equal(s.profile.cash,25);
    assert(!s.heat);assert.equal(!!s.call,watch);
    step(sim,4.32);assert.equal(!!s.heat,watch);
    assert.equal(shop.until,0);
  }
});
test('A register opens with the clerk, a separate cash bag must be picked up and a closed till stays empty',()=>{
  const {sim,s,p,till,clerk,shop}=visit();
  till();step(sim,1.649,'KeyR');
  assert(clerk.threat===s.interaction&&shop.drawer>.79);
  assert(!s.call&&!s.heat&&s.drops.length===0);
  sim.camera(1/60,1.777);const frame=sim.scene(1);
  for(const o of frame)if(o.g.dynamic)assert(o.g.data.every(Number.isFinite));
  step(sim,1.59,'KeyR');assert(!s.interaction&&!clerk.threat);
  assert.equal(s.profile.stores,1);assert.equal(s.profile.cash,25);
  assert(s.drops.length===1&&s.drops[0].bag&&s.call?.witness===clerk);
  assert.equal(s.heat,0);
  const item=s.drops[0];assert(range2D(p,item)<1.92&&item.amount>=shop.range[0]&&item.amount<=shop.range[1]);
  step(sim,.684,'KeyR');assert.equal(s.profile.cash,25);
  step(sim,.16);assert.equal(s.focus?.kind,'take');step(sim,.51,'KeyR');
  assert.equal(s.profile.cash,25+item.amount);assert.equal(s.drops.length,0);
  step(sim,3.157);
  assert(s.heat===2&&s.report.source==='witness');
  assert(!shop.goods.some(q=>q.until)&&shop.until>s.elapsed);
  shop.upset=0;till();
  assert.equal(s.focus?.hold,0);
  step(sim,3.53,'KeyR');
  assert.equal(s.profile.stores,1);assert(!s.drops.length);
  assert.equal(sim.encounters.caught(),item.amount);
  assert.equal(s.profile.cash,25);
  assert(labelList.length<=512);
});
test('Breaking off a hold closes the drawer, pays nothing and does not erase the clerk’s memory',()=>{
  const {sim,s,till,clerk,shop}=visit();
  till();step(sim,1.89,'KeyR');assert(shop.drawer>.9);
  step(sim,.154);
  assert(!clerk.threat&&!s.interaction&&s.profile.stores===0&&s.profile.cash===25);
  assert(sim.witnesses.pending&&!s.heat);
  step(sim,1.078);assert(shop.drawer<.005&&s.call?.witness===clerk);
  step(sim,4.54);assert.equal(s.heat,2);
});
test('The same city can start clean sessions with independent shelves, staff and cash draws',()=>{
  const values=new Set();
  for(const seed of [43,125,375]){
    const {sim,s,shop,till,clerk}=visit('Berry Gelato',false,seed);
    assert(!clerk.calling&&!shop.until&&!shop.drawer&&s.profile.cash===25);
    till();step(sim,3.281,'KeyR');values.add(s.drops[0].amount);
    assert(!shop.room.stand.until);
  }
  assert(values.size>=2);
});
test('A sidewalk clerk on duty can independently report a car theft across the street',()=>{
  const {sim,s}=visit('MAMBO',true);
  const car=s.roster.find(c=>c.route&&!c.bar&&!c.passengerSeed&&c.kind==='sedan');
  s.roster.splice(1);s.crowd.length=s.guests.length=0;
  Object.assign(car,{x:2,z:41,y:-.031,yaw:0,speed:0});s.roster.push(car);
  Object.assign(sim.player(),{x:3.71,z:41,y:-.031});
  sim.action('KeyF');step(sim,dt);
  assert(s.vehicle===car&&!s.heat&&s.call?.witness.merchant==='MAMBO');
});
test('Aprons and overhead calls deform consistently when a clerk reaches for the register',()=>{
  for(const seed of [100,101,102,103,104,105,106,107]){
    const g=new Geometry();
    for(const action of ['idle','drawer','phone']){
      let n;
      for(const t of [0,1.63,3.1,5.11]){
        g.n=0;person(g,seed,t,0,action,true);
        n??=g.n;assert(g.data.every(Number.isFinite)&&n===g.n);
      }
    }
  }
});
