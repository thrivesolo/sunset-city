'use strict';
// Three crossings using the original decks and lanes. Each has its own
// structural silhouette, marker lights and directions to the opposite shore.
function bayBridge(g,z){
  const steel=',#738192',cable='#9cabb6',pearl='#e7e2d7',dark='#354152';
  const detail=z===0?'*#40ceff':z<0?'*#ff8c54':'*#ffe299';
  const tint=z===0?[.18,.77,1]:z<0?[1,.4,.18]:[1,.75,.41];
  const bulb=(x,y,v,r,...rgba)=>(g.bulbs??=[]).push([x,y,v,r,...rgba]);
  const wire=(x,y,X,Y,v,r=.052,col=cable)=>g.rod([x,y,v],[X,Y,v],r,r,col,5);
  // Joint recesses and reflectors sit between the paint stripes.
  for(let i of spanJoints){
    g.plane(i,0,.238,18.49,-.008,'#373b43');
    for(let side of [-1,1])g.plane(i+side*.107,0,.038,18.39,-.006,steel);
  }
  for(let side of [-1,1]){
    const v=side*9.432;
    const count=z===0?76:1;
    for(let k=0;k<count;k++){
      const x=-76+(k+.5)*152/count,length=152/count;
      g.box(x,.20,v,length,.586,.661,'&#aeb6b9');
      g.box(x,1.047,v,length,.145,.184,steel);
      g.box(x,.651,v,length,.112,.162,dark);
      g.box(x,-.23,v+.1*side,length,.293,.773,dark);
    }
    for(let i=-75;i<76;i+=3){
      g.box(i,.771,v,.099,.568,.134,dark);
      if(i%6===0){
        g.box(i,.814,v-.108*side,.182,.11,.062,'*#ffd896');
        g.box(i,.028,.165*side,.128,.077,.095,'*#efab2e');
      }
    }
    for(let i=-60;i<=60;i+=12){
      g.box(i,.406,v-.336*side,5.54,.047,.041,detail);
      bulb(i,.396,v-side*.41,2.8,...tint,.46);
    }
    if(z===0){
      // Harp cables anchor to two tapered pylons. Their legs meet well
      // above traffic, leaving the skyline framed at the end of each span.
      for(let k of [-1,1]){
        let x=36*k;
        g.box(x,1.397,v,3.544,3.92,1.28,pearl);
        g.box(x,.711,v,3.881,.38,1.406,dark);
        g.box(x,2.284,v,3.619,.115,1.31,detail);
        const foot=[x,2.92,v],tip=[x-1.41*k,31.21,.41*side];
        g.rod(foot,tip,1.51,.709,pearl,8);
        for(let edge of [-1,1]){
          g.rod([x+edge*1.24,2.94,v-.736*side],[tip[0]+edge*.621,30.89,.059*side],
            .117,.073,detail,6);
        }
        for(let j=0;j<9;j++){
          const f=.954-j*.071,attach=foot.map((val,i)=>mix(val,tip[i],f));
          for(let k2 of [-1,1]){
            const base=x+k2*(33.72-j*3.313);
            g.rod([base,.69,v],attach,.074,.064,cable,5);
            g.rod([base,.55,v],[mix(base,attach[0],.087),mix(.69,attach[1],.087),mix(v,attach[2],.087)],
              .126,.118,steel,6);
          }
        }
        if(side>0){
          g.box(tip[0],31.41,0,1.14,.751,1.68,dark);
          g.ball(tip[0],31.928,0,.16,.204,.16,'!#ff3b2f');
          bulb(tip[0],32,0,4.1,1,.083,.046,.9);
          g.box(x-.851,19.02,0,1.09,.754,8.83,pearl);
          g.box(x-.851,18.698,0,1.11,.101,8.76,detail);
        }
      }
    }else if(z<0){
      // An older suspension span with stepped pylon caps.
      for(let k of [-1,1]){
        const x=39*k;
        g.box(x,11.61,v,2.39,24.52,1.43,'#b25142');
        g.box(x,12.16,v-side*.714,1.28,22.74,.089,'#ec9b6c');
        g.box(x,12.16,v-side*.784,.196,22.74,.069,detail);
        g.box(x,24.06,v,2.64,.47,1.74,pearl);
        g.box(x,24.54,v,1.82,.55,1.36,'#a74937');
        g.box(x,25.18,v,1.18,.72,1.06,steel);
        g.ball(x,25.718,v,.164,.136,.164,'!#ff482c');
        bulb(x,25.716,v,4.1,1,.25,.101,.98);
        wire(x,23.708,73*k,.739,v,.177,pearl);
        wire(x,22.476,67*k,.691,v,.108,dark);
        if(side>0)for(let h of [16.34,21.35]){
          g.box(x,h,0,1.471,1.17,18.19,'#a94a39');
          g.box(x,h-.5,0,1.538,.171,18.216,detail);
        }
      }
      let y=x=>7.54+16.176*(x/39)**2;
      for(let j=-39;j<39;j+=3){
        wire(j,y(j),j+3,y(j+3),v,.184,'#ba5946');
        if(j===-39)continue;
        wire(j,.521,j,y(j),v,.046,cable);
        g.ball(j,y(j)+.167,v,.118,.131,.118,detail,6,3);
        bulb(j,y(j)+.203,v,1.69,...tint,.68);
      }
    }else{
      // Twin ribs over the southern approach to the airfield.
      const arch=x=>1.256+17.087*(1-(x/68)**2);
      for(let j=-68;j<68;j+=4){
        const a=arch(j),b=arch(j+4);
        wire(j,a,j+4,b,v,.634,pearl);
        wire(j,a-.733,j+4,b-.733,v,.131,detail);
        if(j>-68)wire(j,.599,j,a-.42,v,.073,dark);
        if(j%8===0&&abs(j)<46&&side>0)g.box(j,a+.018,0,.423,.589,18.813,steel);
        if(j%8===0)bulb(j,a-.81,v,2,...tint,.91);
      }
    }
    for(let x of [-60,-20,20,60]){
      // Lamps curve in, following the edge of the road.
      if(z===0&&abs(x)===20)continue;
      g.rod([x,.371,v],[x,5.694,v],.132,.073,dark,6);
      g.rod([x,5.66,v],[x,6.181,v-1.764*side],.081,.052,steel,6);
      g.box(x,6.173,v-1.971*side,.49,.162,1.33,dark);
      g.box(x,6.096,v-2.074*side,.414,.064,1.089,'*#fff1d9');
      bulb(x,6.022,v-2.074*side,4.649,1,.78,.59,.94);
      (g.pools??=[]).push([x,v-3.13*side,15,157,129,93]);
    }
  }
  for(let k of [-1,1]){
    const x=k*48.47,yaw=k*PI/2;
    for(let side of [-1,1])g.rod([x,0,9.179*side],[x,7.226,9.179*side],.116,.111,steel,8);
    for(let y of [5.74,7.13])g.box(x,y,0,.179,.162,18.48,steel);
    for(let i=-9;i<9;i++)g.rod([x,i%2?5.74:7.13,i],[x,i%2?7.13:5.74,i+1],.046,.041,steel,4);
    const ink='#11604f';
    for(let side of [-1,1]){
      let offset=-k*(4.076-side*2.048);
      const msg=k===1?side===1?'Pilot Way':z>0?'Airfield':'Port Azure':
        side===1?z<0?'Skyline':'Lagoon Park':'Coral Beach';
      g.box(x+.142*k,6.41,offset,.116,1.917,3.99,'#d7e0cf');
      g.box(x+.217*k,6.41,offset,.043,1.783,3.861,ink);
      g.label(msg,x+.251*k,6.75,offset,3.786,.872,yaw,'#ffffef',ink,'road');
      // Lane arrows are geometry so they read even at a low texture level.
      {
        const u=offset;
        g.box(x+.254*k,5.985,u,.025,.366,.103,'!#fffde1');
        g.tri([x+.27*k,5.91,u-.213],[x+.27*k,5.91,u+.213],[x+.27*k,5.665,u],'!#fffde1');
      }
    }
  }
  if(z===0){
    // Extend the deck over both abutments. Fine divisions keep road paint
    // and tyres in contact along the curved section, including at the crest.
    for(let x=-spanHalf;x<spanHalf;x+=2){
      g.plane(x+1,0,2,19.65,-.034,'@#484c55');
      g.plane(x+1,0,2,19.63,-.55,'#777f84');
      for(const side of [-1,1]){
        g.box(x+1,-.289,side*9.78,2,.516,.093,steel);
        g.box(x+1,-.599,side*5.268,2,.212,.626,dark);
        g.box(x+1,-.71,side*5.268,2,.062,.792,steel);
      }
      if(x%6===0)g.box(x,-.596,0,.263,.173,18.33,steel);
    }
    for(let i=0;i<g.n;i+=9)g.raw[i+1]+=deckLift(g.raw[i]);
    for(const p of g.bulbs)p[1]+=deckLift(p[0]);
    // A visibly marked central fairway and collision-safe pier fenders.
    for(const k of [-1,1]){
      const h=deckLift(k*36);
      g.box(k*36,(h-2)/2,0,4.62,h+1.81,18.966,'&#b5aea0');
      g.box(k*36,h-.76,0,5.39,.69,19.98,'#566677');
      for(const side of [-1,1]){
        const x=k*36,v=side*9.62;
        g.rod([x,-1.87,v],[x,1.132,v],2.31,2.31,'#293c46',14);
        g.rod([x,.796,v],[x,.926,v],2.366,2.366,'#e3b64b',14);
        const u=k*16.65,y=deckLift(u)-1.22;
        g.box(u,y,v,.94,1.32,.331,dark);
        for(let i=0;i<3;i++)g.box(u,y-.39+.36*i,v+.187*side,.91,.16,.055,'#fdc248');
        const tint=k*side===1?'!#46ffaf':'!#ff413c';
        g.ball(u,y+.742,v+.251*side,.182,.196,.171,tint);
        bulb(u,y+.742,v+.38*side,3.65,...(k*side===1?[.22,1,.633]:[1,.118,.056]),.98);
        for(let j=0;j<4;j++){
          const a=side*(11.5+j*2.18),r=16.9+.172*j*j;
          g.rod([r*k,-1.6,a],[r*k,1.017,a],.527,.449,'#594438',9);
          g.rod([r*k,.862,a],[r*k,1.064,a],.458,.458,'#ffd899',9);
          for(const height of [.17,.71])g.rod([r*k-.27*k,height,a],
            [k*(16.9+.172*(j+1)**2)-.27*k,height,a+2.18*side],.18,.18,'#634c3a',6);
        }
      }
    }
    for(let k of [-1,1]){
      const x=k*60,h=deckLift(x);
      g.box(x,h*.5-1,0,3.7,h+1.7,18.91,'&#a09e96');
      g.box(k*70,-.962,0,17.7,1.846,19,'&#9b9991');
    }
  }
}


