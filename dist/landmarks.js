'use strict';
// Small sets on existing lots. Geometry is local to its anchor and all
// light positions are transformed by the same pose in the render pass.
function stringLights(g,a,b,count,hang=.61){
  const point=t=>[mix(a[0],b[0],t),mix(a[1],b[1],t)-hang*t*(1-t)*4,mix(a[2],b[2],t)];
  let last=a;
  for(let i=1;i<=count;i++){
    const pt=point(i/count),[x,y,z]=pt;
    g.rod(last,pt,.017,.017,'#253137',4);
    if(i<count){
      g.rod(pt,[x,y-.124,z],.036,.044,'#33312e',5);
      g.ball(x,y-.183,z,.079,.099,.079,i%3?'*#ffcf85':'*#fff0bd',5,3);
      (g.bulbs??=[]).push([x,y-.21,z,.99,1,.622,.261,.69]);
    }
    last=pt;
  }
}
function pierGateway(g){
  const edge='#13616b',navy='#172f44',cream='#ffe4bd',red='#dd5448';
  const warm='*#ffcb82',ice='*#33e7ea';
  g.glow=[13,83,46,29];
  for(let side of [-1,1]){
    const x=side*6.404;
    g.box(x,.458,0,1.226,.916,1.217,edge);
    g.box(x,3.175,0,.691,5.184,.66,cream);
    g.box(x,3.285,.352,.384,4.741,.06,red);
    g.box(x,3.165,.393,.118,4.443,.028,warm);
    g.box(x,5.692,0,1.043,.336,.982,edge);
    g.rod([x,5.81,0],[x,6.186,0],.217,.132,navy,8);
    g.ball(x,6.312,0,.273,.319,.273,warm,10,7);
    for(let n=0;n<3;n++){
      const w=4.08-n*.41;
      g.box(side*(7.06-w*.5),5.164+n*.353,0,w,.289,.525,edge);
      g.box(side*(7.06-w*.5),5.193+n*.353,.277,w,.09,.049,ice);
    }
    for(let i=1;i<=8;i++){
      const a=i*PI/19,b=(i+1)*PI/19;
      const p=(angle,r)=>[r*sin(angle)*side,6.02+r*cos(angle),-.071];
      g.quad(p(a,1.731),p(b,1.731),p(b,1.473),p(a,1.473),i%2?cream:warm);
    }
    for(let k=0;k<10;k++){
      let x=side*(.25+.467*k);
      g.ball(x,4.992,.408,.063,.066,.067,'*#ffeca9',6,4);
    }
  }
  g.rod([0,6.171,-.298],[0,6.171,.031],1.482,1.482,navy,32);
  g.rod([0,6.171,.031],[0,6.171,.126],1.247,1.247,'!#ff9d4d',32);
  for(let k=0;k<3;k++)g.box(0,6.425+k*.258,.146,2.498-k*.275,.057,.054,navy);
  g.box(0,5.57,0,9.767,1.397,.713,red);
  g.box(0,5.573,.002,9.57,1.267,.734,cream);
  g.box(0,5.573,.003,9.441,1.162,.751,navy);
  g.label('SUNDIAL PIER',0,5.561,.405,9.23,1.08,0,'#fff0b7',navy);
  g.label('CORAL BAY',0,5.561,-.402,8.94,1.02,PI,'#ffe8ac',navy);
}

