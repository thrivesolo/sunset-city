'use strict';
const PI=Math.PI, TAU=2*PI, {sin,cos,abs,floor,round,min,max,sqrt,hypot,atan2,pow}=Math;
const clamp=(x,a=0,b=1)=>min(b,max(a,x)), mix=(x,y,t)=>x+(y-x)*t, nearAngle=(x,y)=>atan2(sin(y-x),cos(y-x));
const ease01=x=>{x=clamp(x);return x*x*(3-2*x)};
const rng=seed=>()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
const sub=(a,b)=>a.map((p,i)=>p-b[i]), norm=a=>{let m=hypot(...a)||1;return a.map(p=>p/m)},cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x],dot=([a,b,c],[x,y,z])=>a*x+b*y+c*z;
const labelList=[], labelIDs=new Map(),colors=new Map();
// Positive modes retain the original geometry and Blender format. The additional
// WebGL finishes have a simpler equivalent in the CPU renderer and scene export.
const materialCodes=Object.freeze({
  '!':1,'+':2,'@':3,'~':4,'^':5,'_':6,'&':7,'*':8,'=':9,
  '%':-1, // automotive clear coat
  '$':-2, // curtain wall
  '?':-3, // living fronds
  '|':-4, // palm bark
  ':':-5, // thermoplastic road paint
  ';':-6, // vegetation
  '>':-7, // tail lamps
  '<':-8, // headlamps
  '[':-9, // traffic signal red, amber, green
  ']':-10,'{':-11,
  '}':-12, // retail glazing
  '-':-13, // tyre marks
  '/':-14, // unlit light pool
  ',':-15, // brushed metal
  '(':-16, // rear-view mirror
  ')':-17, // instrument panel
  'w':-18, // teak planks
  'f':-19,'g':-20,'y':-21, // foliage, red and yellow blossom
  'j':-22, // fountain jets
  'h':-23, // transparent safety glass
  'S':-40, // skin
  'T':-41, // cotton and denim
  'Y':-42, // hair
  'i':-39, // pedestrian signal
  'd':-38, // detectable warning tile
  'k':-37, // road with surveyed lateral coordinates
  'q':-35, // pinball steel
  'p':-36, // elevated pool
  's':-34, // lime stucco
  'n':-33, // glazing with floor-aligned room coordinates
  'm':-31, // painted masonry
  'v':-32, // signal cloth
  'l':-27, // sea floor
  'a':-28, // eelgrass
  'c':-29, // live coral
  'b':-30, // translucent arc swept by a propeller
  'u':-26, // aerated water at a broken main
  'r':-24,'t':-25 // reversing lights and turn indicators
});
function simpleMode(n){
 if(n< -42.5&&n> -44.5)return 6;
 return n===-33?2:n>=0?n:([0,2,2,0,0,0,0,1,1,0,0,1,2,0,0,2,2,0][-n]||0);
}
function colorInfo(c){
  if(colors.has(c)) return colors.get(c);
  let mode=materialCodes[c[0]]||0;
  let s=c.slice(mode?2:1);if(s.length===3)s=s.replace(/./g,'$&$&');
  let value=parseInt(s,16);
  if(!Number.isFinite(value))throw Error('Bad color '+c);
  let k=[(value>>16)/255,((value>>8)&255)/255,(value&255)/255,mode];
  colors.set(c,k);return k;
}
// Direct interleaved triangle data, with independent per-object transforms.
class Geometry{
 constructor(n=384){this.raw=new Float32Array(9*n);this.n=0;this.pose()}
 // Store only the ranges that need an extra vertex attribute (wheel hubs,
 // wheel spokes and suspended cabins). Static meshes keep their original stride.
 animate(kind, origin, build){
   const start=this.n/9;
   build();
   (this.parts??=[]).push([start,this.n/9,kind,...origin]);
 }
 pose(x=0,y=0,z=0,a=0){this.x=x;this.y=y;this.z=z;this.c=cos(a);this.s=sin(a);return this}
 vertex(p,col,u=0,v=0){
  let t=this.n, r=this.raw;
  if(t+9>r.length){this.raw=new Float32Array(2*r.length);this.raw.set(r);r=this.raw}
  r[t]=this.x+p[0]*this.c+p[2]*this.s;r[t+1]=this.y+p[1];r[t+2]=this.z+p[2]*this.c-p[0]*this.s;
  r[t+3]=col[0];r[t+4]=col[1];r[t+5]=col[2];r[t+6]=col[3];r[t+7]=u;r[t+8]=v;this.n=t+9;
 }
 tri(a,b,c,s){let k=colorInfo(s);this.vertex(a,k);this.vertex(b,k);this.vertex(c,k)}
 quad(a,b,c,d,s){
  let k=colorInfo(s);this.vertex(a,k,0,0);this.vertex(b,k,1,0);this.vertex(c,k,1,1);this.vertex(a,k,0,0);this.vertex(c,k,1,1);this.vertex(d,k,0,1)
 }
 box(x,y,z,w,h,d,col,yaw=0){
  let u=cos(yaw)*w*.5,v=-sin(yaw)*w*.5,p=sin(yaw)*d*.5,q=cos(yaw)*d*.5;
  const a=[x-u-p,y-h/2,z-v-q],b=[x+u-p,a[1],z+v-q],c=[x+u+p,a[1],z+v+q],e=[x-u+p,a[1],z-v+q],
   A=[a[0],y+h/2,a[2]],B=[b[0],A[1],b[2]],C=[c[0],A[1],c[2]],E=[e[0],A[1],e[2]];
  this.quad(a,b,c,e,col);this.quad(A,E,C,B,col);this.quad(e,c,C,E,col);this.quad(c,b,B,C,col);this.quad(b,a,A,B,col);this.quad(a,e,E,A,col)
 }
 rod(a,b,r,t,col,n=8){
  let dir=norm(sub(b,a)),u=norm(cross(dir,abs(dir[1])<.9?[0,1,0]:[1,0,0])),v=cross(dir,u),p,q;
  for(let i=0;i<=n;i++){
    let cs=cos(i*TAU/n),sn=sin(i*TAU/n),vec=u.map((x,j)=>x*cs+v[j]*sn);
    let P=a.map((x,j)=>x+r*vec[j]),Q=b.map((x,j)=>x+t*vec[j]);
    if(i){if(r&&t)this.quad(p,P,Q,q,col);else this.tri(p,r?P:Q,q,col);
    if(r)this.tri(a,P,p,col);if(t)this.tri(b,q,Q,col)}
    p=P;q=Q;
  }
 }
 ball(x,y,z,rx,ry,rz,col,n=8,m=5){
  let prev;for(let j=0;j<=m;j++){let row=[],theta=PI*(j/m-.5);
   for(let i=0;i<=n;i++){let u=TAU*i/n;row.push([x+rx*cos(theta)*cos(u),y+ry*sin(theta),z+rz*cos(theta)*sin(u)]);
    if(i&&j){if(j===1)this.tri(prev[i-1],row[i-1],row[i],col);else if(j===m)this.tri(prev[i-1],row[i],prev[i],col);else this.quad(prev[i-1],row[i-1],row[i],prev[i],col)}
   }prev=row;
  }
 }
 label(text,x,y,z,w,h,yaw,fg,bg,style){
   let key=JSON.stringify([text,fg,bg,style]),id=labelIDs.get(key);
   if(id==null){id=labelList.length;labelList.push([text,fg,bg,style]);labelIDs.set(key,id)}
   let u=cos(yaw)*w*.5,v=-sin(yaw)*w*.5,k=[1,1,1,10+id],a=[x-u,y+h*.5,z-v],b=[x+u,a[1],z+v],c=[b[0],y-h*.5,b[2]],d=[a[0],c[1],a[2]];
   if(style==='blade'){
     this.vertex(a,k,1,0);this.vertex(b,k,1,1);this.vertex(c,k,0,1);
     this.vertex(a,k,1,0);this.vertex(c,k,0,1);this.vertex(d,k,0,0);
   }else{
     this.vertex(a,k,0,0);this.vertex(b,k,1,0);this.vertex(c,k,1,1);
     this.vertex(a,k,0,0);this.vertex(c,k,1,1);this.vertex(d,k,0,1);
   }
 }
 plane(x,z,w,d,y,col){let a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2;this.quad([a,y,c],[b,y,c],[b,y,e],[a,y,e],col)}
 get data(){return this.raw.subarray(0,this.n)}
}
function lightBasis(yaw,pitch,roll=0){
 const r=[cos(yaw),0,sin(yaw)],f=[sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch)],u=cross(r,f);
 if(!roll)return [r,u,f];
 const a=cos(roll),b=sin(roll);
 return [r.map((v,i)=>v*a-u[i]*b),u.map((v,i)=>v*a+r[i]*b),f]
}
function viewMatrix(p,axes,xScale,yScale,zScale,zBias,persp){
 const [r,u,d]=axes,mat=new Float32Array(16);
 for(let i=0;i<4;i++){mat[i*4]=(i===3?-dot(p,r):r[i])*xScale;mat[i*4+1]=(i===3?-dot(p,u):u[i])*yScale;
 let z=i===3?-dot(p,d):d[i];mat[i*4+2]=z*zScale+(i===3?zBias:0);mat[i*4+3]=persp?z:(i===3?1:0)}
 return mat
}