// Local coordinates put the nose at -Z. The parked aircraft and the low
// coastal flypast share the airframe, with gear stowed on the second model.
function airTaxi(g,flying=false){
  g.smoothFinish=true;
  const paint=flying?'%#feb342':'%#e33d27',ivory='%#f2ecdc',trim='#12364b';
  const metal=',#9ca6ac',glass='+#16435c';
  // z, centreline height, semi-width and radius
  const rings=[[-4.32,1.431,.412,.41],[-4.101,1.431,.642,.559],[-3.322,1.427,.724,.665],
    [-2.19,1.439,.778,.723],[-1.15,1.466,.876,.764],[.297,1.497,.857,.784],
    [1.369,1.498,.754,.686],[2.138,1.51,.651,.557],[4.245,1.474,.385,.349],
    [5.131,1.458,.247,.267],[5.463,1.432,.084,.133]];
  const profile=(i,t,add=0)=>{
    const [z,y,w,h]=rings[i];
    return [(w+add)*cos(t),y+(h+add)*sin(t),z];
  };
  for(let i=1;i<rings.length;i++){
    for(let j=0;j<24;j++){
      let u=TAU*j/24,v=TAU*(j+1)/24;
      let color=i<3?paint:j===0||j===11?paint:j===12||j===23||j>=15&&j<=20?trim:ivory;
      g.quad(profile(i-1,u),profile(i-1,v),profile(i,v),profile(i,u),color);
    }
    if(i>2&&i%2===0)for(let side of [-1,1]){
      let [z,y,w]=rings[i];
      for(let j of [-1,1])g.ball(side*(w+.007),y+.081*j,z,.011,.009,.009,metal,4,3);
    }
  }
  g.rod([0,1.431,-4.344],[0,1.431,-4.288],.403,.444,trim,20);
  g.rod([0,1.431,-4.803],[0,1.431,-4.331],.064,.341,metal,18);
  function blades(){
    for(let j=0;j<3;j++){
      const a=j*TAU/3+.102,p=(t,u)=>[t*sin(a)+u*cos(a),1.431+t*cos(a)-u*sin(a),-4.477+.09*u];
      for(let [s,e,r,t,c] of [[.17,.86,.055,.136,trim],[.86,1.14,.136,.094,trim],[1.14,1.24,.094,.049,'#f9be5c']])
        g.quad(p(s,-r),p(e,-t),p(e,t),p(s,r),c);
    }
  }
  if(flying)g.animate(10,[0,1.431,-4.477],blades);
  else blades();
  // Glazed canopy and arched window frames.
  const glassRings=[[-2.39,2.012,.441,.136],[-1.363,1.971,.771,.861],
    [-.133,1.948,.791,.948],[.899,1.941,.748,.794],[1.89,1.87,.499,.239]];
  function pane(i,t){
    let [z,y,w,h]=glassRings[i];
    return [w*cos(t),y+h*sin(t),z];
  }
  for(let i=0;i<5;i++)for(let j=0;j<12;j++){
    const a=j*PI/12,b=(j+1)*PI/12;
    g.rod(pane(i,a),pane(i,b),.036,.036,ivory,5);
    if(i){
      g.quad(pane(i-1,a),pane(i-1,b),pane(i,b),pane(i,a),j>=4&&j<8&&i>1&&i<4?ivory:glass);
      if(j===0||j===6||j===11)g.rod(pane(i-1,a),pane(i,a),.036,.036,trim,5);
    }
  }
  g.rod([0,2.52,.65],[0,3.196,1.115],.061,.017,metal,6);
  for(let s of [-1,1]){
    function wing(x,z,y,length,span,sweep,lift,thickness,color){
      const point=(t,b,top)=>[s*(x+span*t),y+lift*t+thickness*(top?1:-1)*(1-.59*t),
        z+sweep*t+length*(1-.462*t)*b];
      for(let [a,b,c] of [[0,.866,color],[.866,.882,trim],[.882,1,paint]]){
        for(let top of [0,1])g.quad(point(a,0,top),point(a,1,top),point(b,1,top),point(b,0,top),c);
        for(let edge of [0,1])g.quad(point(a,edge,0),point(a,edge,1),point(b,edge,1),point(b,edge,0),c);
        g.quad(point(b,0,1),point(b,1,1),point(b,1,0),point(b,0,0),c);
      }
      if(span>3){
        for(let h of [.167,.74]){
          const A=point(.16,h,1),B=point(.865,h,1);
          g.rod(A,B,.013,.012,trim,4);
        }
        let tip=point(1,.214,1);
        g.ball(...tip,.089,.074,.142,s>0?'!#56ffaa':'!#ff3831',8,4);
        (g.bulbs??=[]).push([...tip,2.81,...(s>0?[.064,1,.516]:[1,.086,.073]),.847]);
      }
    }
    wing(.48,-1.153,1.069,2.398,6.584,1.11,.656,.127,ivory);
    wing(.077,3.588,1.63,1.598,2.49,1.074,.091,.076,paint);
    g.quad([s*.096,1.518,3.72],[s*.051,3.408,4.884],[s*.051,3.399,5.634],[s*.116,1.451,5.43],paint);
    g.quad([s*.079,2.622,4.38],[s*.064,2.919,4.55],[s*.089,3.049,5.581],[s*.083,2.814,5.58],ivory);
    g.rod([s*.106,1.612,5.082],[s*.056,3.247,5.381],.024,.021,trim,5);
    g.label('BAY 283',s*.768,1.604,.978,.92,.193,s*PI/2,'#fff2cf','#de482d');
  }
  g.box(0,3.419,5.264,.114,.063,.789,metal);
  g.ball(0,3.473,5.259,.079,.072,.161,'!#ff4b34',6,4);
  if(!flying){
    for(let [x,z,r] of [[-1.242,.133,.326],[1.242,.133,.326],[0,-3.092,.231]]){
      g.rod([x,r,z],[x*.381,1.185,z+.168],.082,.134,ivory,7);
      g.rod([x-.116,r,z],[x+.116,r,z],r,r,'#1a2028',16);
      g.rod([x-.124,r,z],[x+.124,r,z],r*.58,r*.58,metal,12);
      g.rod([x-.132,r,z],[x+.132,r,z],r*.311,r*.311,trim,10);
      g.box(x,.074,z+.254,.372,.126,.184,'#e79e32');
    }
  }
}