function pierBooth(g,booth){
  const wall=booth?'#c24737':'#188481',wood='#b77843',cream='#fce2bc',navy='#173243';
  g.glow=[9,115,72,45];
  g.box(0,.231,0,5.51,.39,4.91,wood);
  g.box(0,.991,0,4.93,1.26,4.17,wall);
  g.box(0,1.534,0,5.19,.132,4.56,cream);
  g.box(0,1.606,0,5.31,.094,4.72,wood);
  g.box(0,2.411,0,4.867,1.58,4.026,'}#34444f');
  for(let s of [-1,1]){
    for(let t of [-1,1]){
      g.box(s*2.417,2.258,t*1.941,.17,2.049,.179,cream);
      g.box(s*1.246,2.264,t*2.102,.116,1.74,.118,cream);
    }
    g.box(s*2.87,.184,0,.363,.281,4.8,cream);
    g.box(s*2.532,2.616,2.096,.187,.65,.212,'*#ffe1a1');
  }
  for(let j=-6;j<=6;j++)g.box(j*.368,.95,2.095,.057,1.073,.053,cream);
  g.box(0,3.288,0,5.631,.29,4.896,navy);
  g.box(0,3.433,0,5.738,.089,4.972,'*#ffdf94');
  for(let i=0;i<14;i++){
    let l=-2.8+i*.4;
    g.quad([l,3.46,2.405],[l+.4,3.46,2.405],[l+.307,4.532,1.504],[l+.092,4.532,1.504],i%2?cream:wall);
    g.quad([l,3.46,-2.405],[l+.4,3.46,-2.405],[l+.307,4.532,-1.504],[l+.092,4.532,-1.504],i%2?wall:cream);
  }
  for(let s of [-1,1])g.quad([s*2.846,3.449,-2.46],[s*2.846,3.449,2.46],
    [s*2.681,4.502,1.52],[s*2.681,4.502,-1.52],wall);
  g.box(0,4.512,0,5.429,.142,3.16,navy);
  g.box(0,3.92,2.41,4.53,.935,.297,cream);
  g.label(booth?'TICKETS':'SALT & LIME',0,3.93,2.572,4.35,.771,0,'#ffeebf',navy);
}

function pierRail(g,length=38.2,high=true){
  const wood='w#b8784f',blue='#304350',n=Math.ceil(length/2.07),step=length/n;
  g.box(0,.447,0,length,.075,.084,blue);
  g.box(0,.762,0,length,.073,.078,blue);
  g.box(0,1.118,0,length+.094,.155,.189,wood);
  g.box(0,.079,0,length+.06,.093,.181,wood);
  g.box(0,-.182,0,length,.312,.358,'w#875032');
  g.box(0,-.391,0,length,.038,.368,'#4f332e');
  for(let j=0;j<=n;j++){
    const x=-length/2+j*step;
    g.box(x,.536,0,.117,1.131,.116,blue);
    if(j%2===0){
      g.rod([x,-5,0],[x,.055,0],.188,.188,'w#623c35',9);
      for(let y of [-.397,-.736])g.rod([x,y,0],[x,y+.056,0],.206,.206,blue,9);
    }
  }
  if(!high)return;
  const lamps=Math.ceil(length/6.55);
  for(let i=0;i<=lamps;i++){
    const x=length*(i/lamps-.5);
    g.rod([x,-.831,0],[x,3.812,0],.151,.081,wood,8);
    g.rod([x,3.736,0],[x,3.897,0],.119,.111,'*#ffdb94',8);
    if(i!==lamps)stringLights(g,[x,3.688,0],[x+length/lamps,3.688,0],6);
  }
}
function pierDetails(stand,geo,metal,props){
  const gate=stand(geo(pierGateway),28.21,-76,-PI/2,.161,9,228);
  const cable=new Geometry(),rail=geo(pierRail);
  for(let s of [-1,1]){
    stand(rail,80,-76+s*19.288,0,.142,21,208,38.4,.19,1.61);
    props.push({x:gate.x,z:gate.z+s*6.404,w:.63,d:.63,h:6.1});
    stand(geo(pierBooth,s>0),65.532,-76+s*12.287,s>0?PI:0,.128,5,207,5.51,4.87,4.58);
    stand(metal,95,-76+s*10.92,0,.122,4,195,.371,.371,4);
    for(let j=0;j<5;j++){
      const f=-16.575+6.63*j;
      stringLights(cable,[f,3.474,6.85*s],[f+6.63,3.474,6.85*s],6,.515);
    }
    for(let j=0;j<4;j++)stand(metal,72.98+7.61*j,-76+s*17.04,0,.134,4,193,.36,.36,4);
  }
  // The wider apron wraps around the wheel. Its outer rail turns back
  // to the smaller casting platform rather than closing off the approach.
  const side=geo(pierRail,11.98,true),returnRail=geo(pierRail,3.54,false);
  for(let s of [-1,1]){
    for(let x of [61.19,98.81])stand(side,x,-76+s*13.281,PI/2,.137,8,206,12,.18,1.52);
    stand(returnRail,100.55,-76+s*7.282,0,.141,4,205,3.56,.16,1.52);
    props.push({x:42.47,z:-76+s*7.252,w:18.66,d:.092,h:1.52});
  }
  stand(geo(pierRail,14.57,false),102.278,-76,PI/2,.142,9,229,14.64,.19,1.52);
  stand(cable,41.575,-76,0,.134,20,218);
}