// Construction buffers grow geometrically. Once the scene is assembled,
// retain its used portion and an upright envelope for each shared model.
// Moving boats are tested against a sphere by the renderer instead.
function finishScenery(objects){
  for(const {g} of objects){
    if(g.dynamic||!g.n||g.volume)continue;
    const d=g.raw;
    let low=Infinity,high=-Infinity,radius=0;
    for(let i=0;i<g.n;i+=9){
      low=min(low,d[i+1]);high=max(high,d[i+1]);
      radius=max(radius,d[i]*d[i]+d[i+2]*d[i+2]);
    }
    g.volume={r:sqrt(radius)+.56,mid:(low+high)/2,half:(high-low)/2+.68};
    if(g.n<d.length*.971)g.raw=g.data.slice();
    if(g.proxy)g.proxy.raw=g.proxy.data.slice();
  }
}
// Use the actual four sides of the camera frustum. A flat heading cone
// drops rooftops when the camera is looking down or the plane is banking.
function viewPlanes(axes,lens){
  const planes=[];
  for(let i=0;i<2;i++)for(let side of [-1,1]){
    const [x,y,z]=norm(axes[2].map((v,k)=>lens[i]*v+side*axes[i][k]));
    planes.push({x,y,z,h:abs(y),r:hypot(x,z)});
  }
  return planes;
}
function clipped(planes,o,dx,dy,dz){
  const v=o.g.volume;
  if(v&&!o.g.yacht&&!o.motion&&!(o.g.parts||o.g.wheel)){
    const up=dy+v.mid;
    for(let i=0;i<4;i++){
      const p=planes[i];
      if(p.x*dx+p.z*dz+p.y*up< -p.r*v.r-p.h*v.half)return true;
    }
  }else{
    // A turning wheel or swinging cabin can cover more than one height.
    const r=o.g.wheel?46:v?max(o.r+1,v.r+v.half+abs(v.mid)):o.r+4.61;
    for(let i=0;i<4;i++){
      const p=planes[i];
      if(p.x*dx+p.y*dy+p.z*dz< -r)return true;
    }
  }
  return false;
}

