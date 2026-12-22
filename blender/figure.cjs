'use strict';
// Run with node blender/figure.cjs. This writes only the local v7 GLB.
// Positions are in metres, +Y up and -Z forward. Blender converts the axes
// on import. The character is at the origin, alongside an empty Vela GT.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const project=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(project,'dist',name+'.js'),'utf8');
const {Geometry,motionData,person,velaGT,velaGlass,sub,cross,norm,dot}=
 Function(['engine','textures','people','vela'].map(read).join('\n;\n')+
 '\nreturn {Geometry,motionData,person,velaGT,velaGlass,sub,cross,norm,dot}')();
const hero=new Geometry(),car=new Geometry();
hero.captureRig=true;
person(hero,0,0,0,'walk',true);

// The in-game rear badges are canvas labels. A few solid letter strokes
// keep both captions editable in Blender without a texture or external font.
const glyphs={
 S:'f888f111f',U:'99999999f',N:'99dddbb99',D:'e9999999e',
 O:'699999996',W:'99999fff9',V:'999999966',E:'f888f888f',
 L:'88888888f',A:'6999f9999'
};
car.label=(text,x,y,z,w,h,yaw,ink,paper)=>{
 assert.equal(yaw,0);
 car.box(x,y,z,w,h,.001,paper);
 const step=w/(text.length*6),dy=h/12;
 for(let i=0;i<text.length;i++){
   if(text[i]===' ')continue;
   const glyph=glyphs[text[i]];
   for(let j=0;j<9;j++)for(let k=0;k<4;k++){
     if(!(parseInt(glyph[j],16)&(8>>k)))continue;
     const a=x-w/2+step*(6*i+k+1),b=y+(4.5-j)*dy,c=z+.0007;
     car.quad([a,b,c],[a+step,b,c],[a+step,b-dy,c],[a,b-dy,c],ink);
   }
 }
};
velaGT(car);
velaGlass(car);
const {points,ranges}=hero.rig;
const between=(a,b,k)=>a.map((x,i)=>x+(b[i]-x)*k);
function anchors(p){
 const result={
   Hips:p.hips,Spine:between(p.hips,p.chest,.405),
   Chest:p.chest,Neck:between(p.chest,p.neck,.743),Head:p.neck
 };
 for(const s of ['L','R']){
   for(const [name,k] of [['Thigh','hip'],['Shin','knee'],['Foot','ankle'],['Toe','toe'],
     ['Upper arm','shoulder'],['Forearm','elbow'],['Hand','wrist']])result[name+'.'+s]=p[k+s];
 }
 return result;
}
const marks=anchors(points);
assert.equal(ranges.length,10);
assert.equal(ranges.at(-1)[1],hero.n);
assert.equal(Object.keys(marks).length,19);
const doc={asset:{version:'2.0',generator:'Sunset Circuit v7 • High Tide'},scene:0,
  scenes:[{name:'Sunset Circuit • Driver and Vela GT',nodes:[]}],nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[],skins:[]};