function coastalFlight(g,t){
  // A continuous loop above open water and the airport. The northern
  // approach climbs above the taller buildings before turning inland.
  const route=[[-624,41,214],[-557,47,50],[-462,63,-112],[-191,132,-297],
    [49,92,-322],[117,45,-172],[95,38,42],[121,51,209],[32,73,349],
    [-202,84,315],[-368,67,211],[-552,48,259]];
  const point=phase=>{
    let i=floor(phase),u=phase-i;
    const at=j=>route[(i+j+route.length)%route.length];
    return at(0).map((b,k)=>{
      const a=at(-1)[k],c=at(1)[k],d=at(2)[k];
      return b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)));
    });
  };
  const s=(t*.168+5.431)%route.length,[x,y,z]=point(s);
  const dir=(f,h)=>sub(point(f+h),point(f-h));
  const heading=v=>atan2(v[0],-v[2]);
  const v=dir(s,.01),m=baseObject(g,x,z,-heading(v),y,9,456);
  const bank=nearAngle(heading(dir(s-.119,.025)),heading(dir(s+.119,.025)));
  m.motion=[0,0,atan2(v[1],hypot(v[0],v[2])),-clamp(bank*1.201,-.65,.65)];
  return m;
}


// Grip mesh, load-bearing frame and recessed reflectors. The slope and
// takeoff lip have the same coordinates used by the contact solver.
function launchRamp(g,x,z){
  const rail=',#596170',yellow=':#ffbd45',red='#cb482c';
  g.pose(x,0,z);
  const y=k=>.15+.198*(5-k),point=(x,z,lift=0)=>[x,y(z)+lift,z];
  const strip=(x1,x2,z1,z2,h,c)=>g.quad(point(x1,z1,h),point(x2,z1,h),point(x2,z2,h),point(x1,z2,h),c);
  strip(-3.4,3.4,5,-5,.004,'@#373941');
  g.box(0,1.112,-4.986,6.8,1.951,.077,'#252f3e');
  for(let j=0;j<=10;j++){
    const x=-3.192+j*.639;
    g.box(x,1.123,-5.039,.112,1.89,.11,rail);
    for(let k of [0,1])g.box(x,1.751-.534*k,-5.117,.453,.112,.079,
      (j+k)%2?'*#ffab38':'*#f6f5ec');
  }
  for(let side of [-1,1]){
    strip(side*2.913,side*3.401,5,-5,.012,red);
    strip(side*2.83,side*2.953,5,-5,.015,'*#ffdd8b');
    const support=(k,h)=>[side*3.33,h,k];
    g.rod(support(-5,.276),support(4.181,.221),.112,.045,rail,5);
    g.rod(point(side*3.312,4.69,-.058),point(side*3.312,-5,-.058),.048,.118,rail,5);
    for(let i=0;i<5;i++){
      const a=-4.941+i*1.81,b=a+1.81;
      g.rod(support(a,.26),point(side*3.33,a,-.115),.105,.095,rail,5);
      g.rod(point(side*3.33,a,-.118),support(b,.243),.078,.065,red,5);
      g.box(side*3.326,.201,a,.289,.094,.271,rail);
      strip(side*2.985,side*3.37,a+.291,a+1.151,.017,'*#ffb64c');
    }
    for(let i=0;i<3;i++){
      const a=2.33-i*2.735;
      for(let [offset,w,c] of [[0,.58,yellow],[.824,.173,'*#ffe5b4']]){
        const edge=side*2.541;
        g.quad(point(0,a-1.3+offset,.017),point(edge,a+offset,.017),
          point(edge,a+w+offset,.017),point(0,a-1.3+w+offset,.017),c);
      }
    }
    for(let j=0;j<4;j++){
      const n=6.491+j*2.61;
      g.plane(side*2.897,n,.112,1.153,.172,':#ffd280');
    }
  }
  for(let i=-4.956;i<4.94;i+=.183)strip(-2.82,2.82,i,i+.037,.008,',#54515a');
  g.pose();
}

