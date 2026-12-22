'use strict';
// One set of dimensions links the lighthouse model, water graph, chart,
// staircase, optics and collision volume. Height is measured above sea level.
const gannet=Object.freeze({
  x:76,y:1.178,z:-320.5,west:60,east:91.5,half:13.84,start:39.37,path:3.45,
  rise:.19,steps:144,turn:36,lamp:31.629,spin:.247,
  title:'Gannet Point',door:69.58
});
const gannetQuay=[
  [gannet.west-1.13,gannet.east+1.51,gannet.z-gannet.half-1.41,gannet.z+gannet.half+1.41],
  [48,gannet.west,gannet.z-gannet.path-.374,gannet.z+gannet.path+.374]
];
function headland(x,z,r=0){
  const q=gannet,d=abs(z-q.z);
  return x>q.start&&x<q.east-r&&d<q.path-r||x>q.west+r&&x<q.east-r&&d<q.half-r;
}
function gannetHeight(x){
  return mix(-.058,gannet.y,clamp((x-gannet.start)/(gannet.west-gannet.start)));
}
const gannetGL=`
const vec3 lensOrigin=vec3(${gannet.x.toFixed(3)},${(gannet.y+gannet.lamp).toFixed(3)},${gannet.z.toFixed(3)});
// Shortest distance from the visible piece of the camera ray to the two
// optical axes. Only scatter in front of the first solid surface is visible.
vec3 beacon(vec3 ray,float reach){
  float strength=max(1.-day,.31*rain);
  vec3 e=eye-lensOrigin;
  if(strength<.003||dot(e,e)>303601.||reach<.39)return vec3(0.);
  float spin=time*${gannet.spin};
  vec2 azimuth=vec2(cos(spin),-sin(spin));
  vec3 horizontal=vec3(azimuth.x,0.,azimuth.y);
  float b=dot(e,horizontal),c=dot(ray,horizontal);
  float nearT=(b*c-dot(ray,e))/max(.0004,1.-c*c);
  float side=sign(b+c*clamp(nearT,0.,reach));
  vec3 axis=normalize(horizontal*side-vec3(0.,.143,0.));
  float h=dot(e,axis),m=dot(ray,axis);
  float t=clamp((h*m-dot(e,ray))/max(.0001,1.-m*m),0.,reach);
  float along=h+t*m;
  if(along<.42||along>288.)return vec3(0.);
  vec3 offset=e+t*ray-along*axis;
  float width=.873+along*.093;
  float k=dot(offset,offset)/(width*width);
  if(k>5.)return vec3(0.);
  float scatter=exp(-k*2.871)+.087*exp(-k*.43);
  float spread=.127+.292/(1.+along*.047);
  float l=exp(-t*(.0023+.00316*rain))*smoothstep(.42,4.2,along)*(1.-smoothstep(107.,288.,along));
  float halo=.33*smoothstep(.982,.999,abs(m));
  float glow=(spread*(1.+.411*rain)+halo)*scatter;
  // The inclined cone reaches the sea. Add its warm pool where the
  // actual surface falls inside the beam, including on steep wave crests.
  if(reach<354.){
    vec3 at=e+ray*reach;
    float s=dot(at,axis);
    vec3 a=at-axis*s;
    float r=.852+s*.091;
    glow+=.43*smoothstep(5.,9.,s)*(1.-smoothstep(118.,296.,s))*exp(-2.31*dot(a,a)/(r*r));
  }
  return vec3(1.,.833,.537)*glow*strength*l*(1.-smoothstep(388.,547.,length(e)));
}
`;

