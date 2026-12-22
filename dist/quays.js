'use strict';

// Every quay is drawn in the same local frame. Positive Z is open water.
// A cap, a salt-stained vertical face and rows of fenders continue below
// the waterline, including the narrow strips behind the hotels.
function seaCurtain(g,width,port=false,plain=false){
  const stone=port?'m#827e74':'m#b29479',top=port?'#aea595':'#edd5b4';
  const iron=',#324043';
  g.quad([-width/2,-.124,.011],[width/2,-.124,.011],[width/2,-7.56,.011],[-width/2,-7.56,.011],stone);
  g.box(0,-.125,-.16,width,.235,.419,top);
  g.box(0,-.249,.039,width,.056,.085,'#6e6255');
  const proxy=g.proxy=new Geometry(g.n/9);
  proxy.raw.set(g.data);proxy.n=g.n;
  const count=max(1,round(width/4.08)),interval=width/count;
  for(let j=0;j<count;j++){
    const x=-width*.5+interval*(j+.52);
    if(!plain)g.box(x,-2.67,.066,.147,5.11,.117,stone);
    if(j%2===0&&!plain){
      g.box(x,-1.18,.139,.22,2.626,.202,iron);
      g.box(x,.112,.139,.238,.083,.22,port?'#edb452':top);
      for(let h of [-.03,-.48,-1.3])g.box(x,h,.246,.201,.062,.024,',#796e64');
    }
  }
}

function headRail(g,width){
  const steel=',#586b71',edge=',#94a3a0',inset='#1f5c5e';
  const n=round(width/2.25),step=width/n;
  for(let i=0;i<=n;i++){
    const x=-width*.5+step*i;
    g.box(x,.038,0,.183,.076,.203,steel);
    g.box(x,.554,-.013,.086,1.044,.092,inset);
    g.box(x,.507,.042,.048,.866,.022,edge);
    g.box(x,1.031,-.019,.132,.083,.132,steel);
  }
  g.rod([-width*.5-.079,1.092,-.019],[width*.5+.079,1.092,-.019],.053,.053,edge,8);
  for(let y of [.209,.434,.663,.887])g.box(0,y,.053,width,.023,.023,steel);
}

function bayLamp(g,seed){
  const rnd=rng(seed),steel=',#748684',jade='#286165',cream='#f5e7bc';
  g.fixture='lamp';
  const shell=(y,h,b,t,col)=>g.rod([0,y,0],[0,y+h,0],b,t,col,10);
  shell(0,.18,.356,.319,steel);
  shell(.17,.757,.282,.234,jade);
  shell(.926,5.666,.204,.121,steel);
  for(let h of [1.12,4.33,4.615,6.481])shell(h,.072,.231,.221,jade);
  for(let s of [-1,1]){
    // Two narrow blades give the light its silhouette from the road.
    for(let i=0;i<11;i++){
      const f=i/11,t=(i+1)/11;
      const p=(k,d)=>[s*(.182+d*(.18+.617*sin(PI*k)**1.42)),2.364+k*4.916,.177*d*cos(PI*k)];
      g.quad(p(f,0),p(t,0),p(t,1),p(f,1),s===1?'#2d8c87':cream);
      g.rod(p(f,1),p(t,1),.016,.016,steel,4);
    }
  }
  shell(5.786,1.56,.148,.167,'*#ffe2b3');
  shell(7.345,.077,.18,.167,steel);
  const light=rnd()>.48?[.49,.85,1]:[1,.728,.374];
  g.bulbs=[[0,6.491,0,4.174,...light,.97]];
  g.pools=[[0,0,8.81,188*light[0],148*light[1],124*light[2]]];
}

function bayPromenade(g,side){
  const sea='#1d6568',cream='#f6dcb1',shell='&#ddc0a1';
  // Full-depth slab carries the path and the patterned mosaic.
  g.box(0,.043,-6.868,72,.16,13.686,shell);
  for(let z of [-.465,-5.26,-7.77,-13.454]){
    g.plane(0,z,71.94,.231,.132,cream);
    g.plane(0,z-.176,71.94,.075,.133,sea);
  }
  g.plane(0,-6.572,72,2.079,.132,'&#b86855');
  for(let j=-35;j<=35;j+=2)g.plane(j,-6.572,1.073,.056,.137,'#f1d9b2');
  const stone='#ecd3b2';
  g.box(0,.051,-13.855,72,.175,.297,stone);
  for(let s of [-1,1]){
    g.box(s*35.93,.05,-6.947,.142,.174,13.912,stone);
    g.box(s*17.998,.183,-.207,35.5,.122,.396,stone);
  }
  for(let j=0;j<3;j++){
    const x=(j-1)*23.5;
    for(let z of [-9.923,-11.986]){
      const k=j===1?7.557:8.814;
      g.box(x,.191,z,k*2,.15,.125,cream);
    }
    const w=j===1?15.1:17.6;
    for(let s of [-1,1])g.box(x+s*w*.5,.191,-10.95,.126,.15,2.17,cream);
    g.plane(x,-10.95,w,2.049,.151,';#688240');
  }
  const proxy=g.proxy=new Geometry(g.n/9);
  proxy.raw.set(g.data);proxy.n=g.n;
  const stripe=(k,d)=>{
    const x=k*.375-36;
    return [x,.139,-1.908+d+.422*sin(x*.417+side)];
  };
  for(let j=0;j<192;j++)for(const [pos,w,col]of [[0,.164,sea],[.239,.089,cream],[.43,.048,'#31918c']]){
    g.quad(stripe(j,pos),stripe(j+1,pos),stripe(j+1,pos+w),stripe(j,pos+w),col);
  }
  for(let j=-1;j<=1;j++){
    const x=j*23.41;
    for(let k=0;k<28;k++){
      const a=k*TAU/28,b=a+TAU/28;
      const p=(r,h,y)=>[x+r*cos(h),y,-3.614+r*sin(h)];
      g.tri(p(0,0,.131),p(1.102,a,.131),p(1.102,b,.131),sea);
      g.quad(p(1.104,a,.132),p(1.213,a,.132),p(1.213,b,.132),p(1.104,b,.132),cream);
    }
    for(let i=0;i<16;i++){
      const a=TAU*i/16,b=a+PI/16,c=a-PI/16;
      const p=(r,t)=>[x+r*cos(t),.137,-3.614+r*sin(t)];
      g.tri(p(.301,c),p(i%4?i%2?.462:.717:.975,a),p(.301,b),i%2?cream:'#df9661');
      g.tri(p(.301,c),p(.301,b),p(0,0),cream);
    }
  }
}

