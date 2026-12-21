'use strict';
const atmos=`
uniform float time,day,dusk;
uniform vec3 sun,light,eye;
uniform mat3 basis;
uniform vec2 lens;
float hash(vec2 p){vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){vec2 w=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(w),hash(w+vec2(1,0)),f.x),mix(hash(w+vec2(0,1)),hash(w+1.),f.x),f.y);}
vec3 horizon(){return mix(vec3(.155,.15,.32),mix(vec3(.74,.92,1.),vec3(1.04,.635,.566),dusk),day);}
vec3 skyTint(vec3 d){
 float h=max(d.y,0.);
 vec3 high=mix(vec3(.025,.033,.128),mix(vec3(.12,.55,.88),vec3(.32,.33,.72),dusk),day);
 vec3 mid=mix(vec3(.19,.19,.44),mix(vec3(.4,.79,.99),vec3(1.,.48,.63),dusk),day);
 vec3 col=mix(horizon(),mix(mid,high,smoothstep(.08,.56,h)),smoothstep(0.,.23,h));
 float l=length(sun-d);
 col+=vec3(1.,.55,.175)*day*(.58*exp(-l*4.5)+.38*exp(-l*12.));
 return col;
}
`;
const skyVert=`#version 300 es
out vec2 screen;
void main(){screen=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(screen,1.,1.);}`;
const skyFrag=`#version 300 es
precision highp float;
in vec2 screen;
out vec4 frag;
${atmos}
void main(){
 vec3 d=normalize(basis*vec3(screen*lens,1.));float h=max(d.y,0.);
 vec3 rgb=skyTint(d);float l=length(sun-d);
 vec2 p=d.xz/(h+.062);p.y*=2.5;p.x+=time*.012;p+=noise(p*1.5)*.14;
 float n=.56*noise(p*1.72)+.27*noise(p*3.7)+.12*noise(p*8.)+.05*noise(p*18.);
 float cloud=smoothstep(.525,.715,n)*smoothstep(.0,.13,h)*.8;
 vec3 c=mix(vec3(.25,.2,.44),mix(vec3(.99,.99,1.),mix(vec3(1.24,.73,.58),vec3(.77,.39,.62),smoothstep(.55,.85,n)),dusk),day);
 rgb=mix(rgb,c+vec3(.45,.34,.08)*exp(-l*3.),cloud);
 rgb=mix(rgb,mix(vec3(.88,.95,1.),vec3(1.4,1.18,.77),day),1.-smoothstep(.052,.054,l));
 float star=hash(floor(d.xy*700.));rgb+=smoothstep(.9985,1.,star)*smoothstep(.06,.4,h)*(1.-day)*.85;
 rgb+=(hash(gl_FragCoord.xy)-.5)*.009;frag=vec4(rgb,1.);
}`;
const vertexSrc=`#version 300 es
layout(location=0) in vec3 pos;
layout(location=1) in vec4 color;
layout(location=2) in vec2 uv;
uniform mat4 vp;
uniform vec4 pose;
uniform float base;
out vec4 tint;
out vec3 world;
out vec2 tex;
void main(){
 world=vec3(dot(pos.xz,pose.zw)+pose.x,pos.y+base,dot(pos.zx,vec2(pose.z,-pose.w))+pose.y);
 tint=color;tex=uv;gl_Position=vp*vec4(world,1.);
}`;
const fragmentSrc=`#version 300 es
precision highp float;
in vec4 tint;
in vec3 world;
in vec2 tex;
uniform sampler2D atlas;
uniform mat4 sm;
uniform vec4 headlamp;
uniform float patrol;
uniform highp sampler2DShadow depthMap;
out vec4 frag;
${atmos}
float shadows(vec3 n){
 vec3 pos=(sm*vec4(world+n*.055,1.)).xyz*.5+.5;
 float edge=max(abs(pos.x-.5),abs(pos.y-.5));
 if(edge>.499)return 1.;
 pos.z-=.00028;
 float a=.25*(textureOffset(depthMap,pos,ivec2(-1,-1))+textureOffset(depthMap,pos,ivec2(-1,1))+textureOffset(depthMap,pos,ivec2(1,-1))+textureOffset(depthMap,pos,ivec2(1,1)));
 return mix(a,1.,smoothstep(.402,.49,edge));
}
void main(){
 vec3 n=normalize(cross(dFdx(world),dFdy(world)));
 vec3 dir=world-eye;float dist=length(dir);dir/=max(dist,.001);
 float mode=floor(tint.a+.5);
 vec3 rgb=tint.rgb;
 float alpha=1.;
 float incidence=max(dot(n,light),0.);
 float shadow=shadows(n);
 float facing=incidence*shadow;
 vec3 ambience=mix(vec3(.325,.34,.57),mix(vec3(.73,.78,.86),vec3(.81,.71,.86),dusk),day);
 vec3 sunlight=mix(vec3(.28,.28,.46),mix(vec3(.46,.44,.35),vec3(.68,.44,.235),dusk),day);
 vec3 lit=ambience*(.87+.135*n.y)+sunlight*facing;
 float glow=pow(max(0.,dot(dir,sun)),24.);
 if(mode>=9.5){
  float i=mode-10.;
  vec2 t=(vec2(mod(i,8.),floor(i/8.))+tex*vec2(.992,.97)+vec2(.004,.015))/vec2(8.,32.);
  rgb=texture(atlas,t).rgb*(.72+.36*lit);
 }else if(mode==4.){
   vec2 s=world.xz;float wave=noise(s*vec2(1.4,6.)+vec2(time*.72,time*.35));
   float chop=noise(s*vec2(.6,1.5)-time*.37)+.36*wave;
   vec3 ref=reflect(dir,normalize(vec3(.14*wave-.07,1.,chop*.21-.135)));
   float refl=smoothstep(.89,.999,dot(ref,sun));
   rgb=mix(mix(vec3(.03,.12,.23),vec3(.035,.62,.68),day),skyTint(ref),.19+.46*smoothstep(8.,240.,dist));
   rgb+=vec3(.13,.22,.19)*(chop-.4)+vec3(1.,.7,.31)*refl*(.25+.85*wave);
   float crest=abs(world.x-48.-1.9*sin(time*1.4+s.y*.16)-wave);
   rgb+=vec3(.75,.83,.85)*max(0.,1.-crest*.35)*wave;
 }else if(mode==1.){
   rgb*=1.14+.14*(1.-day);
 }else if(mode==6.){
   alpha=.62*(1.-smoothstep(.2,.52,length(tex-.5)));
 }else{
   if(mode==3.||mode==5.||mode==7.){
     vec2 s=world.xz;
     float stain=noise(s*.34)*.55+noise(s*1.63)*.34+noise(s*6.3)*.11-.43;
     float grain=(hash(floor(s*105.))-.5)*max(0.,1.-dist*.018);
     rgb+=stain*.092+grain*.071;
     if(mode==3.){
       float spec=pow(max(dot(reflect(dir,n),normalize(vec3(sun.x,max(sun.y,.18),sun.z))),.0),15.);
       rgb+=vec3(.3,.165,.075)*spec*(.62+stain+grain*.3)*day*shadow;
     }else if(mode==7.){
       vec2 a=abs(fract(s*.5)-.5);float b=max(a.x,a.y);
       rgb*=1.-.17*smoothstep(.485,.498,b)*(1.-smoothstep(15.,55.,dist));
     }
   }
   rgb*=lit;
   if(mode==2.){
    vec3 r=reflect(dir,n);
    float grazing=pow(1.-max(0.,dot(n,-dir)),3.);
    float spec=pow(max(0.,dot(r,sun)),180.)*shadow;
    vec3 shine=skyTint(r)*smoothstep(-.16,.26,r.y);
    float glass=step(tint.r*.99,tint.b)*step(.075,tint.b);
    rgb=rgb*(1.0-.28*glass)+shine*(.095+.37*grazing+glass*.26)+spec*vec3(1.,.85,.62);
    rgb+=.12*vec3(.75,.65,.6)*pow(max(dot(r,light),0.),22.)*shadow;
    if(glass>.0&&world.y>3.){
      vec2 win=floor(vec2((world.x+world.z)*.42,world.y*.3));
      rgb+=vec3(1.,.7,.38)*step(.72,hash(win))*(1.-day)*.88;
    }
   }
   if(mode==8.)rgb+=vec3(1.,.69,.26)*(1.-day)*.75;
   if(mode==9.)rgb*=.55+abs(sin(tex.x*16.))*.45;
 }
 vec2 delta=world.xz-headlamp.xy;
 float path=dot(delta,headlamp.zw);
 float side=abs(dot(delta,vec2(-headlamp.w,headlamp.z)));
 float nearRoad=1.-smoothstep(.3,2.8,abs(world.y));
 float beam=smoothstep(1.7,3.1,path)*(1.-smoothstep(7.,28.,path))*(1.-smoothstep(1.1,2.1,side/(.9+.113*max(0.,path))));
 rgb+=vec3(.47,.42,.29)*nearRoad*beam*(1.-day);
 float siren=patrol*nearRoad*(1.-smoothstep(.3,11.,length(delta)));
 rgb+=siren*mix(vec3(.19,.018,.01),vec3(.01,.04,.25),step(.5,fract(time*3.)));
 float fog=1.-exp(-dist*(.00195+.0014*(1.-day)));
 fog=max(fog,smoothstep(305.,495.,dist));
 vec3 haze=mix(horizon(),vec3(1.1,.81,.56),glow*day*.82);
 rgb=mix(rgb,haze,fog);
 rgb+=vec3(.16,.073,.019)*glow*day*(.25+.75*smoothstep(10.,170.,dist));
 frag=vec4(rgb,alpha);
}`;

