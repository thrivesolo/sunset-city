'use strict';
// Pelican Parkway. All offsets and heights are in metres. Survey the centre
// line once. The deck, wheels, signs, route planner and map use this survey.
const keyway=(()=>{
  const samples=[],cells=new Map();
  const add=(x,z)=>{
    const p=samples.at(-1),s=p?p.s+hypot(x-p.x,z-p.z):0;
    if(!p||s-p.s>.01)samples.push({x,z,s});
  };
  function cubic(x1,z1,x2,z2,x3,z3,n){
    const p=samples.at(-1);
    for(let j=1;j<=n;j++){
      const t=j/n,r=1-t,a=r*r*r,b=3*r*r*t,c=3*t*t*r,d=t*t*t;
      add(a*p.x+b*x1+c*x2+d*x3,a*p.z+b*z1+c*z2+d*z3);
    }
  }
  for(let i=0;i<=22;i++)add(0,384+2*i);
  for(let i=1;i<=68;i++)add(-86+86*cos(PI*i/136),428+86*sin(PI*i/136));
  cubic(-153,514,-162,461,-234,461,93);
  const key=samples.at(-1).s;
  cubic(-328,461,-323,545,-424,545,121);
  cubic(-494,545,-511,506,-590,506,97);
  for(let i=1;i<=65;i++)add(-590-82*sin(PI*i/130),424+82*cos(PI*i/130));
  for(let i=1;i<=68;i++)add(-672,424-2*i);
  const total=samples.at(-1).s,last=samples.length-1;
  for(let i=0;i<=last;i++){
    const p=samples[i],a=samples[max(0,i-1)],b=samples[min(i+1,last)];
    const len=hypot(b.x-a.x,b.z-a.z);
    p.dx=(b.x-a.x)/len;p.dz=(b.z-a.z)/len;
    p.heading=atan2(p.dx,-p.dz);
    if(i)for(let x=floor((min(a.x,p.x)-17)/24);x<=floor((max(a.x,p.x)+17)/24);x++){
      for(let z=floor((min(a.z,p.z)-17)/24);z<=floor((max(a.z,p.z)+17)/24);z++){
        const cell=x*64+z;
        if(!cells.has(cell))cells.set(cell,[]);
        cells.get(cell).push(i-1);
      }
    }
  }
  for(let i=0;i<=last;i++){
    const p=samples[i],a=samples[max(0,i-9)],b=samples[min(i+9,last)];
    const k=nearAngle(a.heading,b.heading)/(b.s-a.s);
    p.bend=k;
    p.bank=-clamp(k*4.39,-.06,.06)*ease01((abs(p.s-key)-37)/26);
  }
  // Two raised navigation channels, a low causeway and a broad hump by
  // the airport. Both ends meet the old street at its exact height and grade.
  const rise=(s,a,b)=>ease01((s-a)/(b-a));
  function elevation(s){
    const east=10.27*rise(s,15,143)*rise(s,key-44,key-161);
    const cay=.881*rise(s,17,92)*rise(s,total-14,total-133);
    const west=9.631*rise(s,key+54,key+198)*rise(s,total-15,total-166);
    const crown=2.794*rise(s,key+206,key+296)*rise(s,key+423,key+296);
    return -.031+east+cay+west+crown;
  }
  function frame(i,t,s){
    const a=samples[i],b=samples[i+1];
    const dx=mix(a.dx,b.dx,t),dz=mix(a.dz,b.dz,t),length=hypot(dx,dz);
    return {x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),dx:dx/length,dz:dz/length,s,
      y:elevation(s),bank:mix(a.bank,b.bank,t),bend:mix(a.bend,b.bend,t)};
  }
  function at(s){
    s=clamp(s,0,total);
    let l=0,u=last;
    while(l+1<u){
      const m=(l+u)>>1;
      if(samples[m].s<s)l=m;else u=m;
    }
    return frame(l,(s-samples[l].s)/(samples[u].s-samples[l].s),s);
  }
  function point(s,v=0,h=0){
    const t=at(s);
    return {x:t.x-t.dz*v,z:t.z+t.dx*v,y:t.y+t.bank*v+h,s,v,yaw:atan2(t.dx,-t.dz)};
  }
  function nearest(x,z,radius=10.19){
    if(z<288||z>564||x>17||x< -689)return;
    const group=cells.get(floor(x/24)*64+floor(z/24));
    if(!group)return;
    let best=radius*radius,edge=-1,param=0;
    for(const i of group){
      const a=samples[i],b=samples[i+1],u=b.x-a.x,v=b.z-a.z;
      const t=clamp(((x-a.x)*u+(z-a.z)*v)/(u*u+v*v));
      const d=(x-a.x-u*t)**2+(z-a.z-v*t)**2;
      if(d<best){edge=i;param=t;best=d}
    }
    if(edge<0)return;
    const s=mix(samples[edge].s,samples[edge+1].s,param);
    if(s<=.01||s>=total-.01)return;
    const q=frame(edge,param,s);
    q.v=(z-q.z)*q.dx-(x-q.x)*q.dz;
    return q;
  }
  return {samples,total,key,at,point,nearest,elevation};
})();

