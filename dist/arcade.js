'use strict';
// Riptide scales the exact same rails, posts and pivots used by the
// simulation onto a physical cabinet, positive Z towards the player.
const pinInk='#151a35',pinMint='*#5effd4',pinCoral='*#ff4877',pinSky='*#439fea';
const pinGold='*#ffc64e',pinSteel=',#a1b5be',pinDark='#251331',pinWhite='*#fff0ca';
function playfield(g){
  const p=(x,z,y=0)=>[(x-268)*.001,.983+((540-z)*ripSlope+y)*.001,(z-540)*.001];
  const bar=(a,b,r,c,y=0,t=r,n=6)=>g.rod(p(...a,y),p(...b,y),r*.001,t*.001,c,n);
  const cap=(x,z,r,h,c,y=0,t=r,n=12)=>g.rod(p(x,z,y),p(x,z,y+h),r*.001,t*.001,c,n);
  const panel=(x,z,w,d,c,h=0)=>g.quad(p(x-w/2,z-d/2,h),p(x+w/2,z-d/2,h),p(x+w/2,z+d/2,h),p(x-w/2,z+d/2,h),c);
  const ring=(x,z,r,w,c,h=0,a=0,b=TAU,n=24)=>{
    const pt=(i,t)=>[x+cos(mix(a,b,i/n))*t,z+sin(mix(a,b,i/n))*t];
    for(let i=0;i<n;i++)g.quad(p(...pt(i,r),h),p(...pt(i+1,r),h),p(...pt(i+1,r+w),h),p(...pt(i,r+w),h),c);
  };
  const star=(x,z,r,c,h=0)=>{
    const point=i=>p(x+r*(i%2?.37:1)*sin(i*PI/5),z-r*(i%2?.37:1)*cos(i*PI/5),h);
    for(let j=0;j<10;j++)g.tri(p(x,z,h),point(j),point(j+1),c);
  };
  return {p,bar,cap,panel,ring,star};
}

