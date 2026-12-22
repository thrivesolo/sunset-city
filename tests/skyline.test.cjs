'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {load}=require('./simulation.cjs');
const {worldData,createCollisionWorld,marinaSite,airspace,range2D,towerProfiles,
  lightBasis,viewPlanes,clipped,labelList,lookouts}=load(
  'marinaSite,airspace,towerProfiles,lightBasis,viewPlanes,clipped,labelList,lookouts');
const city=worldData();
const towers=city.objects.filter(o=>o.g.front?.style==='tower');

test('All tower designs are present, floor coordinates match and adjacent buildings differ',()=>{
  const types=new Set(towers.map(o=>o.g.front.form));
  assert.deepEqual(types,new Set(towerProfiles.concat(['spinnaker'])));
  for(const o of towers){
    const {g}=o;
    assert(g.data.every(Number.isFinite));
    for(const other of towers){
      if(other===o||other.g.front.form!==g.front.form)continue;
      assert(range2D(o,other)>98.5,'Duplicate '+g.front.form+' at '+o.x+', '+o.z);
    }
    let panels=0;
    for(let i=0;i<g.n;i+=27){
      if(g.raw[i+6]!==-33)continue;
      for(let j=i;j<i+27;j+=9){
        assert(g.raw[j+7]>=32&&Number.isInteger(g.raw[j+7]));
        assert(Number.isInteger(g.raw[j+8]));
      }
      panels++;
    }
    assert(panels>=8);
  }
  assert(labelList.length<512);
});

test('The Marina sight is at the sculpted apartment tower, with a separate mast and crown',()=>{
  const m=marinaSite,o=towers.find(o=>o.g.front.form==='spinnaker');
  const target=lookouts.find(q=>q.name==='Marina Tower');
  assert.equal(range2D(target,m),0);assert.equal(range2D(o,m),0);
  assert.equal(towers.filter(o=>o.g.front.form==='spinnaker').length,1);
  assert(o.g.n/27>17000);
  const physics=createCollisionWorld(city);
  const p={x:m.x+m.mast,z:m.z+1.45,y:96,yaw:0,pitch:0,roll:0};
  const sky=airspace(p,physics,[]);
  assert(sky.contact(),'The mast has physical height');
  p.y=m.tip+3;assert(!sky.contact());
  p.x=m.x+6;p.y=94;assert(!sky.contact(),'There is open space beside the crown');
  p.y=66;assert(sky.contact());
});

test('Static geometry is packed and distant palms retain a matching small crown mesh',()=>{
  let count=0;
  for(const g of new Set(city.objects.map(o=>o.g))){
    if(g.dynamic||!g.n)continue;
    assert(g.raw.length*0.97<g.n);
    assert(g.volume?.r>0&&g.volume.half>0);
    if(g.tree&&g.proxy){
      count++;
      assert(g.proxy.n<g.n*.2&&g.proxy.n>1000);
      assert(g.proxy.data.every(Number.isFinite));
      assert.deepEqual(g.data.slice(0,27),g.proxy.data.slice(0,27));
    }
  }
  assert(count>10);
});

test('Camera clipping keeps visible roofs during a bank and when looking down from above',()=>{
  for(const [yaw,pitch,roll,aspect] of [[0,-1.53,.51,1.78],[.79,-.673,1.21,.51],[1.324,.42,-.82,2.33]]){
    const axes=lightBasis(yaw,pitch,roll),lens=[aspect*.68,.68];
    const planes=viewPlanes(axes,lens);
    for(const o of towers){
      const high=o.g.front.h;
      for(const [x,y,depth] of [[.999,-.998,87],[-.998,.999,105],[0,0,6]]){
        const pt=axes[2].map((v,k)=>depth*(v+axes[0][k]*lens[0]*x+axes[1][k]*lens[1]*y));
        assert(!clipped(planes,o,pt[0],pt[1]-high,pt[2]));
      }
      assert(clipped(planes,o,...axes[2].map(v=>-450*v)));
    }
  }
});
