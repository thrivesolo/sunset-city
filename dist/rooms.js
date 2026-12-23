'use strict';
// A street door and the room share one set of dimensions for rendering,
// camera travel and movement. Walking across the sill never moves the player.
function walkInSite(site,w,d,base){
  if(site.x===mirageSite.x&&site.z===mirageSite.z)return {
    title:'Mirage Hotel',kind:'lobby',hint:'Take the lift to the rooftop pool',
    F:d/2,depth:13.52,rear:d/2-13.52,ceiling:base-.4,u:w*.5-.495,opening:.824,seats:[]};
  const shop=marketSites.find(s=>s.x===site.x&&s.z===site.z);
  if(shop)return {title:shop.title,shop,kind:'shop',hint:'Browse the drink shelves or visit the clerk',
    F:d/2,depth:12.6,rear:d/2-12.6,ceiling:base-.4,u:w*.5-.495,opening:.824,seats:[]};
  const diner=site.x===starling.x&&site.z===starling.z;
  const arcade=site.x===-319&&site.z===-127;
  if(!diner&&!arcade)return;
  const F=d/2,depth=arcade?14:12.87;
  if(arcade)return {title:'The Arcade',kind:'arcade',hint:'Try the pinball table under the arrow',
    F,depth,ceiling:base-.4,u:w*.5-.495,rear:F-depth,opening:.824,seats:[]};
  return {title:'Starling diner',kind:'diner',hint:'Take a seat or try the jukebox',F,depth,ceiling:base-.4,u:w*.5-.495,
    rear:F-depth,opening:.824,seats:[]};
}
function openEntrance(g,front,width,base,ink,trim){
  const r=g.room,{slab}=front,a=r.opening,b=width/2;
  const steel=',#c8c5bf',frame='#192d39';
  slab(0,base/2+1.25,-.411,width,base-2.5,.43,ink);
  slab(0,2.567,-.392,a*2+.31,.129,.462,steel);
  slab(0,2.511,-.411,a*2+.062,.031,.411,'*#ffe5ac');
  for(let s of [-1,1]){
    slab(s*(a+b)*.5,1.25,-.43,b-a,2.5,.329,ink);
    slab(s*(a+.043),1.25,-.432,.094,2.5,.529,steel);
    slab(s*(a+.106),1.25,-.188,.05,2.5,.104,trim);
    slab(s*(a+b)*.5,1.137,-.613,b-a,.088,.084,steel);
    slab(s*(a+b)*.5,.144,-.61,b-a,.221,.08,frame);
  }
  slab(0,.026,-.357,a*2,.052,.624,steel);
  slab(0,2.844,-.671,1.209,.378,.139,frame);
  g.label('EXIT',0,2.842,r.F-.743,.939,.251,PI,'#a9ffba',frame);
}
function slidingDoor(g,a,side,pane){
  const metal=',#c1bcad',x=side*(a/2-.036);
  if(pane){
    g.quad([-a/2,.293,0],[a/2,.293,0],[a/2,2.36,0],[-a/2,2.36,0],'h#508780');
  }else{
    for(const k of [-1,1]){
      g.box(x*k,1.263,0,.068,2.433,.085,metal);
      g.box(-side*(a/2-.147),1.16,.083*k,.029,.461,.044,metal);
      for(const j of [-1,1])g.box(-side*(a/2-.147),1.16+.196*j,.042*k,.033,.031,.093,metal);
    }
    g.box(0,.177,0,a,.259,.091,metal);
    g.box(0,2.407,0,a,.143,.092,metal);
    g.box(0,1.41,0,a,.047,.041,'#ddeddb');
    g.box(0,.29,0,a,.057,.105,'#245055');
  }
}
function openRooms(objects,place,geo,guests,bounds){
  const rooms=[],stocks=new Map();
  for(const o of objects.slice()){
    const site=o.g.room;
    if(!site)continue;
    const {F,depth,ceiling,u,rear,opening}=site;
    const building=bounds.find(b=>b.x===o.x&&b.z===o.z);
    if(!building)throw Error('Missing ground floor for '+site.title);
    const {x,z,a,y}=o,cs=cos(a),sn=sin(a);
    const point=(U,V,Y=0)=>({x:x+cs*U+sn*V,z:z+cs*V-sn*U,y:y+Y});
    const door=point(0,F-.452);
    const r={...site,x,z,a,y,sn,cs,point,door,panels:[]};
    rooms.push(r);
    const decor=new Geometry();
    const solid=(x,z,w,d,h=ceiling,low=0)=>(decor.roofs??=[]).push({x,z,w,d,h,low});
    const L=F+rear;
    // Keep the full footprint for roof / aircraft impacts and map drawing.
    // Below the ceiling the two jambs, back and side walls take over.
    building.low=ceiling+y-.103;
    solid(0,-(F-rear)*.5,u*2+1.33,L+.298);
    solid(0,F-.364,2*opening,.79,ceiling,2.491);
    for(const k of [-1,1]){
      solid(k*(u+.339),(F+rear)*.5,.716,depth+.211);
      solid(k*(u+.607+opening)/2,F-.326,u+.607-opening,.872);
      const d=point(opening*.5*k,F-.452);
      for(const glass of [false,true]){
        const model=geo(slidingDoor,opening,k,glass);
        const panel=baseObject(model,d.x,d.z,a,d.y,3,102);
        if(glass)panel.decal=panel.transparent=true;
        r.panels.push({panel,dir:k});
      }
    }
    if(r.kind==='lobby')mirageLobby(decor,r,guests,solid,place);
    if(r.kind==='diner')diningHall(decor,r,guests,solid,o.g.windows);
    if(r.kind==='arcade')midtownArcade(decor,r,guests,solid,geo,place);
    if(site.shop)marketInterior(decor,r,solid,o.g.windows,place,geo,stocks);
    const middle=point(0,(rear+F)*.5);
    const along=u+.072,across=depth*.5;
    decor.lighting={kind:site.shop?.id||site.kind,bounds:[middle.x,middle.z,
      abs(cs)*along+abs(sn)*across,abs(sn)*along+abs(cs)*across]};
    place(decor,x,z,a,y,22.4,102);
  }
  return rooms;
}
function roomAt(city,x,y,z){
  for(const r of city.rooms||[]){
    const dx=x-r.x,dz=z-r.z;
    if(abs(dx)>24||abs(dz)>24||y>r.y+r.ceiling||y<r.y-.16)continue;
    const u=dx*r.cs-dz*r.sn,v=dx*r.sn+dz*r.cs;
    if(abs(u)<=r.u+.19&&v>r.rear-.072&&v<r.F-.317)return r;
  }
}
function visibleDoors(out,rooms,p,eye,patrol=[],customers=null){
  for(const r of rooms||[]){
    if(abs(p.x-r.x)>142||abs(p.z-r.z)>142)continue;
    // Don't let a closing door pass through the following camera.
    let d=p.kind?Infinity:range2D(p,r.door);
    // A responding officer can trigger the same motion sensor.
    for(const c of patrol)if(c.walker&&abs(c.walker.y-r.y)<2.5)
      d=min(d,range2D(c.walker,r.door));
    if(customers)for(const w of customers.keys())if(abs(w.y-r.y)<2.5)
      d=min(d,range2D(w,r.door));
    if(eye&&d<6.5&&eye[1]<r.ceiling+r.y)d=min(d,hypot(eye[0]-r.door.x,eye[2]-r.door.z));
    const near=abs(p.y-r.y)<2.5?ease01((3.196-d)*.512):0;
    for(const {panel,dir} of r.panels){
      const dx=dir*near*(r.opening+.049);
      out.push({...panel,x:panel.x+dx*r.cs,z:panel.z-dx*r.sn});
    }
  }
}