// Low approaches stand on rock revetments. Between these embankments,
// skippers share the two channels with swimmers under the main deck.
const pelicanKey={x:-234,z:477,rx:74,rz:37};
function keyRadius(x,z,pad=0){
  const q=pelicanKey;
  return hypot((x-q.x)/(q.rx-pad),(z-q.z)/(q.rz-pad));
}
function onKey(x,z,pad=0){
  return z>439&&z<515&&x< -158&&x> -310&&keyRadius(x,z,pad)<=1;
}
function keyCoast(r){
  return .85-.814*ease01((r-.823)/.177);
}
function onParkway(x,z,pad=0){
  const q=keyway.nearest(x,z,8.68-pad);
  return q&&q.s>9&&q.s<keyway.total-9?q:null;
}
function keyLane(s,v){
  const w=abs(v);
  const curb=w>6.435&&s>24&&s<keyway.total-24&&
    !(v<0&&abs(s-keyway.key)<36);
  return curb?.119:0;
}
function keySurface(q){return q.y+q.bank*q.v+keyLane(q.s,q.v)}
function overWater(q){
  return q&&(q.s>98&&q.s<216||q.s>490&&q.s<871);
}
function keyPassage(x,z){
  return z>363&&overWater(keyway.nearest(x,z,12.24));
}
function keyGrade(q){
  const {s,dx,dz,bank,v}=q;
  const a=keyway.at(s-.88),b=keyway.at(s+.88);
  const grade=(b.y-a.y+(b.bank-a.bank)*v)/(1.76*max(.77,1-q.bend*v));
  return {x:grade*dx-bank*dz,z:grade*dz+bank*dx};
}
const keyBanks=(()=>{
  const rocks=[],columns=[],island=[];
  for(let [start,end] of [[32,98],[216,286],[392,490],[871,962]]){
    const n=Math.ceil((end-start)/12);
    for(let i=0;i<n;i++){
      const s=mix(start,end,i/n),t=mix(start,end,(i+1)/n);
      const pts=[keyway.point(s,9),keyway.point(s,-9),keyway.point(t,9),keyway.point(t,-9)];
      const xs=pts.map(p=>p.x),zs=pts.map(p=>p.z);
      rocks.push([min(...xs),max(...xs),min(...zs),max(...zs)]);
    }
  }
  for(const [start,end] of [[98,216],[490,871]]){
    const n=round((end-start)/43);
    for(let i=0;i<=n;i++){
      const s=mix(start,end,i/n),q=keyway.point(s);
      columns.push({...q,rect:[q.x-1.39,q.x+1.39,q.z-1.39,q.z+1.39]});
    }
  }
  const {x,z,rx,rz}=pelicanKey;
  for(let i=-9;i<=9;i++){
    const w=rx/19,h=rz*sqrt(1-(i*2/19)**2);
    island.push([x+(i*2-1)*w,x+(i*2+1)*w,z-h,z+h]);
  }
  return {rocks,columns,island,obstacles:[...island,...rocks,...columns.map(p=>p.rect)]};
})();

function keyRoad(x,z){
  return abs(x+234)<32&&z>462&&z<482;
}

