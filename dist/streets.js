'use strict';
// The control plan is shared by the illuminated signal heads and traffic AI.
// Phase 0 = stop, 1 = clearing, 2 = go. Each change has an all-red interval.
function signalAt(x,z){
  return (x===0||x===-192||x===-672)&&z>= (x<-500?-288:-384)&&z< (x<-500?288:384);
}
const signalClock=({x,z},time)=>(((time+x/96*3.95+z/96*2.8)%24)+24)%24;
function signalState(signal,time){
  const cycle=signalClock(signal,time),axis=signal.axis;
  if(axis==='x')return cycle>=13&&cycle<21?2:cycle>=21&&cycle<23?1:0;
  return cycle<10?2:cycle<12?1:0;
}
// One shared walk clearance for the queue, pedestrian lamps and countdown.
// The integer part is the vehicle phase. Hundredths carry the walk display.
const clearanceTime=5.11;
function walkWindow(signal,time){
  if(signalState(signal,time)!==2)return 0;
  return (signal.axis==='x'?21:10)-signalClock(signal,time);
}
function signalDisplay(signal,time){
  const phase=signalState(signal,time);
  if(phase!==2)return phase;
  const left=walkWindow(signal,time);
  return 2+(left>clearanceTime?10:min(5,Math.ceil(left)))*.01;
}
function walkHead(g){
  const enamel='#dea043',body='#26343b',lip='#121d25',metal=',#7a868d';
  // The lens looks in the same direction as the two signal heads.
  g.box(.14,2.41,0,.36,.71,.91,body);
  g.box(.279,2.41,0,.121,.688,.885,enamel);
  g.box(.332,2.41,0,.038,.637,.841,lip);
  g.quad([.353,2.687,.382],[.353,2.687,-.382],[.353,2.133,-.382],[.353,2.133,.382],'i#141d21');
  g.box(.431,2.742,0,.288,.041,.872,body);
  for(let s of [-1,1]){
    g.box(.386,2.516,s*.417,.173,.452,.027,body);
    g.rod([.334,2.154,s*.367],[.359,2.154,s*.367],.014,.012,metal,6);
  }
  g.box(.162,1.592,0,.041,.358,.293,'#13232f');
  g.box(.186,1.592,0,.012,.342,.271,'#eeebdd');
  for(let j=0;j<4;j++)g.box(.194,1.463+j*.026,0,.006,.014,j===1?.167:.196,body);
  g.rod([.196,1.658,.076],[.196,1.658,-.072],.01,.01,body,5);
  g.tri([.196,1.712,-.012],[.196,1.606,-.012],[.196,1.658,-.102],body);
  g.box(.119,1.193,0,.181,.345,.282,enamel);
  g.rod([.21,1.196,0],[.231,1.196,0],.102,.097,metal,12);
  g.rod([.231,1.196,0],[.247,1.196,0],.067,.065,lip,12);
}
function crossingSign(g,name){
  g.box(0,6.25,1.82,.132,.63,3.44,'#194539');
  g.box(0,6.25,1.82,.14,.574,3.36,'#fffce2');
  g.label(name,.081,6.25,1.82,3.31,.526,PI/2,'#fffbe8','#135947');
}
function streetMarkings(g,seed,exits={}){
  const r=rng(seed+3246), ink=':#e6e6d7',chrome=',#787b7f';
  // Only the metal and patched sections feed wheel height. Paint never
  // changes how the vehicle moves. Coordinates are local to this block.
  g.contactStrips=[];
  const strip=(x,z,w,d,h,kind)=>g.contactStrips.push({x,z,w,d,h,kind});
  // Raised reflectors, lane arrows, storm grates, utility covers and repairs.
  const grate=(x,z)=>{
    strip(x,z,.307,.624,.018,'drain');
    g.plane(x,z,.56,1.22,.004,'#292d32');
    for(let i=0;i<9;i++)g.plane(x,z+i*.122-.49,.51,.041,.006,chrome);
  };
  function manhole(x,z){
    strip(x,z,.493,.493,.021,'cover');
    g.rod([x,-.033,z],[x,-.016,z],.493,.493,'#24262a',26);
    const face=(r,i,h)=>[x+sin(i*TAU/36)*r,h,z+cos(i*TAU/36)*r];
    const ring=(a,b,y,paint)=>{
      for(let i=0;i<36;i++)g.quad(face(a,i,y),face(b,i,y),face(b,i+1,y),face(a,i+1,y),paint);
    };
    ring(.452,.481,-.014,',#746654');
    ring(.429,.452,-.015,'#161821');
    ring(.381,.429,-.011,',#46423d');
    ring(.191,.381,-.011,'#2b2929');
    g.rod([x,-.016,z],[x,-.009,z],.192,.192,',#514940',20);
    ring(.171,.183,-.008,',#827568');
    for(let i=0;i<32;i++){
      const a=i*TAU/32;
      const p=face(.283,i*36/32,-.007);
      g.box(p[0],p[1],p[2],.024,.008,.151,',#484343',a+.21);
      if(i%4===0){
        const bolt=face(.401,i*36/32,-.009);
        g.rod(bolt,[bolt[0],-.004,bolt[2]],.013,.012,'#242129',6);
      }
    }
    // Sunrise and three tide lines cast into the centre of the lid.
    for(let i=0;i<20;i++){
      const sun=j=>[x+.089*cos(j*PI/20),-.006,z-.009-.089*sin(j*PI/20)];
      g.tri([x,-.006,z-.009],sun(i),sun(i+1),',#8a7864');
    }
    for(let i=0;i<3;i++)g.plane(x,z+.019+i*.038,.282-i*.05,.017,-.005,',#8a7864');
  }
  for(let s of [-1,1]){
    for(let i=-32;i<=32;i+=8){
      g.box(s*.157,.009,i,.088,.043,.131,'#c69737');
      g.box(s*.157,.016,i+s*.068,.071,.03,.009,'*#ecad42');
    }
    const arrow=(x,z,side)=>{
      g.plane(x,z+s*.63,.244,2.74,.003,ink);
      g.tri([x-.608,.003,z-s*.34],[x+.608,.003,z-s*.34],[x,.003,z-s*1.98],ink);
      if(side){
        g.plane(x+s*.46,z,.96,.242,.004,ink);
        g.tri([x+s*.66,.004,z+s*.43],[x+s*.66,.004,z-s*.43],[x+s*1.52,.004,z],ink);
      }
    };
    if(exits[s]){
      // Left and right turn-only lanes replace straight-ahead arrows
      // where the route really ends. Preserve the parkway approaches.
      for(const lane of [-1,1]){
        const k=s*(exits[s].includes(lane)?lane:exits[s][0]);
        const x=s*(lane<0?2.14:6.064),z=-s*27;
        g.plane(x-k*.45,z+s*.47,.253,2.98,.003,ink);
        g.plane(x-k*.054,z-s*.898,1.015,.254,.003,ink);
        g.tri([x+k*.302,.003,z-s*.274],[x+k*.302,.003,z-s*1.523],[x+k*1.36,.003,z-s*.898],ink);
      }
    }else{
      if(seed%3!==1)arrow(s*2.074,-s*27,false);
      if(seed%4===2)arrow(s*6.096,-s*27,true);
    }
    grate(s*8.53,-s*23.4);grate(s*8.53,s*22.4);
    g.plane(s*8.813,0,.32,77.96,-.014,'&#928c85');
    for(let i=-28;i<33;i+=7.14){
      if(seed%4===2&&i<-23)continue;
      g.plane(s*7.58,i,1.08,.087,-.009,ink);
      g.plane(s*7.04,i,.084,.74,-.009,ink);
    }
    // A worn strip of bitumen at the edge of the gutter.
    for(let i=-38;i<36;i+=3.86)g.plane(s*8.587,i+1.94,.079+r()*.098,3.863,-.013,'@#3e3e43');
  }
  manhole((r()<.5?1:-1)*3.62,r()*9+3.);
  if(seed%2===1)manhole(-1.03,-19.41);
  // Restored utility trenches, including cut lines and a slightly darker
  // lip of tar around the replacement asphalt.
  if(seed%5<2){
    const x=(seed%2===0?1:-1)*(2.075+(seed%7-3)*.122),z=-2.92-r()*8.7;
    const w=1.107+r()*.293,d=.717+r()*2.34;
    strip(x,z,w,d,.012,'patch');
    const surface=(h,edge,paint)=>{
      const p=(i,j)=>[x+i*(w+edge),h,z+j*(d+edge)];
      for(let side of [-1,1]){
        let b=p(1,side);
        for(let i=1;i<=6;i++){
          const c=p(1-i/3,side);c[2]+=(r()-.5)*.059;
          const t=[x,h,z];g.tri(t,b,c,paint);b=c;
        }
        g.tri([x,h,z],p(side,-1),p(side,1),paint);
      }
    };
    surface(-.028,.077,'@#2d2d33');
    surface(-.021,0,seed%3?'@#393941':'@#545057');
    for(let s of [-1,1])for(let j=0;j<3;j++)
      g.plane(x+s*w*.941,z+d*(j-1)*.713,.031,.133,-.018,'#34353b');
  }
}