// Starling is a working luncheonette. Window seats rest on the raised
// plinth. The central aisle leads to the lower, accessible counter.
function diningHall(g,r,guests,solid,windows){
  const {u,F,rear,depth,ceiling:H,seats,point}=r;
  const ivory='#ffeacf',red='#a72d38',cherry='#cd4343',blue='#133342',teal='#306660';
  const steel=',#9ba8af',brass=',#c9a169',coral='*#ff6954',warm='*#ffdb9a',mint='*#6bffcf';
  const b=(...a)=>g.box(...a);
  const barRing=(w,d,radius,y,h,c,top=c)=>plate(g,radiusPlan(w,d,radius,7),y,h,c,c,top);
  const disc=(x,y,z,r,t,h,c,n=10)=>g.rod([x,y,z],[x,y+h,z],r,t,c,n);
  const frame=(str,x,y,z,w,h,ink=blue,face=ivory,edge=brass)=>{
    b(x,y,z,w+.106,h+.091,.067,edge);
    b(x,y,z+.034,w+.042,h+.043,.052,ink);
    g.label(str,x,y,z+.063,w,h,0,face,ink);
  };
  const dinerGuest=(x,z,y,seed,pose,yaw)=>guests.push({...point(x,z,y),perch:true,seed,indoor:true,pose,yaw:yaw-r.a});
  // Enamel tile is flush with the street slab. Narrow red accent bands
  // around the checkerboard border meet the wall skirting under the booths.
  const center=rear+depth*.5;
  g.plane(0,center,2*u,depth,.022,blue);
  const nx=46,nz=20,pitch=(u*2-.706)/nx,tile=(depth-.432)/nz;
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const x=(i+.5-nx*.5)*pitch,z=center+(j+.5-nz*.5)*tile;
    const edge=i===0||j===0||i===nx-1||j===nz-1;
    g.plane(x,z,pitch-.007,tile-.007,.026,edge?red:(i+j)%2?'#e6cfa9':'#314449');
  }
  b(0,H-.036,center,2*u,.068,depth,'#ead4b1');
  b(0,H-.137,4.114,16.493,.143,6.198,blue);
  b(0,H-.216,7.13,16.367,.068,.073,coral);
  for(const x of [-11,-5.5,0,5.5,11]){
    for(const z of [3.4,8.8]){
      b(x,H-.241,z,3.49,.067,.306,steel);
      b(x,H-.282,z,3.398,.033,.224,warm);
    }
  }
  b(0,H/2,rear+.03,u*2,H,.194,teal);
  for(let k of [-1,1]){
    b(k*u,H/2,center,.164,H,depth,ivory);
    b(k*(u-.079),.506,center,.137,.943,depth,teal);
    for(let y of [.104,.809,1.041,H-.264])b(k*(u-.148),y,center,.092,.094,depth,y>2?coral:steel);
    for(let j=0;j<5;j++){
      const x=(u-.143)*k,y=1.996,z=2.104+j*2.145;
      b(x,y,z,.101,1.43,1.473,blue);
      b(x-.052*k,y,z,.046,1.289,1.33,ivory);
      g.pose(x-.076*k,y,z,-k*PI/2);
      // Small travel prints made from the colours of the five districts.
      b(0,0,0,1.217,1.149,.022,['#b16551','#587c9a','#d79b55','#76a697','#91696b'][j]);
      g.ball(.184,.201,.012,.257,.249,.01,'#f8d695',12,7);
      for(let i=-3;i<=3;i++){
        const h=.163+.271*abs(sin(j+i*2.696));
        b(i*.168,h*.5-.529,.028,.169,h,.009,i%2?blue:teal);
      }
      b(0,-.439,.047,1.212,.261,.017,blue);
      g.label(['MARINA','THE PIER','GANNET','SUNSET','AZURE'][j],0,-.443,.058,1.026,.224,0,ivory,blue);
      g.pose();
    }
    b(k*(u+2.766)*.5,.113,F-1.104,u-2.742,.222,2.413,red);
    b(k*(u+2.766)*.5,.209,F-1.104,u-2.744,.039,2.364,teal);
    b(k*(u+2.766)*.5,.211,F-2.291,u-2.724,.043,.127,steel);
    solid(k*(u+2.766)*.5,F-1.104,u-2.741,2.42,.618);
    // Keep feet and the camera out of the projecting window piers.
    for(let j=0;j<2;j++)solid(k*(j+.5)*(2*u/5),F-1.18,.391,2.37);
    const shelf=k*(u-.619);
    b(shelf,.557,9.441,.793,1.081,1.629,teal);
    b(shelf,1.116,9.441,.864,.087,1.705,steel);
    for(let j of [-1,1]){
      disc(shelf,1.144,9.441+j*.371,.147,.218,.379,ivory,9);
      for(let i=0;i<9;i++){
        const a=i*2.33+.52*j,t=9.441+j*.371;
        const b=[shelf+.301*cos(a),1.85+.163*sin(5*a),t+.309*sin(a)];
        g.rod([shelf,1.511,t],b,.034,.073,i%2?'#397451':'#4d8e69',4);
        if(i%3)g.ball(...b,.081,.116,.078,i%2?'#cf5345':'#efad5d',5,3);
      }
    }
    solid(shelf,9.441,.84,1.711,1.181);
    for(const z of [3.229,6.576]){
      const x=k*(u-1.266);
      g.pose(x,.031,z,-k*PI/2);shopBooth(g,'streamline');g.pose();
      solid(x,z,1.483,2.761,1.189);
      for(let side of [-1,1]){
        const Z=z+side*.981;
        if(z===6.576&&k===-1)dinerGuest(x,Z,.112,side===1?13:4,'dine',side>0?0:PI);
        else seats.push({x,z:Z,y:.112,yaw:side>0?0:PI,side:-k,kind:'booth'});
      }
    }
  }
  for(const win of windows){
    const {x,z}=win;
    solid(x,z,2.87,1.488,1.53);
    for(let j of [-1,1])seats.push({x:x+.946*j,z,y:.312,yaw:-j*PI/2,side:-j,kind:'booth'});
  }
  // Kitchen pass, twin coffee urns and biscuit trays under warm lamps.
  b(0,.571,rear+.546,15.546,1.14,.851,steel);
  b(0,1.121,rear+.551,15.689,.086,.982,ivory);
  b(0,1.731,rear+.144,12.317,.99,.126,'#391f20');
  b(0,2.194,rear+.432,12.619,.206,.802,steel);
  b(0,2.081,rear+.59,12.481,.039,.076,warm);
  for(let j=-5;j<=5;j++){
    const x=j*1.072;
    for(let i=0;i<3+(j%3);i++)disc(x,1.166+i*.044,rear+.705,.231,.256,.046,ivory,8);
    b(x,1.977,rear+.804,.19,.207,.027,'#fff0dc');
    b(x,2.073,rear+.829,.116,.054,.031,blue);
  }
  const Z=rear+.747;
  for(let k of [-1,1]){
    const X=k*6.841;
    b(X,1.246,Z,1.208,.159,.772,blue);
    for(let v of [-1,1]){
      const x=X+v*.292;
      disc(x,1.299,Z,.194,.192,.644,steel,12);
      disc(x,1.935,Z,.21,.04,.081,blue,12);
      disc(x,1.627,Z+.222,.042,.034,.087,brass);
      b(x,1.718,Z+.219,.058,.111,.031,v<0?red:blue);
      disc(x,1.324,Z+.247,.066,.089,.144,ivory);
    }
    const x=k*9.973;
    b(x,1.263,rear+.181,2.428,2.519,.129,steel);
    for(const side of [-1,1]){
      const X=x+side*.574;
      b(X,1.198,rear+.273,1.097,2.37,.104,red);
      b(X,1.806,rear+.344,.572,.471,.052,steel);
      b(X,1.806,rear+.378,.508,.403,.034,blue);
      b(X,.216,rear+.348,1.067,.323,.059,steel);
      b(X-side*.392,1.016,rear+.347,.193,.486,.047,steel);
    }
    frame('KITCHEN',x,2.744,rear+.187,1.338,.284);
  }
  b(0,2.683,rear+.152,8.42,.879,.21,blue);
  channelName(g,'STARLING',0,2.683,rear+.291,5.882,.502,coral,red);
  for(let k of [-1,1]){
    for(let i of [-1,0,1])b(3.536*k,2.653+i*.164,rear+.313,.787-.194*abs(i),.053,.087,mint);
    const menus=k<0?['ALL DAY','EGGS   4','WAFFLES   6']:['SWEETS','KEY LIME   5','MALT   4'];
    for(let j=0;j<3;j++)frame(menus[j],k*6.113,2.967-j*.314,rear+.26,2.877,.263,blue,j?ivory:'#ffc96b',steel);
  }
  dinerGuest(-5.022,2.869,.031,15,'idle',PI+.558);
  dinerGuest(5.356,2.217,.031,11,'idle',-.486);
  // Continuous rounded counter top and matching foot rail.
  const z=4.764;
  g.pose(0,0,z);
  barRing(15.291,1.493,.588,.044,.914,red);
  barRing(15.416,1.631,.711,.083,.149,steel);
  barRing(15.643,1.817,.837,.869,.157,steel);
  barRing(15.661,1.842,.856,.939,.038,coral);
  barRing(15.588,1.819,.839,1.026,.061,ivory);
  g.pose();
  solid(0,(rear+z+.929)*.5,15.531,z+.927-rear,1.116);
  g.rod([-6.794,.275,z+1.12],[6.794,.275,z+1.12],.037,.04,brass,8);
  for(let j=-5;j<=5;j++){
    const x=j*1.157,t=z+1.639;
    b(x,.238,z+.949,.042,.093,.431,steel);
    disc(x,.021,t,.261,.157,.073,steel);
    disc(x,.082,t,.071,.069,.644,steel);
    disc(x,.606,t,.239,.279,.078,steel,14);
    disc(x,.662,t,.273,.298,.143,red,14);
    disc(x,.807,t,.289,.245,.037,cherry,14);
    solid(x,t,.456,.459,.842);
    if(j===-4||j===3||j===4)dinerGuest(x,t,.391,j===3?14:j===4?12:5,'dine',.028*j);
    else seats.push({x,z:t,y:.397,yaw:0,side:j>0?-1:1,kind:'counter'});
    const q=z+.537;
    if(j%3!==0){
      disc(x,1.087,q,.175,.188,.037,ivory);
      disc(x,1.121,q,.083,.087,.132,ivory);
      disc(x,1.249,q,.077,.074,.006,'#4b2921');
      for(let i=0;i<7;i++){
        const p=a=>[x+.092+.066*sin(a),1.18+.051*cos(a),q];
        g.rod(p(i*PI/7),p((i+1)*PI/7),.012,.012,ivory,4);
      }
    }else{
      b(x,1.224,q,.238,.273,.217,steel);
      for(let i=0;i<3;i++)b(x+.01*i,1.383,q+.014*i,.146,.106,.023,ivory,.082*i);
      for(let i of [-1,1])disc(x+.217*i,1.087,q,.057,.033,.262,i>0?cherry:'#fabc4b');
    }
    if(j%2===0){
      disc(x,2.481,z+.358,.019,.02,H-2.46,brass,5);
      disc(x,2.248,z+.358,.254,.084,.238,cherry,12);
      disc(x,2.216,z+.358,.259,.262,.049,steel,12);
      g.ball(x,2.233,z+.358,.206,.113,.206,warm,10,4);
    }
  }
  g.pose(-8.181,.061,3.939,PI/2);pastryStand(g,'tiles');g.pose();
  solid(-8.181,3.939,1.048,3.169,1.473);
  jukeCabinet(g,8.841,3.874,PI/2);
  r.jukebox=point(8.841,3.874);
  solid(8.841,3.874,.851,1.477,1.94);
}