function tideSteps(g){
  // The opening between rail runs is left clear for swimmers.
  const bronze=',#6e7671';
  for(let i=0;i<8;i++)g.box(0,-.077-.172*i,.122+i*.239,2.579,.149,.26,'#bda382');
  for(let d of [-1,1]){
    const path=[[d*1.254,.112,-.766],[d*1.254,.87,-.766],
      [d*1.254,.87,-.251],[d*1.254,-.287,1.655],[d*1.254,-1.496,1.655]];
    for(let i=1;i<path.length;i++)g.rod(path[i-1],path[i],.039,.039,bronze,7);
    for(let j=0;j<3;j++)g.box(d*(1.741+.239*j),.136,-.338,.104,.019,.452,'#d68b44');
  }
}

function buildBaywalk(objects,place,geo,furniture,guests,palms){
  const sea=-PI/2;
  const stages=[geo(bayPromenade,0),geo(bayPromenade,1)];
  const mats=[geo(headRail,16.29),geo(headRail,12.71)];
  const lamps=[geo(bayLamp,204),geo(bayLamp,774)],pit=geo(treePit);
  const bench=geo(roadsideBench),bin=geo(litterBin),steps=geo(tideSteps);
  const shade=[geo(canopy,183,.968,'g'),geo(canopy,264,1.141,'y')];
  const random=rng(8835);
  function fixed(g,x,z,y,a,r,far,w,d,h){
    const o=place(g,x,z,a,y,r,far);
    if(w&&d){
      const b=orientBounds({x,z,h:h+y},a,w,d);
      if(g.fixture){b.fixture=g.fixture;b.index=objects.length-1}
      furniture.push(b);
    }
    return o;
  }
  const seaFaces=new Map();
  function wall(x,z,a,l,port=false){
    const n=Math.ceil(l/62),width=l/n,plain=x===-407,key=width+' '+port+' '+plain;
    if(!seaFaces.has(key))seaFaces.set(key,geo(seaCurtain,width,port,plain));
    const q=seaFaces.get(key);
    for(let i=0;i<n;i++){
      const k=-l/2+width*(i+.5);
      const o=place(q,x+k*cos(a),z-k*sin(a),a,0,width*.57,482);
      o.g.shore=true;
    }
  }
  for(let [x,yaw,half] of [[-407,sea,419],[-543,PI/2,321],[-801,sea,321]]){
    let z=-half;
    if(x!==-801)for(const bridge of bridges){
      wall(x,(z+bridge-9.9)/2,yaw,bridge-9.9-z,x<-500);
      z=bridge+9.9;
    }
    wall(x,(z+half)/2,yaw,half-z,x<-500);
  }
  for(let s of [-1,1]){
    const a=s===1?0:PI;
    wall(-197,s*419,a,420);
    wall(-672,s*321,a,258,true);
  }
  for(let i=0;i<8;i++){
    const z=i*96-336;
    place(stages[i%2],-407,z,sea,0,39,448);
    for(let s of [-1,1]){
      fixed(mats[0],-406.33,z+27.194*s,.123,sea,9,184,16.3,.132,1.11);
      fixed(mats[1],-406.33,z+8.271*s,.123,sea,7,184,12.71,.132,1.11);
      for(const t of [8.2,26.53]){
        const Z=z+s*t;
        const seat=fixed(bench,-402.393,Z,.123,sea,2.4,101,2.07,.542,1.04);
        seat.neighborhood='Baywalk';
      }
      for(const j of [0,1]){
        const Z=z+s*(14.37+j*17.14);
        fixed(lamps[(i+j)%2],-405.298,Z,.123,sea,5.64,221,.471,.471,7.49);
      }
      fixed(bin,-402.31,z+s*22.69,.123,sea,1.2,81,.646,.63,.962);
      fixed(shade[i%2],-396.08,z+s*22.41,.137,(i+.542*s)*1.83,6.71,244,.521,.521,9.62);
      for(let d of [5.51,17.63,29.46]){
        const Z=z+s*d;
        fixed(palms[floor(random()*palms.length)],-396.022,Z,.138,random()*TAU,8,277,.578,.578,9.63);
      }
      if(i%2===1&&s===1||i%2===0&&s===-1){
        const Z=z+17.29*s;
        place(pit,-402.105,Z,0,.124,1.71,91);
        fixed(palms[2+i],-402.105,Z,.134,random()*TAU,8,294,.578,.578,9.63);
      }
      if(i%3===1||s===1)guests.push({x:-404.974,z:z+6.38*s,y:.128,seed:3+2*i+(s+1)*7,yaw:sea+.26*s,pose:'idle'});
    }
    for(const d of [-16.819,0,16.819]){
      place(steps,-407,z+d,sea,.004,2.6,109);
      for(const s of [-1,1])furniture.push({x:-406.533,z:z+d+s*1.254,h:.887,w:.346,d:.057});
    }
  }
}
