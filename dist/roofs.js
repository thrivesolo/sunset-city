'use strict';
// Small equipment is shared between roofs. These objects stay on their
// owner's lot and do not take numbers from the editable street placements.
function roofPlant(g,index){
  const iron='#52606a',sheet=',#a3acaf',foot='#5a6065',dark='#25313a';
  for(let j of [-1,1])g.box(j*.981,.155,0,.279,.31,4.762,foot);
  g.box(0,.729,0,2.538,1.143,4.571,iron);
  g.box(0,1.292,0,2.644,.141,4.633,sheet);
  for(let i of [-1,1]){
    for(let j=0;j<7;j++){
      g.box(1.295*i,.361+j*.129,0,.091,.047,4.077,sheet);
      g.box(0,.372+j*.129,2.301*i,2.34,.044,.087,foot);
    }
    const z=.988*i;
    g.rod([0,1.311,z],[0,1.448,z],.891,.907,dark,14);
    g.rod([0,1.439,z],[0,1.467,z],.152,.136,sheet,7);
    for(let k=0;k<5;k++){
      const a=TAU*k/5+z*2.76;
      g.box(.478*sin(a),1.46,z+.478*cos(a),.181,.034,.706,foot,a+.273);
    }
    for(let j=-2;j<=2;j++)g.box(j*.291,1.49,z,.03,.028,1.712-.141*abs(j),sheet);
  }
  if(index){
    g.box(-2.444,.54,-1.17,2.419,.592,1.613,sheet);
    g.box(-3.153,.409,1.437,1.218,.524,3.631,sheet);
    g.box(-3.136,.789,3.121,1.414,1.342,1.072,iron);
    g.box(-3.136,1.459,3.121,1.497,.182,1.234,sheet);
    for(let i=0;i<5;i++)g.box(-3.137,.723,.239+i*.526,1.237,.093,.067,dark);
    for(let i of [-1,1]){
      const x=2.126+.218*i;
      g.rod([x,0,-2.881],[x,1.336,-2.881],.061,.063,foot,5);
      g.rod([x,1.336,-2.881],[x,1.336,2.682],.069,.069,'#935f3b',5);
      g.rod([x,0,2.682],[x,1.336,2.682],.061,.061,foot,5);
    }
  }
}
function roofArray(g,n){
  const frame=',#b3bfca',tint='#274464',glass='#1b3244';
  for(let j of [-1,1]){
    const row=j*1.633;
    for(let k of [-1,1]){
      g.box(k*4.674,.309,row,.121,.593,1.67,frame);
      g.box(k*4.674,.071,row,.526,.146,1.958,glass);
    }
    const pt=(x,z,lift=0)=>[x,.642-.256*z+lift,row+z];
    for(let i=0;i<n;i++){
      const x=(i-n/2)*1.182;
      g.quad(pt(x,-1.114),pt(x,1.114),pt(x+1.174,1.114),pt(x+1.174,-1.114),i%2?glass:tint);
      g.quad(pt(x,-1.113,.014),pt(x,1.113,.014),pt(x+.053,1.113,.014),pt(x+.053,-1.113,.014),frame);
    }
    for(let i of [-1,0,1])g.box(0,.658-.256*i*1.117,row+i*1.117,1.183*n,.078,.061,frame);
  }
}
function roofAerial(g){
  const steel=',#a5b1ac';
  g.box(0,.253,0,1.877,.496,1.106,'#555c60');
  g.rod([0,.432,0],[0,4.393,0],.091,.048,steel,6);
  for(let s of [-1,1]){
    g.rod([s*.879,.469,0],[0,2.619,0],.026,.026,steel,5);
    g.box(s*.241,2.831,0,.184,1.588,.571,'#d4d6cd');
  }
  g.box(0,3.952,0,2.61,.074,.072,steel);
  for(let j=-5;j<6;j++)g.box(.243*j,3.998,0,.038,.055,1.26-.073*j,steel);
  g.box(0,4.386,0,.104,.21,.147,'*#ff5e41');
}
function roofDeck(g,variant){
  const timber='w#a86646',linen='#fff1ce',canopy=['#cb5144','#02847c','#3d688b'][variant%3];
  const light='*#ffd37d';
  for(let i of [-1,1]){
    for(let j of [-1,1]){
      g.box(i*3.941,1.639,j*1.79,.171,3.299,.177,timber);
      g.box(i*3.941,.293,j*1.79,.247,.596,.253,linen);
    }
    g.box(0,3.188,1.794*i,8.576,.269,.273,timber);
    g.box(2.593*i,.352,0,2.13,.457,1.407,linen);
    g.box(2.593*i,.716,-.506,2.079,.421,.435,canopy);
    g.box(2.593*i,.637,.255,2.088,.153,1.026,'#fcdfc6');
  }
  for(let i=0;i<15;i++){
    const x=(i-7)*.604;
    g.box(x,3.421,0,.157,.193,4.395,timber);
    g.box(x,3.552,0,.612,.072,4.354,i%2?canopy:linen);
    if(i%3===0)g.box(x,3.07,1.643,.154,.326,.17,light);
  }
  g.box(0,.281,0,.496,.562,.582,timber);
  g.box(0,.588,0,1.21,.082,1.269,linen);
  g.rod([0,.625,0],[0,.986,0],.081,.151,canopy,7);
}
function clubUmbrella(g,style){
  const colors=['#e65041','#057e7a','#ee866a','#e8a122'];
  const paint=colors[style%colors.length],white='#fff3ce',pole=',#bd965a';
  g.rod([0,.011,0],[0,.21,0],.43,.326,'#b9a89a',10);
  g.rod([0,.011,0],[0,2.891,0],.051,.032,pole,7);
  const point=(a,y,r)=>[r*sin(a),y,r*cos(a)];
  for(let j=0;j<12;j++){
    const a=j*PI/6,b=a+PI/6,c=j%2?paint:white;
    g.tri([0,2.866,0],point(a,2.591,1.213),point(b,2.591,1.213),c);
    g.quad(point(a,2.591,1.213),point(b,2.591,1.213),point(b,2.282,1.886),point(a,2.282,1.886),c);
    g.quad(point(a,2.282,1.886),point(b,2.282,1.886),point(b,2.111,1.886),point(a,2.111,1.886),c);
    g.rod([0,2.353,0],point(a,2.282,1.886),.021,.016,pole,4);
  }
  g.ball(0,2.909,0,.081,.09,.081,pole,7,4);
}
function sunbed(g,index){
  const wood='w#996043',cream='#ffeacf',c=['#d45d37','#198883','#484471','#f0bc47'][index%4];
  for(let s of [-1,1]){
    for(let j of [-1,1])g.box(s*.351,.214,j*.866,.077,.427,.092,wood);
    g.box(s*.352,.345,0,.078,.134,2.179,wood);
    g.rod([s*.357,.389,-.332],[s*.357,.921,-1.101],.039,.039,wood,5);
    g.rod([s*.357,.343,-.93],[s*.357,.793,-.937],.038,.036,wood,5);
  }
  g.box(0,.406,.381,.789,.166,1.468,cream);
  for(let j=-2;j<3;j++){
    const x=j*.158,paint=j%2===0?cream:c;
    g.quad([x-.079,.497,-.32],[x+.079,.497,-.32],[x+.079,.997,-1.041],[x-.079,.997,-1.041],paint);
    g.quad([x-.079,.494,-.32],[x+.079,.494,-.32],[x+.079,.494,1.102],[x-.079,.494,1.102],paint);
  }
  g.rod([-.279,.52,.986],[.284,.52,.986],.11,.116,c,8);
}