function jukeCabinet(g,x,z,a){
  const oak='w#794235',red='#8f3437',steel=',#bb986c',ink='#152938',brite='*#ff9e5b';
  g.pose(x,.031,z,a);
  g.box(0,.676,0,1.276,1.351,.624,oak);
  g.rod([0,1.323,-.306],[0,1.323,.305],.641,.641,oak,24);
  g.rod([0,1.323,.304],[0,1.323,.366],.509,.509,red,24);
  g.box(0,.682,.318,1.142,1.27,.107,ink);
  for(let i=0;i<3;i++){
    const r=.628-.089*i,col=[brite,steel,'*#83ffc8'][i];
    const point=t=>[r*cos(t),1.328+r*sin(t),.346];
    for(let j=0;j<18;j++)g.rod(point(j*PI/18),point((j+1)*PI/18),.047,.047,col,6);
    for(let j of [-1,1])g.box(r*j,.721,.346,.084,1.273,.084,col);
  }
  for(let j=-5;j<=5;j++)g.box(j*.069,.527,.394,.029,.762,.036,steel);
  g.rod([0,1.326,.357],[0,1.326,.378],.353,.353,ink,20);
  g.rod([0,1.326,.374],[0,1.326,.397],.123,.123,brite,14);
  g.box(0,1.111,.394,.857,.291,.147,steel);
  g.label('RADIO',0,1.166,.472,.714,.146,0,'#ffce92',ink);
  for(let j=-4;j<=4;j++)g.box(j*.078,1.052,.476,.043,.053,.036,j%2?ink:brite);
  g.box(0,.086,0,1.419,.154,.843,ink);
  g.pose();
}
function jukePlayer(s,city,sound,notify){
  const r=city.rooms?.find(b=>b.jukebox);
  return {kind:'jukebox',label:'Change record',near:p=>r&&range2D(p,r.jukebox)<1.762&&p.y<1.81,
    quick(){
      s.jukebox=(s.jukebox+1)%3;
      sound.cue?.('bank');
      notify(['Jukebox off','Starling  ·  Nightwave','Starling  ·  Calypso FM'][s.jukebox]);
    }};
}