function riptideMachine(g){
  sculpture(g,arcadeCabinets.riptide);
  g.label('RIPTIDE',0,1.657,-.515,.592,.129,0,'#ffda65','#1c1740');
  const {p,panel,bar,cap,star,ring}=playfield(g);
  panel(268,540,544,1089,pinInk);
  panel(510,540,41,1079,'#23405e',.11);
  for(let j=0;j<8;j++){
    const z=348+68*j;
    for(let k of [-1,1])bar([513,z],[513+10*k,z+17],1.361,pinSky,1);
  }
  const color=['#253f63','#3d2856','#472856','#59355e'];
  for(let j=0;j<4;j++){
    ring(246,352,126+j*22,17,color[j],.26);
    ring(246,341,184+j*19,1.3,j===2?pinMint:pinCoral,.51);
  }
  // A stripe-printed twilight sun over a miniature skyline and two swells.
  for(let i=-7;i<=7;i++){
    const w=sqrt(106**2-(i*14.1)**2);
    panel(246,578+i*14,w*2,11.3,i<0?'#e78e49':'#ae4157',.68);
  }
  for(let i=-10;i<=10;i++){
    const h=16+abs(sin(i*7.6+.31))*63;
    panel(246+i*16,670-h/2,15.8,h,i%2?pinInk:'#34425d',.83);
    for(let n=0;n<3;n++)if(h>15*n+8)
      panel(246+i*16,665-15*n,8,3,(i+n)%4?'#d78162':pinGold,.94);
  }
  for(let j=0;j<5;j++){
    const X=i=>[246+i*8,674+j*7+sin(i*.366+j*.614)*5.4];
    for(let i=-19;i<19;i++)bar(X(i),X(i+1),1.48,j%2?pinSky:'#2c657d',.62);
  }
  for(let [x,z] of [[98,171],[395,188],[232,251],[62,681],[361,453],[132,422],[311,748],
    [182,755],[411,678],[397,544],[95,529],[81,85],[183,42],[337,80],[138,603],[357,597]]){
    star(x,z,6+(x%7),x%2?pinGold:pinSky,1.19);
  }
  for(let i=0;i<2;i++){
    const k=i?1:-1,X=x=>i?492-x:x;
    // Art follows the kickers instead of hiding their playable edges.
    g.tri(p(X(72),726,14),p(X(76),819,14),p(X(168),873,14),i?'#3e8dad':'#ab375d');
    for(let j=0;j<3;j++){
      const a=X(89+11*j),b=X(122+10*j);
      bar([a,787+22*j],[b,851+9*j],2.32,i?pinMint:pinGold,15);
      g.quad(p(X(56),945+j*18,1),p(X(192),1023+j*18,1),
        p(X(192),1029+j*18,1),p(X(56),951+j*18,1),j%2?pinSky:'#ca3d53');
    }
    for(let j=0;j<5;j++){
      const x=246+k*(119+j*12);
      bar([x,486],[x+k*27,577],2.9,j%2?'#3293ae':'#aa4964',.76);
    }
    const color=i?pinSky:pinCoral;
    for(let q of [[72,726],[76,819],[168,873],[121,936],[55,272],[88,396]]){
      cap(...q,10,23,pinSteel);cap(...q,6,3,color,24);
    }
    ring(X(121),936,18,4,color,1.382);
    cap(X(61),996,61,4,pinDark);
    ring(X(61),996,48,3,'#925673',5);
    star(X(61),996,31,pinGold,5.3);
  }
  for(const {ax,az,bx,bz,type,r,n} of ripRails){
    const c=type==='sling'?(n?pinMint:pinCoral):type==='rubber'?pinCoral:type==='lane'?pinSky:pinSteel;
    bar([ax,az],[bx,bz],r,c,13);
    if(type==='rail'||type==='lane')bar([ax,az],[bx,bz],r,pinInk,6);
    if(type==='post'){
      cap(ax,az,8.97,19,pinSteel);cap(bx,bz,8.97,19,pinSteel);
      bar([ax,az],[bx,bz],4.1,pinMint,22);
    }
    if(type==='target'){
      const k=ax<246?1:-1;
      bar([ax+k*3,az],[bx+k*3,bz],5,pinGold,19);
    }
  }
  for(let i=0;i<3;i++){
    const [x,z]=ripBumpers[i];
    const c=[pinCoral,pinMint,pinGold][i],D=['#782b4b','#1b6768','#a26738'][i];
    cap(x,z,39,9,D,1,34,16);
    cap(x,z,34,19,pinSteel,9,29,16);
    cap(x,z,37,9,D,28,39,20);
    cap(x,z,38,3,c,37,38,20);
    cap(x,z,31,6,D,40,28,20);
    ring(x,z,46,2.7,c,1.339);
    cap(ripLane[i],136,20,1,'#254667',.816,20);
    ring(ripLane[i],136,17,3,pinMint,2.027);
    star(ripLane[i],136,12,pinSky,2.37);
  }
  for(let i=0;i<8;i++){
    const z=783+i*25;
    for(const k of [-1,1])bar([246,z],[246+k*21,z+13],1.56,'#425e88',1.53);
  }
}

// The player sees the same lights, ball and flippers at the door and in
// close-up. The only streaming buffer is recycled on every play frame.
function riptideMoving(g,q,time,blend=1){
  g.n=0;g.pose();g.dynamic=true;
  const {p,panel,bar,cap,star,ring}=playfield(g);
  const f=ripFlipper,active=!!q;
  for(const bat of q?.bats||[{side:-1,angle:f.low},{side:1,angle:f.low}]){
    const x=ripMiddle+bat.side*(ripMiddle-f.x),a=bat.angle;
    const tip=[x-bat.side*cos(a)*f.length,f.z+sin(a)*f.length],pivot=[x,f.z];
    const c=q?.tilt?pinDark:bat.hit?pinGold:bat.side>0?pinMint:pinCoral;
    bar(pivot,tip,12.41,pinDark,12,8.99,10);
    cap(...tip,9.56,18,pinDark,5);
    bar(pivot,tip,9.51,c,16,6.939,10);
    bar(pivot,tip,5.72,pinWhite,21,3.14,7);
    cap(...pivot,11.616,23,c,2);cap(...pivot,6.796,6,pinSteel,25);
    cap(...tip,6.69,6,c,17);
  }
  for(let i=0;i<3;i++){
    const [x,z]=ripBumpers[i],lit=active?q.clock-q.switches[i]<.154:floor(time*3)%3===i;
    const on=active?q.lanes&(1<<i):floor(time*2)%3===i;
    if(on)cap(ripLane[i],136,14,1,pinGold,2.997,14);
    if(lit){
      cap(x,z,26.5,3,pinWhite,46,26.5);
      ring(x,z,51,4,pinGold,1.808,0,TAU,16);
    }
    star(x,z,22,lit?pinCoral:pinWhite,50);
  }
  for(let i=0;i<4;i++){
    const x=i>1?413:79,z=i%2?587:513;
    cap(x,z,13,2,(!q||q.targets&(1<<i))?pinGold:'#54354e',1.21);
  }
  const x=active?mix(q.lastX,q.x,blend):512,z=active?mix(q.lastZ,q.z,blend):934;
  const seated=!active||q.stage==='ready';
  cap(512,1046,13,6,pinSteel,3);
  const end=seated?z+17:951;
  bar([512,1053],[512,end],5.23,pinSteel,11);
  bar([503,end],[522,end],6.23,pinCoral,11);
  if(seated||q.stage==='live'){
    const r=ripRadius*.001;
    cap(x+2,z+6,14.97,.267,'#0e1431',1.882,13.367);
    g.ball(...p(x,z,16),r,r,r,'q#f1f7ff',16,10);
    g.ball(...p(x-4,z-2,27),.0061,.0032,.0057,pinWhite,8,4);
  }
  // Inlaid seven-segment display. The atlas stays bounded as scores change.
  const digits=String(active?q.score:0).padStart(7,'0');
  for(let i=0;i<7;i++){
    const m=[63,6,91,79,102,109,125,7,127,111][Number(digits[i])],X=(i-3)*.054;
    for(let j=0;j<7;j++){
      if(!(m&(1<<j)))continue;
      const h=j%3===0;
      const x=X+(h?0:j<3?.018:-.018),y=1.199+[.036,.018,-.018,-.036,-.018,.018,0][j];
      g.box(x,y,-.514,h?.033:.006,h?.006:.031,.007,pinGold);
    }
  }
}

