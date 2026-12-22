'use strict';
// The extents of the old ocean remain unchanged. Only the surf is tessellated.
// Adjacent patches meet on the same world-space wave, with zero displacement
// at the four edges adjoining the low-detail water.
function openSea(g){
  const water='~#28abbc';
  for(const [left,right,top,bottom] of [[-2900,49,-2600,2600],[97,2300,-2600,2600],
     [49,97,-2600,-432],[49,97,432,2600]]){
    g.plane((left+right)/2,(top+bottom)/2,right-left,bottom-top,-.42,water);
  }
}
function shorePatch(g){
  g.shore=true;
  for(let i=-28;i<28;i++)for(let j=-24;j<24;j++)
    g.plane((i+.5)*48/56,(j+.5)*2,48/56,2,0,'~#28abbc');
}
function swell(x,z,t){
  const ease=v=>{const u=clamp(v);return u*u*(3-2*u)};
  const k=ease((x-49)/5)*ease((97-x)/19)*ease((432-abs(z))/14);
  return k*(.172*sin(x*.822+t*1.707+.53*sin(z*.143))+
    .056*sin(x*1.649+t*3.414+z*.161)+.061*sin(x*.315+t*1.12-z*.111));
}

// A surfboard is built from tapered sections with a pair of centre stripes.
function board(g,x,z,lean,paint,height=0){
  const left='#f8e9c9';
  function p(u,k,depth){
    const q=1.205*k,w=.312*sqrt(max(0,1-k*k))*(1-.139*k);
    const d=depth+.09*k*k*k;
    return [x+u*w,height+1.19+cos(lean)*q-sin(lean)*d,z+sin(lean)*q+cos(lean)*d];
  }
  for(let i=0;i<12;i++){
    const k=i/6-1,K=(i+1)/6-1;
    for(let [l,r,c] of [[-1,-.811,paint],[-.811,-.19,left],[-.19,-.102,paint],[-.102,.102,left],[.102,1,paint]])
      g.quad(p(l,k,.054),p(r,k,.054),p(r,K,.054),p(l,K,.054),c);
    g.quad(p(-1,k,-.044),p(1,k,-.044),p(1,K,-.044),p(-1,K,-.044),paint);
    for(let s of [-1,1])g.quad(p(s,k,-.044),p(s,k,.054),p(s,K,.054),p(s,K,-.044),paint);
  }
  g.tri(p(0,-.84,.043),p(0,-.526,.048),p(0,-.788,.239),'#303b4b');
}
function boardRentals(g){
  const wood='w#ad7046',cream='#fff1d6',blue='#007b81';
  g.glow=[8,72,64,42];
  g.box(0,.127,0,5.23,.239,1.84,wood);
  for(let i=-8;i<=8;i++)g.box(i*.291,.247,.015,.272,.025,1.784,'w#deb577');
  for(let s of [-1,1]){
    g.box(s*2.396,1.483,0,.119,2.957,.127,wood);
    g.box(s*2.396,2.965,0,.153,.138,.161,cream);
    g.box(s*2.396,.522,0,.142,.578,.149,blue);
  }
  for(let y of [.573,1.529])g.box(0,y,-.073,4.89,.117,.087,wood);
  const colors=['#ed5029','#faa82b','#058898','#4e80c2','#d44e63','#2f7d65'];
  for(let j=0;j<6;j++)board(g,(j-2.5)*.767,.276,-.177-(j%2)*.109,colors[j],.243);
  g.box(0,2.822,.007,4.81,.513,.196,blue);
  g.label('BOARD RENTALS',0,2.833,.122,3.74,.454,0,cream,blue,'road');
  g.label('BOARD RENTALS',0,2.833,-.122,3.74,.454,PI,cream,blue,'road');
  g.box(0,3.071,.016,5.217,.078,.431,wood);
  g.box(0,3.038,.184,4.915,.047,.026,'*#fff2bb');
}
function picnic(g,n){
  const cloth=['#386a77','#ff8955','#6eb9bf','#185071','#eda541'][n%5],white='#f7f0de';
  g.plane(0,0,.997,1.927,.019,cloth);
  for(let s of [-1,1]){
    for(let i=0;i<3;i++)g.plane(0,s*(.673+i*.069),.987,.032,.022,white);
    for(let j=-6;j<=6;j++)g.plane(j*.074,s*.986,.034,.091,.017,white);
  }
  if(n%2){
    // Cooler with a lid and steel bail.
    g.box(.896,.174,.536,.548,.336,.414,'#194b62');
    g.box(.896,.348,.536,.572,.078,.446,white);
    g.box(.896,.201,.311,.367,.061,.048,white);
    for(let x of [.691,1.101])g.box(x,.38,.529,.026,.29,.027,',#808b97');
    g.box(.896,.527,.529,.451,.031,.036,'#354153');
    g.rod([.684,.011,-.112],[.684,.236,-.112],.064,.042,'+#398a96',7);
    g.rod([.684,.236,-.112],[.684,.26,-.112],.045,.043,white,6);
  }else{
    g.ball(-.108,.058,-.67,.294,.062,.274,'#c9a566',12,4);
    g.ball(-.108,.138,-.67,.169,.158,.176,'#d4ab74',12,6);
    g.rod([-.108,.132,-.67],[-.108,.199,-.67],.181,.159,cloth,12);
    for(let s of [-1,1]){
      g.ball(.76+s*.081,.026,-.26,.069,.024,.142,cloth);
      g.box(.76+s*.081,.049,-.297,.161,.028,.033,white,.064*s);
    }
  }
}
function sandDetails(g,seed){
  const random=rng(2377+seed),shell=['#e7c69a','#ffe4bb','#cc9161','#fff1da','#ffeed7'];
  for(let j=0;j<94;j++){
    let x=(random()-.5)*21,z=(random()-.5)*55,r=.013+random()*.036;
    g.tri([x-r,.011,z],[x+r,.011,z-r],[x,.011+r*.52,z+r],shell[j%5]);
  }
  for(let i=0;i<4;i++){
    const x=8+random()*3,z=(random()-.5)*55;
    g.ball(x,.017,z,.068,.043,.088,shell[(i+1)%5],5,3);
    if(i%2===1)for(let a=-2;a<=2;a++)g.rod([x,.036,z],[x+.137*sin(a*TAU/5),.008,z+.137*cos(a*TAU/5)],.034,.012,'#c37752',4);
  }
}
function seaside(objects,place,geo,stand,props){
  const patch=geo(shorePatch);
  for(let i=-4;i<=4;i++)place(patch,73,i*96,0,-.42,55,485).flat=true;
  const towels=Array.from({length:5},(_,i)=>geo(picnic,i));
  const surf=geo(boardRentals),r=rng(1420);
  for(let z of [-233,-49,78,214,339])stand(surf,27.977,z,-PI/2,-.063,4,128,5.12,1.72,2.971);
  const sand=[geo(sandDetails,59),geo(sandDetails,841)];
  for(let i=-7;i<=7;i++)stand(sand[abs(i)%2],35.81,55*i,0,-.065,33,96).flat=true;
  // Lounge poles and chairs have small individual footprints. Walkers can
  // pass between them. Transform from each anchor after artist edits.
  let j=0;
  const guests=[];
  for(let o of objects.slice()){
    if(!o.g.parasol)continue;
    const {x,z,a}=o,cs=cos(a),sn=sin(a);
    const point=(u,v)=>({x:x+cs*u+sn*v,z:z+cs*v-sn*u});
    props.push({...point(0,-.45),w:.074,d:.074,h:2.54});
    for(let s of [-1,1]){
      props.push({...point(1.03*s,.421),w:abs(cs)*.391+abs(sn)*.939,d:abs(sn)*.391+abs(cs)*.939,h:.74});
      if((j+3*s)%5===0||j%7===1){
        guests.push({...point(1.03*s,.017),yaw:PI-a,seed:2+j%14,pose:'rest',y:o.y+.04});
      }
    }
    const n=j%towels.length,spot=point(-2.451,.601);
    if(j%3!==2)stand(towels[n],spot.x,spot.z,a+(r()-.5)*.41,o.y,2,68);
    if(j%4===1){
      const spot=point(1.948,2.874);
      guests.push({...spot,yaw:2.382,seed:1+j%11,pose:'idle',y:o.y});
      guests.push({x:spot.x+.785,z:spot.z+.827,yaw:-.76,seed:4+j%10,pose:'idle',y:o.y});
    }
    j++;
  }
  return guests;
}