// Seat the concrete edge and paint on the same bank as the rolling surface.
// Divide the route into sections to cull the far parapet behind the player.
function buildParkway(objects,place,geo,props,guests){
  const {point,at,total,key}=keyway;
  const concrete='s#b9b4a8',shadow='s#6f7372',cap='#ede0c7',ink='#344355';
  const steel=',#87959b',ochre=':#f3b539',white=':#d7d6cc',marble='&#d3c5ae';
  const stripe='*#ffcf59',cool='*#7cf4ed';
  const pts=(s,v,h=0)=>{
    const p=point(s,v,h);
    return [p.x,p.y,p.z];
  };
  const span=total-18,n=Math.ceil(span/2.04),d=span/n;
  function beam(g,s,t,a,b,c,h=0,j=h){
    const A=pts(s,a,h),B=pts(t,a,h),C=pts(t,b,j),D=pts(s,b,j);
    if(c[0]==='k'){
      const col=colorInfo(c),l=.5+a/24,r=.5+b/24;
      g.vertex(A,col,l,s);g.vertex(B,col,l,t);g.vertex(C,col,r,t);
      g.vertex(C,col,r,t);g.vertex(D,col,r,s);g.vertex(A,col,l,s);
    }else g.quad(A,B,C,D,c);
  }
  function ridge(g,s,t,side,a,b,c,y,width,h){
    const u=side-width,v=side+width;
    beam(g,s,t,u,u,a,y-h,y);beam(g,s,t,v,v,b,y,y-h);
    beam(g,s,t,u,v,c,y);
  }
  const safeOpening=(s,j)=>j<0&&abs(s-key)<36;
  for(let k=0;k<n;k+=24){
    const mid=point(9+(k+12)*d);
    const g=new Geometry();g.pose(-mid.x,0,-mid.z);
    const last=min(n,k+24);
    for(let i=k;i<last;i++){
      const s=9+i*d,t=s+d,m=(s+t)/2;
      const dark=floor(m/171)%2===1;
      const outer=m>24&&m<total-24;
      // Extra asphalt only on the approach to the first existing kerbs.
      beam(g,s,t,-8.64,8.64,dark?'k#3e424a':'k#464850',.009);
      if(i%16===5){
        beam(g,s,s+.182,-6.399,6.399,'#212833',.024);
        for(let x of [0,.139])beam(g,s+x,s+x+.04,-6.394,6.394,steel,.027);
      }
      beam(g,s,t,-8.684,8.684,shadow,-.684);
      for(let j of [-1,1]){
        const opening=safeOpening(m,j),limit=j*mix(8.151,4.86,ease01((min(m,total-m)-9)/43));
        const line=(a,b,v,w,y,c)=>beam(g,a,b,v-w*.5,v+w*.5,c,y);
        line(s,t,.16*j,.113,.025,ochre);
        if(!opening||i%2===1)line(s,t,limit,.127,.026,white);
        if(!opening&&outer){
          line(s,t,j*6.298,.181,.017,'#5a5b5b');
          ridge(g,s,t,j*7.501,concrete,concrete,marble,.124,1.067,.127);
          line(s,t,j*6.681,.06,.135,white);
          if(i%2===0)line(s,s+.028,j*7.51,2.094,.13,'#8a8272');
        }
        if(i%3===1){
          const a=pts(m-.052,j*.151,.054),b=pts(m+.057,j*.151,.054);
          g.rod(a,b,.046,.051,'#c6994e',5);
          g.rod(b,pts(m+.07,j*.151,.054),.039,.037,stripe,5);
        }
        beam(g,s,t,j*8.645,j*8.645,concrete,.032,-.689);
        beam(g,s,t,j*8.664,j*8.664,shadow,-.161,-.242);
        if(m>24&&m<total-24&&abs(m-key)>44){
          ridge(g,s,t,j*5.66,shadow,shadow,concrete,-.67,.509,.67);
          ridge(g,s,t,j*1.82,shadow,shadow,concrete,-.67,.509,.67);
        }
        if(opening||!outer)continue;
        // One waist-high crash barrier with a hollow upper rail and
        // reflectors. The outer wall of the sidewalk is open to the view.
        const v=j*8.414;
        ridge(g,s,t,v,concrete,concrete,cap,.653,.213,.624);
        ridge(g,s,t,v,steel,steel,cap,1.186,.093,.104);
        if(i%2===0){
          g.rod(pts(m,v,.628),pts(m,v,1.146),.086,.079,steel,5);
          const q=v-j*.229;
          beam(g,m-.146,m+.146,q,q,j>0?cool:stripe,.546,.423);
          beam(g,m-.514,m+.506,q,q,shadow,.076,.193);
        }
        if(i%2===0||m-24<d||safeOpening(m-d,j)){
          const T=i%2||safeOpening(m+d,j)||m+d>=total-24?t:t+d;
          const a=point(s,v),b=point(T,v);
          const len=hypot(b.x-a.x,b.z-a.z);
          const wall={x:(a.x+b.x)/2,z:(a.z+b.z)/2,h:max(a.y,b.y)+1.198,low:min(a.y,b.y)-1.878,guard:true};
          props.push(orientBounds(wall,atan2(b.x-a.x,b.z-a.z),.433,len+.056));
        }
      }
    }
    g.pose();
    place(g,mid.x,mid.z,0,0,32,464);
  }
  for(const q of keyBanks.columns){
    const y=q.y,base=y-1.54;
    const g=new Geometry();
    g.rod([0,-8.88,0],[0,base-1.127,0],1.178,.756,concrete,12);
    for(let j of [-1,1]){
      g.rod([0,base-1.623,0],[j*4.751,base,.015],.844,.564,concrete,6);
      g.box(j*6.692,base-.061,0,.496,.731,2.279,cap);
      g.box(j*6.692,base-.061,0,.522,.124,2.304,cool);
    }
    g.rod([0,-1.881,0],[0,.377,0],1.553,1.437,shadow,12);
    for(let h of [.083,.256])g.rod([0,h,0],[0,h+.096,0],1.461,1.462,ochre,12);
    g.box(0,base-.03,0,14.107,.834,1.912,concrete);
    g.box(0,base+.449,0,14.609,.262,2.147,cap);
    g.box(0,base-.458,0,13.11,.11,1.777,shadow);
    place(g,q.x,q.z,PI-q.yaw,0,14,469).sub=true;
    // The fender collision reaches to the seabed but stops below traffic.
    props.push({x:q.x,z:q.z,w:1.37,d:1.37,h:base-1.037,low:-15});
  }
  parkwayBanks(place,geo,props);
  parkwayDetails(place,geo,props);
  pelicanIsland(objects,place,geo,props,guests);
}