const little=n=>{const b=Buffer.alloc(4);b.writeUInt32LE(n);return b};
const pad=(b,byte=0)=>Buffer.concat([b,Buffer.alloc((4-b.length%4)%4,byte)]);
const chunks=[];let size=0;
function append(arr,type,target,bounds){
 const data=Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength);
 const item={buffer:0,byteOffset:size,byteLength:data.length,target};
 const elt=arr instanceof Float32Array?5126:5123;
 const n={VEC3:3,VEC4:4,SCALAR:1,MAT4:16}[type];
 const ac={bufferView:doc.bufferViews.push(item)-1,componentType:elt,type,count:arr.length/n};
 if(bounds){
   ac.min=Array(n).fill(Infinity);ac.max=ac.min.map(x=>-x);
   arr.forEach((v,i)=>{ac.min[i%n]=Math.min(ac.min[i%n],v);ac.max[i%n]=Math.max(ac.max[i%n],v)});
 }
 const b=pad(data);chunks.push(b);size+=b.length;
 return doc.accessors.push(ac)-1;
}
function node(o,parent){
 const id=doc.nodes.push(o)-1;
 if(parent===undefined)doc.scenes[0].nodes.push(id);
 else (doc.nodes[parent].children??=[]).push(id);
 return id;
}
const boneIds={},boneIndex={},joints=[],inv=[],parents={};
function bone(name,parent){
 const p=marks[name];
 parents[name]=parent;
 const id=node({name,translation:parent?sub(p,marks[parent]):p},boneIds[parent]);
 boneIds[name]=id;boneIndex[name]=joints.length;joints.push(id);
 inv.push(1,0,0,0,0,1,0,0,0,0,1,0,-p[0],-p[1],-p[2],1);
}
bone('Hips');bone('Spine','Hips');bone('Chest','Spine');bone('Neck','Chest');bone('Head','Neck');
for(const side of ['.L','.R']){
 bone('Thigh'+side,'Hips');bone('Shin'+side,'Thigh'+side);bone('Foot'+side,'Shin'+side);bone('Toe'+side,'Foot'+side);
 bone('Upper arm'+side,'Chest');bone('Forearm'+side,'Upper arm'+side);bone('Hand'+side,'Forearm'+side);
}
doc.skins.push({name:'Driver • pose reference',joints,skeleton:boneIds.Hips,inverseBindMatrices:append(new Float32Array(inv),'MAT4')});
const slide=(x,a,b)=>Math.max(0,Math.min(1,(x-a)/(b-a)));
function binding(v,p){
 const [,,region]=ranges.find(([a,b])=>v*9>=a&&v*9<b);
 const zone=region.replace(/[LR]$/,''),side='.'+region.at(-1);
 const only=b=>[boneIndex[b],0,1,0];
 const two=(a,b,k)=>k===0?only(a):k===1?only(b):[boneIndex[a],boneIndex[b],1-k,k];
 const y=p[1];
 if(zone==='foot')return two('Foot'+side,'Toe'+side,slide(p[2],marks['Toe'+side][2]+.048,marks['Toe'+side][2]-.018));
 if(zone==='hand')return only('Hand'+side);
 if(zone==='head')return only('Head');
 if(zone==='arm'||zone==='leg'){
  const arm=zone==='arm',[upper,lower,end]=(arm?['Upper arm','Forearm','Hand']:['Thigh','Shin','Foot']).map(b=>b+side);
  if(!arm&&y>.862)return two(upper,'Hips',slide(y,.862,.976)*.55);
  if(arm&&y>1.39)return two(upper,'Chest',slide(y,1.39,1.496)*.38);
  const pivot=marks[lower],radius=arm?.068:.09;
  if(y<marks[end][1]+.037)return two(lower,end,slide(y,marks[end][1]+.037,marks[end][1]-.005));
  return two(upper,lower,slide(y,pivot[1]+radius,pivot[1]-radius));
 }
 if(y<1.135)return two('Hips','Spine',slide(y,1.013,1.135));
 if(y<1.355)return two('Spine','Chest',slide(y,1.16,1.335));
 if(y>1.531)return two('Neck','Head',slide(y,1.531,1.574));
 return two('Chest','Neck',slide(y,1.491,1.531));
}
const materials=new Map();
function paint(a,i,isPerson){
 let mode=a[i+6],rgb=Array.from(a.subarray(i+3,i+6));
 if(mode>=10){mode=0;rgb=[1,.973,.86]}
 const tag=isPerson?'Driver':mode===-1?'Lacquer':mode===-23?'Safety glass':mode===2?'Tinted glass':mode===-15?'Alloy':[-7,-8,-24,-25,1].includes(mode)?'Lamp':'Trim';
 const k=tag+' '+rgb.map(x=>Math.round(x*255).toString(16).padStart(2,'0')).join('').toUpperCase();
 if(!materials.has(k)){
  const linear=rgb.map(x=>x<.04045?x/12.92:((x+.055)/1.055)**2.4);
  let opt={name:k,doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[...linear,1],
    metallicFactor:mode===-15?.8:mode===-1?.29:.025,roughnessFactor:mode===2?.14:mode===-1?.23:mode===-15?.37:isPerson?.79:.57}};
  if(mode===-23){
    opt.alphaMode='BLEND';opt.pbrMetallicRoughness.baseColorFactor[3]=.235;
    opt.pbrMetallicRoughness.roughnessFactor=.13;
  }
  if(tag==='Lamp')opt.emissiveFactor=linear.map(x=>.29*x);
  materials.set(k,doc.materials.push(opt)-1);
 }
 return materials.get(k);
}
// Compute finish normals before pivot data occupies the same four floats.
const extra=motionData({car:true,data:car.data,n:car.n});
const meshStats=[];
function mesh(g,name,center,keep){
 const bins=new Map(),a=g.data,skin=g===hero;
 let nTri=0;
 for(let i=0;i<a.length;i+=27){
   if(!keep(i/9))continue;
   const ps=[0,9,18].map(j=>Array.from(a.subarray(i+j,i+j+3)));
   const face=cross(sub(ps[1],ps[0]),sub(ps[2],ps[0]));
   if(Math.hypot(...face)<1e-10)continue;
   const mat=paint(a,i,skin);
   if(!bins.has(mat))bins.set(mat,{P:[],N:[],J:[],W:[],I:[],seen:new Map()});
   const {P,N,J,W,I,seen}=bins.get(mat);
   nTri++;
   ps.forEach((p,j)=>{
     const off=i+9*j,v=off/9;
     let normal=norm(face);
     if(skin&&a[off+7]>8){
       const x=a[off+7]-10,s=Math.sign(a[off+8]),y=a[off+8]-s*3;
       let hint=norm([x,y,s*Math.sqrt(Math.max(0,1-x*x-y*y))]);
       if(Math.abs(dot(hint,normal))>.4)normal=hint.map(q=>q*Math.sign(dot(hint,normal)));
     }else if(!skin&&extra[v*4+3]===4){
       const hint=Array.from(extra.subarray(v*4,v*4+3));
       if(Math.hypot(...hint)>.98)normal=norm(hint);
     }
     const weight=skin?binding(v,p):[];
     const key=[...p,...normal,...weight].join(',');
     if(!seen.has(key)){
       seen.set(key,P.length/3);
       P.push(...sub(p,center));N.push(...normal);
       if(skin){J.push(weight[0],weight[1],0,0);W.push(weight[2],weight[3],0,0)}
     }
     I.push(seen.get(key));
   });
 }
 const primitives=[];
 for(const [material,{P,N,J,W,I}] of bins){
   assert(P.length/3<65536);
   const attributes={POSITION:append(new Float32Array(P),'VEC3',34962,true),NORMAL:append(new Float32Array(N),'VEC3',34962)};
   if(skin){
     attributes.JOINTS_0=append(new Uint16Array(J),'VEC4',34962);
     attributes.WEIGHTS_0=append(new Float32Array(W),'VEC4',34962);
   }
   primitives.push({material,attributes,indices:append(new Uint16Array(I),'SCALAR',34963)});
 }
 meshStats.push([name,nTri]);
 return doc.meshes.push({name,primitives})-1;
}
const all=()=>true;
node({name:'Driver',mesh:mesh(hero,'Driver',[0,0,0],all),skin:0});