function apronPaint(g,helipad){
  const ink=':#f7f1da';
  for(let i=-3;i<=3;i++){
    for(let side of [-1,1]){
      const x=18+10.44*side,z=i*10.23;
      g.rod([x,.171,z],[x,.281,z],.129,.065,'#59667c',6);
      g.ball(x,.313,z,.094,.066,.094,'*#64b6ff',6,3);
      (g.bulbs??=[]).push([x,.353,z,2.22,.221,.532,1,.92]);
      (g.pools??=[]).push([x,z,4.5,16,49,100]);
    }
  }
  // Two separate aprons. Leave northbound numbers and piano keys to 36.
  const gold=':#eca929';
  for(const s of [-1,1]){
    for(let n=-1;n<=1;n++){
      const z=n*23;
      g.plane(18+s*9.03,z,.119,16,.179,gold);
      for(let d of [-1,1])g.plane(18+s*6.829,z+d*8,4.516,.121,.181,gold);
    }
    const len=helipad?22:26;
    g.plane(18,s*(36-len*.5),.159,len,.173,gold);
    for(let k=-4;k<=4;k++)g.plane(18+k*1.274,s*32,.921,.385,.174,ink);
  }
  if(helipad){
    const ring=(i,r)=>[18+sin(TAU*i/60)*r,.174,cos(TAU*i/60)*r];
    for(let i=0;i<60;i++){
      for(let [r,w,c] of [[6.86,.382,ink],[7.665,.146,gold]])
        g.quad(ring(i,r),ring(i+1,r),ring(i+1,r+w),ring(i,r+w),c);
      if(i%5===0){
        const [x,,z]=ring(i,7.922);
        g.rod([x,.167,z],[x,.194,z],.127,.107,'*#65f3ac',7);
      }
    }
    for(let s of [-1,1])g.plane(18+s*2.102,0,1.071,7.094,.176,ink);
    g.plane(18,0,3.348,1.06,.176,ink);
  }else{
    g.plane(18,0,.159,20,.173,gold);
    for(let z of [-4.23,-2.13,4.97])g.plane(18,z,3.465,.19,.174,gold);
    for(let s of [-1,1])g.plane(18+s*5,2.4,3.06,.184,.174,ink);
  }
  // Narrow lines lead to the general aviation stands.
  for(let s of [-1,1]){
    const p=(i,r)=>[8-sin(i*PI/22)*r,.171,s*(28-cos(i*PI/22)*r)];
    for(let i=0;i<11;i++)g.quad(p(i,4.131),p(i,4.241),p(i+1,4.241),p(i+1,4.131),':#f3b632');
    g.plane(.67,s*23.81,14.66,.113,.172,':#f3b632');
  }
}