function parkwayBanks(place,geo,props){
  const seed=rng(1865);
  for(const [a,b,c,d] of keyBanks.rocks){
    const x=(a+b)*.5,z=(c+d)*.5,w=b-a,l=d-c;
    const g=new Geometry();
    const q=keyway.nearest(x,z,16);
    g.box(0,-2.613,0,w,4.956,l,'#686363');
    if(q){
      const top=max(q.y-1.32,-.118),h=top+.141;
      g.box(0,top-h/2,0,13.85,h,12.254,'s#858786',atan2(q.dx,q.dz));
    }
    for(let j=0;j<29;j++){
      const u=seed()-.5,v=seed()-.5,r=.627+seed()*1.113;
      const x=j%2?(u>0?1:-1)*w*.498:u*w,z=j%2?v*l:(v>0?1:-1)*l*.498;
      const low=(q?.y||0)<1.623;
      g.ball(x,low?-.382:.112+seed()*.228,z,r,low?.347:.327+seed()*.683,r*.794,
        ['#b6a999','#858778','#8c7764','#ada894','#6b7063'][j%5],5,3);
    }
    place(g,x,z,0,0,29,340).sub=true;
    props.push({x,z,w:w*.5,d:l*.5,h:-.094,low:-7,shore:true});
  }
}

