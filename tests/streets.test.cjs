'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {load,car,tick}=require('./simulation.cjs');
const {worldData,createCollisionWorld,ground,signalState,walkWindow,signalDisplay,clearanceTime}=load('walkWindow,signalDisplay,clearanceTime');
const city=worldData(),collision=createCollisionWorld(city);

test('pedestrians and the LED display use exactly the same clearance interval',()=>{
  for(const signal of [{axis:'x',x:-192,z:96},{axis:'z',x:0,z:0}]){
    const observed=new Set();
    for(let i=0;i<2400;i++){
      const t=i*.01,reading=signalDisplay(signal,t),phase=signalState(signal,t);
      const count=Math.round((reading-phase)*100);
      assert.equal(Math.floor(reading),phase);
      assert.equal(count===10,walkWindow(signal,t)>clearanceTime);
      assert.equal(count===0,phase!==2);
      if(count>0&&count<10)assert.ok(Math.abs(count-walkWindow(signal,t))<=1.00001);
      if(count===10)assert.equal(signalState(signal,t+5.1),2);
      observed.add(count);
    }
    assert.deepEqual([...observed].sort((a,b)=>a-b),[0,1,2,3,4,5,10]);
  }
});

test('four tactile ramp pairs per block and a gradual ride up from the zebra',()=>{
  let blocks=0;
  for(const o of city.objects){
    const a=o.g.raw;
    let warning=0;
    for(let i=0;i<o.g.n;i+=9)if(a[i+6]===-38)warning++;
    if(!warning)continue;
    assert.equal(warning,8*2*6);
    blocks++;
    for(const dx of [-1,1])for(const dz of [-1,1]){
      const x=o.x+dx*36.93;
      let last=ground(x,o.z+dz*39.5);
      for(let i=0;i<46;i++){
        const z=o.z+dz*(39-i*.1),y=ground(x,z);
        assert.ok(y>=last-1e-6&&y<=last+.018);
        last=y;
      }
      assert.ok(Math.abs(last-.15)<.001);
    }
  }
  assert.equal(blocks,44);
});

test('all rotated cover, drain and trench heights are queried in world coordinates',()=>{
  const pieces=new Set();
  for(const o of city.objects)if(o.g.contactStrips){
    const cs=Math.cos(o.a),sn=Math.sin(o.a);
    assert.ok(o.g.proxy.n<o.g.n&&o.far>375);
    for(const q of o.g.contactStrips){
      const x=o.x+q.x*cs+q.z*sn,z=o.z+q.z*cs-q.x*sn;
      assert.ok(collision.tyreRise(x,z)>=q.h-.0001);
      pieces.add(q.kind);
    }
  }
  assert.equal(collision.tyreRise(1.6,55),0);
  assert.deepEqual([...pieces].sort(),['cover','drain','patch']);
});

test('the same metal cover gives two separate axle impulses on the coupe and bike',()=>{
  for(const kind of ['sport','bike']){
    const c=car(kind,{x:-3.62+(kind==='sport'?.8:0),z:59,speed:12});
    const events=[];
    for(let i=0;i<70;i++)tick(c,{},{
      collision,contact(force,side,metal){events.push({force,side,metal,z:c.z})}
    });
    assert.equal(events.length,2);
    assert.ok(events.every(e=>e.metal&&e.force>0&&e.side===(kind==='sport'?-1:0)));
    assert.ok(events[0].z-events[1].z>(kind==='sport'?2.5:1.2));
    assert.ok(!c.airborne&&!c.damage);
  }
});
