'use strict';
// WebGL 2 render graph. All targets use core formats, so even the reflective
// passes run without extensions or downloadable assets.
function renderer(canvas){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
 if(!gl)throw Error('WebGL 2 is unavailable');
 // A disabled WebGL attribute defaults to (0,0,0,1). Motion type 1 is a
 // spinning hub. Static geometry must never inherit the last car's rotation.
 gl.vertexAttrib4f(3,0,0,0,0);
 const T=gl.TEXTURE_2D,F=gl.FRAMEBUFFER,C=gl.TEXTURE_CUBE_MAP;
 function program(name,vs,fs){
   const p=gl.createProgram();
   for(let [type,code] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
     const s=gl.createShader(type);
     gl.shaderSource(s,code);gl.compileShader(s);
     if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(name+': '+gl.getShaderInfoLog(s));
     gl.attachShader(p,s);gl.deleteShader(s);
   }
   gl.linkProgram(p);
   if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(name+': '+gl.getProgramInfoLog(p));
   const loc={};
   for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
     const key=gl.getActiveUniform(p,i).name;
     loc[key.replace(/\[0\]$/,'')]=gl.getUniformLocation(p,key);
   }
   return {p,loc:new Proxy(loc,{get:(o,k)=>o[k]??null})}
 }
 const sky=program('Sky',screenVertex,skyFragment);
 const city=program('City',meshVertex,shadedFragment);
 const reflection=program('Reflection',meshVertex,reflectedFragment);
 const depth=program('Sunlight',meshVertex,shadowFragment);
 const lights=program('Lights',lightVertex,lightFragment);
 const bloom=program('Bloom',screenVertex,bloomFragment);
 const parking=program('Reverse camera',screenVertex,parkingFragment);
 const finish=program('Color grade',screenVertex,finishFragment);
 let u;
 function use(pr){gl.useProgram(pr.p);u=pr.loc}
 function bind(unit,tex,target=T){
   gl.activeTexture(gl.TEXTURE0+unit);
   gl.bindTexture(target,tex);
 }
 function sampler(name,unit,tex,target=T){
   if(u[name]===null)return;
   bind(unit,tex,target);gl.uniform1i(u[name],unit);
 }
 function texture(target=T,filter=gl.LINEAR,wrap=gl.CLAMP_TO_EDGE){
   const tex=gl.createTexture();
   bind(0,tex,target);
   for(const [name,v] of [[gl.TEXTURE_MIN_FILTER,filter],[gl.TEXTURE_MAG_FILTER,filter===gl.NEAREST?filter:gl.LINEAR],
     [gl.TEXTURE_WRAP_S,wrap],[gl.TEXTURE_WRAP_T,wrap]])gl.texParameteri(target,name,v);
   return tex;
 }
 function fillTexture(size,data,repeat=false){
   const t=texture(T,gl.LINEAR_MIPMAP_LINEAR,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);
   gl.texImage2D(T,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
   gl.generateMipmap(T);
   return t;
 }
 const anisotropic=gl.getExtension('EXT_texture_filter_anisotropic');
 function anisotropy(tex,amount){
   if(!anisotropic)return;
   bind(0,tex);
   gl.texParameterf(T,anisotropic.TEXTURE_MAX_ANISOTROPY_EXT,min(amount,gl.getParameter(anisotropic.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
 }
 const surface=fillTexture(512,materialSheet(),true),atlas=texture(T,gl.LINEAR_MIPMAP_LINEAR);
 anisotropy(surface,4);anisotropy(atlas,8);
 const leaves=texture(T,gl.LINEAR_MIPMAP_LINEAR);
 gl.texImage2D(T,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,leafSpray());
 gl.generateMipmap(T);anisotropy(leaves,2);
 const interiors=texture(T,gl.LINEAR_MIPMAP_LINEAR);
 gl.texImage2D(T,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,makeInteriors());
 gl.generateMipmap(T);anisotropy(interiors,4);
 let irradiance,written=0;
 const interiorsLit=new Map();
 const sheet=document.createElement('canvas');
 const signScale=gl.getParameter(gl.MAX_TEXTURE_SIZE)>=4096?1:.5;
 sheet.width=2048*signScale;sheet.height=4096*signScale;
 function updateAtlas(){
   if(written===labelList.length)return;
   if(labelList.length>512)throw Error('Sign atlas capacity exceeded');
   const b=sheet.getContext('2d');
   b.setTransform(signScale,0,0,signScale,0,0);
   b.textAlign='center';b.textBaseline='middle';
   for(;written<labelList.length;written++){
     const [text,fg,bg,style]=labelList[written],x=written%8*256,y=floor(written/8)*64;
     b.fillStyle=bg.replace(/^[!+]/,'');b.fillRect(x,y,256,64);
     const isPlate=text==='SUNDOWN'||text.startsWith('CB ');
     b.fillStyle=fg.replace(/^[!+]/,'');
     b.font=isPlate?'900 40px Arial, sans-serif':text.length<7?'bold 46px Georgia, serif':'bold 42px Arial, sans-serif';
     if(style==='road'){
       b.font='bold 43px Arial, sans-serif';b.fillText(text,x+128,y+33,239);
     }else if(style==='blade'){
       b.save();
       b.translate(x+256,y);b.rotate(PI/2);
       b.strokeStyle=fg;b.lineWidth=2;b.strokeRect(3,3,58,250);
       b.fillStyle=fg;b.shadowColor=fg;b.shadowBlur=6;
       let letters=text.replace(/ /g,''),pitch=219/letters.length;
       b.font='bold '+min(45,pitch*.93)+'px Arial, sans-serif';
       for(let i=0;i<letters.length;i++)b.fillText(letters[i],32,21+pitch*(i+.5),48);
       b.restore();
     }else if(isPlate){
       b.fillStyle='#224363';b.fillRect(x,y,256,14);
       b.font='bold 12px Arial';b.fillStyle='#fff4e1';b.fillText('C O R A L   B A Y',x+128,y+7,159);
       b.fillStyle='#bc5f32';b.fillRect(x+7,y+58,242,2);
       b.fillStyle=text==='CB  1972'?'#ffdf86':'#152734';b.font='bold 38px Arial';b.fillText(text,x+128,y+38,206);
     }else{
       const tracking=text.length<9?'\u2009':'';
       b.fillText(text.split('').join(tracking),x+128,y+34,231);
     }
   }
   bind(0,atlas);
   gl.texImage2D(T,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sheet);
   gl.generateMipmap(T);
 }
 function check(name){
   if(gl.checkFramebufferStatus(F)!==gl.FRAMEBUFFER_COMPLETE)throw Error(name+' target unavailable');
 }
 function shadowBuffer(size){
   const tex=texture(),fb=gl.createFramebuffer();
   gl.texStorage2D(T,1,gl.DEPTH_COMPONENT24,size,size);
   gl.texParameteri(T,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
   gl.texParameteri(T,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
   gl.bindFramebuffer(F,fb);gl.framebufferTexture2D(F,gl.DEPTH_ATTACHMENT,T,tex,0);
   gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);check('Shadow');
   return {tex,fb,w:size,h:size};
 }
 function target(name,withDepth=false,mips=false,cube=false){
   const type=cube?C:T;
   const fb=gl.createFramebuffer(),tex=texture(type,mips?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
   const z=withDepth?texture(T,gl.NEAREST):null;
   return {fb,tex,z,w:0,h:0,resize(w,h){
     if(this.w===w&&this.h===h)return;
     this.w=w;this.h=h;
     gl.bindFramebuffer(F,fb);
     bind(0,tex,type);
     for(let i=0;i<(cube?6:1);i++)gl.texImage2D(cube?gl.TEXTURE_CUBE_MAP_POSITIVE_X+i:T,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
     gl.framebufferTexture2D(F,gl.COLOR_ATTACHMENT0,cube?gl.TEXTURE_CUBE_MAP_POSITIVE_X:T,tex,0);
     if(mips)gl.generateMipmap(type);
     if(z){
       bind(0,z);
       gl.texImage2D(T,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
       gl.framebufferTexture2D(F,gl.DEPTH_ATTACHMENT,T,z,0);
     }
     check(name);
   }};
 }
 const closeShadow=shadowBuffer(2048),farShadow=shadowBuffer(1536);
 const main=target('Scene',true),plane=target('Water',true,true),probe=target('Paint',true,true,true);
 const rear=target('Rear view',true),bumper=target('Parking',true);
 const dash=instrumentDisplay(),displayTexture=texture(T,gl.LINEAR_MIPMAP_LINEAR);
 gl.texImage2D(T,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,dash.canvas);
 gl.generateMipmap(T);
 rear.resize(12,4);
 const blurred=Array.from({length:4},()=>target('Light scatter'));
 function select(t){
   gl.bindFramebuffer(F,t?.fb||null);
   gl.viewport(0,0,t?.w||canvas.width,t?.h||canvas.height);
 }
 const gpu=new WeakMap();
 function upload(g){
   let m=gpu.get(g);
   if(m){
     if(g.dynamic&&m.frame!==frame){
       gl.bindBuffer(gl.ARRAY_BUFFER,m.vertexBuffer);
       gl.bufferData(gl.ARRAY_BUFFER,g.data,gl.DYNAMIC_DRAW);
       m.count=g.n/9;m.frame=frame;
     }
     return m;
   }
   const vao=gl.createVertexArray();gl.bindVertexArray(vao);
   const vertexBuffer=gl.createBuffer();
   gl.bindBuffer(gl.ARRAY_BUFFER,vertexBuffer);
   gl.bufferData(gl.ARRAY_BUFFER,g.data,gl.STATIC_DRAW);
   for(let [i,n,off] of [[0,3,0],[1,4,12],[2,2,28]]){
     gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,36,off);
   }
   const extra=motionData(g);
   if(extra){
     gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
     gl.bufferData(gl.ARRAY_BUFFER,extra,gl.STATIC_DRAW);
     gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,4,gl.FLOAT,false,16,0);
   }
   m={vao,count:g.n/9,vertexBuffer,frame};
   const low=facadeIndices(g);
   if(low){
     gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
     gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,low,gl.STATIC_DRAW);
     m.lod=low.length;m.type=low.BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT;
   }
   gpu.set(g,m);return m;
 }
 const shipping=new Float32Array(8*8);
 const emptyWash=new Float32Array(8),still=new Float32Array(4),lampsOn=new Float32Array([0,1,0,0]);
 const intact=new Float32Array([1,1,1,1]);
 let lastTravel,lastMotion,lastVehicle,lastTrim,lastDirt,lastDamage,lastCabin,clock=0;
 let drawRange=99,reduceFacade=false;
 function draw(o,main=false){
   const small=o.g.proxy&&((previousEye[0]-o.x)**2+(previousEye[2]-o.z)**2>drawRange*drawRange);
   const m=upload(small?o.g.proxy:o.g);
   gl.uniform4f(u.pose,o.x,o.z,cos(o.a),sin(o.a));
   gl.uniform1f(u.base,o.y);
   const travel=o.car?.travel||still;
   if(travel!==lastTravel){gl.uniform4fv(u.travel,travel);lastTravel=travel}
   let motion=o.motion||still;
   if(motion!==lastMotion){gl.uniform4fv(u.motion,motion);lastMotion=motion}
   if(o.g.car||o.g.kite){
     if(o.wheels)gl.uniform4fv(u.wheelAngles,o.wheels);
     else gl.uniform4f(u.wheelAngles,motion[0],motion[0],motion[0],motion[0]);
     if(o.toe)gl.uniform2fv(u.steerAngles,o.toe);
     else gl.uniform2f(u.steerAngles,motion[1],motion[1]);
   }
   // Keep damage out of the shared model cache. Every pass, including the
   // rear view, shadow and reflection, deforms the same body coordinates.
   const damage=o.car?.damage||o.damage||null;
   const cabin=damage&&o.cabin;
   if(damage!==lastDamage||cabin!==lastCabin){
     lastDamage=damage;lastCabin=cabin;
     // The driver-space bonnet is offset from the eye. The dedicated hood
     // view uses the same panel mesh with a higher, centred eye.
     const dx=cabin&&!o.g.smoothFinish?.34:0;
     const dy=cabin?cabinHeight(damage.kind)+(dx?0:.216):0;
     gl.uniform3f(u.crushFrame,-dx,dy,damage?1:0);
     if(damage){
       gl.uniform4fv(u.panels,damage.panels);
       gl.uniform4fv(u.lampPower,damage.lamps);
     }
     if(u.fracture!==null)gl.uniform4fv(u.fracture,damage?.crack||still);
   }
   if(u.vehicle!==null){
     if(u.trim!==null){
       const finish=o.finish||0,reverse=o.reverse?1:0,blink=o.blink||0;
       const style=finish*16+reverse*5+blink;
       if(style!==lastTrim){gl.uniform3f(u.trim,finish,reverse,blink);lastTrim=style}
     }
     if(u.valet!==null){
       const car=o.car;
       const dirt=car&&(car.soil>.006||car.rinse||car.soap)?car:null;
       if(dirt!==lastDirt){
         gl.uniform4f(u.valet,dirt?.soil||0,dirt?.soap||0,dirt?.rinse||0,dirt?.y||0);
         gl.uniform1f(u.washPass,dirt?.washPass||0);
         lastDirt=dirt;
       }
     }
     let v=o.vehicle||lampsOn;
     if(v!==lastVehicle){gl.uniform4fv(u.vehicle,v);lastVehicle=v}
     if(o.signal!==undefined)gl.uniform1f(u.signalPhase,signalDisplay(o.signal,clock));
   }
   gl.bindVertexArray(m.vao);
   if(m.lod&&reduceFacade)gl.drawElements(gl.TRIANGLES,m.lod,m.type,0);
   // The view from the eyes needs the animated sleeves and hands.
   // Shadows and reflections still receive a full silhouette.
   else if(main&&o.firstPerson)gl.drawArrays(gl.TRIANGLES,o.g.armsBegin,o.g.headStart/9-o.g.armsBegin);
   else gl.drawArrays(gl.TRIANGLES,0,m.count);
 }
 function quad(){
   gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);
 }
 const pointVAO=gl.createVertexArray(),pointBuffer=gl.createBuffer(),pointData=new Float32Array(8192);
 gl.bindVertexArray(pointVAO);gl.bindBuffer(gl.ARRAY_BUFFER,pointBuffer);
 gl.bufferData(gl.ARRAY_BUFFER,pointData.byteLength,gl.DYNAMIC_DRAW);
 for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,16*i)}
 gl.bindVertexArray(null);
 const lampPos=new Float32Array(24),lampColor=new Float32Array(18);
 let count=0;
 function points(visible,eye,night,cam){
   count=0;
   function dot(x,y,z,w,r,g,b,a){
     if(a<=0||count>=pointData.length)return;
     pointData[count++]=x;pointData[count++]=y;pointData[count++]=z;pointData[count++]=w;
     pointData[count++]=r;pointData[count++]=g;pointData[count++]=b;pointData[count++]=a;
   }
   let sources=[];
   for(let o of visible){
     if(o.g.globe&&night>.01)dot(o.x,o.y+3.926,o.z,6.,1.,.682,.335,night*.98);
     if(o.g.lamp&&night>.01)dot(o.x+sin(o.a)*2.91,o.y+6.965,o.z+cos(o.a)*2.91,4.3,1,.76,.414,night*.87);
     if(o.signal!==undefined){
       const phase=signalState(o.signal,clock);
       for(let z of [3.83,7.28])dot(o.x+sin(o.a)*z+cos(o.a)*.28,o.y+5.79-.44*phase,o.z+cos(o.a)*z-sin(o.a)*.28,1.51,phase===2?.1:1,phase===0?.093:.86,phase===2?.56:.04,.29+night*.64);
     }
     if(night>.01&&(o.g.bulbs||o.g.wheel)){
       const sn=sin(o.a),cs=cos(o.a);
       const lamp=(x,y,z,r,R,G,B,a)=>dot(o.x+cs*x+sn*z,o.y+y,o.z+cs*z-sn*x,r,R,G,B,a*night);
       if(o.g.bulbs)for(let b of o.g.bulbs)lamp(...b);
       if(o.g.wheel){
         const front=sn*(eye[0]-o.x)+cs*(eye[2]-o.z)>0?1:-1;
         for(let i=0;i<48;i++){
           const a=TAU*i/48-clock*.081;
           const phase=(.5+.5*cos(6*a+clock*1.628));
           let [R,G,B]=[[1,.137,.18],[1,.637,.162],[.12,.849,1]][floor(i/4)%3];
           lamp(18.51*sin(a),22.95+18.51*cos(a),1.87*front,2.24,R,G,B,.55+.6*phase);
           if(i%2===0)lamp(10.7*sin(a),22.95+10.7*cos(a),1.841*front,3.81,R,G,B,.63*phase);
         }
         lamp(0,22.95,front*4.14,14.,1,.33,.079,.677);
       }
     }
     if(o.g.kestrel&&night>.01&&o.self){
       const sn=sin(o.a),cs=cos(o.a);
       sources.push([o.x-2*sn,o.y+2.19,o.z-2*cs,2.529,.944*night,.592*night,.277*night]);
       sources.push([o.x-3.77*sn,o.y+.42,o.z-3.77*cs,2.226,.12*night,.56*night,.874*night]);
     }
     if(o.g.yacht&&!o.g.petrel&&!o.g.kestrel&&night>.01){
       const sn=sin(o.a),cs=cos(o.a);
       const at=(x,y,z,r,R,G,B,a)=>dot(o.x+cs*x+sn*z,o.y+y,o.z+cs*z-sn*x,r,R,G,B,a*night);
       at(0,5.41,-1.94,1.92,1.,.862,.61,.91);
       for(let s of [-1,1]){
         at(s*1.72,3.4,1.246,1.7,s>0?1:.039,s>0?.07:.91,s>0?.019:.342,.84);
         at(s*1.439,.994,-7.326,1.4,.19,.683,1.,.81);
       }
       if(o.self){
         sources.push([o.x-5.57*sn,o.y+3.271,o.z-5.57*cs,4.166,.953*night,.67*night,.314*night]);
         sources.push([o.x-7.417*sn,o.y+1.33,o.z-7.417*cs,2.71,.14*night,.56*night,.871*night]);
       }
     }
     if(o.g.kite){
       const sn=sin(o.a),cs=cos(o.a),rear=(eye[0]-o.x)*sn+(eye[2]-o.z)*cs>0;
       const z=rear?.818:-.813,light=rear?.146+.71*o.vehicle[0]+night*.37:o.vehicle[1]*night*.82;
       if(light>.04){
         const pitch=o.motion[2],roll=o.motion[3],dy=(rear?.417:.323)*cos(pitch)-z*sin(pitch);
         const h=.48+dy*cos(roll),x=-dy*sin(roll),t=z*cos(pitch)+(rear?.417:.323)*sin(pitch);
         dot(o.x+cs*x+sn*t,o.y+h,o.z+cs*t-sn*x,rear?1.23:1.82,rear?1:.77,rear?.043:.883,rear?.014:1,light);
       }
       continue;
     }
     if(!o.g.car||o.car?.tumble||o.car?.overturned)continue;
     const cs=cos(o.a),sn=sin(o.a),car=o.car,brake=o.vehicle?.[0]||0;
     const power=car?.damage?.lamps||intact;
     const frontLevel=.5*(power[0]+power[1]),rearLevel=.5*(power[2]+power[3]);
     const rear=(eye[0]-o.x)*sn+(eye[2]-o.z)*cs>0;
     const sign=rear?1:-1,z=sign*(rear&&car?.kind==='sport'?2.421:2.38);
     const gt=car?.kind==='sport',suv=utilityBody(car?.kind),classic=car?.kind==='classic';
     for(let s of [-1,1]){
       const x=(classic?.581:rear?.695:.61)*s;
       const h=classic?.664:rear?(suv?1.02:gt?.849:.79):suv?.87:gt?.533:.67;
       const strength=power[(rear?2:0)+(s>0?1:0)];
       const a=(rear?.068+brake*.66+night*.48:night*.99*(o.vehicle?.[1]??1))*strength;
       dot(o.x+x*cs+z*sn,o.y+h,o.z+z*cs-x*sn,rear?1.65:2.45,
         rear?1:.706,rear?.031:.862,rear?.011:1,a);
     }
     if(o.reverse){
       const spread=gt?.81:classic?.396:.465,h=gt?.793:classic?.492:suv?.982:.818;
       if(rear)for(let k of [-1,1])dot(o.x+k*spread*cs+z*sn,o.y+h,o.z+z*cs-k*spread*sn,1.135,.86,.925,1,(.36+.28*night)*power[k<0?2:3]);
       if(rearLevel>.01)sources.push([o.x+sn*4.058,o.y+.556,o.z+cs*4.058,5.73,.361*rearLevel,.413*rearLevel,.481*rearLevel]);
     }
     if(o.blink)for(let side of [-1,1]){
       if(o.blink!==2&&o.blink!==side)continue;
       const x=side*(classic?.756:.83);
       dot(o.x+x*cs+z*sn,o.y+(classic?.665:suv?.974:gt&&!rear?.506:.814),
         o.z+z*cs-x*sn,1.92,1,.355,.033,.86*power[(rear?2:0)+(x>0?1:0)]);
     }
     if(car?.kind==='police'&&car.responding){
       const flash=patrolLights(clock,car.serial);
       if(flash){
         const red=flash>0,x=flash*.34,z=.14;
         dot(o.x+x*cs+z*sn,o.y+1.73,o.z-x*sn+z*cs,4.81,red?1:.08,.136,red?.07:1,1.);
         sources.push([o.x,o.y+1.7,o.z,12,red?.87:.02,.039,red?.032:.97]);
       }
     }
     if(!car||abs(o.x-eye[0])+abs(o.z-eye[2])>84)continue;
     if(rearLevel>.01&&(night>.01||brake)&&(!car.route||rear)){
       const a=(night*.37+brake*.54)*rearLevel;
       sources.push([o.x+sn*2.65,o.y+.67,o.z+cs*2.65,3.92,a,.021*a,.008*a]);
     }
     const brightness=night*frontLevel;
     if(brightness>.01&&car.route)sources.push([o.x-sn*6.,o.y+.96,o.z-cs*6.,7.7,.61*brightness,.68*brightness,.783*brightness]);
   }
   if((eye[0]-gannet.x)**2+(eye[2]-gannet.z)**2<55**2){
     sources.push([gannet.x,gannet.y+gannet.lamp,gannet.z,8.114,.771,.492,.215]);
     for(let j=0;j<4;j++){
       const y=gannet.y+2.81+6.84*j,z=3.439-.314*j;
       if(abs(eye[1]-y)<8)for(const s of [-1,1])sources.push([gannet.x,y,gannet.z+s*(z-.196),5.961,.913,.562,.238]);
     }
     sources.push([gannet.x-5.241,gannet.y+2.17,gannet.z,4.367,.391,.249,.106]);
   }
   // Keep the two overhead lamps active when the gantry is behind
   // the lens. Both use the existing six nearest local light slots.
   if(night>.01&&abs(eye[0]-boxingClub.x)<42&&abs(eye[2]-boxingClub.z)<42){
     const {x,z,y}=boxingClub;
     sources.push([x-2.619,y+2.72,z+1.49,6.21,1.19*night,.876*night,.522*night],
       [x+2.619,y+2.72,z+1.49,6.163,.511*night,.828*night,1.131*night]);
   }
   for(const s of cam.sparks||[])dot(...s);
   const distance=p=>(p[0]-eye[0])**2+(p[1]-eye[1])**2+(p[2]-eye[2])**2;
   sources.sort((a,b)=>distance(a)-distance(b));
   lampColor.fill(0);lampPos.fill(0);
   for(let i=0;i<min(6,sources.length);i++){
     const [x,y,z,r,R,G,B]=sources[i];
     lampPos.set([x,y,z,1/(r*r)],i*4);lampColor.set([R,G,B],i*3);
   }
 }
 function drawPoints(matrix,focal,day){
   if(!count)return;
   gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);gl.depthMask(false);
   use(lights);
   gl.uniform1f(u.day,day);
   gl.uniformMatrix4fv(u.vp,false,matrix);gl.uniform1f(u.focal,focal);
   gl.bindVertexArray(pointVAO);gl.bindBuffer(gl.ARRAY_BUFFER,pointBuffer);
   gl.bufferSubData(gl.ARRAY_BUFFER,0,pointData,0,count);
   gl.drawArrays(gl.POINTS,0,count/8);gl.bindVertexArray(null);
   gl.depthMask(true);gl.disable(gl.BLEND);
 }
 gl.depthFunc(gl.LEQUAL);gl.clearDepth(1);
 const directions=[
   [[0,0,-1],[0,-1,0],[1,0,0]],[[0,0,1],[0,-1,0],[-1,0,0]],
   [[1,0,0],[0,0,1],[0,1,0]],[[1,0,0],[0,0,-1],[0,-1,0]],
   [[1,0,0],[0,-1,0],[0,0,1]],[[-1,0,0],[0,-1,0],[0,0,-1]]
 ];
 let frame=0,face=0,previousHour,farMatrix,previousEye,previousQuality;
 const projection=(eye,axes,lens)=>viewMatrix(eye,axes,1/lens[0],1/lens[1],1.00032,-.16003,true);
 function render(objects,cam,hour,time,settings={}){
   clock=time;
   const w=canvas.width,h=canvas.height,aspect=w/h,fov=Math.tan(cam.fov/2);
   const axes=lightBasis(cam.yaw,cam.pitch,cam.roll),eye=cam.pos,lens=[aspect*fov,fov],forward=axes[2];
   const view=projection(eye,axes,lens),frustum=viewPlanes(axes,lens);
   const quality=settings.quality??1,rain=settings.rain??0,wet=settings.wet??rain;
   const instant=previousHour===undefined||abs(hour-previousHour)>.1||previousQuality!==quality||
     hypot(previousEye[0]-eye[0],previousEye[2]-eye[2])>19||main.w!==w||main.h!==h;
   previousHour=hour;previousEye=eye;previousQuality=quality;
   const angle=(hour-6.25)*PI/12,alt=sin(angle),day=clamp((alt+.145)*5.32);
   const dusk=1-clamp((alt-.117)*2.59);
   // Morning throws shadows inland. The low evening sun grazes Ocean
   // Drive and the moon rises beyond the water after the blue hour.
   const east=clamp(.5+cos(angle)*.535),moon=clamp((-alt-.094)*5.26);
   const path=mix(.328,1.914,east)+moon*.423;
   const elevation=mix(alt*1.202,-alt*.74,moon);
   const sun=[sin(path)*cos(elevation),sin(elevation),-cos(path)*cos(elevation)];
   const light=norm([sun[0],max(.39,sun[1]*1.29),sun[2]]);
   const focus=cam.subject||[eye[0]+forward[0]*6,1.22,eye[2]+forward[2]*6];
   const night=max(1-day,rain*.31);
   if(!irradiance){
     irradiance=fillTexture(1024,streetIrradiance(objects));
     for(const {g} of objects)if(g.lighting)interiorsLit.set(g.lighting.kind,g.lighting.bounds);
   }
   updateAtlas();
   main.resize(w,h);
   const probeSize=[96,160,256][quality];
   probe.resize(probeSize,probeSize);
   const scale=quality===2?.55:quality===1?.38:.25;
   plane.resize(max(1,round(w*scale)),max(1,round(h*scale)));
   for(let i=0;i<4;i++){
     const div=i>=2?10:4;
     blurred[i].resize(max(1,round(w/div)),max(1,round(h/div)));
   }
   function common(camera=eye,b=axes,field=lens){
     gl.uniform1f(u.time,time);gl.uniform1f(u.day,day);gl.uniform1f(u.dusk,dusk);
     gl.uniform1f(u.rain,rain);gl.uniform1f(u.wet,wet);gl.uniform1f(u.immersion,cam.submerged||0);
     gl.uniform3fv(u.subject,focus);gl.uniform3fv(u.sun,sun);gl.uniform3fv(u.eye,camera);gl.uniform3fv(u.light,light);
     gl.uniform2fv(u.lens,field);gl.uniformMatrix3fv(u.basis,false,b.flat());
     sampler('atlas',0,atlas);sampler('surface',1,surface);sampler('irradiance',2,irradiance);
   }
   function background(camera,b,field){
     gl.disable(gl.DEPTH_TEST);
     use(sky);common(camera,b,field);quad();gl.enable(gl.DEPTH_TEST);
   }
   const closeRange=[74,124,172][quality]*clamp(.58/fov,.7,4);
   function meshes(pr,matrix){
     reduceFacade=pr===reflection;
     drawRange=pr===city?closeRange:pr===depth?47:30;
     use(pr);lastTravel=lastMotion=null;lastVehicle=null;lastTrim=null;lastDirt=undefined;lastDamage=undefined;
     sampler('leaves',10,leaves);
     gl.uniform1f(u.time,time);gl.uniformMatrix4fv(u.vp,false,matrix);
   }
   const visible=[],decals=[],casters=[],surroundings=[],planar=[],foreground=[];
   for(const o of objects){
     if(!o.g.n||cam.submerged&&!o.sub&&!o.g.shore&&!o.g.yacht)continue;
     const dx=o.x-eye[0],dz=o.z-eye[2],ds=dx*dx+dz*dz,r=o.r;
     // The view from the wheel can see past the nearest block. Retain
     // entire facades instead of leaving gaps behind the hotel roofs.
     const skyline=eye[1]>9&&(o.g.front||r>=44&&o.far>180);
     if(ds>(r+min(487,skyline?481:o.far||487))**2)continue;
     if(o.display&&dx*o.display.sn+dz*o.display.cs>1.68)continue;
     if(o.cabin){visible.push(o);continue}
     if(!o.flat&&!o.decal){
       if(ds<(r+267)**2&&(!o.display||ds<29*29))casters.push(o);
       if(!o.display&&ds<(r+108)**2&&!o.self&&(!o.g.car||abs(o.x-focus[0])+abs(o.z-focus[2])>1.8))surroundings.push(o);
     }
     if((cam.cockpit||cam.helmet)&&o.flat&&!o.decal&&ds<(r+110)**2)surroundings.push(o);
     if(clipped(frustum,o,dx,o.y-eye[1],dz))continue;
     if(o.decal)decals.push(o);else{
       if(o.lensAlpha==null)visible.push(o);
       else if(o.lensAlpha>.004)foreground.push(o);
       if(!o.flat&&ds<(r+210)**2)planar.push(o);
     }
   }
   function shadow(t,reach,shift,far){
     const center=[eye[0]+forward[0]*shift,2,eye[2]+forward[2]*shift];
     const front=light.map(v=>-v),right=norm(cross(front,[0,1,0])),up=cross(right,front);
     const m=viewMatrix(center,[right,up,front],1/reach,1/reach,1/(far?390:195),0,false);
     for(const i of [12,13])m[i]=round(m[i]*t.w*.5)*2/t.w;
     select(t);gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
     meshes(depth,m);reduceFacade=far;
     for(const o of casters){
       if(far&&(o.r<4||o.far<157))continue;
       if(shadowCaster(o,center,right,up,reach+.353))draw(o);
     }
     return m;
   }
   const sm=shadow(closeShadow,48,15,false);
   if(instant||frame%[18,9,5][quality]===0)farMatrix=shadow(farShadow,173,74,true);

   function reflected(origin,b,field,items,cut){
     gl.clear(gl.DEPTH_BUFFER_BIT);
     background(origin,b,field);
     let matrix=projection(origin,b,field);
     meshes(reflection,matrix);common(origin,b,field);
     gl.uniform1f(u.cut,cut);
     const planes=viewPlanes(b,field);
     for(let o of items){
       if(!clipped(planes,o,o.x-origin[0],o.y-origin[1],o.z-origin[2]))draw(o);
     }
     return matrix;
   }
   if(!cam.submerged&&(instant||quality>0||frame%3===0)){
     select(probe);
     for(let i=0;i<(instant?6:quality===2?2:1);i++){
       gl.framebufferTexture2D(F,gl.COLOR_ATTACHMENT0,gl.TEXTURE_CUBE_MAP_POSITIVE_X+face,probe.tex,0);
       const b=directions[face];
       reflected(focus,b,[1,1],surroundings,-10.);
       face=(face+1)%6;
     }
     bind(0,probe.tex,C);gl.generateMipmap(C);
   }
   const mirrorPlane=cam.wake||!cam.headlamp&&eye[0]>41?-.42:wet>.1||night>.01?-.034:-.42;
   const waterInView=eye[0]>-70||eye[0]<-342||abs(eye[2])>292;
   const mirrorEnabled=!cam.submerged&&quality>0&&(waterInView||wet>.01||night>.01||cam.pools?.[3]>0);
   let mirrorVP=view;
   if(mirrorEnabled){
     select(plane);
     const origin=[eye[0],mirrorPlane*2-eye[1],eye[2]];
     mirrorVP=reflected(origin,axes.map(v=>[v[0],-v[1],v[2]]),lens,planar,.09);
     bind(0,plane.tex);gl.generateMipmap(T);
   }
   if(cam.cockpit||cam.helmet){
     const config=cam.cockpit||cam.helmet;
     if(dash.draw(config,settings,time)){
       bind(0,displayTexture);
       gl.texSubImage2D(T,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,dash.canvas);
       gl.generateMipmap(T);
     }
     const rw=[256,448,672][quality];rear.resize(rw,round(rw/3.54));
     select(rear);
     const b=lightBasis(config.yaw+PI,-.071);
     const behind=surroundings.filter(o=>b[2][0]*(o.x-eye[0])+b[2][2]*(o.z-eye[2])>-o.r);
     reflected(eye,b,[.946,.267],behind,-10);
   }
   if(cam.rear?.rect){
     const q=cam.rear;
     const b=lightBasis(q.yaw,q.pitch),rw=[288,456,648][quality];
     bumper.resize(rw,round(rw/2.4));select(bumper);
     // The normal view is culled forwards. Include the road and the
     // traffic directly behind, without the player's own body or cockpit.
     const behind=objects.filter(o=>!o.self&&!o.cabin&&!o.decal&&
       (o.x-q.pos[0])**2+(o.z-q.pos[2])**2<(o.r+89)**2&&
       b[2][0]*(o.x-q.pos[0])+b[2][2]*(o.z-q.pos[2])> -o.r-2);
     reflected(q.pos,b,[1.395,.58125],behind,-10);
   }
   // Prime depth with nearby opaque geometry before lighting the street.
   // On a busy sidewalk a single pixel can be inside the driver, several
   // garments, storefronts and buildings. Shade only its visible surface.
   // Reuse the exact camera, poses, wheel deformation and model detail.
   select(main);gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
   meshes(depth,view);gl.uniform1f(u.rain,rain);
   drawRange=closeRange;
   gl.colorMask(false,false,false,false);
   for(const o of visible){
     if(o.flat||o.g.yacht||(o.x-eye[0])**2+(o.z-eye[2])**2>(o.r+65)**2)continue;
     draw(o,true);
   }
   gl.colorMask(true,true,true,true);
   meshes(city,view);common();
   gl.uniformMatrix4fv(u.sm,false,sm);gl.uniformMatrix4fv(u.fm,false,farMatrix);
   gl.uniformMatrix4fv(u.mirrorVP,false,mirrorVP);
   gl.uniform1f(u.mirrorPlane,mirrorPlane);gl.uniform1f(u.mirrorEnabled,+mirrorEnabled);
   gl.uniform3fv(u.probePos,focus);
   sampler('nearMap',3,closeShadow.tex);sampler('farMap',4,farShadow.tex);
   sampler('probe',5,probe.tex,C);sampler('mirrorTex',6,plane.tex);sampler('interiors',7,interiors);
   sampler('rearView',8,rear.tex);sampler('display',9,displayTexture);
   gl.uniform4fv(u.dinerRoom,interiorsLit.get('diner')||still);
   gl.uniform4fv(u.gameRoom,interiorsLit.get('arcade')||still);
   let shopLight=still;
   for(const site of marketSites){
     if(abs(eye[0]-site.x)+abs(eye[2]-site.z)>84)continue;
     shopLight=interiorsLit.get(site.id)||still;break;
   }
   gl.uniform4fv(u.shopRoom,shopLight);
   gl.uniform4fv(u.lobbyRoom,interiorsLit.get('lobby')||still);
   gl.uniform4fv(u.tailLight,cam.tailLight||still);
   gl.uniform4fv(u.playerLights,cam.damage?.lamps||intact);
   gl.uniform4fv(u.headlamp,cam.headlamp||still);gl.uniform1f(u.patrol,cam.patrol||0);
   gl.uniform4fv(u.wash,cam.pools||emptyWash);
   let berth=0;
   for(const o of objects){
     if(!o.g.yacht||o.g.petrel||o.self||(o.x-eye[0])**2+(o.z-eye[2])**2>186**2)continue;
     const k=o.g.kestrel;
     shipping.set([o.x,o.z,sin(o.a),cos(o.a),k?1.258:2.27,k?4.09:7.63,o.motion?.[0]||0,o.motion?.[1]||0],berth*8);
     if(++berth>=8)break;
   }
   gl.uniform1i(u.hullCount,berth);
   if(berth)gl.uniform4fv(u.hulls,shipping,0,berth*8);
   gl.uniform4fv(u.breaker,cam.breaker||still);
   gl.uniform1f(u.wakeKind,cam.wake?.kind||0);
   if(cam.wake)gl.uniform4fv(u.bowTrail,cam.wake.trail);
   points(visible,eye,night,cam);
   gl.uniform4fv(u.pointLight,lampPos);gl.uniform3fv(u.pointColor,lampColor);
   gl.uniform1f(u.signalPhase,2);
   for(const o of visible)draw(o,true);
   // The sky triangle has depth 1. Keep LEQUAL enabled so it only
   // fills uncovered pixels. Transparent decals still go on top.
   use(sky);common();quad();use(city);
   gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);
   gl.depthMask(false);
   for(let o of decals){gl.uniform1f(u.decalFade,o.alpha??.68);draw(o)}
   gl.depthMask(true);gl.disable(gl.BLEND);
   if(foreground.length){
     // Resolve the nearest cloth or skin surface before blending. The
     // normal shadow and reflection passes still use the complete body.
     gl.colorMask(false,false,false,false);
     for(const o of foreground)draw(o,true);
     gl.colorMask(true,true,true,true);
     gl.enable(gl.BLEND);
     gl.blendFuncSeparate(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA,gl.ZERO,gl.ONE);
     for(const o of foreground){
       gl.blendColor(0,0,0,o.lensAlpha);draw(o,true);
     }
     gl.disable(gl.BLEND);
   }
   drawPoints(view,h/(2*fov),day);
   gl.disable(gl.DEPTH_TEST);
   use(bloom);
   for(let i=0;i<4;i++){
     const t=blurred[i];select(t);sampler('source',0,i?blurred[i-1].tex:main.tex);
     gl.uniform1f(u.extract,i===0?1:0);
     gl.uniform2f(u.axis,i%2?0:1.06/t.w,i%2?1.06/t.h:0);quad();
   }
   select(null);use(finish);common();
   if(cam.indoor)gl.uniform1f(u.rain,0);
   sampler('frameTex',0,main.tex);sampler('depthTex',1,main.z);
   sampler('bloomTex',2,blurred[1].tex);sampler('veilTex',3,blurred[3].tex);
   gl.uniform2f(u.pixel,1/w,1/h);
   gl.uniform1f(u.exposure,settings.exposure??1);gl.uniform1f(u.focused,settings.focus??0);
   gl.uniform1f(u.speed,settings.reduceMotion?0:clamp(((cam.speed??0)-22)/43)*.72);
   const facing=cam.cockpit?.yaw||0;
   gl.uniform2f(u.washing,cam.cockpit?.soap||0,cam.cockpit?.rinse||0);
   gl.uniform3f(u.windshield,cos(facing),sin(facing),cam.cockpit?(settings.reduceMotion?.5:1):0);
   gl.uniform4fv(u.fracture,cam.damage?.crack||still);
   gl.uniform1f(u.quality,quality);gl.uniform1f(u.aspect,aspect);
   let z=dot(sun,forward);
   gl.uniform2f(u.solar,z>0?.5+.5*dot(sun,axes[0])/(lens[0]*z):-1,z>0?.5+.5*dot(sun,axes[1])/(lens[1]*z):-1);
   quad();
   if(cam.rear?.rect){
     const {rect,bend,width,rise,overhang,clearance,side}=cam.rear;
     gl.viewport(...rect);
     use(parking);sampler('rearView',0,bumper.tex);
     gl.uniform4f(u.track,rise,bend,width,-.281);
     gl.uniform3f(u.alert,clearance,side,overhang);
     quad();gl.viewport(0,0,w,h);
   }
   frame++;
 }
 return render;
}