function parkwayDetails(place,geo,props){
  const {point,at,key,total}=keyway;
  const metal=',#83919f',dark='#23323d',enamel='#f5be3b',white='#fff4ce',green='#155344';
  const lamp=geo(streetlight);
  const plant=(g,q,a,far=163,r=7)=>place(g,q.x,q.z,a,q.y,r,far);
  const post=(q,r,h)=>props.push({x:q.x,z:q.z,w:r,d:r,h:q.y+h,low:q.y-.981});
  function chevron(g,j){
    g.rod([0,.13,0],[0,2.56,0],.047,.044,metal,5);
    g.box(0,1.911,0,.911,1.341,.063,dark);
    g.box(0,1.911,.036,.849,1.27,.031,enamel);
    for(let y of [-1,1]){
      const p=(x,u)=>[j*x,1.911+u*y,.059];
      g.quad(p(-.414,.604),p(-.038,.604),p(.413,0),p(.018,0),'#1f2533');
    }
  }
  const arrows=[geo(chevron,-1),geo(chevron,1)];
  for(let s=37,n=0;s<total-34;s+=34,n++){
    if(abs(s-key)<46)continue;
    const k=n%2?1:-1,q=point(s,k*7.782,.117);
    const angle=atan2(-cos(q.yaw)*k,-sin(q.yaw)*k);
    const o=plant(lamp,q,angle,211);
    props.push({x:q.x,z:q.z,w:.147,d:.147,h:q.y+7.214,low:q.y-.429});
    o.lightDeck=q.y;
  }
  for(let s=54;s<total-55;s+=18.56){
    const road=at(s);
    if(abs(road.bend)<.0066||abs(s-key)<58)continue;
    const k=-Math.sign(road.bend),q=point(s,8.343*k),front=-q.yaw+k*.294;
    plant(arrows[k===1?0:1],q,front);
    plant(arrows[k===1?1:0],point(s+.092,8.343*k),front+PI);
  }
  function board(g,headline,subline,tint){
    const top=6.667;
    for(let side of [-1,1]){
      const x=side*6.87;
      g.rod([x,0,0],[x,top+.699,0],.143,.119,metal);
      for(let y of [top-.382,top+.382]){
        g.rod([x,y,0],[0,y,0],.079,.082,metal,5);
        g.rod([x,y-.681*side,0],[x-side*1.461,y+.061*side,0],.058,.051,metal,5);
      }
      g.box(x,.196,0,.564,.386,.534,'#bab7ac');
    }
    for(let i=0;i<14;i++){
      const x=-6.86+.98*i;
      g.rod([x,top+.38*(i%2?1:-1),0],[x+.98,top+.38*(i%2?-1:1),0],.042,.045,metal,5);
    }
    const X=2.96;
    g.box(X,top,.126,6.876,2.08,.177,dark);
    g.box(X,top,.224,6.792,1.999,.082,white);
    g.box(X,top,.274,6.713,1.922,.047,tint);
    g.label(headline,X,top+.364,.304,6.118,.889,0,white,tint);
    g.label(subline,X,top-.514,.306,5.913,.608,0,white,tint);
    for(let i of [-1,0,1]){
      const x=X+2.394*i;
      g.box(x,top+1.091,.34,.084,.084,.741,metal);
      g.box(x,top+1.021,.697,1.723,.139,.247,metal);
      g.box(x,top+.956,.689,1.699,.042,.202,'*#ffe5af');
    }
  }
  for(const [s,k,title,small,tint] of [[22,1,'PELICAN KEY','PARKWAY    /    AZURE',green],
    [total-22,-1,'PELICAN KEY','PARKWAY    /    BEACH',green],[key-36,1,'PELICAN KEY','PARKING    /    LEFT','#704332'],
    [key+36,-1,'PELICAN KEY','PARKING    /    RIGHT','#704332'],
    [total-52,1,'PILOT WAY','AIRFIELD    /    PORT',green],[52,-1,'OCEAN DRIVE','BEACH    /    MIDTOWN',green]]){
    const q=point(s),a=-q.yaw+(k<0?PI:0);
    plant(geo(board,title,small,tint),q,a,244,12);
    for(const side of [-1,1])post(point(s,side*6.87),.243,7.541);
    props.push(orientBounds({x:q.x,z:q.z,low:q.y+5.61,h:q.y+7.86},a,13.854,.76));
  }
  for(const [s,k,text] of [[111,1,'45'],[535,1,'55'],[185,-1,'45'],[603,-1,'55'],[779,1,'45'],[832,-1,'45']]){
    const q=point(s,7.97*k,.124);
    const g=new Geometry();
    g.box(0,1.257,0,.083,2.521,.092,metal);
    g.box(0,2.367,.061,.893,1.167,.063,dark);
    g.box(0,2.367,.102,.856,1.123,.033,white);
    g.label('SPEED',0,2.734,.121,.784,.186,0,dark,white);
    g.label('LIMIT',0,2.532,.121,.739,.182,0,dark,white);
    g.label(text,0,2.097,.121,.691,.539,0,dark,white);
    plant(g,q,-q.yaw+(k<0?PI:0));post(q,.082,2.99);
  }
}