function roofDistrict(objects,place,geo,furniture,guests){
  const hvac=[0,1].map(i=>geo(roofPlant,i)),aerial=geo(roofAerial),solar=geo(roofArray,9);
  const decks=[0,1,2].map(i=>geo(roofDeck,i));
  const beds=[0,1,2,3].map(i=>geo(sunbed,i)),shades=beds.map((_,i)=>geo(clubUmbrella,i));
  const tubs=[0,1].map(i=>geo(plantedBox,i));
  let seed=0;
  for(const o of objects.slice()){
    const g=o.g,lot=g.front;
    if(!lot||lot.style!=='hotel'&&lot.style!=='shop'||lot.name==='MIRAGE')continue;
    const {w,d,h}=lot,hotel=lot.style==='hotel',k=++seed;
    const base=h+(hotel?.017:.117);
    const attach=(model,x,z,a,b,l,height,r=6,far=181)=>{
      const X=o.x+x*cos(o.a)+z*sin(o.a),Z=o.z+z*cos(o.a)-x*sin(o.a);
      place(model,X,Z,a+o.a,base+o.y,r,far);
      furniture.push(orientBounds({x:X,z:Z,h:o.y+base+height,low:o.y+base-.19},a+o.a,b,l));
    };
    const garden=hotel&&k%4!==1;
    const felt=['#a2a7ab','#b9b2a3','#a19790','#969a9d','#bdbbb0'][k%5];
    if(hotel)plate(g,radiusPlan(w-1.03,d-1.03,2.963,4),h+.002,.014,felt);
    else g.plane(0,0,w-.653,d-.627,base-.004,felt);
    const fp=hotel?2.113:1.057;
    for(let j=-4;j<=4;j++){
      const u=w*.099*j;
      g.plane(u,0,.069,d-fp*2,base+.007,'#787c84');
      for(let side of [-1,1])g.plane(u,side*(d/2-fp),.842,.131,base+.012,'#c4c4bc');
    }
    for(let j of [-1,1])g.plane(0,j*(d*.5-fp),w-4.18,.191,base+.009,'#747576');
    for(let j=0;j<7;j++)g.plane(w*.104,.149*d+j*.863-d*.3,1.37,.788,base+.014,'#dad8ca');
    if(garden){
      const z=d*.212,sign=k%2?1:-1;
      g.plane(0,z,w-5.48,6.81,base+.032,'w#b47953');
      attach(decks[k%3],-w*.203*sign,z,PI,8.54,4.24,3.66,7,240);
      const x=w*.218*sign;
      attach(shades[k%4],x,z,0,1.31,1.31,3.01,4,217);
      for(let side of [-1,1])attach(beds[(k+1)%4],x+side*1.485,z,PI,.769,2.25,1.07,2,103);
      attach(tubs[k%2],-w*.219*sign,z-2.91,0,3.86,1.18,1.54,3,137);
    }else if(k%3){
      attach(solar,-w*.175,d*.219,0,10.76,5.7,.986,6.8,241);
    }else{
      attach(hvac[1],-w*.179,d*.175,0,7.282,6.96,1.628);
    }
    const u=w*.312,v=hotel?-.194*d:.224*d;
    attach(hvac[0],u,v,0,2.666,4.77,1.57,4,137);
    if(k%4===0||k%5===1)attach(aerial,-w*.367,-d*.277,0,1.882,1.28,4.59,6,216);
  }
  return mirageTerrace(place,geo,furniture,guests,{beds,shades,tubs});
}