function quayWall(g){
  const q=gannet,west=q.west-q.x,east=q.east-q.x,h=q.half,span=east-west;
  const stone='#a68d79',cream='#f3d8b2',iron=',#2e404a',red='m#9e5240',teal='#185463';
  g.box((east+west)/2,-4.21,0,span,8.32,h*2,'m#79716b');
  g.box((east+west)/2,-.142,0,span+.07,.27,h*2+.07,'&#e3d2b4');
  for(const s of [-1,1]){
    g.box(.5*(west+east),-.336,h*s,span+.12,.461,.241,stone);
    g.box(.5*(west+east),-.051,h*s,span+.23,.19,.371,cream);
    g.box(.5*(west+east),-.193,h*s,span+.168,.039,.334,iron);
    const pos=s<0?west:east;
    g.box(pos,-.325,0,.26,.47,2*h,stone);
    g.box(pos,-.224,0,.37,.184,2*h,cream);
    for(let j=0;j<2;j++)g.box(s*(j?12.199:12.543),.012,0,.13,.021,2*h-.4,red);
    g.box(-10.93,.006,s*1.307,10.08,.021,.141,red);
    g.box(-10.93,.004,s*1.551,10.08,.018,.074,teal);
  }
  g.rod([0,-.083,0],[0,.003,0],7.212,7.209,red,48);
  g.rod([0,.003,0],[0,.012,0],6.706,6.69,'&#f1d9ae',48);
  for(let i=0;i<48;i++){
    const a=TAU*i/48;
    const b=(a,r)=>[sin(a)*r,.018,cos(a)*r];
    g.tri(b(a-.055,4.756),b(a,i%2?5.658:6.499),b(a+.055,4.756),i%2?red:teal);
  }
  const screen=(a,b)=>{
    const n=Math.ceil(hypot(b[0]-a[0],b[1]-a[1])/2.4);
    const p=(t,y)=>[mix(a[0],b[0],t),y,mix(a[1],b[1],t)];
    for(let j=0;j<=n;j++){
      const [x,,z]=p(j/n,0);
      g.box(x,.495,z,.113,1.06,.113,teal);
      g.box(x,1.064,z,.162,.068,.162,iron);
      if(j%3===1)g.box(x,1.118,z,.126,.039,.126,'*#ffc474');
      g.box(x,.162,z,.189,.307,.189,cream);
    }
    for(let y of [.298,.646,1.002])g.rod(p(0,y),p(1,y),.033,.033,y<1?iron:teal,7);
  };
  for(let sign of [-1,1]){
    screen([west+.224,sign*(h-.23)],[east-.224,sign*(h-.23)]);
    screen([west+.224,q.path*sign],[west+.224,sign*(h-.23)]);
  }
  screen([east-.224,-h+.23],[east-.224,h-.23]);
}
function lightWalk(g){
  const q=gannet,k=q.start,w=q.path,x=q.west,metal=',#516263',top='#f8d495';
  const p=(u,v,y=0)=>[u-q.x,gannetHeight(u)-q.y+y,v];
  for(const s of [-1,1]){
    g.quad(p(k,w*s,-.008),p(x,w*s,-.008),p(x,w*s,-6.771),p(k,w*s,-6.771),'m#886954');
    for(let u of [1.44,1.719,3.283])g.quad(p(k,u*s),p(k,(u+.066)*s),p(x,(u+.066)*s),p(x,u*s),u===1.719?'#1d6374':'#a25244');
    const outer=w*s;
    for(let j=0;j<=6;j++){
      const u=48.611+j*1.898,[X,y,z]=p(u,outer);
      g.rod([X,y-.241,z],[X,y+1.143,z],.079,.067,metal,8);
      g.rod([X,y+1.122,z],[X,y+1.193,z],.106,.091,'*#ffcb93',8);
    }
    for(let y of [.391,.674,1.068])g.rod(p(48.611,outer,y),p(x,outer,y),.044,.044,y<1?metal:top,6);
  }
  g.quad(p(k,-w,-.008),p(k,w,-.008),p(x,w,-.008),p(x,-w,-.008),'&#e6c7a2');
  for(let j=0;j<=15;j++){
    const u=k+(x-k)*j/16;
    g.quad(p(u,-w,-.005),p(u,w,-.005),p(u+.017,w,-.005),p(u+.017,-w,-.005),'#957764');
  }
}
function stoneBank(g,seed){
  const colors=['#71675b','#9b8776','#766358','#786d67','#726c66','#655957','#4e5554','#908479'];
  const r=rng(seed);
  for(let i=0;i<17;i++){
    const x=(i%9)*1.196-4.733+(i>8?.513:0)+(r()-.5)*.31,z=i>8?1.01:.374;
    const h=1.08+r()*.87,y=i>8?-.838-r()*.44:-.585-r()*.322;
    const a0=r()*TAU,top=.462+r()*.44,dx=r()*.359,dz=r()*.283;
    let first,last,high;
    for(let j=0;j<=7;j++){
      const a=a0+(j%7)*TAU/7,width=.613+r()*.349;
      const p=j===7?first.p:[x+cos(a)*width,y-h,z+sin(a)*width];
      const b=j===7?first.b:[x+cos(a+.157)*width*top+dx,y+h*(.327+.114*sin(3*a)),z+sin(a+.157)*width*top+dz];
      const foot=[p[0],-6.311,p[2]];
      if(!j){first=last={p,b,foot};high=b;continue}
      g.quad(last.p,p,b,last.b,colors[i%8]);
      g.quad(last.foot,foot,p,last.p,'#434540');
      if(j>1&&j<7)g.tri(high,b,last.b,colors[(i+1)%6]);
      last={p,b,foot};
    }
  }
}
function lighthouseSign(g){
  const navy='#1b3743',gold='#ffdf94',cream='#f6e5cc';
  g.box(0,1.474,0,3.131,1.29,.158,navy);
  for(const side of [-1,1]){
    g.box(1.362*side,1.026,-.17,.142,2.14,.142,navy);
    g.box(0,1.462+.592*side,.081,3.091,.049,.041,gold);
    g.box(1.491*side,1.46,.081,.034,1.182,.043,gold);
  }
  g.label('GANNET POINT',0,1.707,.087,2.873,.511,0,gold,navy);
  g.label('LIGHT STATION   •   1912',0,1.195,.087,2.834,.363,0,cream,navy);
  g.box(0,2.168,.031,3.261,.139,.316,cream);
  for(let s of [-1,1])g.box(s*.834,2.079,.211,.573,.048,.093,'*#ffea9c');
  g.glow=[8,94,61,39];
}