function boulevardBanner(g,variant){
  const orange=variant%2?'#e05c35':'#167e7b',cream='#fff2cd';
  const z=1.1;
  for(let side of [-1,1]){
    for(let y of [2.64,5.69])g.rod([0,y,0],[0,y,1.255*side],.038,.034,',#53656a',6);
    const x=side*.031;
    g.box(0,4.155,.674*side,.047,2.99,1.033,orange);
    for(let i=0;i<15;i++){
      const a=i*TAU/15,b=a+TAU/15;
      g.tri([x,4.69,.674*side],[x,4.69+cos(a)*.34,.674*side+sin(a)*.34],
        [x,4.69+cos(b)*.34,.674*side+sin(b)*.34],cream);
    }
    for(let i=0;i<5;i++)g.box(x,4.583-i*.078,.674*side,.006,.023+i*.006,.85,orange);
    for(let i=0;i<7;i++){
      const y=3.51-i*.096;
      g.quad([x,y,z*side],[x,y-.031,z*side],[x,y+.237,.207*side],[x,y+.264,.207*side],cream);
    }
    g.label('CORAL',x*1.22,4.048,.674*side,.906,.235,side*PI/2,cream,orange);
    g.label('BAY',x*1.22,3.816,.674*side,.712,.197,side*PI/2,cream,orange);
  }
}