function pelicanIsland(objects,place,geo,props,guests){
  const {x:cx,z:cz,rx,rz}=pelicanKey;
  const seed=rng(2314);
  const floor=new Geometry(),sand='^#ecc993',grass=';#7f9b50';
  const p=(t,r)=>{
    const x=cx+rx*r*sin(t),z=cz+rz*r*cos(t),h=keyCoast(r);
    const road=keyway.nearest(x,z,12.29);
    const low=road?ease01((12.29-abs(road.v))/3.51):0;
    const shore=max(0,keyShore(x,z));
    const y=r<1?h-.017:.028-.236*shore-.27*max(0,shore-2.33);
    return [x-cx,y-low*.22,z-cz];
  };
  const rings=[0,.18,.36,.485,.61,.71,.8,.846,.898,.952,1,1.033,1.064,1.124,1.183];
  for(let i=1;i<rings.length;i++){
    const r=rings[i-1],R=rings[i];
    for(let j=0;j<108;j++){
      const a=j*TAU/108,b=(j+1)*TAU/108;
      const col=R>.896||R>.708&&cos(a)>.39?sand:grass;
      floor.quad(p(a,r),p(a,R),p(b,R),p(b,r),col);
    }
  }
  floor.plane(0,-4.99,64,20,.853,'@#515153');
  // A short, one-way apron at the picnic stop. Keep the central entry
  // open for the return to the parkway even if both rows are occupied.
  for(let i of [-1,1]){
    for(let j=0;j<8;j++){
      const x=i*(5.405+j*3.371);
      floor.plane(x,1.342,.098,5.561,.861,':#f4f0d7');
      if(j<7){
        floor.box(x+1.661*i,.946,3.081,2.038,.192,.25,'#c5bdab');
        props.push({x:cx+x+1.661*i,z:cz+3.081,w:1.016,d:.125,h:1.026});
      }
    }
    floor.plane(i*17.26,4.067,23.711,.116,.862,':#e6dec9');
    floor.plane(i*10.496,-4.27,2.32,.31,.866,':#e9e3db');
    floor.tri([i*11.316,.87,-5.086],[i*11.316,.87,-3.449],[i*12.638,.87,-4.27],':#e9e3db');
  }
  floor.plane(0,5.263,65.027,2.449,.869,'&#dccfae');
  floor.plane(0,17.036,2.959,21.789,.865,'&#e5d1ad');
  for(let j=0;j<10;j++)floor.plane(0,14.419+j*1.466,3.487,.787,.878,'w#bc885b');
  place(floor,cx,cz,0,0,88,446).sub=true;
  const obstruct=(x,z,w,d,h)=>props.push({x,z,w:w/2,d:d/2,h});
  const veg=[geo(canopy,21,.884),geo(canopy,61,.691),geo(canopy,54,.816),geo(canopy,38,.692)];
  const palms=Array.from({length:6},(_,i)=>geo(palm,127+i,7.3+i*.956));
  const low=Array.from({length:4},(_,i)=>geo(plantedBox,i%2));
  const occupied=[];
  for(let n=0;n<470;n++){
    const r=sqrt(.164+seed()*.724),a=seed()*TAU;
    const x=cx+rx*sin(a)*r,z=cz+rz*cos(a)*r;
    const key=keyway.nearest(x,z,16);
    if((key&&abs(key.v)<10.683)||z<cz+6.12&&abs(x-cx)<33.7&&z>cz-17.2||
        abs(x-cx)<29&&z>cz+5.47||z<cz-26.25)continue;
    if(occupied.some(p=>(x-p.x)**2+(z-p.z)**2<14.43))continue;
    const q={x,z};occupied.push(q);
    const i=occupied.length,trees=i%3!==1;
    const shape=trees?palms[i%6]:veg[i%4];
    const floor=ground(x,z);
    place(shape,x,z,a,floor,7,trees?279:224);
    obstruct(x,z,.539,.539,floor+(trees?10:5));
    if(i%2===1)place(low[i%4],x,z,a,floor,3,98);
  }
  const bench=geo(roadsideBench),bottle=geo(litterBin);
  function sit(x,z,a){
    const o=place(bench,x,z,a,.861,2.17,126);
    props.push(orientBounds({x,z,h:1.982,fixture:'bench',index:objects.indexOf(o)},a,2.097,.57));
  }
  for(const k of [-1,1]){
    for(let i=0;i<3;i++){
      const x=cx+k*(9.91+i*8.164);
      place(palms[(i+3*(k>0))%6],x,cz+7.831,1.77*i,.853,7,216);
      obstruct(x,cz+7.831,.42,.42,9.566);
      // The two south-facing tables leave the west pad and its sign clear.
      const south=k<0&&i>0,tx=south?cx+(i===1?4.74:-4.74):x;
      const tz=cz+(south?24.946:19.874);
      place(geo(picnic,i+2),tx,tz,1.352*k,.857,3.767,91);
      const shade=geo(umbrella,i+2);
      loungeFootprints(place(shade,tx,tz+2.232,.413*k,ground(tx,tz+2.232),3.5,184),props);
    }
    const g=geo(artDecoLamp);
    for(let j of [3.818,27.404]){
      const x=cx+k*j;
      place(g,x,cz+5.78,.9,.85,5.114,168);
      obstruct(x,cz+5.78,.299,.299,5.994);
    }
    place(bottle,cx+4.328*k,cz+7.107,.442,.851,1.2,72);
    obstruct(cx+4.328*k,cz+7.107,.624,.624,1.936);
    sit(cx+6.89*k,cz+7.426,0);
    sit(cx+14.63*k,cz+7.426,0);
    guests.push({x:cx+11*k,z:cz+15.114,seed:k===1?11:8,y:.858,pose:'idle',yaw:k>0?2.91:3.36});
  }
  // Open picnic shelter with a hipped roof, slats and a hanging nameboard.
  const g=new Geometry(),steel=',#a6b5ae',wood='w#815338',top='#268075',sun='*#ffd067';
  const a=7.273,d=3.464;
  for(let k of [-1,1]){
    for(let side of [-1,1]){
      const x=k*(a-.66),z=side*(d-.486);
      g.box(x,1.628,z,.265,3.256,.265,wood);
      g.box(x,.481,z,.407,.956,.406,'#f3dab5');
      g.box(x,.987,z,.436,.116,.446,steel);
      g.rod([x,2.001,z],[x-k*1.334,3.274,z],.11,.121,wood,5);
      obstruct(cx+x,cz+13.31+z,.407,.409,4.14);
    }
    g.box(0,3.241,d*k,2*a,.211,.242,wood);
    g.box(0,3.266,(d+.139)*k,2*a,.065,.071,sun);
    g.box(k*a,3.248,0,.186,.204,2*d,wood);
    g.quad([-a,3.29,k*d],[a,3.29,k*d],[a-2.34,5.23,0],[-a+2.34,5.23,0],top);
    g.tri([k*a,3.29,-d],[k*a,3.29,d],[k*(a-2.34),5.23,0],top);
    for(let i=-12;i<=12;i++){
      const x=i*.373;
      g.rod([x,5.238,0],[x,3.301,d*k],.038,.033,'#59a693',5);
    }
    for(let i=0;i<10;i++){
      const x=(a-2.34+2.34*i/10)*k;
      g.box(x,5.14-i*.194,0,.081,.089,max(.182,2*d*i/10),wood);
    }
    g.rod([k*a,3.29,k*d],[k*(a-2.34),5.23,0],.091,.09,steel,6);
    g.rod([k*a,3.29,-k*d],[k*(a-2.34),5.23,0],.091,.09,steel,6);
  }
  g.box(0,5.25,0,9.939,.159,.236,steel);
  g.box(0,3.482,-d,7.344,1.121,.312,'#183f43');
  g.label('PELICAN KEY',0,3.483,-d-.164,6.942,.997,PI,'#ffd27c','#183f43');
  place(g,cx,cz+13.31,0,.851,9,249);
  props.push({x:cx,z:cz+13.31,w:a,d,h:6.117,low:3.864});
}