// Seat centres follow the same 24 suspended gondolas as the wheel mesh.
// Keep the player on the platform while the view rides. Dismounting can
// never drop the pedestrian into the bay or alter their waypoint.
function wheelRide(objects){
  const wheel=objects.find(o=>o.g.wheel);
  const speed=.081,spacing=TAU/24;
  function near(p){
    return wheel&&!p.kind&&!p.swim&&abs(p.vy)<.06&&
      p.x>=wheel.x-24.48&&p.x<=wheel.x-13.61&&abs(p.z-wheel.z)<6.31;
  }
  function board(time){
    const angle=round((PI+time*speed)/spacing)*spacing;
    return {angle,start:time,end:time+TAU/speed,view:0};
  }
  function occupants(p,time,ride,human){
    if(!wheel||abs(p.x-wheel.x)>84||abs(p.z-wheel.z)>84)return;
    const s=sin(wheel.a),c=cos(wheel.a);
    for(let n=0;n<24;n++){
      const player=ride&&abs(nearAngle(n*spacing,ride.angle))<.01;
      if(!player&&n%4!==1)continue;
      const angle=n*spacing-time*speed;
      const x=18.45*sin(angle)+(player?-.217:.291),side=player||n%8===1?1:-1;
      const seat={x:wheel.x+x*c+.132*s*side,z:wheel.z-x*s+.132*c*side,perch:true};
      const height=wheel.y+22.95+18.45*cos(angle);
      human(seat,player?0:5+n%7,(side===1?PI:0)-wheel.a,time*.611+n,0,height-2.167,'observe');
    }
  }
  function camera(ride,time,offset,tilt,aspect,photo,otherSide){
    const angle=ride.angle-time*speed;
    const x=18.45*sin(angle),base=wheel.y+22.95+18.45*cos(angle);
    const sn=sin(wheel.a),cs=cos(wheel.a);
    const seat=[wheel.x+x*cs,base-1.208,wheel.z-x*sn];
    const side=otherSide?-1:1;
    const height=clamp((base-4.3)/36.9);
    const baseYaw=PI-wheel.a+side*(.324+.263*height)+(side<0?PI:0);
    let yaw=baseYaw+clamp(offset,-1.143,1.143),pitch=-.019-height*.259+tilt;
    const zoom=clamp((1.36-aspect)*.644);
    let pos=[seat[0]+sn*1.969*side,seat[1]+.097,seat[2]+cs*1.969*side];
    let fov=1.069+.27*zoom;
    let rail={x:seat[0]+sn*.431*side,z:seat[2]+cs*.431*side,y:seat[1]-.091*height,a:wheel.a+(side<0?PI:0)};
    if(photo||ride.view){
      rail=null;
      yaw=photo?photo.yaw:baseYaw+PI+.088-height*.301+offset;
      const distance=photo?photo.distance:5.17+zoom*2.29;
      const lift=photo?photo.height:.521;
      const aim=photo?photo.tilt:tilt-height*.073;
      const arm=max(.1,distance*cos(aim));
      pos=[seat[0]-sin(yaw)*arm,max(.879,seat[1]+lift-distance*sin(aim)),seat[2]+cos(yaw)*arm];
      pitch=atan2(seat[1]-pos[1],arm);
      fov=photo?photo.fov:1.16+zoom*.17;
    }
    return {pos,yaw,pitch,fov,subject:seat,hideSubject:true,speed:0,rail};
  }
  return {near,board,camera,occupants};
}
function wheelRail(g){
  const bar=',#a8b8c6',paint='%#186073';
  // The front safety rail sits outside the glazed pod.
  g.rod([-1.334,-.44,2.279],[1.334,-.44,2.279],.027,.027,bar,9);
  g.rod([-1.334,-.483,2.279],[1.334,-.483,2.279],.019,.019,paint,8);
  for(let side of [-1,1]){
    const x=1.291*side;
    g.rod([x,-.763,2.273],[x,.732,2.273],.034,.034,bar,8);
    g.rod([x,-.441,2.263],[x,-.441,1.01],.029,.029,bar,8);
    g.box(x,-.441,2.271,.091,.093,.091,paint);
  }
  g.box(0,-.746,2.216,2.66,.164,.144,paint);
}
