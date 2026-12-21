'use strict';
// Tileable, seeded texture channels. They are generated once, stay local and
// retain fine detail through mipmapping, unlike a per-pixel screen-space hash.
function materialSheet(){
  const size=512, r=rng(141003), N=size*size;
  const bytes=new Uint8Array(N*4), fields=new Float32Array(N*3);
  for(let freq=4;freq<=256;freq*=2){
    const grid=Float32Array.from({length:freq*freq},()=>r()-.5);
    const scale=freq/size;
    for(let y=0;y<size;y++){
      const f=y*scale,j=floor(f),a=j*freq,b=(j+1)%freq*freq;
      let v=f-j;v*=v*(3-2*v);
      for(let x=0;x<size;x++){
        const g=x*scale,i=floor(g),k=(i+1)%freq;
        let u=g-i;u*=u*(3-2*u);
        const n=mix(mix(grid[a+i],grid[a+k],u),mix(grid[b+i],grid[b+k],u),v);
        const idx=(y*size+x)*3;
        fields[idx]+=n*pow(4/freq,.79);
        fields[idx+1]+=n*(freq<=32?freq/32:32/freq);
        if(freq>=64)fields[idx+2]+=n*(freq/256);
      }
    }
  }
  for(let i=0;i<N;i++){
    const t=i*4;
    bytes[t]=clamp(128+fields[i*3]*180,0,255);
    bytes[t+1]=clamp(128+fields[i*3+1]*168,0,255);
    bytes[t+2]=clamp(116+fields[i*3+2]*152+96*(r()-.5)+(r()<.07?58:0),0,255);
    bytes[t+3]=255;
  }
  // Alpha holds asphalt repairs. Wrap the walks at both edges of the tile.
  function crack(x,y,angle,length,weight,branch){
    for(let j=0;j<length;j++){
      angle+=(r()-.5)*.96;
      x+=cos(angle);y+=sin(angle);
      let xx=round(x)&511,yy=round(y)&511,i=(yy*size+xx)*4+3;
      bytes[i]=min(bytes[i],255-weight*(.45+r()*.55));
      if(weight>145)bytes[(yy*size+((xx+1)&511))*4+3]=174;
      if(branch&&r()<.032)crack(x,y,angle+(r()>.5?1:-1),10+50*r(),82,false);
    }
  }
  for(let i=0;i<9;i++)crack(r()*size,r()*size,r()*TAU,40+130*r(),89+r()*98,true);
  return bytes
}

// Rasterize static pools once in world metres. Lighting remains fixed to
// storefronts and lamp heads as the view moves. No per-light draw calls.
function streetIrradiance(objects){
  const N=1024, data=new Uint8ClampedArray(N*N*4);
  function stamp(x,z,radius,c){
    const X=x+864,Z=z+512;
    for(let j=max(0,floor(Z-radius));j<=min(N-1,Z+radius);j++){
      for(let i=max(0,floor(X-radius));i<=min(N-1,X+radius);i++){
        let f=max(0,1-((i+.5-X)**2+(j+.5-Z)**2)/(radius*radius));
        const k=(i+j*N)*4;
        f*=f;
        for(let ch=0;ch<c.length;ch++)data[k+ch]+=f*c[ch];
      }
    }
  }
  for(const o of objects){
    const {x,z,a,g}=o;
    if(g.lamp){
      const X=x+sin(a)*2.9,Z=z+cos(a)*2.9;
      stamp(X,Z,17,[123,93,59]);stamp(X,Z,8,[78,73,52]);
    }
    if(g.front){
      const {w,d,tint}=g.front,cs=cos(a),sn=sin(a);
      for(let j=-1;j<=1;j++){
        const X=x+sn*(d/2+1.1)+cs*w*.33*j,Z=z+cs*(d/2+1.1)-sn*w*.33*j;
        stamp(X,Z,10,[55,43,32]);stamp(X,Z,14,tint.map(v=>v*54));
      }
      // Pavement contact at the foot of each structure.
      for(let i=-w/2;i<=w/2;i+=2.25)for(let j of [-1,1])
        stamp(x+cs*i+sn*j*d/2,z-sn*i+cs*j*d/2,3.7,[0,0,0,88]);
      for(let i=-d/2;i<=d/2;i+=2.25)for(let j of [-1,1])
        stamp(x+sn*i+cs*j*w/2,z+cs*i-sn*j*w/2,3.7,[0,0,0,88]);
    }
    if(g.tree)stamp(x,z,2.4,[0,0,0,177]);
    if(g.glow)stamp(x,z,g.glow[0],g.glow.slice(1));
  }
  return new Uint8Array(data.buffer)
}

// Fabricate curved normals only on adjacent clear-coat panels. Hard folds,
// small trim and wheel edges keep their individual face normals.
function motionData(g){
  if(!g.car&&!g.parts)return null;
  const a=g.data, extra=new Float32Array(g.n/9*4), vertices=new Map();
  if(g.car)for(let i=0;i<a.length;i+=27){
    if(a[i+6]!==-1&&a[i+6]!==2)continue;
    const A=a.subarray(i,i+3),B=a.subarray(i+9,i+12),C=a.subarray(i+18,i+21);
    const n=norm(cross(sub(B,A),sub(C,A)));
    for(let j=i;j<i+27;j+=9){
      const k=round(a[j]*1000)+','+round(a[j+1]*1000)+','+round(a[j+2]*1000)+':'+a[j+6];
      if(!vertices.has(k))vertices.set(k,[]);
      vertices.get(k).push([j/9*4,n]);
    }
  }
  for(let group of vertices.values())for(let [i,n] of group){
    let s=[0,0,0];
    for(let [,q] of group){
      const w=dot(n,q);
      if(abs(w)>.72)for(let j=0;j<3;j++)s[j]+=q[j]*Math.sign(w);
    }
    extra.set([...norm(s),4],i)
  }
  for(let [start,end,kind,x,y,z] of g.parts||[]){
    for(let i=start*4;i<end*4;i+=4){
      extra[i]=x;extra[i+1]=y;extra[i+2]=z;extra[i+3]=kind;
    }
  }
  return extra
}