function lightStation(objects,place,geo,props,guests){
  const q=gannet,h=q.half,w=q.west,e=q.east;
  const box=(x,z,width,depth,height)=>props.push({x,z,w:width/2,d:depth/2,h:height});
  const on=(shape,x,z,a=0,radius=5,far=201,y=q.y)=>place(shape,q.x+x,q.z+z,a,y,radius,far);
  const base=on(geo(quayWall),0,0,0,23,455);
  base.sub=true;
  const walk=on(geo(lightWalk),0,0,0,38,328);walk.sub=true;
  const escarpment=[791,156,494,861].map(j=>geo(stoneBank,j));
  const lamp=geo(artDecoLamp),bench=geo(roadsideBench),trees=[geo(palm,9,8.6),geo(palm,16,9.74)];
  for(const s of [-1,1]){
    for(let j=0;j<3;j++)on(escarpment[j+(s>0)],-10.72+j*10.391,h*s,s<0?PI:0,8,276,.469).sub=true;
    on(escarpment[1],-16,s*8.692,-PI/2,7,274,.47).sub=true;
    box((e+w)/2,q.z+s*(h-.237),e-w,.18,2.532);
    box(w+.193,q.z+s*(h+q.path)/2,.187,h-q.path,2.532);
    box((w+48.4)/2,q.z+s*q.path,w-48.4,.159,2.42);
    for(let i of [-1,1]){
      on(lamp,i*13.411,11.627*s,0,5,247);
      box(q.x+i*13.411,q.z+11.627*s,.378,.378,5.41);
    }
    const x=s>0?11.176:-11.233;
    on(bench,x,6.634*s,-s*PI/2,2.946,106);
    box(q.x+x,q.z+6.634*s,.58,2.136,2.333);
    const garden=geo(promenadeGarden,496+s);
    on(garden,x+1.144*s,6.631*s,0,4,161);
    box(q.x+x+1.144*s,q.z+6.631*s,1.71,5.546,1.946);
    on(trees[s>0?1:0],x+1.144*s,5.616*s,s*.822,7,226);
    box(q.x+x+1.144*s,q.z+5.616*s,.455,.455,10.441);
  }
  for(let j=-1;j<=1;j++)on(escarpment[1+j],e-q.x,9.574*j,PI/2,7,274,.474).sub=true;
  box(e-.212,q.z,.185,2*h,2.532);
  const g=geo(lighthouseSign);
  on(g,-13.047,3.397,-PI/2,3,122);box(q.x-13.047,q.z+3.397,.617,3.221,3.53);
  on(g,-39.147,-3.701,-PI/2,3,118,-.06);box(q.x-39.147,q.z-3.701,.56,3.14,2.169);
  // Use a fan of narrow oriented rectangles to approximate the curved
  // plinth. This keeps the corners open around the tower for visitors.
  for(let i=0;i<8;i++){
    const a=PI*i/8;
    props.push(orientBounds({x:q.x,z:q.z,h:q.y+37.198},a,9.195,1.816));
  }
  box(bell.x,bell.z,2.282,2.282,4.11);
  stationGrounds(on,geo,box,guests);
  const shaft=geo(g=>{
    sculpture(g,gannetMeshes.shaft);
    g.label('GANNET POINT',-4.763,3.195,0,2.749,.391,-PI/2,'#ffdf95','#253745');
    g.bulbs=[-1,1].map(s=>[-4.915,2.056,s*1.159,1.776,1,.655,.233,.79]);
    g.glow=[11,101,68,36];
  });
  on(shaft,0,0,0,9,475);
  const stairs=geo(g=>sculpture(g,gannetMeshes.stairs));
  for(let i=0;i<4;i++)on(stairs,0,0,0,6,43,q.y+i*q.rise*q.turn);
  const cap=geo(g=>{
    sculpture(g,gannetMeshes.lantern);
    g.bulbs=Array.from({length:8},(_,i)=>[4.11*cos(PI*i/4),28.579,4.11*sin(PI*i/4),1.38,1,.794,.441,.66]);
  });
  on(cap,0,0,0,11,466);
  const lampGlass=geo(g=>{
    sculpture(g,gannetMeshes.lamp);g.optic=true;
    g.bulbs=[-1,1].map(s=>[1.451*s,q.lamp,0,9.69,1,.76,.313,.941]);
  });
  on(lampGlass,0,0,0,6,479);
  guests.push({x:84.8,z:q.z-4.27,y:q.y,yaw:1.124,pose:'idle',seed:41},
    {x:87.66,z:q.z+1.9,y:q.y,yaw:1.927,pose:'idle',seed:26});
}