function roadsideBench(g){
  g.fixture='bench';
  for(let i=0;i<5;i++){
    const wood=['#ad704d','#995438','#ba8250'][i%3];
    g.box(0,.503,i*.093-.185,2.08,.064,.085,wood);
    g.box(0,.65+i*.089,-.223-i*.016,2.08,.078,.05,wood);
  }
  for(let side of [-1,1]){
    let x=.854*side;
    g.box(x,.207,0,.072,.43,.342,',#394348');
    g.box(x,.475,0,.072,.083,.55,',#394348');
    g.box(x,.029,0,.178,.052,.577,',#394348');
    g.rod([x,.365,-.219],[x,1.066,-.342],.038,.038,'#36464c',6);
    g.rod([x,.73,-.267],[x,.73,.186],.043,.033,'#29373b',6);
    g.rod([x,.46,.183],[x,.745,.183],.033,.033,'#29373b',6);
  }
}
function hydrant(g){
  g.fixture='hydrant';
  const red='#bb3425',cap='#c3a354';
  g.rod([0,0,0],[0,.696,0],.142,.124,red,12);
  for(let y of [.048,.61,.647])g.rod([0,y,0],[0,y+.031,0],.175,.175,red,12);
  g.ball(0,.691,0,.157,.133,.157,red,12,6);
  g.rod([0,.79,0],[0,.866,0],.052,.052,cap,6);
  g.rod([-.216,.473,0],[.216,.473,0],.082,.082,red,10);
  for(let s of [-1,1])g.rod([s*.177,.473,0],[s*.217,.473,0],.102,.098,cap,8);
  g.rod([0,.296,0],[0,.296,.174],.123,.103,red,9);
  g.rod([0,.296,.171],[0,.296,.206],.076,.076,cap,6);
}
function litterBin(g){
  g.fixture='bin';
  const metal='#304749';
  g.rod([0,0,0],[0,.91,0],.283,.332,metal,12);
  for(let i=0;i<12;i++)g.box(.31*cos(i*PI/6),.424,.31*sin(i*PI/6),.022,.739,.036,'#263337',-i*PI/6);
  g.rod([0,.887,0],[0,.95,0],.351,.353,'#4e6868',12);
  g.rod([0,.954,0],[0,.956,0],.246,.246,'#10171e',12);
}
function agave(g,x,y,z,r,rnd,variant=0){
  const hue=variant?[';#46632b',';#798442',';#334929',';#557a39']:[';#34724b',';#74a758',';#4c8348',';#235443'];
  for(let i=0;i<23;i++){
    const a=i*2.399+.3*rnd(),l=r*(.44+rnd()*.65),w=r*(.051+rnd()*.079);
    const h=r*(.46+rnd()*.607);
    const p=[x,y,z],u=sin(a),v=cos(a);
    const q=[x+l*u,y+h*.58,z+l*v];
    const lobe=s=>[x+l*.46*u+s*v*w,y+h*.77,z+l*.46*v-s*u*w];
    const m=[x+l*.385*u,y+h*.642,z+l*.385*v];
    const tip=[q[0],q[1]+(i%3===1?r*.53:-r*.117),q[2]];
    for(let s of [-1,1])g.quad(p,lobe(s),tip,m,hue[(i+(s===1?1:0))%4]);
  }
}
function plantedBox(g,variant=0){
  const r=rng(317+variant*93);
  const stone=variant===1?'#9e7863':'&#d0c4a9';
  g.box(0,.275,0,3.69,.55,1.13,stone);
  g.box(0,.557,0,3.78,.129,1.206,stone);
  g.box(0,.624,0,3.50,.019,.997,'#392d27');
  g.box(0,.088,0,3.707,.067,1.151,'#6c594a');
  for(let j=-2;j<=2;j++)agave(g,j*.662,.62,r()*.386-.21,.42+.52*r(),r,variant);
  for(let i=0;i<20;i++){
    const x=3.4*r()-1.7,z=(r()-.5)*.937,y=.77+.356*r();
    g.ball(x,y,z,.115,.066,.118,variant?'#e98c28':'#ba3c5e',4,3);
  }
}
function promenadeGarden(g,seed){
  const r=rng(seed);
  g.plane(0,0,1.712,5.58,.005,';#5d623a');
  for(let s of [-1,1]){
    g.box(.883*s,.048,0,.127,.12,5.69,'&#cbbca1');
    g.box(0,.048,2.826*s,1.88,.12,.124,'&#cbbca1');
  }
  for(let j=-2;j<=2;j++)agave(g,(r()-.5)*.46,.036,j*1.026,.478+r()*.444,r,j%2);
  for(let i=0;i<52;i++){
    let x=(r()-.5)*1.51,z=(r()-.5)*5.466,y=.09+.28*r();
    g.tri([x,.011,z],[x+.044,y,z+.04],[x+.036,.011,z-.03],i%3?';#758940':';#998753');
  }
}
function dune(g,seed){
  const r=rng(seed);
  for(let i=0;i<25;i++){
    let x=(r()-.5)*1.796,z=(r()-.5)*7.381;
    for(let j=0;j<11;j++){
      const h=(.06+.54*r())*(1-.12*abs(z)),dx=(r()-.5)*.58;
      g.tri([x,0,z],[x+dx,h,z+r()*.47],[x+.056,.01,z+.037],j%3===1?';#96a349':';#a7a760');
    }
  }
}
function cafe(g,seed){
  g.dining='street';
  const red=seed%2?'#af4932':'#158278';
  const steel=',#344650',wood='#be9262';
  g.rod([0,0,0],[0,.791,0],.091,.066,steel,8);
  g.rod([0,.749,0],[0,.819,0],.649,.654,wood,18);
  g.rod([0,.817,0],[0,2.92,0],.039,.034,wood,6);
  for(let j=0;j<12;j++){
    let a=j*TAU/12,b=a+TAU/12;
    const v=(a,h)=>[cos(a)*1.629,h,sin(a)*1.629];
    g.tri([0,2.947,0],v(a,2.556),v(b,2.556),red);
    g.quad(v(a,2.556),v(a,2.407),v(b,2.407),v(b,2.556),j%2?red:'#ffeabe');
  }
  for(let i of [-1,1]){
    g.box(.957*i,.495,0,.488,.076,.51,red);
    g.box(1.178*i,.812,0,.051,.439,.51,red);
    for(let j of [-1,1])for(let k of [-1,1])
      g.box(.957*i+.208*j,.25,.207*k,.045,.5,.041,steel);
    g.rod([.416*i,.818,0],[.416*i,.961,0],.059,.072,'#fff6e1',7);
  }
}


