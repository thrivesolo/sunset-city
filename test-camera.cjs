// Probe the third-person lens and the sight line independently. Run with
// node test-camera.cjs. The main follow suite also exercises actual inputs.
'use strict';
const assert=require('node:assert/strict');
const {step,game,worldData}=require('./tests/simulation.cjs');
const city=worldData(),sim=game(city,{},()=>{}),s=sim.state;
s.crowd.length=s.guests.length=s.staff.length=0;
s.roster.splice(1);
sim.action('KeyF');step(sim,.8);
const p=sim.player();
let samples=0,closed=0,peak=0;
function sweep(label,point,yaw,frames){
  let last;
  // Warm up behind the subject before sampling each new position.
  for(let i=-50;i<frames;i++){
    const k=Math.max(i,0),{x,z}=point(k);
    p.x=x;p.z=z;p.y=sim.physics.elevation(x,z);p.yaw=s.offset=yaw(k);
    const view=sim.camera(1/60,16/9),eye=view.pos;
    if(i>=0){
      const at=label+' at frame '+i;
      assert(sim.physics.clear(eye[0],eye[2],.084,eye[1],true),'Blocked lens in '+at);
      for(let j=1;j<14;j++){
        const t=j/14;
        assert(sim.physics.clear(x+(eye[0]-x)*t,z+(eye[2]-z)*t,.048,
          p.y+1.34+(eye[1]-p.y-1.34)*t,true),'Blocked sight line in '+at);
      }
      samples++;
      if(view.hideSubject)closed++;
      peak=Math.max(peak,Math.hypot(...eye.map((v,j)=>last[j]-v)));
    }
    last=eye;
  }
}
for(const room of city.rooms){
  for(const dir of [-1,1]){
    const facing=(dir>0?Math.PI:0)-room.a;
    for(const lane of [-.46,0,.46]){
      sweep(room.kind+' door '+dir+'/'+lane,i=>
        room.point(lane,room.F-.32+dir*2.32*(Math.min(1,i/132)*2-1)),()=>facing,176);
    }
  }
  for(const side of [-1,1]){
    const point=room.point(side*(room.u-.56),room.F-4.51);
    if(sim.physics.clear(point.x,point.z,.32,.14))
      sweep(room.kind+' wall '+side,()=>point,i=>-room.a+i*.019,347);
  }
}
const removeWall=sim.physics.indexVolume({x:-191.458,z:-.12,w:.179,d:12,h:8},true);
sweep('parallel wall',i=>({x:-192,z:5-.055*i}),()=>0,196);
removeWall();
sim.physics.indexVolume({x:-191.64,z:2.47,w:.224,d:.25,h:3.47},true);
sweep('lamp',()=>({x:-192,z:0}),i=>i*.0094-.63,168);
assert(samples>11000&&peak<.74,'Check camera sweep coverage or sudden camera motion');
console.log(samples,'clear lens and line-of-sight checks,',closed,'very close views, maximum movement',peak.toFixed(3),'m per frame');
