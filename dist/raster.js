'use strict';
// CPU path for displays where a WebGL 2 context cannot be created.
function softwareRenderer(canvas,mirrorPass=false){
 const ctx=canvas.getContext('2d',{alpha:false}),cache=new WeakMap(),labels=[];
 const near=.08, {ceil,tan}=Math;
 let W,H,image,pixels,depth,lens,roadLight;
 let hazeR,hazeG,hazeB,dash,instruments,rear,mirrorPixels,nextMirror=-1;
 function cockpit(objects,cam,hour,time,settings){
   if(!cam.cockpit||mirrorPass)return;
   if(!dash){
     dash=instrumentDisplay();
     const target=document.createElement('canvas');
     target.width=248;target.height=70;
     rear=softwareRenderer(target,true);
   }
   if(dash.draw(cam.cockpit,settings,time)){
     const display=dash.canvas.getContext('2d');
     instruments=new Uint32Array(display.getImageData(0,0,1024,224).data.buffer);
   }
   // Mirror refreshes at 15 Hz. Exclude the dash and the player's own
   // wheels from the small reverse camera, as on the accelerated path.
   if(!mirrorPixels||time>=nextMirror||time<nextMirror-.115){
     const view={pos:cam.pos,yaw:cam.cockpit.yaw+PI,pitch:-.071,fov:.522};
     mirrorPixels=rear(objects,view,hour,time,settings);
     nextMirror=time+1/15;
   }
 }
 // Only moving parts near the viewer need transformed vertex buffers.
 // The shared static normals are a good approximation for these small parts.
 function deformed(m,o,time,dist){
   const pitch=o.motion?.[2]||0,roll=o.motion?.[3]||0;
   if(!o.g.parts&&!pitch&&!roll||dist>92||mirrorPass)return m.a;
   const src=m.a,w=m.posed??=src.slice();
   w.set(src);
   for(const [start,end,kind,x,y,z] of o.g.parts||[]){
     if(kind===4||kind===8)continue;
     const motion=o.motion,steer=motion?.[1]||0;
     const hub=kind===1||kind===13;
     const hubIndex=(z<0?0:2)+(x<0?0:1);
     const angle=kind===40||kind===41?o.wheels?.[kind===40?0:2]??motion?.[0]??0:
       kind===1?(o.wheels?.[hubIndex]??motion?.[0]??0):kind===2||kind===3?time*.081:
       kind===7?.016+(motion?.[0]||0)*.693*(1-cos(time*5.09)):
       kind===12?(x*o.vehicle?.[3]>0?-Math.sign(x)*o.vehicle[2]*1.041:0):
       kind===13?0:kind===14||kind===15?steer:kind===16||kind===20?steer*1.14:
       kind===17?motion[0]*4.49:kind===18?min(1,.115+.899*motion[0])*4.49:kind===19?(.38-pitch*2.3)*4.49:
       kind>=29&&kind<=34?4.38*((kind<33?o.vehicle[kind-29]:kind===33?.5+roll*.374:.5-pitch*.61)-.5):
       kind===24||kind===51?motion[0]:kind===52?motion[1]:kind===10?time*38:kind===11?time*1.93:-steer;
     const ca=cos(angle),sa=sin(angle);
     const spring=hub?o.car?.travel?.[(z<0?0:2)+(x<0?0:1)]||0:0;
     const lock=hub&&z<0?(o.toe?.[hubIndex]??steer):0,cl=cos(lock),sl=sin(lock);
     for(let i=start*9;i<end*9;i+=9){
       const u=src[i]-x,v=src[i+1]-y,t=src[i+2]-z;
       if(kind>=47&&kind<=50){
         const nose=kind===48||kind===50;
         const hy=nose?.201:.169,hz=nose?2.678:-.592;
         const spin=kind<49?motion[0]/(nose?.19:.321):0;
         const swing=(1-steer)*(nose?-1.608:1.88);
         const a=v*cos(spin)-t*sin(spin)+y-hy;
         const b=v*sin(spin)+t*cos(spin)+z-hz;
         w[i+1]=hy+a*cos(swing)-b*sin(swing);
         w[i+2]=hz+a*sin(swing)+b*cos(swing);
       }else if(kind>=40&&kind<=46){
         if(kind===45){
           const b=o.g.boot,j=i/3-3*b.start;
           for(let d=0;d<3;d++)w[i+d]+=b.delta[j+d]*o.vehicle[3];
         }else if(kind<=42){
           if(kind<42){w[i+1]=y+v*ca-t*sa+(o.car?.travel?.[kind===40?0:2]||0);w[i+2]=z+v*sa+t*ca}
           if(kind!==41){
             const hinge=-.509+.422*(w[i+1]-.864),a=w[i],b=w[i+2]-hinge;
             w[i]=a*cos(steer)-b*sin(steer);w[i+2]=hinge+a*sin(steer)+b*cos(steer);
           }
         }else{
           if(kind===46){
             const nod=-clamp(pitch,-.31,.84)*.756,bank=-roll*.43;
             const h=v*cos(nod)-t*sin(nod);
             w[i]=x+u*cos(bank)-h*sin(bank);w[i+1]=y+u*sin(bank)+h*cos(bank);
             w[i+2]=z+v*sin(nod)+t*cos(nod);
           }
           const grip=kind===44?soft(.1,.348,-src[i+2]):0,tuck=o.vehicle[2]*soft(.94,1.5,src[i+1])*(1-grip);
           w[i+1]-=tuck*.088;w[i+2]-=tuck*.126;
           const hinge=-.509+.422*(w[i+1]-.864),a=w[i],b=w[i+2]-hinge;
           w[i]=a*cos(steer*grip)-b*sin(steer*grip);
           w[i+2]=hinge+a*sin(steer*grip)+b*cos(steer*grip);
         }
       }else if(kind===51){
         w[i]=x+u*ca-t*sa;w[i+2]=z+u*sa+t*ca;
       }else if(kind===52){
         w[i+1]=y+v*ca-t*sa;w[i+2]=z+v*sa+t*ca;
       }else if(kind===24){
         w[i]=x+u*ca-v*sa;w[i+1]=y+u*sa+v*ca;
       }else if(kind>=25&&kind<=28){
         const a=kind===25?Math.sign(u)*o.vehicle[2]:kind===26?-o.vehicle[0]:kind===27?steer*.389:o.vehicle[1];
         if(kind===27){w[i]=x+u*cos(a)-t*sin(a);w[i+2]=z+t*cos(a)+u*sin(a)}
         else{w[i+1]=y+v*cos(a)-t*sin(a);w[i+2]=z+t*cos(a)+v*sin(a)}
       }else if(hub){
         const q=v*sa+t*ca;
         w[i]=x+u*cl-q*sl;w[i+1]=y+v*ca-t*sa+spring;w[i+2]=z+u*sl+q*cl;
       }else if(kind===3){
         w[i]=u+x*ca-y*sa;w[i+1]=v+x*sa+y*ca;
       }else if(kind===21){
         w[i]+=soft(-.124,.209,z+t)*.056*sin(motion[0]-16*t);
       }else if(kind===22){
         w[i+1]+=soft(-.29,1.42,z+t)*.287*sin(motion[0]-(z+t)*2.51);
       }else if(kind===23){
         w[i+1]+=(abs(u)-.221)*.681*sin(motion[0]);
       }else if(kind===14||kind===15){
         w[i]=u*ca-(src[i+2]+3.42)*sa;w[i+2]=-3.42+u*sa+(src[i+2]+3.42)*ca;
       }else if(kind===11||kind===12){
         w[i]=x+u*ca-t*sa;w[i+2]=z+u*sa+t*ca;
       }else{
         const f=kind===20?soft(-.464,-.187,src[i+2]):kind===6?.71*soft(.151,.322,-src[i+2]):kind===9?soft(.03,.226,-src[i+2]):1;
         const c=f===1?ca:cos(angle*f),r=f===1?sa:sin(angle*f);
         const q=u*r+v*c;
         w[i]=x+u*c-v*r;
         w[i+1]=y+(kind===7?.78:1)*q;
         if(kind===7)w[i+2]=src[i+2]+.625*q;
       }
     }
   }
   if(pitch||roll){
     const cr=cos(roll),sr=sin(roll),cp=cos(pitch),sp=sin(pitch);
     for(let i=0;i<w.length;i+=9){
       const x=w[i],y=w[i+1]-.48,z=w[i+2],rise=y*cp-z*sp;
       w[i]=x*cr-rise*sr;w[i+1]=.48+x*sr+rise*cr;w[i+2]=y*sp+z*cp;
     }
   }
   return w;
 }
 const pack=(r,g,b)=>0xff000000|min(255,r)|(min(255,g)<<8)|(min(255,b)<<16);
 const soft=(a,b,t)=>{let k=clamp((t-a)/(b-a));return k*k*(3-2*k)};
 function resize(){
   const scale=min(1,640/max(canvas.width,canvas.height));
   const w=max(1,round(canvas.width*scale)),h=max(1,round(canvas.height*scale));
   if(canvas.width!==w)canvas.width=w;
   if(canvas.height!==h)canvas.height=h;
   if(W===w&&H===h)return;
   W=w;H=h;image=ctx.createImageData(W,H);
   pixels=new Uint32Array(image.data.buffer);depth=new Float32Array(W*H);roadLight=new Float32Array(W);
 }
 // Store face normal and physical area for subpixel rejection on distant meshes.
 function mesh(g){
   let m=cache.get(g);if(m&&!g.dynamic)return m;
   const a=g.data,n=new Float32Array(a.length*4/27);
   for(let i=0,j=0;i<a.length;i+=27,j+=4){
     let x=a[i+9]-a[i],y=a[i+10]-a[i+1],z=a[i+11]-a[i+2];
     let u=a[i+18]-a[i],v=a[i+19]-a[i+1],w=a[i+20]-a[i+2];
     let p=y*w-z*v,q=z*u-x*w,s=x*v-y*u,l=sqrt(p*p+q*q+s*s)||1;
     n[j]=p/l;n[j+1]=q/l;n[j+2]=s/l;n[j+3]=l;
   }
   m={a,n};cache.set(g,m);return m
 }
 function label(id){
   if(labels[id])return labels[id];
   if(typeof document==='undefined')return null;
   const c=document.createElement('canvas');c.width=128;c.height=32;
   const p=c.getContext('2d'),[s,fg,bg]=labelList[id];
   p.fillStyle=bg.replace(/^[+!]/,'');p.fillRect(0,0,128,32);
   p.fillStyle=fg.replace(/^[+!]/,'');p.font='900 23px Arial,sans-serif';
   p.textAlign='center';p.textBaseline='middle';p.fillText(s,64,17,116);
   return labels[id]=new Uint32Array(p.getImageData(0,0,128,32).data.buffer)
 }
 // One scanline at a time. Reciprocal distance is linear in screen space.
 function fill(x,y,z,X,Y,Z,U,V,Q,color,tex,data,i){
   const ax=X-x,ay=Y-y,bx=U-x,by=V-y,det=ax*by-ay*bx;
   if(abs(det)<.043||max(x,X,U)<0||min(x,X,U)>=W)return;
   const first=max(0,ceil(min(y,Y,V))),last=min(H,ceil(max(y,Y,V)));
   if(first>=last)return;
   const dz=((Z-z)*by-(Q-z)*ay)/det,ds=((Q-z)*ax-(Z-z)*bx)/det;
   let u=0,v=0,du=0,dv=0,su=0,sv=0;
   if(tex&&tex!==2){
     u=data[i+7]*z;v=data[i+8]*z;
     let ia=data[i+16]*Z-u,ib=data[i+25]*Q-u,ja=data[i+17]*Z-v,jb=data[i+26]*Q-v;
     du=(ia*by-ib*ay)/det;su=(ib*ax-ia*bx)/det;
     dv=(ja*by-jb*ay)/det;sv=(jb*ax-ja*bx)/det;
   }
   if(Y<y){let a=y,b=x;y=Y;x=X;Y=a;X=b;z+=dz*(x-b)+ds*(y-a);u+=du*(x-b)+su*(y-a);v+=dv*(x-b)+sv*(y-a)}
   if(V<y){let a=y,b=x;y=V;x=U;V=a;U=b;z+=dz*(x-b)+ds*(y-a);u+=du*(x-b)+su*(y-a);v+=dv*(x-b)+sv*(y-a)}
   if(V<Y){let a=Y,b=X;Y=V;X=U;V=a;U=b}
   const lo=(X-x)/(Y-y||1),hi=(U-X)/(V-Y||1),main=(U-x)/(V-y);
   for(let row=first;row<last;row++){
     const dy=row-y,e=x+dy*main,f=row<Y?x+dy*lo:X+(row-Y)*hi;
     let left=max(0,ceil(min(e,f))),right=min(W,ceil(max(e,f)));
     let d=z+(left-x)*dz+dy*ds,j=row*W+left,end=j+right-left;
     if(!tex){
       for(;j<end;j++,d+=dz)if(d>depth[j]){depth[j]=d;pixels[j]=color}
     }else if(tex===2){
       const red=color&255,green=(color>>>8)&255,blue=(color>>>16)&255;
       for(let col=left;j<end;j++,col++,d+=dz)if(d>depth[j]){
         let haze=min(1,.003/max(.003,d)),glow=roadLight[col]*max(0,1-3*d);
         pixels[j]=pack(mix(red+glow,hazeR,haze),mix(green+.52*glow,hazeG,haze),mix(blue+.24*glow,hazeB,haze));depth[j]=d
       }
     }else{
       let s=u+(left-x)*du+dy*su,t=v+(left-x)*dv+dy*sv;
       for(;j<end;j++,d+=dz,s+=du,t+=dv)if(d>depth[j]){
         let a=s/d,b=t/d;
         if(tex===1){
           const k=1-.57*clamp(1.5-5.7*((a-.5)**2+(b-.5)**2)),c=pixels[j];
           pixels[j]=pack((c&255)*k,((c>>>8)&255)*k,((c>>>16)&255)*k)
         }else if(tex===3){
           pixels[j]=instruments[(clamp(b*224,0,223)|0)*1024+(clamp(a*1024,0,1023)|0)];depth[j]=d;
         }else if(tex===4){
           pixels[j]=mirrorPixels[(clamp(b*70,0,69)|0)*248+(clamp((1-a)*248,0,247)|0)];depth[j]=d;
         }else{
           pixels[j]=tex[(clamp(b*32,0,31)|0)*128+(clamp(a*128,0,127)|0)];depth[j]=d
         }
       }
     }
   }
 }
 // Only faces straddling the near plane need clipping.
 function clip(a,b,c,color,tex){
   let out=[],p=c;
   for(let q of [a,b,c]){
     if((p[2]>=near)!==(q[2]>=near)){
       let t=(near-p[2])/(q[2]-p[2]);
       out.push([W/2+lens*mix(p[0],q[0],t)/near,H/2-lens*mix(p[1],q[1],t)/near,1/near])
     }
     if(q[2]>=near)out.push([W/2+lens*q[0]/q[2],H/2-lens*q[1]/q[2],1/q[2]]);
     p=q
   }
   for(let j=2;j<out.length;j++)fill(...out[0],...out[j-1],...out[j],color,tex===2?2:null,null,0)
 }
 function draw(objects,cam,hour,time,settings={}){
   cockpit(objects,cam,hour,time,settings);
   resize();depth.fill(0);lens=H*.5/tan(cam.fov*.5);
   const [r,u,f]=lightBasis(cam.yaw,cam.pitch,cam.roll),eye=cam.pos,alt=sin((hour-6.25)*PI/12);
   const day=clamp((alt+.14)*6),dusk=1-clamp((alt-.115)*2.65);
   const light=norm([.68,max(.55,alt*1.45),-.87]),sun=norm([.315,max(.095,abs(alt)),-.96]);
   const tint=(night,noon,late)=>mix(night,mix(noon,late,dusk),day);
   const hr=tint(39,189,265),hg=tint(38,235,162),hb=tint(82,255,144);
   const ar=tint(.325,.73,.81),ag=tint(.34,.78,.71),ab=tint(.57,.86,.86);
   const sr=tint(.28,.46,.68),sg=tint(.28,.44,.44),sb=tint(.46,.35,.235);
   for(let row=0;row<H;row++){
     const a=(H/2-row)/lens,h=(f[1]+u[1]*a)/sqrt(1+a*a),k=soft(0,.23,h),j=soft(.08,.56,h);
     const red=mix(hr,mix(tint(48,102,255),tint(6,31,82),j),k);
     const green=mix(hg,mix(tint(48,201,122),tint(8,140,84),j),k);
     const blue=mix(hb,mix(tint(112,252,161),tint(33,224,184),j),k);
     pixels.fill(pack(red,green,blue),row*W,row*W+W)
   }
   const sd=dot(sun,f);
   hazeR=hr;hazeG=hg;hazeB=hb;roadLight.fill(0);
   if(sd>.28){
     const x=round(W/2+lens*dot(sun,r)/sd),y=round(H/2-lens*dot(sun,u)/sd),rad=lens*.054/sd,reach=rad*9;
     for(let a=0;a<W;a++)roadLight[a]=day*52/(1+((a-x)/(.25*lens))**2);
     for(let b=max(0,ceil(y-reach));b<min(H,y+reach);b++)for(let a=max(0,ceil(x-reach));a<min(W,x+reach);a++){
       let l=((a-x)**2+(b-y)**2)/(rad*rad),j=b*W+a,c=pixels[j],k=day*196*max(0,1-l/81)/(1+.12*l);
       pixels[j]=l<1?pack(221+day*38,238+day*17,255-day*59):pack((c&255)+k,((c>>8)&255)+.61*k,((c>>16)&255)+.23*k)
     }
   }
   const frustum=W*.5/lens*(1+abs(f[1])*.7),bound=sqrt(1+frustum*frustum);
   for(let o of objects){
     if(cam.submerged&&!o.sub&&!o.g.shore&&!o.g.yacht||!cam.submerged&&o.g.shore||o.transparent||mirrorPass&&(o.cabin||o.self||o.decal))continue;
     const ex=o.x-eye[0],ey=o.y-eye[1],ez=o.z-eye[2],dist=sqrt(ex*ex+ez*ez);
     const radius=o.r||5,far=min(o.far||380,radius<4?105:radius<7?155:radius<18?200:485);
     if(dist>far+radius||mirrorPass&&dist>radius+92)continue;
     const lateral=ex*r[0]+ez*r[2],along=ex*r[2]-ez*r[0];
     if(dist>radius+4&&(along < -radius-3||abs(lateral)>along*frustum+radius*bound+4))continue;
     const m=mesh(o.g),a=deformed(m,o,time,dist),n=m.n,cs=cos(o.a),sn=sin(o.a),tx=ex*cs-ez*sn,tz=ez*cs+ex*sn;
     const rx=r[0]*cs-r[2]*sn,rz=r[0]*sn+r[2]*cs;
     const ux=u[0]*cs-u[2]*sn,uz=u[0]*sn+u[2]*cs,uy=u[1],up=ex*u[0]+ey*u[1]+ez*u[2];
     const fx=f[0]*cs-f[2]*sn,fz=f[0]*sn+f[2]*cs,fy=f[1],front=ex*f[0]+ey*f[1]+ez*f[2];
     const lx=light[0]*cs-light[2]*sn,lz=light[0]*sn+light[2]*cs,ly=light[1];
     const fog=radius>100?0:max(1-Math.exp(-dist*(.00195+.0014*(1-day))),soft(305,495,dist));
     const skip=(max(0,dist-radius)/lens)**2*.13;
     for(let i=0,j=0;i<a.length;i+=27,j+=4){
       if(n[j+3]<skip)continue;
       const x=a[i],y=a[i+1],z=a[i+2],X=a[i+9],Y=a[i+10],Z=a[i+11],U=a[i+18],V=a[i+19],Q=a[i+20];
       const d=front+x*fx+y*fy+z*fz,e=front+X*fx+Y*fy+Z*fz,h=front+U*fx+V*fy+Q*fz;
       if(max(d,e,h)<near)continue;
       const p=lateral+x*rx+z*rz,q=lateral+X*rx+Z*rz,t=lateral+U*rx+Q*rz;
       const b=up+x*ux+y*uy+z*uz,c=up+X*ux+Y*uy+Z*uz,v=up+U*ux+V*uy+Q*uz;
       const clipNear=min(d,e,h)<near;
       let PX=W/2+lens*p/d,PY=H/2-lens*b/d,QX=W/2+lens*q/e,QY=H/2-lens*c/e,TX=W/2+lens*t/h,TY=H/2-lens*v/h;
       if(!clipNear&&(max(PX,QX,TX)<0||min(PX,QX,TX)>=W||max(PY,QY,TY)<0||min(PY,QY,TY)>=H))continue;
       let red=a[i+3],green=a[i+4],blue=a[i+5],mode=simpleMode(a[i+6]),tex=null;
       const raw=a[i+6];
       if(raw===-17&&instruments)tex=3;
       else if(raw===-16&&mirrorPixels)tex=4;
       else if(raw<=-9&&raw>=-11){
         const active=o.signal&&signalState(o.signal,time)===-raw-9;
         const brightness=active?1.21:.16;red*=brightness;green*=brightness;blue*=brightness;
       }else if(raw===-24||raw===-25){
         const lit=raw===-24?o.reverse:o.blink*x>0;
         const brightness=lit?1.43:.19;red*=brightness;green*=brightness;blue*=brightness;
       }else if(raw===-7){const high=.756+.968*(o.vehicle?.[0]||0);red*=high;green*=high;blue*=high}
       else if(mode===1){red*=1.15;green*=1.15;blue*=1.15}
       else if(mode===6){if(clipNear)continue;tex=1}
       else if(mode>=10){
         tex=label(mode-10);
         const col=colorInfo(labelList[mode-10][2]);red=col[0];green=col[1];blue=col[2]
       }else if(mode===4){red=.03;green=.12+day*.5;blue=.23+day*.45}
       else{
         const nx=n[j],ny=n[j+1],nz=n[j+2],face=nx*(x+tx)+ny*(y+ey)+nz*(z+tz);
         const sign=face<0?1:-1,inc=max(0,(nx*lx+ny*ly+nz*lz)*sign),sky=.87+.135*ny*sign;
         red*=ar*sky+sr*inc;green*=ag*sky+sg*inc;blue*=ab*sky+sb*inc;
         if(raw===-1&&o.finish){
           const flip=soft(.12,.91,1-abs(face)/sqrt((x+tx)**2+(y+ey)**2+(z+tz)**2+.001));
           const val=o.finish;
           red=mix(red,val===1?.083:val===2?1:.677,flip);
           green=mix(green,val===1?.214:val===2?.524:.116,flip);
           blue=mix(blue,val===1?.603:val===2?.054:.579,flip);
         }
         if(mode===2){
           const inv=1/sqrt((x+tx)**2+(y+ey)**2+(z+tz)**2+.001);
           const upReflect=(y+ey-2*face*ny)*inv;
           let glass=a[i+3]*.99<=a[i+5]&&a[i+5]>.075;
           const shine=soft(-.16,.26,upReflect)*(.085+.31*(1-abs(face)*inv)**3+(glass?.24:0));
           if(glass){red*=.72;green*=.72;blue*=.72}
           red+=shine*hr/255;green+=shine*hg/255;blue+=shine*hb/255
         }else if(mode===8){red+=.75*(1-day);green+=.52*(1-day);blue+=.2*(1-day)}
         else if(mode===3&&radius>100)tex=2
       }
       const color=pack(mix(red*255,hr,fog),mix(green*255,hg,fog),mix(blue*255,hb,fog));
       if(clipNear)clip([p,b,d],[q,c,e],[t,v,h],color,tex);
       else fill(PX,PY,1/d,QX,QY,1/e,TX,TY,1/h,color,tex,a,i)
     }
   }
   if(mirrorPass)return pixels;
   ctx.putImageData(image,0,0);
   if(settings.rain>.02){
     ctx.fillStyle='rgba(20,39,62,.18)';ctx.fillRect(0,0,W,H);
     ctx.beginPath();ctx.strokeStyle='rgba(216,237,247,.25)';ctx.lineWidth=.65;
     for(let i=0;i<140;i++){
       const x=(i*39.743+time*12.17)%(W+2);
       const y=(i*8.278+time*(222+i%5*16))%(H+12);
       ctx.moveTo(x,y);ctx.lineTo(x-1.41,y+6.65);
     }
     ctx.stroke();
   }
 }
 return draw
}