const lapPool={x:-26.85,z:63.78,w:8.4,d:50/3+.74,level:mirageSite.deck+.252};
function poolBasin(g,t){
  const {w,d}=t;
  const aqua='#088897',tile='#faf5e1',grout='#628389',metal=',#acb9b9';
  g.box(0,.116,0,w+.869,.229,d+.881,aqua);
  g.plane(0,0,w+.023,d+.023,.252,'p#38bfbf');
  for(let j of [-1,1]){
    const a=(w/2+.206)*j,b=(d/2+.207)*j;
    g.box(a,.203,0,.419,.174,d+.827,tile);
    g.box(0,.203,b,w,.174,.421,tile);
    g.box(a+j*.204,.167,0,.018,.052,d+.821,'*#48e9ff');
    g.box(0,.167,b+j*.206,w+.812,.052,.018,'*#48e9ff');
    for(let i=-14;i<=14;i++)g.plane(a,d*i/28,.404,.016,.292,grout);
    for(let i=-7;i<=7;i++)g.plane(w*i/14,b,.012,.403,.292,grout);
    for(let i of [-1,0,1]){
      g.plane(i*w/3,b,.272,.415,.295,'#225373');
      g.plane(i*w/3,b,.887,.134,.298,'#225373');
    }
    // Two rolled stainless steel grabs at each corner ladder.
    for(let k of [-1,1]){
      const z=j*(d*.5-1.74)+k*.321,x=(w*.5-.246)*j;
      const rail=([u,v],[o,p])=>g.rod([x+j*u,v,z],[x+j*o,p,z],.034,.034,metal,7);
      rail([0,.12],[0,.993]);rail([.57,.203],[.57,.993]);
      for(let m=0;m<8;m++){
        const pt=i=>[.285-.285*cos(i*PI/8),.99+.212*sin(i*PI/8)];
        rail(pt(m),pt(m+1));
      }
      g.rod([x+j*.559,.275,z],[x+j*.559,.326,z],.102,.091,metal,9);
    }
  }
}