// The door skins, mirrors and side glass share one hinge on each side.
// Separate steering knuckles hold each caliper stationary as its wheel rolls.
const parts=car.parts;
const contains=([a,b],v)=>v>=a&&v<b;
const body=node({name:'Vela GT',translation:[1.817,0,0],
 mesh:mesh(car,'Vela GT • Body',[0,0,0],v=>!parts.some(p=>contains(p,v)))});
const clip={name:'Vela GT • Inspect hinges and steering',samplers:[],channels:[]};
const timeline=append(Float32Array.of(0,1.2,2.5,3.7),'SCALAR',undefined,true);
function turn(target,axis,angle){
 const q=[...norm(axis).map(x=>x*Math.sin(angle/2)),Math.cos(angle/2)];
 const zero=[0,0,0,1],output=append(new Float32Array([...zero,...q,...q,...zero]),'VEC4');
 const sampler=clip.samplers.push({input:timeline,output,interpolation:'LINEAR'})-1;
 clip.channels.push({sampler,target:{node:target,path:'rotation'}});
}
for(const s of [-1,1]){
 const doors=parts.filter(p=>p[2]===12&&Math.sign(p[3])===s);
 assert.ok(doors.length>=2);
 const hinge=doors[0].slice(3),suffix=s<0?'.L':'.R';
 for(const p of doors)assert.deepEqual(hinge,p.slice(3));
 const name='Door'+suffix;
 const door=node({name,translation:hinge,
   mesh:mesh(car,name,hinge,v=>doors.some(p=>contains(p,v)))},body);
 turn(door,[0,1,0],s*1.041);
}
for(const p of parts.filter(p=>p[2]===1)){
 const hub=p.slice(3),[x,,z]=hub;
 const caliper=parts.find(q=>q[2]===13&&q[3]===x&&q[5]===z);
 assert.ok(caliper);
 const label=' • '+(z<0?'Front':'Rear')+(x<0?'.L':'.R');
 const knuckle=node({name:'Hub'+label,translation:hub,
   mesh:mesh(car,'Caliper'+label,hub,v=>contains(caliper,v))},body);
 node({name:'Wheel'+label,mesh:mesh(car,'Wheel'+label,hub,v=>contains(p,v))},knuckle);
 if(z<0)turn(knuckle,[0,1,0],.315);
}
const steering=parts.find(p=>p[2]===5),hub=steering.slice(3);
const wheel=node({name:'Steering wheel',translation:hub,
 mesh:mesh(car,'Steering wheel',hub,v=>contains(steering,v))},body);