// The parkway has no at-grade junctions between its two portals. Join a
// single measured arc to either end of the city route. A driver already
// on the bridge can reverse course or continue to the next island.
function parkwayRoute(from,to,streets){
  const coordinate=p=>{
    const spot=keyway.nearest(p.x,p.z,8.68);
    if(spot)return spot.s;
    // Near either T-junction the inner lane can project onto a perpendicular
    // street. A car already facing the bridge should continue straight.
    if(abs(cos(p.yaw))>.83){
      if(abs(p.x)<5&&p.z>=379&&p.z<=384)return 0;
      if(abs(p.x+672)<5&&p.z>=283&&p.z<=288)return keyway.total;
    }
    return onKey(p.x,p.z)?keyway.key:null;
  };
  const a=coordinate(from),b=coordinate(to),len=keyway.total;
  if(a===null&&b===null)return streets(from,to);
  const segment=(a,b)=>{
    const n=max(1,Math.ceil(abs(b-a)/9.223)),out=[];
    for(let i=0;i<=n;i++){
      const {x,z,s}=keyway.at(mix(a,b,i/n));
      out.push({x,z,parkway:s});
    }
    return out;
  };
  if(a!==null&&b!==null)return segment(a,b);
  if(a!==null)return parkwayRoute(to,from,streets).reverse();
  const join=end=>{
    const p=keyway.at(end),prefix=streets(from,p);
    if(range2D(p,prefix.at(-1))<.1)prefix.pop();
    return [...prefix,...segment(end,b)];
  };
  const east=join(0),west=join(len);
  return pathLength(east)<pathLength(west)?east:west;
}
function parkwayDirections(path,player,turn,distance,street){
  if(path.length<2||path[0].parkway==null||path[1].parkway==null)return {turn,distance,street};
  const a=path[0],b=path[1];
  const backward=abs(nearAngle(player.yaw,headingTo(a,b)))>2.24;
  if(backward&&range2D(a,b)>1)return {turn:'uturn',distance:0,street:'Turn around'};
  let i=1;
  while(path[i+1]?.parkway!=null)i++;
  distance=abs(path[i].parkway-a.parkway);
  if(i===path.length-1)return {turn:'finish',distance,street:path[i].parkway<12?'Ocean Drive':
    path[i].parkway>keyway.total-12?'Pilot Way':onKey(path[i].x,path[i].z)?'Pelican Key':'Pelican Parkway'};
  const delta=nearAngle(headingTo(path[i-1],path[i]),headingTo(path[i],path[i+1]));
  turn=abs(delta)<.37?'straight':delta<0?'left':'right';
  street=roadName(path[i],path[i+1]);
  return {turn,distance,street};
}