function artDecoLamp(g){
  const metal=',#294247';
  g.rod([0,0,0],[0,.11,0],.296,.295,metal,10);
  g.rod([0,.11,0],[0,.837,0],.181,.108,metal,10);
  g.rod([0,.827,0],[0,3.568,0],.085,.055,metal,8);
  g.rod([0,3.495,0],[0,3.681,0],.132,.234,metal,10);
  g.ball(0,3.924,0,.329,.367,.329,'*#ffdfaa',10,8);
  g.rod([0,4.18,0],[0,4.223,0],.246,.222,metal,10);
  g.glow=[8,103,77,39];
  g.globe=true;g.fixture='lantern';
}
function boardwalk(g){
  const teak='#946149', steel=',#493f41';
  for(let s of [-1,1]){
    for(let y of [.692,1.084])g.box(0,y,7.25*s,36,.074,.073,teak);
    for(let i=-17;i<=18;i+=3){
      g.box(i,.54,7.271*s,.099,1.13,.102,steel);
      if(i%2===0)g.box(i,1.123,7.271*s,.142,.08,.141,'*#ffe5a4');
    }
  }
}
function parkingNotice(g,variant){
  g.fixture='sign';
  const pole=',#81817b';
  g.rod([0,0,0],[0,3.166,0],.046,.044,pole,7);
  g.box(0,2.59,0,.792,1.044,.072,'#a19d8f');
  g.box(0,2.59,.04,.735,.99,.018,'#f2efdc');
  if(!variant){
    g.label('SPEED',0,2.921,.054,.61,.141,0,'#191e24','#f2efdc');
    g.label('LIMIT',0,2.744,.054,.59,.125,0,'#191e24','#f2efdc');
    g.label('35',0,2.39,.054,.6,.535,0,'#191e24','#f2efdc');
  }else{
    g.label('P',0,2.738,.054,.656,.572,0,'#ffffec','#237259');
    g.label('2 HOURS',0,2.267,.054,.642,.169,0,'#2e5344','#f2efdc');
  }
}

