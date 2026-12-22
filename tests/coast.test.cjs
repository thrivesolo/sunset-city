'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {load,dt}=require('./simulation.cjs');
const {worldData,seaDistance,stepWalker,resetWalker,pelicanKey,land,createCollisionWorld,
  ground,swell,reefBottom}=load('seaDistance,stepWalker,resetWalker,pelicanKey,swell,reefBottom');
const physics=createCollisionWorld(worldData());

test('Pelican Key has an even width of shallows around its long and short axes',()=>{
  const {x,z,rx,rz}=pelicanKey;
  for(let d=0;d<10;d+=.25)for(let side of [-1,1]){
    assert.ok(Math.abs(seaDistance(x+side*(rx+d),z)-d)<1e-6);
    assert.ok(Math.abs(seaDistance(x,z+side*(rz+d))-d)<1e-6);
    assert.ok(reefBottom(x,z+rz+d)<0);
  }
  let variance=0;
  for(let i=0;i<150;i++){
    const a=swell(x,z+rz,i*.22),b=swell(x,z+rz+7,i*.22);
    variance+=b*b-a*a;
  }
  assert.ok(variance>.23);
});

test('The walk from a Pelican Key sun lounger through the surf is continuous in both directions',()=>{
  const world={physics,roster:[],boats:[],pursuit:[],underPier:()=>false,
    notify(){},sound:{},time:0,rain:.33};
  for(const x of [-242,-234,-226]){
    const p={x,z:512,yaw:Math.PI,swim:false};
    resetWalker(p);p.y=ground(x,p.z);
    for(const dir of [1,-1]){
      let steps=0,deep=0;
      for(let j=0;j<431;j++){
        const y=p.y;world.time+=dt;
        stepWalker(p,dt,{gas:+(dir===-1),brake:+(dir===1),steer:0},0,world);
        assert.ok(Math.abs(p.y-y)<.071);
        if(p.wading)steps++;
        else if(p.swim)deep++;
        if(dir<0&&p.z<513.4)break;
      }
      assert.ok(steps>43);assert.ok(deep>7);
      assert.equal(land(x,p.z),dir<0);
    }
  }
});
