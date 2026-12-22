'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {load}=require('./simulation.cjs');
const {worldData,shopSigns,channelForms,shopPalette,Geometry,shadowCaster,facadeIndices,
  starling,createCollisionWorld,unpackSculpture,makeCar,chassis,labelList}=load(
  'shopSigns,channelForms,shopPalette,Geometry,shadowCaster,facadeIndices,starling,unpackSculpture,makeCar,labelList');
const city=worldData();
const shops=city.objects.filter(o=>o.g.front?.style==='shop');

test('Every merchant has a recessed display, a real glass pass, and a readable sign',()=>{
  assert.equal(shops.length,55);
  assert.equal(new Set(shops.map(o=>o.g.front.design)).size,7);
  const panels=new Set(city.objects.filter(o=>o.decal&&o.transparent).map(o=>o.g));
  for(const shop of shops){
    const g=shop.g,{name,w,d}=g.front;
    assert(shopPalette[name]);
    for(const c of name.replaceAll(' ',''))assert(channelForms[c],c);
    assert(g.windows.length>=4&&g.windows.length<=6);
    assert(g.windows.every(t=>t.z<d*.5-.9&&t.z>d*.5-2.1&&Math.abs(t.x)<w/2-.5));
    assert(panels.has(g.glazing));
    assert(g.data.every(Number.isFinite)&&g.glazing.data.every(Number.isFinite));
    for(let i=6;i<g.glazing.n;i+=9)assert.equal(g.glazing.raw[i],-23);
  }
  const used=new Set(shops.flatMap(o=>o.g.shopSigns.map(a=>a.model)));
  assert.deepEqual(used,new Set(Object.keys(shopSigns)));
  for(const sign of Object.values(shopSigns)){
    const mesh=unpackSculpture(sign);
    assert(mesh.points.every(Number.isFinite));
    assert(mesh.index.length>2000);
  }
  assert(labelList.length<512);
});

test('Starling has a clear line to the entrance between physical canopy posts',()=>{
  const sim=createCollisionWorld(city);
  const b=shops.find(o=>o.x===starling.x&&o.z===starling.z);
  assert(b.g.shopSigns.find(s=>s.model==='starling'));
  for(const j of [-1,1])assert(!sim.clear(b.x+4.784*j,b.z+b.g.front.d*.5+2.166,.289,.223));
  for(let z=starling.door;z<94;z+=.113)assert(sim.clear(b.x,z,.319,.151));
});

test('The reflection and shadow index buffer preserves the glazing and lettering of every building',()=>{
  let count=0;
  for(const g of city.objects.map(o=>o.g)){
    if(!g.front)continue;
    const indices=facadeIndices(g);if(!indices)continue;
    assert(indices.length<g.n/9&&indices.length%3===0);
    for(let i=0,k=0;i<g.n;i+=27){
      const mode=g.raw[i+6];
      if(i/9===indices[k]){
        assert.equal(indices[k+1],i/9+1);assert.equal(indices[k+2],i/9+2);
        k+=3;
      }else assert(mode<10&&mode!==-33&&mode!==-2&&mode!==8&&mode!==1);
    }
    count++;
  }
  assert(count>100);
  const top=city.objects.find(o=>o.g.front?.form==='spinnaker');
  const right=[1,0,0],up=[0,1,0];
  assert(shadowCaster(top,[top.x,107,top.z],right,up,6));
  assert(!shadowCaster(top,[top.x+148,4,top.z],right,up,6));
});

test('All six distant vehicles have working turn lamps and four wheels on matching axles',()=>{
  for(const kind of Object.keys(chassis)){
    const g=new Geometry();makeCar(g,kind,'#ed5531');
    const q=g.proxy;
    assert(q.car&&q.data.every(Number.isFinite));
    assert(q.n<g.n*.16);
    const modes=new Set();
    for(let i=6;i<q.n;i+=9)modes.add(q.raw[i]);
    for(const m of [-7,-8,-25])assert(modes.has(m));
    assert.equal(q.parts.length,4);
    for(const [a,b,k,x,y,z] of q.parts){
      assert(a>=0&&a<b&&b<=q.n/9&&k===1);
      assert.equal(y,chassis[kind].tyre);
      assert.equal(Math.abs(2*z),chassis[kind].axle);
    }
  }
});
