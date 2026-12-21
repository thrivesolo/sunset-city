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
    if(g.pools)for(let [u,v,r,...rgb] of g.pools){
      stamp(x+cos(a)*u+sin(a)*v,z+cos(a)*v-sin(a)*u,r,rgb);
    }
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
  if(!g.car&&!g.parts&&!g.smoothFinish)return null;
  const a=g.data, extra=new Float32Array(g.n/9*4), vertices=new Map();
  if(g.car||g.smoothFinish)for(let i=0;i<a.length;i+=27){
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


// A contact sheet of original miniature interiors. Local wall coordinates and
// the view vector give these rooms parallax behind the reflective outer pane.
function makeInteriors(){
  const sheet=document.createElement('canvas');
  sheet.width=sheet.height=2048;
  const c=sheet.getContext('2d'),r=rng(86759);
  const pick=a=>a[floor(r()*a.length)];
  const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  const poly=(col,...p)=>{
    c.fillStyle=col;c.beginPath();
    for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    c.closePath();c.fill();
  };
  function gradient(x,y,h,a,b){
    const g=c.createLinearGradient(x,y,x,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g;
  }
  function glow(x,y,radius,color){
    let g=c.createRadialGradient(x,y,1,x,y,radius);g.addColorStop(0,color);g.addColorStop(1,'rgba(250,182,84,0)');
    box(x-radius,y-radius,radius*2,radius*2,g);
  }
  function pendant(x,h,brass){
    box(x-1,0,2,h,'#282226');
    poly(brass,x-21,h+9,x-7,h-6,x+7,h-6,x+21,h+9);
    box(x-19,h+9,38,3,'#fff3c6');glow(x,h+10,63,'#ffcc68cc');
  }
  function plant(x,y,s){
    c.save();c.translate(x,y);c.scale(s,s);
    for(let i=0;i<30;i++){
      const d=r()-.5,v=r()*72;
      poly(pick(['#314632','#687043','#325637','#233632']),-3,0,d*64,-v-32,d*18,-v,1,0);
    }
    poly('#c6774c',-19,-28,19,-28,12,0,-12,0);
    box(-21,-30,42,6,'#854a36');
    c.restore();
  }
  function poster(x,y,w,h,accent){
    box(x-4,y-4,w+8,h+8,'#2d2322');box(x,y,w,h,'#ecd8b4');
    box(x+3,y+3,w-6,h-6,accent);
    c.beginPath();c.arc(x+w*.6,y+h*.39,w*.219,0,TAU);c.fillStyle='#ffd690';c.fill();
    poly('#284b4a',x+3,y+h-3,x+3,y+h*.69,x+w*.58,y+h*.5,x+w-3,y+h*.78,x+w-3,y+h-3);
    for(let i=0;i<5;i++)box(x+w*.14,y+h*(.76+i*.036),w*.71,1,'#e4cba2');
  }
  const wood='#8a4926',black='#221e20';
  for(let i=0;i<32;i++){
    c.save();c.translate(i%4*512,floor(i/4)*256);
    c.beginPath();c.rect(0,0,512,256);c.clip();
    const palette=['#713139','#22736a','#b15f32','#354762','#688158','#ae7358'];
    const accent=pick(palette),material=pick(['#45342c','#524333','#244b51','#432839']);
    box(0,0,512,256,black);
    box(0,18,512,199,gradient(0,18,199,material,'#ae7d50'));
    box(0,197,512,59,gradient(0,197,59,'#ad8456','#584637'));
    for(let t=0;t<13;t++)box(0,198+t*t*.47,512,1,'#352c2777');
    for(let t=0;t<14;t++)poly('#432d2988',t*39,196,t*39+1,196,(t-2)*57+3,256,(t-2)*57,256);
    for(let t=0;t<34;t++)box(t*16,27,1,169,'#20181e3d');
    if(i<16){
      if(i%4===0){
        // An espresso bar with a menu board, cups, stools and pendant lights.
        box(38,38,428,99,'#211c21');box(48,44,404,85,'#343336');
        for(let j=0;j<4;j++){
          for(let k=0;k<8;k++){
            box(62+j*97,56+k*8,18+r()*43,2,k?'#ede0be':'#ec9b53');
            box(133+j*97,56+k*8,9,2,'#eee0be');
          }
        }
        box(8,139,498,66,wood);
        for(let j=0;j<71;j++)box(11+j*7,148,2,52,'#caa064');
        box(5,135,502,9,'#edc48e');
        box(146,99,106,36,'#a6a497');box(152,111,93,21,black);
        for(let j=0;j<11;j++)box(150+j*9,92,7,6,'#fff1d8');
        for(let j=0;j<4;j++){
          let x=86+j*110;
          box(x-3,167,6,56,black);box(x-20,219,40,4,black);box(x-20,163,40,8,accent);
          pendant(x,42+(j%2)*12,'#20252b');
        }
      }else if(i%4===1){
        // Bottle shelves and a stone counter.
        box(38,29,435,174,'#251b1a');
        for(let j=0;j<4;j++){
          box(47,68+j*31,417,5,'#b47845');box(47,66+j*31,417,2,'#ffcf78');
          for(let k=0;k<29;k++){
            const col=pick(['#fbce74','#733123','#3f5433','#9f8d55','#f2dab3']);
            let x=58+k*14,y=44+j*31+r()*4;
            box(x,y,4,7,col);box(x-3,y+6,10,59+j*31-y,col);box(x-2,y+9,8,8,'#ffe29d88');
          }
        }
        box(29,159,457,64,gradient(29,159,64,'#d19952','#4e3928'));
        box(22,155,471,9,'#eed4a0');
        for(const x of [91,258,429])pendant(x,59,'#94602a');
      }else if(i%4===2){
        // Surf shop display, colored garments and stacked boards.
        for(let j=0;j<4;j++){
          let x=37+j*36;
          c.fillStyle=[accent,'#f99049','#eee0a8','#2f625d'][j];
          c.beginPath();c.ellipse(x,128,18,89,.1,0,TAU);c.fill();box(x,57,2,144,'#fff1cc');
        }
        for(let j=0;j<2;j++){
          box(173,61+j*79,307,4,'#2b2226');
          for(let k=0;k<11;k++){
            let x=191+k*26,z=68+j*79;
            const col=pick([...palette,'#f4e4c0','#6e9d8d']);
            poly(col,x-22,z+7,x-6,z,x+6,z,x+23,z+6,x+16,z+22,x+12,z+18,x+12,z+57,x-12,z+57,x-12,z+18,x-18,z+21);
            box(x-1,z-7,2,8,black);box(x-11,z+6,2,47,'#15131544');
          }
        }
        for(let j=0;j<4;j++)glow(76+j*127,41,102,'#ffe2a984');
      }else{
        for(let j=0;j<4;j++)poster(38+j*116,39,82,112,pick(palette));
        box(44,172,425,37,'#835633');box(39,168,434,7,'#fae0b0');
        for(let k=0;k<4;k++)pendant(83+k*114,31,'#25232a');
        plant(37,223,1.12);plant(454,218,1.315);
      }
    }else{
      // Floor-to-ceiling curtains, bedside furniture and room accents.
      const shift=r()*45;
      poster(153+shift,56,104,73,accent);
      box(142,141,230,47,wood);
      box(151,144,96,22,'#eedac4');box(261,144,96,22,'#f2d1b8');
      box(142,167,230,36,'#d9b994');box(142,188,230,16,accent);
      box(95,169,42,34,black);box(373,169,42,34,black);
      for(let x of [117,396]){
        box(x-2,125,4,44,black);
        poly('#ffeca8',x-12,119,x+12,119,x+19,146,x-19,146);
        glow(x,144,88,'#ffbf4bcb');
      }
      for(let side of [0,1])for(let j=0;j<9+shift*.17;j++){
        box(side?512-j*7:j*7,3,8,236,j%2?'#8d654e':'#735445');
      }
      if(i%3===0)plant(81,220,.87);
      if(i%5===0)for(let j=0;j<32;j++)box(0,5+j*6,512,3,'#5c403cdb');
    }
    box(0,0,512,25,gradient(0,0,25,'#272427','#64584e'));
    for(let t=1;t<5;t++){box(t*106-34,11,61,4,'#ffebbf');glow(t*106,17,56,'#ffcd7c54')}
    box(0,214,512,42,gradient(0,214,42,'#181b2400','#17141d9c'));
    c.restore();
  }
  return sheet;
}

// One alpha-tested branch is reused at varying angles, slopes and scales.
// The red channel shades the leaves and the green channel masks blossoms.
function leafSpray(){
  const image=document.createElement('canvas');image.width=image.height=512;
  const c=image.getContext('2d'),r=rng(47248);
  const color=(b,f=0)=>'rgb('+round(255*b)+','+round(255*f)+',0)';
  const line=(x,y,X,Y,w)=>{
    c.strokeStyle=color(.52);c.lineWidth=w;c.lineCap='round';
    c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
  };
  function leaf(x,y,a,len,b,w){
    c.save();c.translate(x,y);c.rotate(-a);c.scale(w,len);
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-.82,.36,0,1.04);
    c.quadraticCurveTo(1,.37,0,0);
    c.fillStyle=color(b);c.fill();
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-.82,.36,0,1.04);
    c.fillStyle=color(b*.73);c.fill();c.restore();
  }
  function bloom(x,y){
    for(let j=0;j<9;j++){
      const X=x+(r()-.5)*44,Y=y+(r()-.5)*43;
      c.beginPath();c.ellipse(X,Y,5+r()*6,3+r()*8,r()*3,0,TAU);
      c.fillStyle=color(.58+r()*.4,.77+.22*r());c.fill();
      c.fillStyle=color(.94,1);c.fillRect(X-1.4,Y-1.2,3.2,2.7);
    }
  }
  let x=256,y=0;
  for(let i=1;i<=9;i++){
    const t=i/9,xx=256+17*sin(t*7.79),yy=t*435;
    line(x,y,xx,yy,10-8*t);
    for(let side of [-1,1]){
      const span=side*(60+99*pow(sin(t*PI),.64))*(.75+.36*r());
      const reach=(111+45*r())*(1-.77*t);
      const X=xx+span,Y=yy+reach;
      line(xx,yy,X,Y,4.7-2*t);
      for(let k=0;k<9;k++){
        const u=k*.118;
        const m=mix(xx,X,u),n=mix(yy,Y,u);
        let a=atan2(span,reach)+(k%2?.86:-.86)+.7*(r()-.5);
        const len=26+31*r();
        leaf(m,n,a,len,.46+r()*.337+.203*t,12+r()*15);
        leaf(m,n,a-.74,19+r()*28,.491+r()*.369+.14*t,13+r()*12);
      }
      if(t>.16&&r()<.82)bloom(X,Y);
    }
    x=xx;y=yy;
  }
  leaf(x,y,0,71,.95,33);
  return image;
}