function mirageLift(g){
  const mint='s#78d4c4',edge='#fff3d2',brass=',#b88152',maroon='#452036';
  g.box(0,1.811,0,5.626,3.622,4.221,mint);
  g.box(0,.148,0,5.667,.315,4.274,maroon);
  g.box(0,3.661,0,5.996,.222,4.714,edge);
  g.box(0,3.495,0,5.949,.062,4.671,'*#ff749f');
  g.box(0,1.346,2.114,2.14,2.692,.164,maroon);
  for(let side of [-1,1]){
    g.box(side*.444,1.277,2.196,.867,2.559,.087,',#777879');
    g.box(side*.982,1.353,2.244,.143,2.708,.205,brass);
    g.box(side*2.4,1.68,2.214,.199,.963,.193,maroon);
    g.box(side*2.4,1.68,2.299,.137,.782,.113,'*#ffec99');
    for(let j=0;j<6;j++)g.box(side*2.833,2.457+.103*j,0,.13,.043,2.194,maroon);
  }
  g.box(1.393,1.348,2.136,.216,.38,.106,maroon);
  g.box(1.393,1.353,2.21,.109,.109,.054,'*#bbffbf');
  g.box(0,2.934,2.177,3.1,.448,.132,maroon);
  g.label('STREET   ↓',0,2.924,2.25,2.93,.392,0,'#ffe4ad',maroon);
  g.label('MIRAGE',0,2.174,-2.13,4.787,.952,PI,maroon,'#78d4c4');
  g.bulbs=[[-2.42,1.68,2.27,3.67,1,.62,.18,.7],[2.42,1.68,2.27,3.67,1,.62,.18,.7]];
}

function mirageBar(g){
  const teal='s#1e766f',edge='#fff1d8',pink='#e9604b',dark='#302338',wood='w#994931';
  const amber='*#ffe48b',metal=',#ce9951';
  g.box(0,1.684,-1.552,7.727,3.368,.416,teal);
  g.box(0,1.783,-1.329,6.957,2.573,.133,dark);
  g.box(0,.553,1.256,7.92,1.111,.777,wood);
  g.box(0,1.167,1.244,8.24,.172,1.091,edge);
  g.box(0,1.024,1.637,7.983,.063,.062,amber);
  for(let x=-3.886;x<4;x+=.325)g.box(x,.542,1.674,.079,.898,.082,metal);
  for(let i of [-1,1]){
    g.box(i*3.842,1.648,.056,.213,3.299,3.098,teal);
    g.box(i*3.839,1.652,1.533,.269,3.311,.31,edge);
    g.box(i*3.853,1.674,1.709,.106,3.331,.067,amber);
    g.box(i*2.829,1.935,-1.191,1.103,1.374,.085,edge);
    g.box(i*2.829,1.94,-1.13,.991,1.239,.063,'#432d2f');
    for(let j=0;j<7;j++)g.box(i*2.829,2.352-.13*j,-1.085,.766-.055*(j%4),.029,.033,edge);
  }
  const drinks=['#eb8645','#bceb69','#5c515f','#eecc86','#742636','#e56679','#368589'];
  for(let j=0;j<3;j++){
    const y=1.09+j*.594;
    g.box(0,y,-1.042,4.014,.081,.491,wood);
    g.box(0,y-.046,-.94,3.818,.054,.139,amber);
    for(let k=0;k<16;k++){
      const x=(k-7.5)*.235,t=.254+.044*((k+j)%3),c=drinks[(k+floor(k*j*.5))%drinks.length];
      g.rod([x,y,-.925],[x,y+t,-.925],.071,.076,c,6);
      g.rod([x,y+t,-.925],[x,y+t+.097,-.925],.064,.028,c,6);
      if(k%3)g.rod([x,y+.107,-.925],[x,y+.203,-.925],.078,.078,edge,6);
    }
  }
  for(let i=0;i<5;i++){
    const x=(i-2)*1.468;
    g.rod([x,3.417,.968],[x,2.792,.968],.023,.023,dark,5);
    g.rod([x,2.734,.968],[x,2.989,.968],.249,.079,pink,8);
    g.ball(x,2.716,.968,.142,.116,.147,amber,8,4);
    g.rod([x,.039,2.327],[x,.116,2.327],.278,.182,metal,10);
    g.rod([x,.1,2.327],[x,.683,2.327],.061,.061,metal,7);
    g.rod([x,.675,2.327],[x,.814,2.327],.28,.282,pink,12);
    if(i%2===0){
      g.rod([x,1.238,1.309],[x,1.456,1.309],.068,.099,'#ffc253',7);
      g.rod([x,1.32,1.309],[x+.059,1.609,1.309],.01,.01,edge,4);
      g.rod([x+.074,1.569,1.309],[x+.074,1.633,1.309],.089,0,pink,7);
    }
  }
  for(let j=-10;j<=10;j++)g.box(j*.395,3.423,.282,.397,.144,4.487,j%2?edge:pink);
  g.box(0,3.306,2.519,8.49,.266,.121,teal);
  g.box(0,3.701,2.163,5.683,.878,.221,dark);
  g.label('PALMA   •   JUICE',0,3.711,2.292,5.412,.824,0,'#ffce86',dark);
  g.bulbs=[-2,0,2].map(x=>[x,2.681,1.021,5.77,1,.592,.229,.91]);
}