// Each runner makes a long loop along the waterline, turning away from the
// crowd in a separate lane. The pier divides the beach into two stretches.
function coastalVisitors(p,time,guests,boats,human){
  if(p.x<-39||p.x>140)return;
  for(const guest of guests)if(range2D(p,guest)<71){
    human(guest,guest.seed,guest.yaw,guest.pose==='idle'?time*1.1%TAU:guest.pose==='dine'?time*.91%TAU:0,0,guest.y,guest.pose);
  }
  for(let [start,stop,n] of [[-400,-89,6],[-62,397,9]]){
    const length=stop-start;
    for(let i=0;i<n;i++){
      const t=(time*3.667+length*(i*2+.741)/n)%(2*length);
      const z=start+length-abs(length-t),up=t>length;
      if(abs(z-p.z)>76)continue;
      const x=46.65+(up?-.582:.582),at={x,z};
      if(range2D(p,at)>76)continue;
      human(at,5+i%4,up?0:PI,t*2.94%TAU,2,-.06);
    }
  }
  for(let i=-6;i<=6;i++){
    const t=time*.056+i*2.39;
    const z=i*63+16+sin(t)*21.4;
    if(abs(z-p.z)>69||abs(z+76)<24||abs(z-58)<6)continue;
    const at={x:54.44+cos(t)*1.25,z};
    if(boats.some(b=>range2D(at,b)<6.8)||range2D(at,p)>69)continue;
    human(at,6+abs(i)%3,atan2(-1.25*sin(t),-21.4*cos(t)),(time*4.61+abs(i))%TAU,1,
      -1.739+swell(at.x,z,time),'swim');
  }
}