function dressCity(objects,place,geo,bounds){
  const props=[],r=rng(41735);
  const stand=(g,x,z,a=0,y=.153,radius=3,distance=104,w=0,d=0,h=1)=>{
    const o=place(g,x,z,a,y,radius,distance);
    if(w&&d){
      const box={x,z,w:(abs(cos(a))*w+abs(sin(a))*d)/2,d:(abs(sin(a))*w+abs(cos(a))*d)/2,h};
      if(g.fixture){box.fixture=g.fixture;box.index=objects.length-1}
      props.push(box);
    }
    return o;
  };
  const shrub=geo(plantedBox,0),long=geo(plantedBox,1);
  const garden=[geo(promenadeGarden,22),geo(promenadeGarden,974)];
  const grass=[geo(dune,359),geo(dune,924)];
  const metal=geo(artDecoLamp),bench=geo(roadsideBench),fire=geo(hydrant),bin=geo(litterBin);
  const tables=[geo(cafe,0),geo(cafe,1)],signs=[geo(parkingNotice,0),geo(parkingNotice,1)];
  const flags=[geo(boulevardBanner,0),geo(boulevardBanner,1)];
  const lamps=geo(streetlight),crossing=geo(signal);
  // Additional props are appended after the original numbered placements.
  // Existing Blender IDs and collision overrides keep the same meanings.
  for(let o of objects.slice()){
    if(o.g.lamp){
      const box={x:o.x,z:o.z,w:.145,d:.145,h:6.5,fixture:'lamp',index:objects.indexOf(o)};
      props.push(box);
      if(o.x<-11)continue;
      stand(flags[o.x>0?0:1],o.x,o.z,o.a+PI/2,o.y,4,149);
      box.partner=objects.length-1;
    }
    if(o.g.front){
      const {w,d,style}=o.g.front;
      if(style==='hangar'||style==='depot')continue;
      const s=sin(o.a),c=cos(o.a),z=d*.5+2.17;
      for(let side of [-1,1]){
        // Give the four hotel counters an open service lane. Frame the
        // sides with the same tubs, keeping their visible and solid boxes together.
        const shop=o.x===-31&&['MIRAGE','OCEANA'].includes(o.g.front.name);
        const x=side*(shop?12.308:w*.353);
        const X=o.x+x*c+z*s,Z=o.z+z*c-x*s;
        if(abs(X-round(X/96)*96)<10.72||abs(Z-round(Z/96)*96)<10.72)continue;
        if(style==='tower'||style==='hotel'||r()<.36){
          stand(side>0?shrub:long,X,Z,o.a,.15,2.7,76,3.66,1.09,.9);
        }else{
          stand(tables[r()>.5?0:1],X,Z,o.a,.15,3,104,2.32,.86,1.1);
        }
      }
    }
    if(o.signal){
      let {x,z}=o.signal;
      stand(geo(crossingSign,street(x+31,z)),o.x,o.z,o.a,o.y,5,128);
      props.push({x:o.x,z:o.z,w:.22,d:.22,h:6.5});
    }
  }
  for(let x of roadsX){
    const half=x<-500?288:384;
    for(let z=-half;z<half;z+=96){
      if(signalAt(x,z)){
        for(let s of [-1,1]){
          let X=x+s*9.8,Z=z+s*9.52,angle=s===1?PI:0;
          if(!land(X,Z))continue;
          const o=stand(crossing,X,Z,angle,.117,9,155,.35,.35,6);
          o.signal={x,z,axis:'x'};
          stand(geo(crossingSign,street(x,z+27)),X,Z,angle,.117,6,132);
        }
      }
      // Furniture sits in the curb band, leaving the walking lane open.
      let side=x===0?-1:r()<.5?-1:1;
      let X=x+side*10.02;
      const base=ground(X,z+18);
      stand(fire,X,z+17,-side*PI/2,base,1.1,86,.38,.46,.864);
      stand(bin,X,z+73,-side*PI/2,base,1.1,82,.61,.61,1.01);
      if(x!==0){
        stand(lamps,X,z+32,-side*PI/2,base,6,155,.32,.32,6.45);
        stand(bench,X,z+58,-side*PI/2,base,1.6,94,2.03,.53,1.02);
      }else{
        stand(signs[(z/96+4)%2],9.677,z+38,0,.075,3,104,.14,.14,3.23);
        stand(metal,-9.82,z+26,0,.15,4,131,.34,.34,4.27);
        stand(metal,-9.82,z+66,0,.15,4,131,.34,.34,4.27);
      }
    }
  }
  for(let j=0;j<66;j++){
    const z=-370+j*12;
    if(z>400||abs(z+76)<11)continue;
    stand(garden[j%2],11.192,z,0,.078,3.7,94);
    if(j%2===1)stand(grass[j%4===1?0:1],25.17,z,.04,-.061,4.4,119);
    if([-245,8,168,278].some(n=>abs(n-z)<8))continue;
    if(j%2===0)stand(bench,19.32,z-2.9,PI/2,.081,2,91,2.09,.55,1.1);
    else stand(metal,18.228,z+2,PI/2,.081,4,137,.35,.35,4.28);
    if(j%3===2)stand(bin,18.82,z-1.,0,.08,1.2,85,.62,.62,1.);
  }
  stand(geo(boardwalk),42.1,-76,0,.135,21,193);
  for(let i=0;i<6;i++)for(let s of [-1,1])
    stand(metal,25+i*6.63,-76+s*6.85,0,.134,4,186,.39,.39,4.25);
  pierDetails(stand,geo,metal,props);
  parkDetails(stand,geo,props,bench,metal);
  landscape(stand,geo,props,bounds);
  maritimeDistrict(stand,geo,props);
  const guests=seaside(objects,place,geo,stand,props);
  sundial(stand,geo,props,guests);
  return {furniture:props,guests};
}