function driftPad(g){
  const rand=rng(231);
  // Partial circles of rubbed-in rubber rather than identical full rings.
  for(let j=0;j<17;j++){
    const x=15+rand()*5,z=-8+rand()*15,R=6+rand()*7,a=rand()*TAU,h=.161+j*.00054;
    const ring=(i,f)=>{
      const t=a+i*.082;
      return [x+sin(t)*(R+f+i*.012),h,z+cos(t)*(R+f)];
    };
    for(let k=0,n=19+rand()*55;k<n;k++){
      if(rand()<.14)continue;
      for(let f of [-.84,.84]){
        const color=rand()>.45?'@#605e69':'@#545260';
        g.quad(ring(k,f),ring(k+1,f),ring(k+1,f+.174),ring(k,f+.174),color);
      }
    }
  }
  // Painted slalom course on the free side of the lot.
  for(let [x,z] of [[17,-24],[22,0],[14,24]]){
    for(let i=0;i<20;i++){
      let p=(k,r)=>[x+r*cos(k*PI/10),.179,z+r*sin(k*PI/10)];
      g.quad(p(i,2.041),p(i,2.241),p(i+1,2.241),p(i+1,2.041),i%2?'#cd5433':':#f3e2be');
    }
    g.box(x,.204,z,.478,.084,.478,'#303443');
    g.rod([x,.238,z],[x,.871,z],.198,.053,'#ef532c',9);
    g.rod([x,.579,z],[x,.689,z],.133,.104,'*#ffecd1',9);
  }
}


