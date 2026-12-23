'use strict';
// The reception level faces across Ocean Drive. Its glazed bays replace
// the old painted windows and let us see the lobby from the pavement.
function lobbyWindow(r,front,x,pitch,H){
  const ink='#112f39',brass=',#cb9950',warm='*#fff3b4';
  const {slab}=front;
  (r.bays??=[]).push({x,w:pitch});
  slab(x,.217,-.413,pitch,.434,.433,ink);
  slab(x,.423,-.411,pitch,.077,.48,brass);
  slab(x,H-.35,-.412,pitch,.772,.361,ink);
  slab(x,H-.703,-.409,pitch,.051,.437,brass);
  for(const k of [-1,1]){
    slab(x+k*(pitch/2-.088),H*.5,-.394,.177,H,.552,ink);
    slab(x+k*(pitch/2-.166),H*.5,-.404,.041,H,.591,brass);
    slab(x+k*pitch*.186,H*.5,-.412,.063,H-.72,.148,brass);
    slab(x,2.852+k*.049,-.412,pitch,.038,.122,brass);
  }
  slab(x,H-.846,-.382,pitch-.36,.027,.16,warm);
}
function mirageLobby(g,r,guests,solid,place){
  const {u,F,rear,depth,ceiling:H,seats,point}=r;
  r.lift=point(8.55,rear+1.6);
  const pane=new Geometry();
  for(const {x,w} of r.bays){
    const a=x-w*.5+.092,b=x+w*.5-.092,z=F-.413;
    pane.quad([a,.417,z],[b,.417,z],[b,H-.724,z],[a,H-.724,z],'h#508780');
  }
  const glass=place(pane,r.x,r.z,r.a,r.y,22.4,102);
  glass.decal=glass.transparent=true;
  const b=(...a)=>g.box(...a),mid=rear+depth/2;
  const brass=',#dbaa56',ink='#112f39',pine='#104c50',sea='#25706a',warm='*#fff1c1',coral='#b6464b';
  const ivory='#fae9cb',cream='#f9d9a1',oak='w#774739',shade='w#422937';
  const disc=(x,y,z,r,t,h,c,n=12)=>g.rod([x,y,z],[x,y+h,z],r,t,c,n);
  const curve=(w,d,r,y,h,c)=>plate(g,radiusPlan(w,d,r,5),y,h,c);
  // A brass compass is set flush into a field of cut stone.
  g.plane(0,mid,u*2,depth,.014,'#bc9e77');
  for(let i=-10;i<10;i++)for(let j=-5;j<5;j++)
    g.plane((i+.5)*u/10,mid+(j+.5)*depth/10,u/10-.011,depth/10-.011,.019,
      (i+j)%2?ivory:'#f2dcb8');
  for(const sign of [-1,1]){
    for(const c of [0,.108,.348]){
      const w=c===.108?.176:.052,v=c===.108?pine:brass;
      g.plane(sign*(u-.63-c),mid,w,depth-1.27,.023,v);
      g.plane(0,mid+sign*(depth/2-.63-c),2*u-1.24,w,.024,v);
    }
    b(sign*u,H/2,mid,.28,H,depth,ivory);
    b(sign*(u-.157),.52,mid,.12,1.04,depth,pine);
    for(const y of [.16,1.031,3.59])b(sign*(u-.213),y,mid,.14,.077,depth,brass);
  }
  const Z=mid+.47;
  for(const [i,rad] of [2.95,2.88,2.669,2.61,1.977].entries())
    disc(0,.026+.002*i,Z,rad,rad,.001,[brass,ink,brass,sea,pine][i],48);
  const pt=(a,d)=>[sin(a)*d,.038,Z+cos(a)*d];
  for(let j=0;j<16;j++){
    const a=TAU*j/16,R=j%2?1.796:2.53;
    for(const k of [-1,1])g.tri(pt(a,0),pt(a+k*.209,.785),pt(a,R),k<0?cream:brass);
  }
  disc(0,.039,Z,.331,.332,.002,brass,24);
  disc(0,.041,Z,.24,.24,.002,ivory,24);
  b(0,H-.04,mid,u*2,.066,depth,ivory);
  // Three stepped chandeliers. Use short sections of fluted glass
  // instead of opaque spheres, so the sign reads through the low tier.
  for(const x of [-8.28,0,8.28]){
    const R=x?1.17:1.76;
    disc(x,H-.16,Z,R*1.62,R*1.65,.081,ink,28);
    for(const [i,radius] of [1,.738,.438].entries()){
      const y=H-.388-.249*i,t=radius*R;
      disc(x,y,Z,t,t,.069,brass,32);
      disc(x,y-.047,Z,t-.037,t-.037,.061,warm,32);
      for(let j=0;j<24;j++){
        const a=TAU*j/24,X=x+t*sin(a),z=Z+t*cos(a);
        b(X,y-.102,z,t*.134,.231,.067,j%3?warm:cream,a);
        if(!i&&j%6===0)disc(X,y,z,.017,.017,.316,brass,5);
      }
    }
    disc(x,H-1.059,Z,R*.211,R*.36,.131,brass,16);
    g.ball(x,H-1.046,Z,.185,.121,.185,warm,10,4);
  }
  // Back wall, concierge screen, brass fan and dimensional hotel letters.
  b(0,H/2,rear+.058,u*2,H,.203,shade);
  for(let i=-40;i<=40;i++){
    const x=i*.322;
    if(abs(x)>4.76)b(x,H/2,rear+.186,.273,H,.086,oak);
  }
  const z=rear+.263;
  b(0,H/2,rear+.182,9.672,H,.126,pine);
  for(const k of [-1,1]){
    for(let i=0;i<4;i++){
      const x=k*(4.784-.093*i);
      b(x,H/2,z,.044,H-.094,.051,i===2?warm:brass);
    }
    for(let j=0;j<19;j++){
      const a=.43+1.675*j/18;
      g.rod([k*2.861,2.163,z],[k*(2.861+1.436*sin(a)),2.163+1.501*cos(a),z],.01,.029,j%3?brass:cream,4);
    }
    g.rod([k*2.861,2.163,z],[k*2.861,2.163,z+.064],.216,.216,warm,18);
  }
  channelName(g,'MIRAGE',0,2.748,z+.03,4.756,.636,warm,brass);
  g.label('O C E A N    D R I V E',0,2.112,z+.027,2.894,.225,0,cream,pine);
  b(0,3.56,z,8.959,.041,.067,brass);
  const front=rear+3.109;
  r.desks=[];
  for(const k of [-1,1]){
    const X=k*2.184;
    g.pose(X,.021,front);
    curve(4.21,1.127,.295,0,.975,oak);
    curve(4.29,1.174,.301,.104,.16,shade);
    curve(4.314,1.176,.302,.919,.052,brass);
    curve(4.364,1.259,.309,.99,.1,ivory);
    for(let i=-17;i<=17;i++)b(i*.106,.578,.579,.031,.671,.046,i%4?shade:brass);
    b(0,.593,.618,1.893,.376,.083,brass);
    b(0,.593,.666,1.814,.318,.034,ink);
    g.label(k<0?'RECEPTION':'CONCIERGE',0,.593,.69,1.683,.207,0,cream,ink);
    // A desk lamp, terminal, bell and register book at each station.
    b(k*.641,1.191,-.019,.347,.181,.244,ink);
    b(k*.641,1.428,0,.593,.348,.073,ink);
    b(k*.641,1.428,.039,.195,.032,.016,brass);
    b(k*.641,1.127,-.293,.568,.037,.197,shade);
    b(0,1.113,.243,.537,.04,.339,ivory);
    b(0,1.135,.243,.011,.01,.317,shade);
    disc(k*1.502,1.087,0,.187,.146,.063,brass);
    disc(k*1.502,1.132,0,.037,.034,.457,brass,7);
    disc(k*1.502,1.48,0,.272,.154,.321,warm);
    disc(k*1.502,1.478,0,.279,.268,.026,brass);
    g.ball(-k*1.02,1.124,.302,.109,.093,.109,brass);
    disc(-k*1.02,1.21,.302,.021,.03,.041,ink);
    g.pose();
    solid(X,(rear+front+.625)*.5,4.34,front+.625-rear,1.116);
    r.desks.push(point(X,front-.971,.027));
  }
  // Lift and the indicator above the split doors.
  const x=8.55;
  b(x,1.424,z,3.493,2.855,.176,ink);
  for(const k of [-1,1]){
    b(x+k*.668,1.334,z+.109,1.317,2.668,.081,brass);
    b(x+k*1.422,1.396,z+.131,.066,2.769,.125,warm);
    for(let i=0;i<3;i++)b(x+k*(.363+.117*i),1.33,z+.157,.038,2.65,.02,ink);
  }
  b(x,3.179,z,3.406,.573,.196,brass);
  g.label('ROOFTOP  POOL',x,3.179,z+.107,3.221,.444,0,ivory,ink);
  b(x-1.892,1.222,z+.078,.224,.436,.161,brass);
  for(let i=0;i<2;i++)g.ball(x-1.89,1.309-.176*i,z+.165,.054,.051,.018,i?ink:warm);
  solid(x,rear+.226,4.174,.452);
  // Luggage rack at the bell desk, with a brass canopy and casters.
  for(const k of [-1,1]){
    const X=-8.638+k*.872,v=rear+2.818;
    disc(X,.217,v,.04,.04,1.307,brass,8);
    for(let j=0;j<10;j++){
      const pos=i=>[-8.638+k*.872*cos(i*PI/20),1.524+.689*sin(i*PI/20),v];
      g.rod(pos(j),pos(j+1),.041,.041,brass,5);
    }
    for(let i of [-1,1])g.ball(X,.149,v+i*.357,.114,.122,.067,ink);
  }
  const X=-8.638,V=rear+2.818;
  g.ball(X,2.328,V,.107,.119,.107,brass);
  b(X,.293,V,2.008,.121,1.046,brass);
  b(X,.354,V,1.963,.062,.998,coral);
  for(const [i,w] of [.692,.913,.536].entries()){
    const A=X+(i===1?.363:-.444),v=i===2?.997:.386,h=i===2?.437:.586;
    b(A,v+h/2,V,w,h,.626,[sea,shade,coral][i]);
    for(let k of [-1,1])b(A+k*w*.3,v+h/2,V,.048,h+.01,.641,brass);
    b(A,v+h+.033,V,.21,.061,.048,ink);
  }
  solid(X,V,2.021,1.079,1.647);
  // Arrival clocks run from the game clock, including in photo mode.
  r.clocks=[];
  b(X,2.482,z,6.32,1.648,.179,pine);
  for(const [i,label] of ['PACIFIC','CORAL BAY','LONDON','PARIS','TOKYO'].entries()){
    const A=X+(i-2)*1.22;
    g.rod([A,2.648,z+.09],[A,2.648,z+.164],.493,.493,brass,24);
    g.rod([A,2.648,z+.161],[A,2.648,z+.175],.448,.448,ivory,24);
    for(let j=0;j<12;j++){
      const a=j*PI/6;
      b(A+.381*sin(a),2.648+.381*cos(a),z+.183,.029,.046,.011,ink);
    }
    g.label(label,A,1.932,z+.103,1.045,.207,0,cream,pine);
    r.clocks.push({...point(A,z+.196,2.648),offset:[-3,0,5,6,14][i]});
  }
  for(const k of [-1,1]){
    // Velvet lounge with usable free seats. Seated guests participate
    // in the same witness system as people on the pavement outside.
    const x=k*(u-1.244),v=mid+1.808;
    g.pose(x,0,v,-k*PI/2);
    curve(4.576,1.286,.221,.044,.231,brass);
    curve(4.574,1.288,.218,.164,.261,pine);
    for(let i=-1;i<=1;i++){
      b(i*1.371,.459,.089,1.342,.197,1.069,sea);
      for(let j=-2;j<=2;j++)b(i*1.371+j*.269,.795,-.429,.258,1.044,.333,sea);
      if(i===k)guests.push({...point(x,v+i*1.371,.107),seed:k>0?7:16,pose:'observe',perch:true,indoor:true,yaw:-k*PI/2});
      else seats.push({x,z:v+i*1.371,y:.107,kind:'sofa',side:k,yaw:k>0?0:PI});
    }
    for(let i of [-1,1])b(i*2.149,.577,0,.264,.72,1.234,pine);
    g.pose();
    solid(x,v,1.308,4.584,1.237);
    const A=k*(u-3.35);
    disc(A,.025,v,.474,.348,.069,brass,16);
    disc(A,.094,v,.119,.09,.494,brass);
    disc(A,.588,v,.772,.776,.069,ivory,22);
    b(A,.694,v,.45,.061,.311,coral,.118);
    disc(A+.243,.656,v+.295,.057,.086,.239,sea,8);
    solid(A,v,1.379,1.379,.734);
    for(const [x,z] of [[k*5.109,front+.297],[k*11.726,mid-2.13],[k*5.221,F-1.646]]){
      disc(x,.024,z,.314,.451,.706,pine);
      disc(x,.712,z,.457,.457,.073,brass);
      for(let i=0;i<17;i++){
        const a=i*2.41,l=.394+.692*abs(cos(i*1.376)),h=2.826-1.023*l;
        const q=(r,y,w)=>[x+sin(a)*r+cos(a)*w,y,z+cos(a)*r-sin(a)*w];
        const start=q(.04,.723,0),end=q(l,h-.311,0),peak=q(l*.632,h,0);
        for(let j of [-1,1])g.quad(start,q(l*.52,h-.143,j*.173),end,peak,
          (j>0?['#33775a','#439060']:['#1b563b','#28634f'])[i%2]);
      }
      solid(x,z,.86,.86,.885);
    }
  }
}