function cityBlockPaving(g,park,pad){
  const tile='&#ccbdb4',stone='&#ebdacc',kerb='#d7c6b7',lining='#918980';
  const middle=pad?36.5:34;
  // The grass or apron fills this opening. Removing the hidden slab
  // prevents depth fighting when seen from the air.
  if(!park&&!pad)g.plane(0,0,2*middle,2*middle,.15,tile);
  const rim=39.1,radius=1.78,edge=rim-radius;
  const cuts=[0,34,34.7,36.01,36.5,edge];
  const depth=cuts.filter(x=>x>=middle).concat([38.117,38.813,rim]);
  for(let a of [-1,1])for(let b of [-1,1]){
    for(let axis=0;axis<2;axis++){
      function p(x,z,h){
        const y=h??sidewalkHeight(x,z);
        return axis?[a*z,y,b*x]:[a*x,y,b*z];
      }
      // Split the overlapping corner patches at their common diagonal.
      for(let i=0;i<cuts.length-1;i++)for(let j=0;j<depth.length-1;j++){
        const u=cuts[i],v=cuts[i+1],f=depth[j],t=depth[j+1];
        if(u>=t)continue;
        const col=t===rim?stone:f===38.117&&u>=36.01?'d#e69836':
          f===38.117||f>=36.5&&u>=34.7?'&#d5c3b1':tile;
        if(v<=f)g.quad(p(u,f),p(v,f),p(v,t),p(u,t),col);
        else g.tri(p(u,f),p(t,t),p(u,t),col);
      }
      for(let j=0;j<cuts.length-1;j++){
        const x=cuts[j],z=cuts[j+1];
        g.quad(p(x,rim),p(z,rim),p(z,rim,-.06),p(x,rim,-.06),kerb);
      }
      for(let i=1.765;i<34.6;i+=1.765){
        g.quad(p(i,38.809,.151),p(i+.014,38.809,.151),p(i+.014,rim,.151),p(i,rim,.151),lining);
        g.quad(p(i,rim+.001,.151),p(i+.014,rim+.001,.151),p(i+.014,rim+.001,-.04),p(i,rim+.001,-.04),lining);
      }
      for(let side=0;side<2;side++){
        // Border the amber detectable strip with a coarse steel edge.
        const x=side?37.28:36.01;
        const h=(u,v)=>p(u,v,sidewalkHeight(u,v)+.002);
        g.quad(h(x,38.117),h(x+.027,38.117),h(x+.027,38.813),h(x,38.813),lining);
      }
    }
    const radiusAt=(r,j,y)=>[a*(edge+r*cos(j*PI/16)),y,b*(edge+r*sin(j*PI/16))];
    const root=[a*edge,sidewalkHeight(edge,edge),b*edge];
    for(let i=0;i<8;i++){
      const face=(r,j)=>radiusAt(r,j,sidewalkHeight(edge+r,edge));
      g.tri(root,face(1.493,i),face(1.493,i+1),'&#d5c3b1');
      g.quad(face(1.493,i),face(radius,i),face(radius,i+1),face(1.493,i+1),stone);
      g.quad(face(radius,i),face(radius,i+1),radiusAt(radius,i+1,-.06),radiusAt(radius,i,-.06),kerb);
    }
  }
}