function uprightMachine(g,j){
  const swatches=[
    ['OFFSHORE','#ff7f69','#224a59','#3097cf'],['MIDNIGHT','#67ffda','#72315d','#353673'],
    ['SUNDIVER','#fee57b','#574564','#427889'],['ORBIT','#bd8aff','#343247','#195f74']
  ][j];
  const [name,ink,caseColor,water]=swatches;
  sculpture(g,arcadeCabinets.upright,{'#1c1740':caseColor,'*#56f4dc':'*'+ink});
  g.label(name,0,1.769,.316,.618,.158,0,ink,caseColor);
  const screen=(x,y,w,h,c,d=0)=>{
    const pt=(a,b)=>[a,1.397+b,.284-.273*b+d];
    g.quad(pt(x-w/2,y-h/2),pt(x+w/2,y-h/2),pt(x+w/2,y+h/2),pt(x-w/2,y+h/2),c);
  };
  screen(0,0,.55,.328,water);
  const light='!'+ink;
  for(let i=0;i<8;i++){
    const y=.073-.013*i;
    screen(.085,.041+y,.046+.017*min(i,7-i),.011,light,.003);
    const x=-.183+.047*i;
    screen(x,.126-.062*(i%3),.006,.006,pinWhite,.003);
  }
  for(let i=-14;i<=14;i++){
    const x=i*.0186,h=.074+.126*abs(sin(i*.576+j*2));
    screen(x,-.164+h/2,.019,h,pinDark,.006);
    if(i%3===1)screen(x,-.181+h,.008,.009,pinCoral,.009);
  }
  for(let k=0;k<4;k++)screen(0,-.085-.019*k,.046+k*.027,.02,k?light:pinGold,.012);
  screen(-.224,.136,.052,.014,pinMint,.014);
}