// All positions below are on the same walkable floor as the player.
// Visitors use the passenger pathfinder, so a blocked aisle, a punch
// or a witness call can interrupt check-in without replacing the actor.
function lobbyLife(s,city,tour){
  const r=city.rooms?.find(q=>q.kind==='lobby');
  if(!r)return;
  const {point,desks,rear,F}=r;
  const people=desks.map((spot,i)=>{
    const w={...spot,staff:true,seed:108+i,yaw:PI-r.a,homeYaw:PI-r.a,homeY:spot.y,
      gait:0,motion:0,speed:0,look:0,moving:false};
    s.staff.push(w);return w;
  });
  const stop=(x,z,stay=0,kind='idle',face=null)=>({...point(x,z),stay,kind,face});
  const concierge=stop(2.16,rear+4.537,4.26,'talk',people[1]);
  const desk=stop(-2.14,rear+4.531,6.6,'talk',people[0]);
  const lift=stop(9.364,rear+1.76,4.84,'check',point(8.55,rear));
  const view=stop(-3.567,F-1.661,8.6,'selfie',point(-3,F+6));
  const travelers=[
    tour([desk,stop(-6.513,5.93,4,'check',point(-8.6,rear)),view],9),
    tour([stop(6.668,7.07),concierge,lift,stop(7.162,F-1.961,6.14,'wave',point(9,F))],25),
    tour([stop(-.21,F+.989),stop(0,F+2.557,5.15,'check',point(-4,F+5)),
      stop(-.976,10.262,3.76,'selfie',point(0,4)),stop(3.632,10.972,4.9,'stretch',point(6,F))],4)
  ];
  function step(p,dt){
    for(const w of people){
      if(w.reaction){
        const a=w.reaction;
        a.progress=clamp((a.t+=dt)/a.duration);w.y=w.homeY;
        if(a.progress>=1)w.reaction=null;
      }
      const guest=travelers.find(q=>q.activity&&q.activity.kind==='talk'&&range2D(q,w)<3.08);
      const watch=p===s.ped&&abs(p.y-r.y)<2&&range2D(w,p)<3.409?p:guest;
      const aim=watch?w.homeYaw+clamp(nearAngle(w.homeYaw,headingTo(w,watch)),-.91,.91):w.homeYaw;
      w.yaw=smoothTurn(w.yaw,aim,5,dt);
      w.look=watch?0:.249*sin(s.elapsed*.76+w.seed);
      w.activity=guest&&!w.calling?{...guest.activity,kind:'listen'}:null;
    }
  }
  function draw(out,p,getG,walker){
    if(range2D(r,p)>59)return;
    for(const w of people)walker(w,w.seed);
    if(range2D(r,p)>31)return;
    for(const clock of r.clocks)for(let i=0;i<2;i++){
      const g=getG('clock hand '+i,g=>g.box(0,.48+(i?.159:.107),i?.018:0,i?.024:.041,i?.36:.257,.013,'#1c3141'));
      const o=baseObject(g,clock.x,clock.z,r.a,clock.y-.48,.73,41);
      o.motion=[0,0,0,-TAU*(s.hour+clock.offset)/(i?1:12)];out.push(o);
    }
  }
  return {people,travelers,step,draw};
}