function renderer(canvas){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:false});
 if(!gl)throw Error('WebGL 2 is unavailable. Enable hardware acceleration to play.');
 function program(vs,fs){
  const p=gl.createProgram();
  for(let [type,code] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   let s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s);
  }
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  let loc={light:null,eye:null,basis:null,lens:null};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){let k=gl.getActiveUniform(p,i).name;loc[k]=gl.getUniformLocation(p,k)}
  return {p,loc}
 }
 const sky=program(skyVert,skyFrag),city=program(vertexSrc,fragmentSrc),depth=program(vertexSrc,'#version 300 es\nprecision highp float;void main(){}');
 const atl=gl.createTexture(), sheet=document.createElement('canvas');sheet.width=2048;sheet.height=2048;let written=0;
 function updateAtlas(){
  if(written===labelList.length)return;
  let b=sheet.getContext('2d');b.textAlign='center';b.textBaseline='middle';
  for(;written<labelList.length;written++){
   const [t,fg,bg]=labelList[written],x=written%8*256,y=floor(written/8)*64;
   b.fillStyle=bg.replace(/^[!+]/,'');b.fillRect(x,y,256,64);
   b.fillStyle=fg.replace(/^[!+]/,'');b.font='900 47px Arial, sans-serif';
   b.fillText(t,x+128,y+34,232)
  }
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,atl);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sheet);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D);
 }
 const shadowSize=2048,db=gl.createTexture(),fb=gl.createFramebuffer();
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,db);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,shadowSize,shadowSize);
 for(let [key,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,key,v);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,db,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 const gpu=new WeakMap();
 function upload(geo){
  let m=gpu.get(geo);if(m)return m;
  let vao=gl.createVertexArray();gl.bindVertexArray(vao);let buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,geo.data,gl.STATIC_DRAW);
  for(let [i,n,off] of [[0,3,0],[1,4,12],[2,2,28]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,36,off)}
  m={vao,count:geo.n/9};gpu.set(geo,m);return m
 }
 let u;
 function use(pr){gl.useProgram(pr.p);u=pr.loc}
 function draw(o){
   if(!o.mesh)o.mesh=upload(o.g);
   gl.uniform4f(u.pose,o.x,o.z,cos(o.a),sin(o.a));gl.uniform1f(u.base,o.y);
   gl.bindVertexArray(o.mesh.vao);gl.drawArrays(gl.TRIANGLES,0,o.mesh.count)
 }
 gl.depthFunc(gl.LEQUAL);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 function render(objects,cam,hour,time){
  let w=canvas.width,h=canvas.height,fov=Math.tan(cam.fov/2),axes=lightBasis(cam.yaw,cam.pitch),eye=cam.pos;
  let angle=(hour-6.25)*PI/12,alt=sin(angle),day=clamp((alt+.14)*6),dusk=1-clamp((alt-.115)*2.65);
  let sun=norm([.315,max(.095,abs(alt)),-.96]),light=norm([.68,max(.55,alt*1.45),-.87]);
  let forward=axes[2],view=viewMatrix(eye,axes,h/w/fov,1/fov,1.00032,-.16003,true);
  let sp=[eye[0]+forward[0]*19,2,eye[2]+forward[2]*19],sf=light.map(v=>-v),sr=norm(cross(sf,[0,1,0])),sm=viewMatrix(sp,[sr,cross(sr,sf),sf],1/62,1/62,1/180,0,false);
  updateAtlas();
  function common(){
   gl.uniform1f(u.time,time);gl.uniform1f(u.day,day);gl.uniform1f(u.dusk,dusk);gl.uniform3fv(u.sun,sun);gl.uniform3fv(u.eye,eye);gl.uniform3fv(u.light,light);
   gl.uniform2f(u.lens,fov*w/h,fov);gl.uniformMatrix3fv(u.basis,false,axes.flat())
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,shadowSize,shadowSize);gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
  use(depth);gl.uniformMatrix4fv(u.vp,false,sm);
  const visible=[],decals=[];
  for(let o of objects){
    if(!o.g.n)continue;
    let dx=o.x-eye[0],dz=o.z-eye[2],dist=hypot(dx,dz),r=o.r;
    if(dist>r+min(490,o.far||490)) continue;
    if(!o.flat&&dist<120+r)draw(o);
    if(dist>r+8){
     let along=dx*cos(cam.yaw-PI/2)+dz*sin(cam.yaw-PI/2),side=abs(dx*cos(cam.yaw)+dz*sin(cam.yaw));
     if(along < -r-4 || side>max(0,along)*fov*w/h*1.4+r*(2+fov*w/h)+6)continue
    }
    (o.decal?decals:visible).push(o)
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);
  use(sky);common();gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST);
  use(city);common();gl.uniformMatrix4fv(u.vp,false,view);gl.uniformMatrix4fv(u.sm,false,sm);gl.uniform1i(u.atlas,0);gl.uniform1i(u.depthMap,1);
  gl.uniform4fv(u.headlamp,cam.headlamp||[0,0,0,0]);gl.uniform1f(u.patrol,cam.patrol||0);
  for(let o of visible)draw(o);
  gl.enable(gl.BLEND);gl.depthMask(false);for(let o of decals)draw(o);gl.depthMask(true);gl.disable(gl.BLEND);gl.bindVertexArray(null)
 }
 return render;
}