// Chequerboard carpet and black-light borders lead directly to the playable
// table. Side machines are decorative, with silhouettes on their CRTs.
function midtownArcade(g,r,guests,solid,geo,place){
  const {u,F,rear,depth,ceiling:H,point}=r;
  const z=(F+rear)*.5;
  const purple='#48365e',ink='#120f29',wine='#6e2a57';
  const b=(...args)=>g.box(...args);
  b(0,H-.079,z,2*u,.149,depth,ink);
  b(0,H*.5,rear+.066,2*u,H,.183,pinInk);
  g.plane(0,z,u*2,depth,.022,ink);
  const seed=rng(762);
  for(let j=-12;j<=12;j++)for(let i=0;i<12;i++){
    const x=j*1.083,v=rear+.577+i*1.126;
    g.plane(x,v,1.075,1.118,.026,(i+j)%2?'#2a284f':'#32274a');
    const angle=seed()*TAU;
    b(x+.217*cos(angle),.031,v,.29,.006,.039,seed()<.5?'#72577a':'#487595',angle);
    if(abs(x)>1.1)b(x-.269*sin(angle),.033,v+.26,.061,.006,.067,'#9a5068',angle);
  }
  const distance=7.27,table=point(0,distance,.035);
  r.table={...table,a:r.a,stand:point(0,distance+1.1,.021)};
  const shell=geo(riptideMachine);
  shell.pinball=true;
  place(shell,table.x,table.z,r.a,table.y,2.2,44);
  solid(0,distance,.716,1.442,1.86);
  b(0,.046,distance,2.131,.027,2.087,pinDark);
  for(const k of [-1,1]){
    const x=k*(u-2.126);
    b(k*u,H*.5,z,.166,H,depth,pinInk);
    b(k*(u+1)*.5,H*.5,F-.641,u-1,H,.229,pinInk);
    solid(k*(u+1)*.5,F-.646,u-1,.31);
    b(k*1.095,1.351,F-.891,.078,2.635,.063,pinSky);
    b(k*.968,.066,distance,.059,.022,2.07,k<0?pinCoral:pinMint);
    b(k*.982,.039,distance+3.77,.057,.012,5.512,k<0?pinCoral:pinMint);
    for(let i=0;i<3;i++){
      const y=.337+i*1.422;
      b(k*(u-.126),y,z,.112,.043,depth,i%2?pinCoral:pinSky);
      b(k*(u+3.8)*.5,y,rear+.199,u-3.8,.049,.083,i%2?pinSky:pinCoral);
    }
    for(let j=-1;j<=1;j++){
      const s=k*(5.73+j*2.047),y=2.17;
      b(s,y,rear+.326,1.286,1.511,.109,purple);
      b(s,y,rear+.413,1.11,1.386,.074,pinDark);
      g.ball(s,y+.077,rear+.496,.366,.377,.024,[pinCoral,pinGold,pinMint][j+1],12,6);
      for(let n=0;n<=3;n++)b(s,y-n*.09,rear+.531,.889,.033,.018,pinDark);
    }
    for(let i=0;i<5;i++){
      const z=2.25+2.31*i;
      b(6.517*k,H-.112,z,12.624,.139,.183,purple);
      b(6.517*k,H-.183,z,12.461,.069,.126,i%2?pinSky:pinCoral);
      for(let j=0;j<3;j++)b(k*(u-.25),1.066+j*.232,z,.089,.131,1.273,j===1?pinMint:pinSky);
    }
    // Long steel benches preserve a free path down each aisle.
    const v=10.006;
    b(k*5.166,.463,v,4.481,.252,.893,wine);
    b(k*5.166,.391,v,4.513,.056,.917,pinCoral);
    b(k*5.166,.856,v+.389,4.511,.776,.173,purple);
    b(k*5.166,1.216,v+.389,4.531,.068,.188,pinSteel);
    for(const s of [-1,1])b(k*5.166+1.777*s,.199,v,.186,.399,.797,pinSteel);
    solid(k*5.166,v,4.523,.914,1.265);
    for(let j=-1;j<=1;j++)r.seats.push({x:k*5.166+j*1.175,z:v-.019,y:.146,yaw:0,side:k,kind:'arcadeBench'});
    b(x,1.236,6.137,.562,2.41,3.456,purple);
    b(x,2.486,6.137,.728,.102,3.622,pinMint);
    solid(x,6.137,.713,3.524,2.491);
  }
  const art=Array.from({length:4},(_,i)=>geo(uprightMachine,i));
  function cabinet(x,z,a,j,occupied){
    const p=point(x,z,.031),side=a!==0;
    place(art[j%4],p.x,p.z,r.a+a,p.y,2.456,56);
    solid(x,z,side?.897:.748,side?.749:.882,1.959);
    if(occupied){
      const U=x+.783*sin(a),V=z+.783*cos(a);
      const q=point(U,V,.035);
      guests.push({...q,indoor:true,perch:true,seed:1+j%14,pose:'idle',yaw:-a-r.a});
      solid(U,V,.423,.426,1.723);
    }
  }
  for(let k of [-1,1]){
    for(let j=0;j<8;j++)cabinet(k*(2.266+j*1.088),1.134,0,j+(k+1),j===1||j===5&&k<0);
    for(let j=0;j<4;j++)cabinet(k*11.032,4.698+j*.936,-k*PI/2,j+k+3,j===3&&k>0);
    for(let j=0;j<3;j++){
      const z=4.869+j*1.307;
      cabinet(k*5.415,z,-k*PI/2,j+(k<0?1:0),j===2&&k<0);
      cabinet(k*6.44,z,k*PI/2,j+(k<0?0:2),j===1);
    }
    b(k*5.927,1.233,6.174,.194,2.484,3.526,pinDark);
    b(k*5.927,2.526,6.174,1.861,.236,3.772,pinInk);
    b(k*5.927,2.398,6.174,1.887,.041,3.783,k<0?pinCoral:pinMint);
    solid(k*5.927,6.174,.299,3.538,2.616);
    b(k*5.927,2.616,8.056,2.702,.677,.163,wine);
    g.label(k<0?'VIDEO':'ARCADE',k*5.927,2.617,8.148,2.474,.533,0,'#ffddb2',pinInk);
  }
  for(const k of [-1,1]){
    for(let j=0;j<3;j++){
      const x=(1.536+.77*j)*k;
      for(const h of [-1,1])
        g.rod([x+.483*k,2.372+.486*h,rear+.327],[x,2.372,rear+.327],.068,.068,j%2?pinCoral:pinMint,6);
    }
  }
  g.label('PINBALL',0,2.94,distance+.061,2.933,.525,0,'#ffbe78',pinInk);
  b(0,2.94,distance-.067,3.076,.642,.196,purple);
  for(let k of [-1,1]){
    b(k*1.318,(H+3.211)*.5,distance-.05,.039,H-3.198,.039,pinSteel);
    g.rod([0,2.141,distance],[.309*k,2.466,distance],.053,.053,pinGold,6);
    b(0,2.94+k*.331,distance+.043,3.064,.051,.049,pinCoral);
  }
}