function mirageTerrace(place,geo,furniture,guests,{beds,shades,tubs}){
  const {x,z,deck:y}=mirageSite;
  const boxes=[],w=29.391,d=27.223,deck=new Geometry();
  const at=(g,x,z,a=0,r=6,far=221)=>place(g,x,z,a,y,r,far);
  function block(x,z,w,d,h,a=0,cap=h,low=0){
    const b=orientBounds({x,z,h:y+cap},a,w,d);
    if(low)b.low=y+low;
    boxes.push(b);
    furniture.push({...b,h:y+h,low:y+low-.11});
  }
  function guest(x,z,seed,yaw,pose='idle',dy=.065){
    guests.push({x,z,perch:true,seed,yaw,y:y+dy,pose});
    if(pose==='idle')boxes.push({x,z,h:y+1.917,w:.203,d:.203});
  }
  const steel=',#b39561',coral='#cb533d',warm='*#ffd188',cream='#fff0da',wood='w#b98158';
  at(deck,x,z,0,22,318);
  deck.plane(0,0,w,d,.033,'&#e7ccb1');
  deck.plane(-9.819,0,9.196,d-.15,.05,wood);
  deck.plane(-4.873,0,.144,d-.15,.052,coral);
  deck.plane(-4.646,0,.086,d-.15,.053,coral);
  deck.plane(11.829,0,5.148,d-.158,.054,wood);
  deck.plane(8.949,0,.186,d-.15,.057,coral);
  deck.plane(8.711,0,.061,d-.15,.057,coral);
  for(let s of [-1,1]){
    const X=s*w*.5,Z=s*d*.5;
    // The rail blocks the player at jump height. The camera sees over it.
    for(let k of [0,1]){
      const along=k?w:d;
      const p=(t,v)=>k?[t,v,Z]:[X,v,t];
      const beam=(b,h,r,c)=>deck.box(...p(0,b),k?along:r,h,k?r:along,c);
      beam(.149,.289,.303,cream);beam(1.159,.097,.128,steel);
      beam(.984,.038,.058,steel);beam(.421,.038,.058,steel);
      beam(.201,.068,.326,'*#ff759d');
      for(let j=0;j<=18;j++){
        const t=along*(j/18-.5);
        deck.box(...p(t,.716),.066,.927,.072,steel);
        if(j%3===0){
          deck.box(...p(t,.641),.171,1.193,.159,cream);
          deck.ball(...p(t,1.31),.124,.124,.124,warm,7,4);
        }
      }
      const X0=x+(k?0:X),Z0=z+(k?Z:0);
      block(X0,Z0,k?w:.26,k?.26:d,1.31);
      boxes.push({x:X0,z:Z0,w:k?w/2:.131,d:k?.131:d/2,h:y+5,rail:true});
    }
  }
  block(-16.575,57.52,1.163,7.814,3.826);
  at(geo(poolBasin,lapPool),lapPool.x,lapPool.z,0,11,312);
  at(geo(mirageLift),-41.927,72.5,PI/2);
  block(-41.927,72.5,5.651,4.312,3.81,PI/2);
  at(geo(mirageBar),-42.571,58.092,PI/2,8);
  block(-42.571,58.092,7.861,3.398,3.59,PI/2);
  block(-40.166,58.092,6.547,.622,.814,PI/2,1.59);
  block(-40.212,58.092,8.382,.551,4.15,PI/2,4.15,3.079);
  guest(-42.357,59.148,17,1.38);guest(-40.246,56.624,12,-1.537,'dine',.387);
  guest(-40.26,61.023,8,-1.712,'dine',.387);
  guest(-36.054,53.204,9,2.775);
  const dayBeds=[[-19.148,56.737,0],[-19.148,62.487,3],[-19.148,68.237,1],[-19.148,73.987,2],
    [-34.252,57.172,2],[-34.252,63.911,1]];
  for(let [X,Z,c] of dayBeds){
    const a=X<-22?PI/2:-PI/2;
    for(let j of [-1,1]){
      at(beds[c],X,Z+j*1.158,a,2,144);
      block(X,Z+j*1.158,.796,2.277,1.016,a,1.5);
    }
    const sx=X+(X<-22?-.44:.392);
    at(shades[c],sx,Z,0,4);
    block(sx,Z,.613,.613,2.95);
    block(sx,Z,3.34,3.35,2.81,0,2.81,2.001);
  }
  at(geo(roofDeck,0),-31.98,76.017,PI,7);
  block(-31.98,76.017,8.331,4.169,3.57);
  guest(-34.49,75.76,6,-.261,'dine',.224);
  guest(-29.551,75.76,10,.037,'dine',.224);
  for(let [u,v,a,k] of [[-38.83,77.619,0,0],[-44.766,66.043,PI/2,1],[-22.749,77.557,0,0],
      [-26.918,52.706,0,1],[-43.533,52.747,0,0],[-38.732,52.739,0,1],[-32.13,52.711,0,0]]){
    at(tubs[k],u,v,a,4,142);block(u,v,3.798,1.216,1.74,a);
  }
  guest(-22.393,76.32,17,-1.073);guest(-23.622,76.104,14,2.002);
  // Strings fall between posts in a shallow catenary, with light tucked
  // beneath the sockets so that each bulb reads separately after dark.
  const f=[[-44.523,-11.661],[-44.523,.276],[-44.523,11.805],[-31.021,12.526],[-17.405,12.526],
    [-17.405,.031],[-17.405,-12.501],[-30.445,-12.501],[-44.523,-11.661]];
  for(let i=1;i<f.length;i++){
    const [a,b]=f[i-1],[c,e]=f[i],n=15;
    deck.rod([a-x,0,b],[a-x,4.243,b],.061,.037,steel,7);
    block(a,z+b,.169,.169,4.23);
    const q=(j,dy=0)=>[mix(a,c,j/n)-x,4.211-.693*sin(PI*j/n)+dy,mix(b,e,j/n)];
    for(let j=1;j<=n;j++){
      deck.rod(q(j-1),q(j),.012,.012,'#463531',4);
      deck.box(...q(j,-.047),.065,.093,.07,'#332d23');
      deck.ball(...q(j,-.151),.056,.071,.056,j%2?warm:'*#fff4d7',5,3);
    }
  }
  deck.bulbs=[[-8.472,3.31,-11.452,6.63,1,.625,.249,.76],[11.473,3.17,11.769,7.16,1,.536,.249,.71],
    [2.279,.24,3.717,1.601,.131,.7,1,.89],[5.763,.24,-5.497,1.601,.131,.7,1,.89]];
  return {boxes};
}