// Shadow passes are orthographic. A caster must overlap both projected
// axes of the light's footprint, even on the far side of an intersection.
// Keep a full spherical bound for moving assemblies, including the wheel.
function shadowCaster(o,center,right,up,extent){
  const g=o.g,v=g.volume;
  const fixed=v&&!g.yacht&&!o.motion&&!g.parts&&!g.wheel;
  const dx=o.x-center[0],dy=o.y-center[1]+(fixed?v.mid:0),dz=o.z-center[2];
  const r=fixed?v.r:g.wheel?46:v?max(o.r+1,v.r+v.half+abs(v.mid)):o.r+4.61;
  const a=abs(right[0]*dx+right[1]*dy+right[2]*dz);
  if(a>extent+r)return false;
  const b=abs(up[0]*dx+up[1]*dy+up[2]*dz);
  const h=fixed?sqrt(max(0,1-up[1]*up[1]))*r+abs(up[1])*v.half:r;
  return b<=extent+h;
}

// Keep one copy of the full building. Low-resolution reflection, rear-view
// and distant shadow targets can point at a subset of its original faces.
// Never simplify letters or the long lines that define a skyline silhouette.
function facadeIndices(g){
  if(!g.front||g.n<9000||g.dynamic)return;
  const count=g.n/9;
  const indices=count<=65535?new Uint16Array(count):new Uint32Array(count);
  let at=0;
  const a=g.raw;
  for(let i=0;i<g.n;i+=27){
    const x=a[i+9]-a[i],y=a[i+10]-a[i+1],z=a[i+11]-a[i+2];
    const u=a[i+18]-a[i],v=a[i+19]-a[i+1],w=a[i+20]-a[i+2];
    const area4=(y*w-z*v)**2+(z*u-x*w)**2+(x*v-y*u)**2;
    const mode=a[i+6];
    const important=mode===-33||mode===-2||mode===1||mode===8||mode>=10;
    if(!important&&area4<.0396&&x*x+y*y+z*z<6.25&&u*u+v*v+w*w<6.25)continue;
    indices[at++]=i/9;indices[at++]=i/9+1;indices[at++]=i/9+2;
  }
  if(at<.9*count&&at)return indices.subarray(0,at);
}
