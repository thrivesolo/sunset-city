// Deterministic game logic tests. No browser or network dependency.
'use strict';
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const files=[...fs.readFileSync(__dirname+'/dist/index.html','utf8').matchAll(/<script src="(.*?)"/g)].map(x=>x[1]);
const src=files.map(f=>fs.readFileSync(__dirname+'/dist/'+f,'utf8'));
let alerts=[],sandbox={console,performance};
vm.createContext(sandbox);
src.slice(0,-1).forEach((s,i)=>vm.runInContext(s,sandbox,{filename:files[i]}));
const {worldData,land,game}=sandbox, city=worldData(),audio={door(){},impact(){},horn(){},update(){}};
const newGame=()=>game(city,audio,s=>alerts.push(s));
let g=newGame();
const run=(seconds,code)=>{if(code)g.key.add(code);for(let i=0;i<seconds*90;i++)g.step(1/90);if(code)g.key.delete(code)};
assert(city.objects.every(o=>o.g.data.every(Number.isFinite)));
assert(g.scene().every(o=>o.g.data.every(Number.isFinite)));
assert(g.camera(1/60,1.778).pos.every(Number.isFinite));
assert(g.state.vehicle);
g.action("KeyF");assert(g.state.ped);assert(g.closest());run(.4);g.action("KeyF");assert(g.state.vehicle);
run(3.2,'KeyW');assert(g.player().z<10);assert(g.player().speed>29);assert.equal(g.state.heat,0);
g.action('KeyF');assert(g.state.vehicle);
run(3.1,'Space');assert(g.player().speed<.1);run(1,'KeyS');assert(g.player().speed<0);
g.action('KeyT');assert.equal(g.player().speed,0);
g.action('KeyC');assert.equal(g.state.mode,1);g.action('KeyC');assert.equal(g.state.mode,2);
g.action('KeyR');assert.equal(g.state.station,1);g.action('KeyR');assert.equal(g.state.station,2);g.action('KeyR');assert.equal(g.state.station,0);
g=newGame();g.action('KeyF');run(.45,'KeyW');let ped=g.player();assert(ped.z<61);run(.15,'Space');assert(ped.y>.15);
Object.assign(ped,{x:-4.96,z:41,y:0});run(1);assert.equal(g.closest().kind,'sedan');g.action('KeyF');assert.equal(g.state.vehicle.kind,'sedan');
g=newGame();Object.assign(g.player(),{x:-6.88,z:54,speed:19});run(.8);assert(!g.state.heat);assert(!g.state.pursuit.length);run(17);assert(g.state.heat===0||g.state.pursuit.length>0);
g=newGame();Object.assign(g.player(),{x:-385,z:0,yaw:-Math.PI*.5,speed:30});g.state.roster.splice(1);run(5,'KeyW');assert(g.player().x<-560);assert(land(g.player().x,g.player().z));
g=newGame();Object.assign(g.player(),{x:-48,z:262,speed:25});run(.65,'KeyW');assert(g.player().y>1.4);
g=newGame();Object.assign(g.player(),{x:48,z:-54,yaw:Math.PI/2,speed:15});run(1,'KeyW');assert(g.player().x<49);
g=newGame();
for(let k=0;k<10;k++){
 g.key.add('KeyW');run(3,k%2?'KeyD':'KeyA');g.key.clear();run(.6,'Space');
 let p=g.player();assert([p.x,p.z,p.speed,p.yaw].every(Number.isFinite));assert(land(p.x,p.z));g.camera(.016,1.77);assert(g.scene().every(o=>[o.x,o.y,o.z,o.a].every(Number.isFinite)))
}
console.log('Passed gameplay and model tests',city.objects.length,'static objects',g.state.roster.length,'cars',g.state.crowd.length,'walkers');
const ids=new Set([...fs.readFileSync(__dirname+'/dist/index.html','utf8').matchAll(/id="(.+?)"/g)].map(x=>x[1]));
for(const item of src.at(-1).matchAll(/\$\('([^']+)'\)/g))assert(ids.has(item[1]),'Missing #'+item[1]);
console.log('Passed interface element checks');
g=newGame();g.action('KeyF');Object.assign(g.player(),{x:47,z:58});run(1.55,'KeyD');
assert(g.player().swim);assert.equal(g.closest()?.kind,'boat');g.action('KeyF');assert.equal(g.player().kind,'boat');
let boat=g.player(),oldZ=boat.z;run(2.1,'KeyW');assert(boat.z<oldZ-10);assert(!land(boat.x,boat.z));run(1.6,'Space');g.action('KeyF');assert(g.player().swim);assert(g.closest());g.action('KeyT');run(1);assert(!g.player().swim);assert(land(g.player().x,g.player().z));console.log('Passed swimming, sailing, disembarking and reset checks');