// Industrial buildings use the footprints, orientation and collision IDs of
// the original lots. Large sliding doors replace the retail storefronts.
function depot(g,style,w,d,h,seed,name){
  const air=style==='hangar',r=rng(seed*1984+1);
  const accent=air?seed%2?'#c94a29':'#265679':['#216878','#bb492f','#395b7b'][seed%3];
  const wall=seed%2?'#c6c9bc':'#d6d2c4',edge='#303f49',trim=',#8b999a',glass='+#244459';
  const arch=air?3.278:1.218,cap=h+arch;
  g.front={w,d,h:cap,name,style,tint:air?[.23,.57,.93]:[1,.53,.19]};
  const face=d*.5;
  g.box(0,h*.5,0,w-.268,h,d-.43,wall);
  g.box(0,.567,0,w,1.131,d,'&#726f6e');
  g.box(0,h-.341,0,w+.134,.663,d+.143,accent);
  g.box(0,h-1.417,0,w-.079,1.306,d-.128,glass);
  for(let s of [-1,1]){
    let x=s*(w/2-.084);
    for(let j=0;j<=24;j++){
      const z=(j/24-.5)*(d-.38);
      g.box(x,h*.5,z,.149,h-.642,.108,j%4===0?edge:trim);
    }
    for(let j=0;j<9;j++){
      const z=(j/8-.5)*(d-3.224);
      g.box(x+s*.063,2.674,z,.171,3.784,.198,trim);
      if(j%3===1){
        g.box(x+s*.223,3.812,z,.57,.15,1.062,edge);
        g.box(x+s*.377,3.724,z,.253,.051,.828,'*#ffda98');
      }
    }
    g.box(x,h-1.993,0,.283,.115,d-.16,edge);
    for(let i=-5;i<=5;i++)g.box(i*(w-1)/10,h-1.397,s*(face-.016),.112,1.361,.18,trim);
  }
  // Barrel roof and ribs.
  function roof(k,v){
    const t=(k/16-.5)*PI;
    return [(w/2+.318)*sin(t),h+arch*cos(t),v];
  }
  for(let k=0;k<16;k++){
    const half=face+.43;
    g.quad(roof(k,-half),roof(k,half),roof(k+1,half),roof(k+1,-half),trim);
    for(let s of [-1,1]){
      g.tri(roof(k,face*s),roof(k+1,face*s),[0,h-.021,face*s],wall);
      g.rod(roof(k,half*s),roof(k+1,half*s),.127,.127,accent,5);
    }
    for(let i=-3;i<=3;i++){
      const v=(i/3)*(face-.811);
      g.rod(roof(k,v),roof(k+1,v),.042,.044,edge,4);
    }
  }
  if(air){
    const W=w-2.197,H=h-1.318;
    g.box(0,H*.5,face-.033,W,H,.332,edge);
    for(let j=0;j<8;j++){
      const u=(j-3.5)*W/8;
      g.box(u,H*.5,face+.137,W/8-.051,H-.086,.122,'#a9b7b9');
      g.box(u,1.455,face+.209,W/8-.062,1.066,.045,accent);
      g.box(u,4.925,face+.209,W/8-.218,1.562,.047,glass);
      for(let k=-1;k<=1;k++)g.box(u+k*.851,4.925,face+.243,.063,1.582,.039,trim);
      g.box(u,4.964,face+.251,W/8-.211,.047,.044,trim);
      g.box(u,H+.264,face+.372,2.177,.159,.207,'*#bcdfff');
      g.box(u-.112,.14,face+.232,W/8-.074,.279,.109,edge);
    }
    g.box(0,H+.517,face+.338,W+.157,.287,.583,accent);
    g.box(0,h+.817,face+.089,11.533,2.046,.144,accent);
    g.label(name,0,h+.817,face+.177,10.524,1.711,0,'#fff5dc',accent,'road');
    if(name==='TOWER')controlTower(g,cap);
    return;
  }
  const bays=4,spacing=(w-2.38)/bays;
  for(let i=0;i<bays;i++){
    const x=(i-(bays-1)/2)*spacing,H=min(h-1.375,4.261);
    g.box(x,H*.5,face,spacing-.476,H,.473,edge);
    g.box(x,H*.5,face+.228,spacing-.95,H-.237,.065,r()<.58?'#868e8e':'#5c6a72');
    for(let j=.362;j<H-.226;j+=.311)g.box(x,j,face+.288,spacing-.941,.031,.023,edge);
    g.box(x,H-.867,face+.314,spacing-1.651,.398,.114,glass);
    for(let k of [-1,1]){
      g.box(x+k*1.193,H-.867,face+.373,.087,.395,.094,edge);
      g.rod([x+k*(spacing*.5-.394),.053,face+.567],[x+k*(spacing*.5-.394),.932,face+.567],.112,.105,'#f5b436',6);
      g.box(x+k*(spacing*.5-.394),.687,face+.567,.226,.182,.229,edge);
    }
    g.box(x,H+.074,face+.221,1.651,.164,.317,'*#ffdeaa');
    g.box(x,H+.567,face+.333,spacing-.148,.164,1.234,accent);
  }
  g.box(0,h-.138,face+.193,w*.546,1.736,.319,accent);
  g.label(name,0,h-.133,face+.368,w*.52,1.385,0,'#fff2d9',accent,'road');
  if(seed%2===0)for(let side of [-1,1]){
    const x=side*w*.311;
    g.rod([x,h,-3],[x,h+3,-3],.674,.523,trim,10);
    g.rod([x,h+2.665,-3],[x,h+3.061,-3],.774,.741,edge,10);
    g.ball(x,h+3.129,-3,.787,.214,.777,trim,10,3);
  }
}
function controlTower(g,y){
  const ink='#264456',concrete='&#d5cdc0',light='*#87d9ff';
  const h=y+12.08;
  g.rod([0,y-3,0],[0,h,0],3.164,2.626,concrete,12);
  g.rod([0,h-2.02,0],[0,h-.94,0],2.82,2.74,ink,12);
  g.rod([0,h-.79,0],[0,h+.39,0],2.61,4.89,ink,12);
  g.rod([0,h+.32,0],[0,h+.73,0],4.958,4.926,concrete,12);
  g.rod([0,h+.73,0],[0,h+3.79,0],3.98,5.51,'+#235666',12);
  g.rod([0,h+3.74,0],[0,h+4.12,0],5.758,5.694,ink,12);
  g.rod([0,h+4.12,0],[0,h+4.35,0],5.704,5.69,light,12);
  for(let j=0;j<12;j++){
    let a=j*PI/6;
    g.rod([4*cos(a),h+.674,4*sin(a)],[5.551*cos(a),h+3.78,5.551*sin(a)],.139,.121,concrete,6);
    g.box(2.826*cos(a),h-6.933,2.826*sin(a),.162,9.727,.153,ink);
  }
  g.ball(0,h+4.413,0,5.586,.654,5.586,concrete,12,4);
  g.ball(.821,h+5.493,-2.497,1.137,1.128,1.127,'#e4dfd4',12,7);
  g.rod([0,h+4,0],[0,h+10,0],.184,.056,ink,6);
  g.ball(0,h+10.169,0,.137,.168,.134,'!#ff3126',6,4);
  g.bulbs=[[0,h+10.29,0,4.1,1,.064,.041,.956]];
  // Rotating radar arm.
  g.animate(11,[0,h+8.516,0],()=>{
    g.box(0,h+8.516,0,4.257,.826,.176,'#eddfd1');
    for(let side of [-1,1])g.box(1.843*side,h+8.516,0,.544,.84,.203,'#d64931');
  });
}