function arcadeVisit(s,city,sound){
  const room=city.rooms?.find(q=>q.table),table=room?.table;
  function near(p){
    return table&&p.y<1.53&&p.z>table.z+.446&&range2D(p,table.stand)<1.578;
  }
  function start(p){
    const origin={x:p.x,z:p.z,y:p.y,yaw:p.yaw};
    Object.assign(p,table.stand,{yaw:-table.a});
    s.offset=s.tilt=0;sound.pin?.('start');
    return {origin,table,board:pinballState(),leaveLabel:'Leave table',exit:room.title,record:s.profile.pinBest};
  }
  function step(v,p,dt,input){
    const q=v.board;
    if(q.stage==='over'){
      q.phase+=dt;
      if(!input.handbrake)v.up=true;
      if(v.up&&input.handbrake&&q.phase>.441){
        v.board=pinballState();v.board.release=false;v.record=s.profile.pinBest;
        v.up=false;sound.pin?.('start');
      }
      return;
    }
    ripStep(q,dt,input,sound.pin);
    if(q.score>s.profile.pinBest){
      s.profile.pinBest=q.score;s.skill.dirty=true;
    }
    if(q.stage==='over'){
      s.profile.pinGames++;s.skill.dirty=true;
      sound.pin?.(q.score>v.record?'jackpot':'tilt');
    }
  }
  function action(v,p,key){
    if(key==='KeyX')ripNudge(v.board,sound.pin);
  }
  function camera(v,p,aspect,photo){
    const {x,y,z}=v.table;
    const height=typeof innerHeight==='number'?innerHeight:768;
    const portrait=aspect<=1;
    const room=portrait?max(.44,.984-230/height):.858;
    const fov=2*Math.atan(max(.379/room,.206/aspect));
    const eye=[x,y+2.419,z+.374],subject=[x,y+.984,z+.038];
    if(photo){
      const t=photo.distance,a=photo.yaw,v=clamp(photo.tilt,-1.35,.49);
      eye[0]=x-sin(a)*t;eye[1]=clamp(y+1.18-t*Math.tan(v),.6,3.72);eye[2]=z+cos(a)*t;
      return {pos:eye,subject,yaw:a,pitch:atan2(y+1.18-eye[1],t),fov:photo.fov,indoor:true,speed:0,hideSubject:false};
    }
    return {pos:eye,yaw:0,pitch:portrait?-1.402:-1.323,fov,subject,speed:0,indoor:true,hideSubject:true};
  }
  function leave(v,p){Object.assign(p,v.origin);s.offset=s.tilt=0}
  return {kind:'arcade',name:'Riptide',label:'Play pinball',near,start,camera,step,leave,action};
}

function arcadeAnimation(rooms){
  const t=rooms?.find(r=>r.table)?.table;
  if(!t)return ()=>{};
  const panel=baseObject(new Geometry(),t.x,t.z,t.a,t.y,2.21,41);
  return (p,v,out,time,k)=>{
    if(abs(p.x-t.x)>43||abs(p.z-t.z)>43)return;
    riptideMoving(panel.g,v?.board,time,k);
    out.push(panel);
  };
}
