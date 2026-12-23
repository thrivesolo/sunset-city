'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {dt,load,step}=require('./simulation.cjs');
const {game,worldData,range2D,person,Geometry,headingTo,nearAngle,ground}=load('person,Geometry');
const city=worldData();
function setup(nerve=.94,dist=1.45,sound={}){
  const events=[],sim=game(city,sound,msg=>events.push(msg)),s=sim.state;
  s.roster.splice(1);s.crowd.splice(1);s.guests.length=0;
  sim.action('KeyF');step(sim,.73);
  const p=sim.player(),w=s.crowd[0];
  Object.assign(p,{x:14.72,z:45,y:.08,yaw:0});
  Object.assign(w,{x:p.x,z:p.z-dist,yaw:Math.PI,base:p.x,dir:1,wait:4,pace:1.38,seed:7});
  const stats=sim.encounters.details(w);stats.nerve=nerve;step(sim,.11);
  return {sim,s,p,w,stats,events};
}
function wait(sim,check,seconds=2){
  let ticks=0;
  while(!check()&&ticks<seconds*90){sim.step(dt);ticks++}
  assert(!!check(),'condition not reached within '+seconds+' seconds');
}
function taunt(sim,times){
  for(let i=0;i<times;i++){sim.action('KeyU');step(sim,.81)}
}
function draw(sim){
  sim.snapshot();sim.step(dt);
  const cam=sim.camera(1/60,16/9,null,.7),models=sim.scene(.7).filter(o=>o.g.dynamic);
  assert(models.length>0);
  for(const o of models)assert(o.g.data.every(Number.isFinite));
  return cam;
}
test('Temper belongs to a person. Some walk away, some warn twice and some square up sooner',()=>{
  for(const nerve of [.11,.43,.94]){
    const {sim,p,s,w}=setup(nerve);
    taunt(sim,1);
    assert(w.defending?.phase==='warning'&&s.warning===w&&s.remark?.kind==='warn'&&!s.rival);
    const first=s.remark.text;
    taunt(sim,1);
    assert(first!==s.remark.text&&!s.heat&&!s.call&&!s.incident);
    if(nerve<.18){
      assert(w.flee>0&&!w.defending&&!p.stance&&!s.rival);
    }else{
      if(nerve<.63){
        assert(w.defending.phase==='warning'&&!s.rival);
        taunt(sim,1);
      }
      assert(s.rival===w&&w.defending.phase==='fight'&&p.stance&&!w.counter);
      assert.equal(s.profile.hits,0);
    }
  }
});
test('A warning can end in an apology, no money or police action, and a clean slate',()=>{
  const {sim,p,s,w,stats}=setup();
  taunt(sim,1);sim.action('KeyH');step(sim,.33);
  assert(p.gesture?.action==='peace'&&s.remark?.kind==='truce'&&!sim.neighbors.chat);
  assert.equal(stats.temper,0);draw(sim);step(sim,1.31);
  assert(!w.defending&&!w.flee&&!s.rival&&!s.call&&!s.incident&&s.health===100&&s.profile.cash===25);
  Object.assign(w,{x:p.x,z:p.z-1.53,wait:4,yaw:Math.PI,base:p.x});
  taunt(sim,1);assert(w.defending.phase==='warning');
  step(sim,8.2);Object.assign(w,{x:p.x,z:p.z-1.53,wait:4,yaw:Math.PI,base:p.x});
  taunt(sim,1);assert(w.defending.phase==='warning'&&stats.temper===1);
});
test('Multiple taps in one gesture and continuous contact do not count as repeated assaults',()=>{
  const {sim,s,w,stats}=setup();
  for(let j=0;j<37;j++){sim.action('KeyU');sim.step(dt)}
  assert(stats.temper===1&&w.defending.phase==='warning'&&!s.incident);
  sim.action('KeyH');step(sim,1.52);
  for(let j=0;j<140;j++){sim.encounters.bump(w,3.15);sim.step(dt)}
  assert(w.defending.phase==='warning'&&stats.temper<1&&!s.incident&&!s.rival);
  step(sim,.76);sim.encounters.bump(w,3.15);
  step(sim,.78);sim.encounters.bump(w,3.15);step(sim,.05);
  assert(s.rival===w&&w.defending.phase==='fight'&&!s.heat&&!s.incident);
});
test('The first real shoulder collision draws a warning without recording a crime',()=>{
  const {sim,s,w}=setup(.9,1.71);
  wait(sim,()=>{sim.key.add('KeyW');return !!w.defending},1.1);
  sim.key.clear();step(sim,.14);
  assert(w.defending.phase==='warning'&&!s.incident&&!s.rival);
});
test('A prepared local covers the second blow and counters. A crowd cannot pile on',()=>{
  const {sim,p,s,w}=setup();
  sim.action('KeyJ');step(sim,.29);sim.action('KeyJ');step(sim,.48);
  assert(w.defending?.brace>0&&!w.reaction&&s.exchange?.text==='Guarded'&&s.profile.hits===1);
  draw(sim);wait(sim,()=>w.counter);
  const first=w.counter.side;
  assert.equal(s.health,100);assert(!w.counter.hit);
  step(sim,.135);assert(!p.reaction&&s.health===100);
  wait(sim,()=>s.health<100);
  assert(w.counter.hit&&p.reaction);
  wait(sim,()=>w.counter?.hook,2.4);assert.equal(w.counter.side,-first);
  draw(sim);step(sim,6.27);assert(!w.defending&&!s.rival&&!s.guarding);
});
test('Long guard, a last-moment parry and a free retreat have different consequences',()=>{
  for(const method of ['cover','parry','dodge','retreat']){
    const sounds=[],{sim,s,p,w}=setup(.87,1.45,{guard:(x,timed)=>sounds.push(timed)});
    taunt(sim,2);
    if(method==='cover')sim.key.add('Space');
    wait(sim,()=>w.counter);
    if(method==='parry'){
      step(sim,w.counter.contact-.123);sim.key.add('Space');
    }
    if(method==='dodge')sim.key.add('KeyS');
    if(method==='retreat'){sim.key.add('KeyS');sim.key.add('ShiftLeft')}
    const health=s.health;
    wait(sim,()=>w.counter?.hit,.5);
    assert(!p.airborne&&!p.reaction&&s.health===health-(method==='cover'?2:0),method);
    if(method==='parry'){
      assert.deepEqual(sounds,[true]);assert(s.exchange.text.startsWith('Parry'));
      sim.key.clear();sim.action('KeyJ');step(sim,.342);assert(w.reaction?.doll);
      draw(sim);
    }else if(method==='cover'){
      assert.deepEqual(sounds,[false]);assert(s.guarding);
    }else if(method==='retreat'){
      step(sim,1.34);assert(!s.rival&&!p.stance&&!w.defending&&range2D(w,p)>5.8);
      assert(Math.abs(nearAngle(sim.camera(dt,16/9).yaw,p.yaw))<.087);
    }else assert(range2D(w,p)>1.34&&!sounds.length);
  }
});
test('A wall stops insults, punches and pursuit. Switching back to normal movement restores jumping',()=>{
  const {sim,p,s,w,stats}=setup();
  const remove=sim.physics.indexVolume({x:p.x,z:p.z-.631,w:2,h:3.7,d:.023},true);
  taunt(sim,2);
  assert(!w.defending&&!s.remark&&!stats.temper);
  remove();taunt(sim,2);wait(sim,()=>w.counter);
  const clear=sim.physics.indexVolume({x:p.x,z:p.z-.61,w:1.8,h:3.7,d:.028},true);
  step(sim,.72,'Space');assert(!p.airborne&&!s.rival&&!w.defending&&s.health===100);
  clear();step(sim,.1);step(sim,.138,'Space');assert(p.airborne);
});
test('Confrontation camera sees both hands, yields to a manual look, and gives control back on reset',()=>{
  const {sim,s,w,p}=setup(.89);
  taunt(sim,2);
  const cam=draw(sim);
  const angle=nearAngle(cam.yaw,headingTo(p,w));
  assert(angle>.49&&angle<.64&&!cam.hideSubject);
  s.dragging=true;s.offset+=.81;s.looking=.65;
  const yaw=sim.camera(dt,16/9).yaw;step(sim,.17);
  assert(Math.abs(nearAngle(yaw,sim.camera(dt,16/9).yaw))<.011);
  sim.action('KeyT');assert(!w.defending&&!w.counter&&!s.remark&&!s.rival&&!s.guarding);
});
test('A beach visitor stands, objects and stays the same person when challenged',()=>{
  const sim=game(city,{},()=>{}),s=sim.state;
  s.roster.splice(1);s.crowd.length=0;
  sim.action('KeyF');step(sim,.82);
  const p=sim.player(),w=s.guests.find(q=>q.x>25&&q.x<44&&q.pose==='rest');
  assert(w);
  s.guests.length=0;s.guests.push(w);
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12;
    const x=w.x-1.75*Math.sin(a),z=w.z+1.75*Math.cos(a);
    if(!sim.physics.clear(x,z,.327,ground(x,z)))continue;
    Object.assign(p,{x,z,y:ground(x,z),yaw:a});s.offset=a;
    if(sim.encounters.focus(p,a)?.target===w)break;
  }
  sim.encounters.details(w).nerve=.89;
  taunt(sim,1);
  assert(s.crowd.includes(w)&&!s.guests.includes(w)&&w.rising===1&&w.defending?.phase==='warning');
  taunt(sim,1);
  assert(w.defending.phase==='fight'&&s.rival===w);
  assert.equal(s.crowd.filter(q=>q===w).length,1);draw(sim);
});
test('Footwork, both hands, a raised cover and conversational gestures retain connected joints',()=>{
  for(const name of ['warn','taunt','peace','salute','truce','cross','hook','shuffle','absorb','guard','cover']){
    for(const seed of [0,7,14]){
      const g=new Geometry();g.captureRig=true;
      let count;
      for(const t of [0,.084,.261,.392,.597,.786,.936,1]){
        g.n=0;person(g,seed,t*Math.PI*2,name==='shuffle'?2:1,name,true);
        count??=g.n;assert.equal(g.n,count);
        assert(g.data.every(Number.isFinite));
        const r=g.rig.points,d=(p,q)=>Math.hypot(...p.map((v,i)=>v-q[i]));
        for(const k of ['L','R']){
          assert(d(r['elbow'+k],r['wrist'+k])<.325,name+' forearm');
          assert(d(r['elbow'+k],r['shoulder'+k])<.376,name+' shoulder');
        }
        if(name==='cover')assert(r.wristL[1]>1.37&&r.wristR[1]>1.37);
        if((name==='cross'||name==='hook')&&t===.392)assert(r.wristR[2]<-.693);
      }
    }
  }
});
test('Both lateral directions can slip a committed straight. A late sidestep takes the hit',()=>{
  for(const k of ['KeyA','KeyD','late']){
    const {sim,s,p,w}=setup(.918);
    taunt(sim,2);wait(sim,()=>w.counter);
    const a=w.counter;assert(!a.hook);
    if(k==='late')step(sim,a.contact-.063);
    sim.key.add(k==='late'?'KeyA':k);wait(sim,()=>a.hit,.51);sim.key.clear();
    if(k==='late')assert(s.health<100&&p.reaction);
    else assert(s.health===100&&!p.reaction&&s.exchange.text==='Missed',k);
  }
});
test('A nearby crowd can watch, film or flinch without calling dispatch. A wall or danger ends the reaction',()=>{
  const {sim,s,p,w}=setup();
  const group=[1.6,2.6,3.2,4.1,4.7,5.3].map((dx,i)=>({
    seed:12+i,x:w.x+dx,y:.08,z:w.z-.04*i,yaw:-Math.PI/2,motion:0
  }));
  s.crowd.push(...group);
  const seen=new Set();
  for(let t=0;t<8;t++){
    sim.onlookers.react(w,true);
    for(let j=0;j<57;j++)sim.onlookers.step(dt);
    const active=group.filter(v=>v.watching);
    assert(active.length>0&&active.length<=4);
    for(const v of active)seen.add(v.watching.type);
    sim.onlookers.clear();
  }
  assert(seen.has('film')&&seen.has('flinch')&&!s.incident&&!s.call&&!s.heat);
  sim.onlookers.react(w,true);
  const remove=sim.physics.indexVolume({x:w.x+.83,z:w.z,h:3.3,w:.02,d:3.1},true);
  sim.onlookers.step(dt);assert(group.every(v=>!v.watching));
  sim.onlookers.react(w,true);assert(group.every(v=>!v.watching));
  remove();sim.onlookers.react(w,true);
  const viewer=group.find(v=>v.watching);assert(viewer);
  viewer.calling={};sim.onlookers.step(dt);assert(!viewer.watching);
  assert(!s.call&&!s.heat&&s.ped===p);
});
test('Meeting again after a verbal confrontation gives a chance to make peace, without changing a route',()=>{
  const {sim,p,s,w,stats}=setup(.92);
  taunt(sim,2);
  step(sim,1.82,'ShiftLeft','KeyS');
  assert(!s.rival&&!w.defending&&stats.rowUntil>s.elapsed);
  const regroup=()=>{
    Object.assign(p,{x:14.72,z:45,y:.08,yaw:0,speed:0,pace:0,vx:0,vz:0});
    Object.assign(w,{x:p.x,z:p.z-1.48,base:p.x,dir:1,wait:4,flee:0,startle:0,yaw:Math.PI});
    // Keep the player's actual third-person view for the new encounter.
    s.offset-=sim.camera(dt,16/9).yaw;step(sim,.22);
  };
  step(sim,5.13);regroup();
  const destination=s.waypoint;
  sim.action('KeyH');step(sim,.09);
  assert(s.remark?.kind==='familiar'&&s.warning===w&&!s.rival&&!sim.neighbors.chat);
  assert(!s.incident&&s.waypoint===destination);
  sim.action('KeyH');step(sim,1.61);
  assert(!w.defending&&!stats.rowUntil&&stats.temper===0);
  regroup();sim.action('KeyH');step(sim,.08);
  assert(sim.neighbors.chat?.actor===w&&!s.rival&&!s.warning);
});
test('A robbed local declines a request for directions, with no extra report or shared grudge',()=>{
  const {sim,s,w,p,stats}=setup(.22);
  step(sim,1.84,'KeyR');
  assert(stats.drained&&stats.lostWallet&&stats.hurtUntil>s.elapsed);
  const first=s.incident;
  sim.witnesses.clear();s.heat=0;
  const approach=()=>{
    Object.assign(w,{x:p.x,z:p.z-1.54,base:p.x,dir:1,wait:4,flee:0,startle:0,yaw:Math.PI,dodge:0});
    step(sim,.19);sim.action('KeyH');step(sim,.07);
  };
  approach();
  assert(s.remark?.kind==='robbed'&&!sim.neighbors.chat&&w.flee>0&&s.incident===first);
  const twin={...w,flee:0};
  assert.equal(sim.encounters.recognize(p,twin),false);
  // Expiry follows simulation time and is independent of the saved profile.
  s.elapsed=stats.hurtUntil+.1;
  step(sim,2.22);approach();
  assert(sim.neighbors.chat?.actor===w&&!s.call&&!s.rival);
});
test('An apology over the shoulder never turns the camera or the runner back toward a collision',()=>{
  const {sim,p,s,w,stats}=setup(.9,1.71);
  sim.key.add('KeyW');wait(sim,()=>w.defending?.kind==='nudge',1.28);
  Object.assign(w,{x:p.x-.45,z:p.z+3.99,base:p.x-.45,wait:2});
  step(sim,.12);assert(s.warning===w);
  const yaw=sim.camera(dt,16/9).yaw,before=p.z;
  sim.action('KeyH');step(sim,.23);
  assert(p.salute&&p.salute.side===-1&&!p.gesture&&!s.rival&&!s.warning);
  assert(s.remark?.kind==='truce'&&!stats.temper);
  const cam=draw(sim);assert(Math.abs(nearAngle(yaw,cam.yaw))<.01);
  assert(p.z<before-.48&&Math.abs(nearAngle(p.yaw,yaw))<.03);
  step(sim,.76);assert(!p.salute&&!s.incident);
});