// Look along the actual travel direction. A small lead compensates for
// steering rack delay. The second sight point controls lateral error without
// pulling the car across the inside of a bend.
function keySteering(car,q,dir,lane){
  const speed=max(0,car.speed),cfg=roadSpec(car);
  if(car.kind==='bike'){
    // Give the rider time to change lean before the curve starts.
    const ahead=keyway.at(q.s+dir*clamp(speed*.51,1,18));
    const feed=ahead.bend*dir*speed**2/10.62;
    const turn=nearAngle(car.yaw,atan2(q.dx*dir,-q.dz*dir));
    return clamp(feed*1.12+turn*2.91-(q.v-lane)*dir*.164+(q.bend*dir*speed-car.yawRate)*.666,-1,1);
  }
  const lead=clamp(1+speed*.196,1.1,9),next=keyway.at(q.s+lead*dir);
  const curvature=next.bend*dir/max(.85,1-next.bend*lane);
  const target=atan2(q.dx*dir,-q.dz*dir)-Math.atan((q.v-lane)*dir/(5+speed*.45));
  const slip=atan2(car.lateral||0,max(7,speed));
  const error=nearAngle(car.yaw,target)-clamp(slip,-.11,.11)*.819;
  const rate=curvature*speed-(car.yawRate||0);
  const lock=steeringLimit(cfg,speed);
  const base=curvature*(cfg.axle*1.165+speed*speed*.00078)/lock;
  return clamp(base+error*(1.95+speed*.044)+rate*.264,-1,1);
}
function keyPace(car,q,wet,lane,top=35,effort=1){
  const cfg=roadSpec(car),speed=max(0,car.speed);
  let target=top;
  const grip=roadGrip(cfg,'asphalt',wet);
  for(let d=0;d<135;d+=6){
    const t=keyway.at(q.s+d);
    const turn=abs(t.bend)/max(.85,1-t.bend*lane);
    const lateral=grip*effort*.686-Math.sign(t.bend)*t.bank*8.2;
    target=min(target,sqrt(lateral/max(turn,.001)+max(0,d-speed*.44)*grip*.979));
  }
  return target;
}