// A shuttered keeper's cottage. The portico looks toward the lighthouse.
function serviceHouse(g){
  const wall='m#b5503a',ivory='#fce7c0',marine='#234351',copper=',#bc7352',teal='#176768',pale='#53a495';
  g.glow=[9,101,64,39];
  g.box(0,.227,0,8.779,.449,5.25,'m#b68c68');
  g.box(0,.454,0,8.931,.127,5.349,ivory);
  g.box(0,2.207,0,8.543,3.405,5.027,wall);
  g.box(0,3.849,0,8.746,.169,5.226,ivory);
  const window=(x,n)=>{
    g.box(x,2.111,2.538,1.292,1.838,.149,ivory);
    g.box(x,2.117,2.624,1.111,1.642,.049,'}#395569');
    for(let i=-1;i<=1;i++)g.box(x,2.109+i*.398,2.662,1.129,.036,.059,ivory);
    g.box(x,2.12,2.663,.044,1.665,.061,ivory);
    g.box(x,1.166,2.604,1.553,.116,.352,ivory);
    g.box(x,3.035,2.592,1.47,.154,.269,ivory);
    for(const side of [-1,1]){
      const a=x+.943*side;
      g.box(a,2.11,2.574,.538,1.806,.145,teal);
      for(let j=-6;j<=6;j++)g.box(a,2.11+j*.122,2.649,.409,.042,.059,pale);
      for(let j of [-1,1])g.box(a-.139*side,2.107+j*.658,2.693,.227,.064,.042,copper);
    }
    if(n){
      g.box(x,1.084,2.801,1.338,.293,.423,'w#b36a38');
      for(let j=0;j<14;j++){
        const u=x+(j-6.5)*.081,v=1.239+sin(j*3.753)*.049;
        g.ball(u,v,2.854,.169,.187,.146,';#3e6e3a',6,4);
        if(j%2)g.ball(u,v+.161,2.944,.064,.07,.068,j%3?'g#ee534a':'y#f8bf3c',6,3);
      }
    }
  };
  for(let side of [-1,1]){
    g.pose();window(2.732*side,1);
    g.pose(1.754*side,0,0,PI/2*side);window(0,0);
    g.pose(0,0,0,PI);window(2.504*side,0);
  }
  g.pose();
  for(let i=-1;i<=1;i++){
    g.box(0,.093+.152*(i+1),3.858-.341*i,2.675,.172,.388,'m#c77855');
    g.box(0,.176+.152*(i+1),3.845-.341*i,2.709,.038,.398,ivory);
  }
  g.box(0,.239,3.047,2.771,.489,1.221,'&#d4ad85');
  for(let side of [-1,1]){
    g.box(.781*side,1.742,2.602,.131,2.573,.214,ivory);
    g.box(1.223*side,1.958,3.41,.144,3.055,.149,ivory);
    g.box(1.223*side,.694,3.41,.218,.489,.212,marine);
    g.rod([1.215*side,2.817,3.412],[.655*side,3.359,3.412],.049,.057,teal,6);
    g.box(4.227*side,2.098,2.466,.161,3.487,.159,ivory);
    g.rod([4.253*side,.379,2.592],[4.253*side,3.854,2.592],.051,.051,copper,8);
  }
  g.box(0,1.701,2.529,1.446,2.323,.103,teal);
  g.box(0,2.239,2.593,1.14,.939,.069,'+#23485b');
  g.box(0,1.103,2.598,1.122,.842,.074,marine);
  g.box(0,1.103,2.649,.947,.708,.063,teal);
  for(let j of [-1,0,1])g.box(.365*j,2.219,2.638,.034,.986,.046,ivory);
  g.ball(.572,1.566,2.716,.065,.066,.074,copper,8,5);
  g.box(0,2.984,2.642,1.743,.156,.234,ivory);
  g.box(0,3.357,3.205,3.168,.137,1.808,teal);
  g.box(0,3.414,3.168,3.172,.166,1.862,ivory);
  g.box(0,3.323,4.068,2.585,.449,.106,marine);
  g.label('KEEPER’S HOUSE',0,3.329,4.125,2.47,.392,0,ivory,marine);
  g.box(0,3.24,2.975,.966,.069,.151,'*#ffcd7b');
  for(let sign of [-1,1]){
    g.tri([sign*4.263,3.845,-2.475],[sign*4.263,3.845,2.475],[sign*4.263,5.513,0],wall);
    g.box(sign*4.291,4.421,0,.09,.614,.971,ivory);
    for(let j=-2;j<=2;j++)g.box(sign*4.346,4.421+j*.092,0,.063,.052,.815,marine);
    g.quad([-4.752,3.793,sign*2.997],[4.752,3.793,sign*2.997],[4.752,5.643,0],[-4.752,5.643,0],teal);
    g.box(0,3.759,sign*2.989,9.534,.157,.114,ivory);
    for(let j=-16;j<=16;j++){
      const x=j*.292;
      g.rod([x,5.658,0],[x,3.805,2.994*sign],.032,.032,pale,5);
    }
    for(let s of [-1,1])g.rod([s*4.739,3.773,2.994*sign],[s*4.739,5.618,0],.074,.076,ivory,6);
  }
  g.box(0,5.65,0,9.534,.159,.184,teal);
  g.box(-2.543,5.317,-.765,.832,2.146,.796,wall);
  g.box(-2.543,6.315,-.765,1.051,.236,.992,ivory);
  for(let j of [-1,1])g.rod([-2.543+.205*j,6.426,-.765],[-2.543+.205*j,6.879,-.765],.175,.162,'#a64a34',9);
}
function signalMast(g){
  const gold=',#dfac62',iron=',#5b6668',body='#f9e6be';
  g.rod([0,0,0],[0,9.623,0],.116,.056,body,9);
  g.rod([0,0,0],[0,.742,0],.217,.16,iron,8);
  for(let i=0;i<3;i++){
    const y=7.089-i*1.173;
    g.rod([-.068,y,0],[.108,y,0],.095,.083,gold);
    g.rod([.109,y,0],[.112,y-.99,0],.017,.018,body,5);
  }
  g.rod([0,9.511,0],[.153,.783,0],.013,.013,'#ad8b64',4);
  g.ball(0,9.688,0,.134,.133,.133,gold,8,5);
  for(let i=0;i<22;i++){
    const x=i*.119+.057;
    for(let j=0;j<6;j++){
      const y=9.394-j*.244;
      const col=j===0||j===5?'v#078594':i<6?'v#ec553d':j===2||j===3?'v#ffb948':'v#fff3d2';
      g.quad([x,y,0],[x+.119,y,0],[x+.119,y-.244,0],[x,y-.244,0],col);
    }
  }
  for(let n=0;n<3;n++)for(let i=0;i<13;i++){
    const x=i*.139+.055,y=6.57-1.173*n;
    const a=.494*(1-i/13),b=.494*(1-(i+1)/13);
    const col=['v#dc4132','v#16447d','v#ee9a28'][n];
    g.quad([x,y+a,0],[x+.139,y+b,0],[x+.139,y-b,0],[x,y-a,0],i%5>=2?col:'v#fff3c9');
  }
}
function stationGrounds(on,geo,box,guests){
  const q=gannet,iron='#214358',cream='#ffedcd';
  on(geo(serviceHouse),-5.541,9.672,PI,8,266);
  box(q.x-5.541,q.z+9.672,8.717,5.284,q.y+5.781);
  box(q.x-5.541,q.z+6.267,2.78,2.27,q.y+3.487);
  on(geo(signalMast),6.891,-8.135,0,8,269);
  box(q.x+6.891,q.z-8.135,.361,.361,q.y+9.674);
  const garden=geo(promenadeGarden,246);
  const low=new Geometry();
  for(let j=-9;j<=9;j++){
    const x=j*.273;
    low.box(x,.466,0,.172,.879,.072,cream);
    low.tri([x-.086,.877,.038],[x+.086,.877,.038],[x,1.022,.038],cream);
    if(j%3===0)low.box(x,.481,-.018,.195,.959,.217,cream);
  }
  for(let h of [.222,.652])low.box(0,h,-.061,5.162,.077,.084,iron);
  for(let j=-1;j<=1;j++){
    const x=4.102*j;
    on(garden,x,-10.28,PI/2,4.712,154);
    on(low,x,-11.437,0,3.1,185);
    box(q.x+x,q.z-10.733,4.191,1.613,2.321);
  }
  for(let j of [-1,1]){
    on(garden,4.571+2.795*j,10.34,PI/2,4,157);
    box(q.x+4.571+2.795*j,q.z+10.34,5.214,1.641,2.159);
  }
  on(geo(palm,29,7.194),1.057,10.286,.96,7.19,202);
  box(q.x+1.057,q.z+10.286,.44,.44,8.6);
  const skiff=new Geometry();
  const red='#e76835';
  for(let i=-5;i<=5;i++){
    const height=.427+abs(i)*.4;
    skiff.box(i*.381,.068,0,.167,.121,1.074,iron);
    const z=.432*sqrt(max(0,1-(i/5.6)**2));
    skiff.box(i*.387,.271,0,.399,.225,z*2,'w#db9866');
    for(let side of [-1,1])skiff.box(i*.387,.427+height*.066,z*side,.433,.43,.094,red);
  }
  for(let j of [-1,0,1])skiff.box(j*1.141,.52,0,.291,.106,.721,cream);
  for(let s of [-1,1]){
    skiff.box(2.083*s,.48,0,.084,.368,.374,iron);
    skiff.box(.184,.758,s*.215,3.644,.054,.069,'w#ab7b53',s*.117);
    skiff.box(1.61,.76,s*.042,.682,.056,.177,cream,s*.117);
  }
  on(skiff,-7.511,-8.591,.19,4,111);
  box(q.x-7.511,q.z-8.591,4.408,1.642,q.y+.87);
  guests.push({x:q.x-4.763,z:q.z+4.397,y:q.y,yaw:2.29,seed:45,pose:'idle'});
}