turn(wheel,[0,.037,.174],-1.8);
// Sample the same procedural gait used by the game. Match the bone's
// direction first, then twist around it to align a second anatomical axis.
// Quaternions use glTF's [x,y,z,w] order. Sentinels at both ends close the loop.
const inverse=([x,y,z,w])=>[-x,-y,-z,w];
function product(a,b){
 return [...cross(a,b).map((x,i)=>x+a[3]*b[i]+a[i]*b[3]),a[3]*b[3]-dot(a,b)];
}
const rotate=(q,v)=>product(product(q,[...v,0]),inverse(q)).slice(0,3);
const arc=(a,b)=>norm([...cross(a,b),1+dot(a,b)]);
function orientations(p){
 const lateral=[1,0,0];
 const r={};
 function align(name,a,b,c=lateral,d=lateral){
   const primary=arc(norm(a),norm(b));
   const twist=arc(rotate(primary,norm(cross(a,c))),norm(cross(b,d)));
   r[name]=norm(product(twist,primary));
   assert.ok(Math.hypot(...sub(rotate(r[name],norm(a)),norm(b)))<1e-6);
 }
 const delta=(a,b)=>[sub(points[b],points[a]),sub(p[b],p[a])];
 align('Hips',...delta('hipL','hipR'),...delta('hips','chest'));
 align('Spine',...delta('hips','chest'));
 align('Chest',...delta('shoulderL','shoulderR'),...delta('chest','neck'));
 align('Neck',...delta('chest','neck'));
 align('Head',...delta('neck','head'));
 for(const s of ['L','R']){
   for(const [name,a,b] of [['Thigh','hip','knee'],['Shin','knee','ankle'],['Foot','ankle','toe'],
     ['Upper arm','shoulder','elbow'],['Forearm','elbow','wrist']])align(name+'.'+s,...delta(a+s,b+s));
 }
 return r;
}
function gait(name,pace,duration){
 const action={name,samplers:[],channels:[]},n=24;
 const times=Float32Array.from({length:n+1},(_,i)=>i*duration/n);
 const input=append(times,'SCALAR',undefined,true);
 function track(target,path,values){
   assert.ok(values.every(Number.isFinite));
   const output=append(new Float32Array(values),path==='rotation'?'VEC4':'VEC3');
   const sampler=action.samplers.push({input,output,interpolation:'LINEAR'})-1;
   action.channels.push({sampler,target:{node:target,path}});
 }
 const pose=new Geometry(),samples=[];
 pose.captureRig=true;
 for(let j=0;j<n;j++){
   pose.n=0;
   person(pose,0,Math.PI*2*j/n,pace,'walk',true);
   const p=pose.rig.points;
   samples.push({position:anchors(p),orientation:orientations(p)});
 }
 samples.push(samples[0]);
 for(const bone of Object.keys(samples[0].orientation)){
   const position=[],rotation=[],parent=parents[bone];
   for(const {position:p,orientation:q} of samples){
     const back=parent?inverse(q[parent]):[0,0,0,1];
     const local=rotate(back,parent?sub(p[bone],p[parent]):p[bone]);
     const rot=product(back,q[bone]);
     const flip=rotation.length&&rot.reduce((a,x,j)=>a+x*rotation[rotation.length-4+j],0)<0;
     rotation.push(...(flip?rot.map(x=>-x):rot));
     position.push(...local);
   }
   track(boneIds[bone],'rotation',rotation);
   // Retain the bind offset for fixed-length children such as the forearm.
   const rest=doc.nodes[boneIds[bone]].translation;
   if(position.some((x,j)=>Math.abs(x-rest[j%3])>1e-6))track(boneIds[bone],'translation',position);
 }
 return action;
}
doc.animations=[gait('Driver • Walk in place',1,1),gait('Driver • Sprint in place',2,.5),clip];
assert.equal(clip.channels.length,5);
assert.ok(parts.every(p=>[1,5,12,13].includes(p[2])));
doc.buffers.push({byteLength:size});
const json=pad(Buffer.from(JSON.stringify(doc)),32);
const output=Buffer.concat([Buffer.from('glTF'),little(2),little(28+json.length+size),little(json.length),Buffer.from('JSON'),json,little(size),Buffer.from('BIN\0'),...chunks]);
assert.equal(output.readUInt32LE(8),output.length);
console.log({meshStats,joints:joints.length,materials:materials.size,bytes:output.length});
const out=path.join(project,'Play','High Tide');
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'Driver-and-Vela-v7.glb'),output);