// The server works between the pass and the end patrons. Interrupt the
// round to come over to an occupied stool. Movement belongs to the session.
function restaurantStaff(rooms){
  const r=rooms?.find(b=>b.kind==='diner');
  let u=.4,speed=0,phase=0,yaw=PI;
  const rail=[.4,3.51,.33,-3.98,-1.58,3.81,1.596,-2.25];
  function step(p,dt,t,v){
    if(!r||abs(p.x-r.x)>74||abs(p.z-r.z)>74)return;
    const q=v?.seat?.kind==='counter'?v.seat:null;
    const aim=q?clamp(q.x-r.x+.283,-6.16,6.16):rail[floor(t/6.29)%rail.length];
    const d=aim-u,desired=clamp(d*3.26,-1.429,1.429);
    speed+=clamp(desired-speed,-dt*4.13,dt*4.13);
    u+=speed*dt;phase=(phase+abs(speed)*dt*4.23)%TAU;
    const target=PI-(q?-.154:0)-1.472*clamp(speed*1.681,-1,1);
    yaw+=nearAngle(yaw,target)*(1-Math.exp(-dt*6.38));
  }
  function draw(p,human,t){
    if(!r||abs(p.x-r.x)>71||abs(p.z-r.z)>71)return;
    const c=r.point(u,3.636,.031),walking=abs(speed)>.128;
    c.perch=true;
    human(c,9,yaw-r.a,walking?phase:t*1.092%TAU,clamp(abs(speed)/1.412),c.y,walking?'walk':'idle');
  }
  return {step,draw};
}