// Working waterfront on the paved strip behind the west road. Individual
// column contacts leave space between the crane legs for a car to pass.
function dockCrane(g,variant){
  const paint=variant?'#ce5c34':'#198698',cool='#314454',bright='#f5b048',steel=',#828c90',wire='#444655';
  function bar(x,y,z,u,v,w,r,c=paint){g.rod([x,y,z],[u,v,w],r,r,c,5)}
  for(let s of [-1,1]){
    const z=s*5.243;
    for(let k of [-1,1]){
      const x=k*4.867;
      g.box(x,.926,z,1.911,1.853,2.719,cool);
      g.box(x,1.814,z,2.034,.388,2.781,bright);
      g.box(x,1.381,z,1.955,.33,2.76,bright);
      g.box(x,2.49,z,1.492,1.174,1.543,paint);
      bar(x,2.973,z,x*.741,17.74,z*.63,.675);
      bar(x,5.936,z,x*.62,13.423,-z*.72,.282);
      g.box(x*.72,17.334,0,1.284,1.307,7.31,paint);
      bar(x*.691,17.564,z*.63,1.011,27.87,z*.591,.373);
      for(let j=0;j<2;j++){
        bar(1,27.981,z*.591,k*(k===1?23.671-j*8.119:10.338-j*4),18.483,z*.646,.084,wire);
      }
      for(let j of [-1,1])g.rod([x-.999,.59,z+j*.854],[x+.999,.59,z+j*.854],.547,.547,wire,10);
    }
    g.box(1.01,27.898,z*.591,.974,.766,.814,bright);
    g.ball(1.01,28.344,z*.591,.171,.136,.164,'!#ff462a',6,4);
    (g.bulbs??=[]).push([1.01,28.41,z*.591,3.63,1,.12,.065,.88]);
    g.box(7,17.268,z*.627,38.57,.539,.418,paint);
    g.box(7,18.398,z*.627,38.57,.338,.408,paint);
    g.box(7,18.579,z*.627,38.57,.093,.413,'*#ffcf77');
    for(let j=0;j<24;j++){
      bar(-12.216+j*1.599,j%2?17.381:18.348,z*.627,-12.216+(j+1)*1.599,j%2?18.348:17.381,z*.627,.116);
    }
    for(let x of [-11.82,-6,-1,5,11,17,23,26]){
      g.box(x,17.289,0,.291,.39,6.831,cool);
      g.box(x,16.975,z*.611,.489,.274,.435,'*#ffe0b0');
      g.bulbs.push([x,16.819,z*.613,2.367,1,.77,.41,.6]);
    }
    // Service ladder, rails and enclosed operator cab.
    bar(-5.163,1.671,z,-4.412,17.421,z*.655+.331,.061,steel);
    bar(-5.163,1.671,z-.64,-4.412,17.421,z*.655-.309,.061,steel);
    for(let j=0;j<38;j++){
      let x=-5.163+j*.0198,y=2+j*.402,v=mix(z,z*.655+.331,j/38);
      g.box(x,y,v-.32,.079,.055,.669,steel);
    }
  }
  g.box(1.01,27.823,0,.551,.633,6.319,paint);
  g.box(-7.91,19.698,0,7.63,2.62,5.929,'#f4eee0');
  g.box(-7.91,18.879,0,7.724,.297,6.007,paint);
  g.label('AZURE',-7.89,20.077,3,6.937,1.388,0,'#233b4a','#f4eee0','road');
  g.label('AZURE',-7.89,20.077,-3,6.937,1.388,PI,'#233b4a','#f4eee0','road');
  g.box(7.785,16.104,0,2.899,1.919,2.377,bright);
  g.box(8.187,15.682,0,2.256,1.731,2.417,'+#163952');
  g.box(8.19,14.777,0,2.337,.181,2.526,bright);
  const hook=variant?17.52:13.28;
  g.box(hook,16.982,0,4.464,.32,6.577,cool);
  for(let s of [-1,1])for(let k of [-1,1]){
    bar(hook+s*1.78,17,k*2.741,hook+s*1.31,10.089,k*2.427,.051,wire);
  }
  g.box(hook,10.1,0,3.327,.435,5.386,bright);
  for(let j=-2;j<=2;j++)g.box(hook+.639*j,10.1,0,.247,.459,5.401,cool);
}
function cargo(g,index){
  const paint=['#296587','#b54829','#288479','#aaacac','#be7533','#43546a'][index%6];
  const rim='#414e54';
  g.box(0,1.311,0,2.438,2.567,11.926,paint);
  for(let side of [-1,1]){
    for(let j=-19;j<=19;j++)g.box(side*1.219,1.278,j*.294,.079,2.331,.137,paint);
    for(let y of [.086,2.533])g.box(side*1.223,y,0,.101,.177,12.04,rim);
    g.label(['CORAL','AZURE','BAY CO.'][index%3],side*1.267,1.672,.171,6.69,.965,PI/2*side,'#f3e9cd',paint,'road');
    for(let x of [-.927,-.22,.22,.927])g.box(x,1.309,side*5.991,.071,2.539,.066,',#adac9d');
    for(let j of [-1,1]){
      g.box(j*1.165,1.271,5.984*side,.103,2.519,.122,rim);
      g.box(j*.662,.778,6.049*side,.513,.043,.044,',#a9a5a0');
    }
  }
}
function maritimeDistrict(stand,geo,props){
  const cranes=[geo(dockCrane,0),geo(dockCrane,1)],containers=Array.from({length:6},(_,j)=>geo(cargo,j));
  const r=rng(507);
  for(let [x,z,variant] of [[-551,-139,1],[-551,-57,0],[-551,41,1],[-791,-156,0],[-791,-223,1]]){
    const a=x<-600?PI:0;
    stand(cranes[variant],x,z,a,-.031,37,439);
    for(let s of [-1,1])for(let k of [-1,1])props.push({x:x+4.867*s,z:z+5.243*k,w:1.011,d:1.393,h:17.24});
  }
  for(let [x,z] of [[-550,-253],[-550,-230],[-550,-161],[-550,-112],[-550,-33],[-550,63],
    [-792,-252],[-792,-130],[-792,-65],[-792,-32],[-792,46]]){
    for(let j=0;j<3;j++){
      const stacked=floor(1+r()*3),X=x+3.267*(j-1),Z=z+(r()-.5)*2.48;
      for(let i=0;i<stacked;i++)stand(containers[floor(r()*6)],X,Z,0,i*2.63-.031,7.2,234);
      props.push({x:X,z:Z,w:1.27,d:6.019,h:stacked*2.63});
    }
  }
}
