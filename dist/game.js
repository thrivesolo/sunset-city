'use strict';
const carTitles={sport:'Vela GT',boat:'Marlin 42',sedan:'Aero S',taxi:'City Cab',suv:'Ridge LX',police:'Patrol'};
const paints=['#e72a15','#f2e8ca','#069d9c','#c2307c','#4378b8','#eeaf2d','#222f43','#b6d6e6','#823ed1'];
const HOME={x:5.9,z:61.64,yaw:0};
function game(city,sound,notify){
 const random=rng(987),{objects,bounds,ramps}=city,roster=[],crowd=[],pursuit=[],cache=new Map();
 const boats=city.boats.map(o=>({kind:'boat',x:o.x,z:o.z,y:o.y,yaw:PI-o.a,speed:0,steer:0,drift:0,body:o,home:[o.x,o.z,PI-o.a]}));
 const state={boats,hour:17.61,wet:.64,rain:0,elapsed:0,vehicle:null,ped:null,roster,crowd,pursuit,mode:0,heat:0,heatTime:0,pinned:0,station:0,enabled:true,camera:{},waypoint:null,dayCycle:true,looking:0,offset:0,tilt:0,started:false};
 let follow=-.27,camHeight=1.87,impact=0,brake=0,seatCooldown=0;
 const key=new Set(),down=(...codes)=>codes.some(k=>key.has(k)),dist=(p,q)=>hypot(p.x-q.x,p.z-q.z);
 function getG(name,fn){
  if(!cache.has(name)){let g=new Geometry();fn(g);cache.set(name,g)}
  return cache.get(name)
 }
 function auto(kind,color,x,z,yaw,route=null){
  let g=getG(kind+color,g=>makeCar(g,kind,color)),body=baseObject(g,x,z,-yaw,ground(x,z),3,182);
  let shadow=baseObject(getG('carShadow',g=>g.plane(0,0,3.63,7.42,0,'_#0a0811')),x,z,-yaw,.006,3,85);shadow.flat=shadow.decal=true;shadow.alpha=.91;
  let car={kind,color,x,z,yaw,y:ground(x,z),body,shadow,speed:0,steer:0,drift:0,vy:0,route,top:kind==='sport'?59:kind==='suv'?39:kind==='police'?53:46,blocked:0};
  body.car=car;
  body.motion=new Float32Array(4);body.vehicle=new Float32Array([0,1,0,0]);
  if(kind==='police'){
   car.bar=baseObject(getG('bar0',g=>bar(g,0)),x,z,0,0,3,175)
  }
  return car
 }
 function bar(g,j){
  for(let s of [-1,1])g.box(s*.322,1.695,.136,.553,.128,.246,(s>0)===!!j?(s>0?'!#ff1933':'!#47adff'):(s>0?'#851e30':'#13299d'))
 }
 function park(kind,paint,x,z,yaw){roster.push(auto(kind,paint,x,z,yaw))}
 state.vehicle=auto('sport',paints[0],HOME.x,HOME.z,HOME.yaw);roster.push(state.vehicle);
 park('sedan',paints[1],-6.85,41,PI);park('sport',paints[2],-6.88,18.6,PI);park('suv',paints[6],-6.8,-25,PI);park('taxi','#ffd136',-6.7,74,PI);
 for(let x of roadsX)for(let z=-244;z<=270;z+=96)if(x!==0||abs(z)>105){
   park(['sedan','suv','sport','taxi'][floor(random()*4)],paints[floor(random()*paints.length)],x===0?-6.91:x+6.91,z,x===0?PI:0)
 }
 // Traffic loops follow the inner lane in each direction.
 for(let i=0;i<52;i++){
   let island=i>=40,west=island?-768+floor(random()*2)*96:-384+floor(random()*4)*96,east=island?-576:min(0,west+N*(1+floor(random()*3)));
   let north=-(island?2:3)*N+floor(random()*3)*N,south=clamp(north+96*(2+floor(random()*4)),96,island?288:384);
   if(i%11===2){west=-672;east=-96;north=-192;south=192}
   if(i===0){west=-96;east=0;north=-192;south=96}
   const k=2.1,points=[[west+k,south-k],[west+k,north+k],[east-k,north+k],[east-k,south-k]];
   if(i%2){
    points.splice(0,4,[west-k,south+k],[east+k,south+k],[east+k,north-k],[west-k,north-k])
   }
   let j=i===0?2:floor(random()*4),a=points[j],b=points[(j+1)%4],f=random(),x=mix(a[0],b[0],f),z=mix(a[1],b[1],f);
   if(i===0){x=-2.1;z=24}
   let car=auto(['sedan','taxi','suv','sport','sedan'][i%5],paints[(i+1)%9],x,z,atan2(b[0]-a[0],a[1]-b[1]),{points,j:(j+1)%4,v:7+random()*7});
   if(roster.every(c=>dist(car,c)>7))roster.push(car)
 }
 for(let i=0;i<114;i++){
   let x=i<30?i%2?-12.7:14.25:roadsX[floor(random()*8)]+(random()>.5?-12:12),z=(random()-.5)*(x<-500?510:714);
   if(i===0)z=47;if(i===1)z=54;
   crowd.push({x,z,base:x,seed:1+i%12,motion:random()*TAU,dir:i%3?1:-1,pace:.9+random()*.7,limit:x<-500?275:372})
 }
 function clearAt(x,z,r,y=.1){
  if(!land(x,z,r))return false;
  for(let b of bounds)if(abs(x-b.x)<b.w+r&&abs(z-b.z)<b.d+r&&y<b.h)return false;
  return true
 }
 function move(p,dx,dz,r){
   let x=p.x+dx,z=p.z+dz;
   if(clearAt(x,z,r,p.y)){p.x=x;p.z=z;return true}
   let sx=clearAt(x,p.z,r,p.y),sz=clearAt(p.x,z,r,p.y);
   if(sx&&(!sz||abs(dx)>abs(dz)))p.x=x;else if(sz)p.z=z;
   return (sx&&abs(dx)>abs(dz)*1.8)||(sz&&abs(dz)>abs(dx)*1.8)
 }
 function bump(force){
   if(impact<=0){impact=.27;sound.impact(clamp(force/24))}
 }
 function heat(amount){
   state.heat=min(5,state.heat+amount);state.heatTime=16+state.heat*3;
   if(amount)notify(state.heat===1?'Police alerted':'Pursuit intensified');
 }
 function ai(c,dt){
   let route=c.route,[x,z]=route.points[route.j],dx=x-c.x,dz=z-c.z,l=hypot(dx,dz),v=route.v;
   if(l<.3){c.x=x;c.z=z;route.j=(route.j+1)%4;return}
   let sx=dx/l,sz=dz/l;
   for(let other of roster){
     if(other===c)continue;
     let u=other.x-c.x,w=other.z-c.z,along=u*sx+w*sz;
     if(along>0&&along<10&&abs(u*sz-w*sx)<1.95)v=min(v,max(0,(along-5.1)*2))
   }
   if(state.ped&&dist(c,state.ped)<6)v=0;
   c.blocked=v<.1?c.blocked+dt:0;
   if(c.blocked>7&&dist(c,player())>36)v=4;
   c.speed=mix(c.speed,v,clamp(dt*(v<c.speed?9:2)));
   c.yaw+=nearAngle(c.yaw,atan2(sx,-sz))*clamp(dt*12);
   c.x+=sx*min(l,c.speed*dt);c.z+=sz*min(l,c.speed*dt);c.y=ground(c.x,c.z)
 }
 function player(){return state.vehicle||state.ped}
 function closest(){
   if(state.vehicle)return null;
   return roster.concat(boats).filter(c=>dist(c,state.ped)<(c.kind==='boat'?8.6:4.55)&&abs(c.speed)<5).sort((a,b)=>dist(a,state.ped)-dist(b,state.ped))[0]
 }
 function enter(){
   if(seatCooldown>0)return;
   let car=state.vehicle;
   if(car){
    if(abs(car.speed)>4){notify('Slow down to exit');return}
    if(car.kind==='boat'){
      let x=car.x-4.6*cos(car.yaw),z=car.z-4.6*sin(car.yaw);
      car.speed=0;state.vehicle=null;state.ped={x,z,y:-1.82,swim:true,yaw:car.yaw,speed:0,vy:0,phase:0,pace:0};
      state.mode=0;state.offset=state.tilt=0;follow=car.yaw;seatCooldown=.25;notify('Swim  ·  Hold Shift for speed');return
    }
    for(let ang of [-PI/2,PI/2,PI,0]){
     let x=car.x+sin(car.yaw+ang)*(abs(ang)===PI/2?1.86:3.25),z=car.z-cos(car.yaw+ang)*(abs(ang)===PI/2?1.86:3.25);
     if(!clearAt(x,z,.38)||roster.some(c=>c!==car&&hypot(x-c.x,z-c.z)<1.8))continue;
     car.speed=0;car.steer=car.drift=0;state.vehicle=null;state.ped={x,z,y:ground(x,z),yaw:car.yaw,speed:0,vy:0,phase:0,pace:0};
     state.mode=0;state.offset=0;state.tilt=0;follow=car.yaw;sound.door();seatCooldown=.26;return
    }
    notify('Find space to open the door');return
   }
   car=closest();if(!car){notify(state.ped.swim?'Swim closer to a boat':'Move closer to a stopped car');return}
   if(car.route)heat(1);
   car.route=null;car.speed=0;state.vehicle=car;state.ped=null;state.offset=0;state.tilt=0;follow=car.yaw;
   if(car.kind!=='boat')sound.door();seatCooldown=.3;notify(carTitles[car.kind])
 }
 function reset(caught=false){
   let p=player(),x=roadsX.reduce((a,b)=>abs(b-p.x)<abs(a-p.x)?b:a)+2.12,z=clamp(round(p.z/N)*N+29,x<-500?-258:-350,x<-500?258:350);
   if(p.kind==='boat'){
      [p.x,p.z,p.yaw]=p.home;p.speed=p.steer=0;state.offset=state.tilt=0;follow=p.yaw;
      Object.assign(p.body,{x:p.x,z:p.z,a:PI-p.yaw});notify('Back at the mooring');return
   }
   if(caught){x=5.1;z=65}
   if(!land(x,z,1)){x=HOME.x;z=HOME.z}
   for(let i=0;i<14&&roster.some(c=>c!==p&&hypot(x-c.x,z-c.z)<5.5);i++)z+=z<0?6:-6;
   Object.assign(p,{x,z,y:ground(x,z),yaw:0,vy:0,speed:0,drift:0,steer:0});state.tilt=state.offset=follow=0;
   if(caught){pursuit.length=0;state.heat=state.heatTime=state.pinned=0}
   notify(caught?'Busted  ·  Back on Ocean Drive':'Back on the road')
 }
 function inBay(x,z){return x>-960&&x<310&&abs(z)<590}
 function sail(p,dt){
   const gas=+down('KeyW','ArrowUp')-down('KeyS','ArrowDown'),turn=+down('KeyD','ArrowRight')-down('KeyA','ArrowLeft');
   p.speed=clamp(p.speed+gas*(p.speed*gas<0?14:8.4)*dt,-10,34);
   p.speed=Math.sign(p.speed)*max(0,abs(p.speed)-dt*(down('Space')?13:.55+.065*abs(p.speed)));
   p.steer=mix(p.steer,turn,min(1,dt*4.2));let yaw=p.yaw+p.steer*dt*(p.speed<0?-1:1)*(1.37-abs(p.speed)*.016);
   const x=p.x+sin(yaw)*p.speed*dt,z=p.z-cos(yaw)*p.speed*dt;
   if(!inBay(x,z)||[-5,0,5].some(l=>land(x+l*sin(yaw),z-l*cos(yaw),-2.6))||boats.some(b=>b!==p&&hypot(b.x-x,b.z-z)<8)){
    p.speed*=-.24;p.yaw=yaw
   }else{p.x=x;p.z=z;p.yaw=yaw}
   p.y=-.42+.075*sin(2.5*state.elapsed);
   Object.assign(p.body,{x:p.x,z:p.z,a:PI-p.yaw,y:p.y})
 }
 function drive(p,dt){
   let s=abs(p.speed),turn=+down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),gas=+down('KeyW','ArrowUp')-down('KeyS','ArrowDown'),slide=down('Space');
   let groundLevel=ground(p.x,p.z);
   for(let q of ramps)if(abs(q.x-p.x)<3.4&&abs(q.z-p.z)<5.1)groundLevel=.15+.198*(5+q.z-p.z);
   let airborne=p.y>groundLevel+.055;
   if(!airborne){
    let thrust=gas*p.speed<0?24:gas<0?9:p.kind==='sport'?13:10;
    if(gas)p.speed+=gas*thrust*dt;
    p.speed=Math.sign(p.speed)*max(0,abs(p.speed)-dt*(slide?15:gas?.25+s*.034:2.2+.065*s));
    let maxSpeed=p.x>23?16:p.top;
    if(p.speed>maxSpeed)p.speed=max(maxSpeed,p.speed-dt*20);
    p.speed=clamp(p.speed,-13,p.top);
    p.steer=mix(p.steer,turn,clamp(8*dt));p.drift=mix(p.drift,slide?p.steer*.63:0,clamp(dt*(slide?4.7:3)));
    p.yaw+=p.steer*Math.sign(p.speed)*min(1,s/4)*(2.38/(1+s*.029)+(slide?.83:0))*dt;
   }
   let facing=p.yaw-p.drift,dx=sin(facing)*p.speed*dt,dz=-cos(facing)*p.speed*dt;
   if(!move(p,dx,dz,1.05)){
    if(s>3)bump(s);p.speed*=-.24;p.drift=0
   }
   for(let c of roster){
    if(c===p||abs(c.y-p.y)>1.4||abs(c.x-p.x)>5||abs(c.z-p.z)>5)continue;
    let dx=p.x-c.x,dz=p.z-c.z,l=hypot(dx,dz)||.01,extent=2.04+2.44*abs((dx*sin(c.yaw)-dz*cos(c.yaw))/l)**3;
    if(l<extent){
      let f=extent-l+.025;
      if(clearAt(p.x+f*dx/l,p.z+f*dz/l,1)){p.x+=f*dx/l;p.z+=f*dz/l}
      if(s>5&&impact<=0){if(s>9)heat(1);bump(s)}
      if(p.speed*(dx*sin(facing)-dz*cos(facing))<0)p.speed*=-.28;
      if(c.route)c.speed*=.45
    }
   }
   p.vy-=19*dt;p.y+=p.vy*dt;
   if(p.y<=groundLevel){p.y=groundLevel;p.vy=groundLevel>.24&&p.speed>5?min(10,abs(cos(p.yaw))*p.speed*.225):0}
   brake=+(slide||gas<0);
 }
 function walk(p,dt){
   let side=+down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),forward=+down('KeyW','ArrowUp')-down('KeyS','ArrowDown'),fast=down('ShiftLeft','ShiftRight');
   p.pace=(side||forward)?fast?2:1:0;p.speed=p.pace===2?6.75:p.pace?2.65:0;
   if(p.pace){
    let dir=follow+state.offset+atan2(side,forward);
    p.yaw+=nearAngle(p.yaw,dir)*clamp(dt*15);p.phase+=p.speed*dt*(fast?2.95:4);
    if(p.swim)p.speed*=.68;
    let oldX=p.x,oldZ=p.z,dx=sin(dir)*dt*p.speed,dz=-cos(dir)*dt*p.speed;
    if(!land(p.x+dx,p.z+dz,.37)){
      if(inBay(p.x+dx,p.z+dz)){p.x+=dx;p.z+=dz}
    }else move(p,dx,dz,.36);
    for(let c of roster){
     let x=p.x-c.x,z=p.z-c.z;
     if(abs(x*cos(c.yaw)+z*sin(c.yaw))<1.275&&abs(x*sin(c.yaw)-z*cos(c.yaw))<2.54&&p.y<c.y+1.17){p.x=oldX;p.z=oldZ}
    }
   }
   let water=!land(p.x,p.z);if(water&&!p.swim)notify('Swim near a boat and press F to board');
   p.swim=water;
   if(water){p.y=-1.79+.035*sin(state.elapsed*3.6);p.vy=0;return}
   let y=ground(p.x,p.z);
   for(let q of ramps)if(abs(q.x-p.x)<3.4&&abs(q.z-p.z)<5)y=.15+.198*(q.z+5-p.z);
   if(down('Space')&&p.y<=y+.01)p.vy=5.7;
   p.vy-=15*dt;p.y=max(y,p.y+p.vy*dt);if(p.y===y)p.vy=0
 }
 function police(dt){
   let p=player();
   if(!state.heat)return;
   let closest=Infinity;
   if(pursuit.length<min(4,state.heat)){
    let x=roadsX.reduce((a,b)=>abs(a-p.x)<abs(b-p.x)?a:b)+2.3,z=p.z+(cos(p.yaw)>0?1:-1)*(33+9*pursuit.length);
    if(!land(x,z,1))z=p.z-(z-p.z);
    if(land(x,z,1))pursuit.push(auto('police','#172544',x,z,atan2(p.x-x,z-p.z)))
   }
   for(let c of pursuit){
    let dx=p.x-c.x,dz=p.z-c.z,l=hypot(dx,dz);
    closest=min(l,closest);
    let head=atan2(dx,-dz),target=head;
    if(l>6&&!clearAt(c.x+sin(head)*5,c.z-cos(head)*5,1)){
      target=abs(dx)>abs(dz)?Math.sign(dx)*PI/2:dz>0?PI:0;
      if(!clearAt(c.x+sin(target)*4,c.z-cos(target)*4,1))target=abs(dx)>abs(dz)?dz>0?PI:0:Math.sign(dx)*PI/2
    }
    c.yaw+=clamp(nearAngle(c.yaw,target),-dt*3.6,dt*3.6);
    c.speed=mix(c.speed,clamp((l-3.5)*1.55,0,29+state.heat*4),clamp(2*dt));
    if(l>3.5&&!move(c,sin(c.yaw)*dt*c.speed,-cos(c.yaw)*dt*c.speed,1))c.speed=0;
    c.y=ground(c.x,c.z)
   }
   state.pinned=closest<5&&abs(p.speed)<2.6?state.pinned+dt:max(0,state.pinned-1.6*dt);
   if(state.pinned>4.5){reset(true);return}
   state.heatTime-=dt*(closest<12?.09:closest<33?.64:1.5);
   if(state.heatTime<=0){state.heat=state.pinned=0;pursuit.length=0;notify('Pursuit evaded')}
 }
 function step(dt){
   state.elapsed+=dt;impact-=dt;seatCooldown-=dt;state.looking-=dt;
   if(state.started&&state.dayCycle)state.hour=(state.hour+dt/52)%24;
   let p=player();
   if(p.kind==='boat')sail(p,dt);else if(state.vehicle)drive(p,dt);else walk(p,dt);
   for(let c of roster)if(c.route)ai(c,dt);
   for(let c of roster)c.spin=((c.spin||0)+dt*c.speed/(c.kind==='sport'?.363:c.kind==='suv'?.396:.337))%TAU;
   for(let w of crowd){
    w.z+=w.dir*w.pace*dt;if(abs(w.z)>w.limit)w.dir=-Math.sign(w.z);
    w.motion+=dt*w.pace*4.3;
    let d=dist(w,p);if(d<4.3&&state.vehicle)w.x+=Math.sign(w.x-p.x||1)*dt*3.8;
    else w.x=mix(w.x,w.base,dt*1.2)
   }
   police(dt);
   if(state.waypoint&&dist(p,state.waypoint)<7){state.waypoint=null;notify('Waypoint reached')}
   if(down('KeyQ')&&!state.vehicle)state.offset-=2*dt;
   if(down('KeyE')&&!state.vehicle)state.offset+=2*dt;
   if(state.vehicle&&state.looking<0&&abs(p.speed)>.7){
    follow+=nearAngle(follow,p.yaw-p.drift*.38)*min(1,dt*5.3);
    state.offset+=nearAngle(state.offset,0)*min(1,dt*4);
    state.tilt*=1-min(1,dt*3)
   }
 }
 function camera(dt,aspect){
   let p=player(),car=state.vehicle,far=state.mode===1,hood=state.mode===2;
   let yaw=(hood?p.yaw:follow)+state.offset+(down('KeyV')?PI:0);
   let zoom=clamp((1.48-aspect)*.65,0,.8);
   let distance=hood?(car ? .49 : 0):car?(far?9.6:6.23)+zoom*3.1:far?5.85:3.55;
   let y=car?(hood?1.45:far?3.68:1.93+zoom*.38):(hood?1.73:far?2.45:1.84);
   if(p.kind==='boat'){distance=hood?0:far?25:17;y=hood?4.65:far?9:6.25}
   if(p.swim)y=hood?2.05:far?4.85:3.19;
   let offset=hood?0:car?0:.43;
   camHeight=mix(camHeight,y+p.y,min(1,dt*16));
   let x=p.x+cos(yaw)*offset,z=p.z+sin(yaw)*offset;
   if(!hood){
    for(let k=.38;k<distance;k+=.27){
      let a=x-sin(yaw)*k,b=z+cos(yaw)*k;
      if(bounds.some(t=>t.w>1&&t.h>camHeight&&abs(t.x-a)<t.w+.3&&abs(t.z-b)<t.d+.3)){distance=max(.42,k-.36);break}
    }
   }
   state.camera={pos:[x-sin(yaw)*distance,camHeight-state.tilt*(hood?0:distance*.74),z+cos(yaw)*distance],pitch:(hood?-.062:car?far?-.194:-.083:far?-.178:-.13)+state.tilt,yaw,fov:(car?1.04:1.02)+min(.106,abs(p.speed)*.0024)+zoom*.3};
   if(car&&p.kind!=='boat')state.camera.headlamp=[p.x,p.z,sin(p.yaw),-cos(p.yaw)];
   state.camera.subject=[p.x,p.y+1.16,p.z];state.camera.speed=abs(p.speed);
   state.camera.patrol=pursuit.some(c=>dist(c,p)<16)?1:0;
   return state.camera
 }
 function scene(){
   let p=player(),out=p.kind==='boat'&&state.mode===2?objects.filter(o=>o!==p.body):objects.slice();
   // Coastal gulls circle offshore, alternately flapping and gliding.
   for(let i=0;i<15;i++){
    let phase=state.elapsed*.22+i*1.847,group=floor(i/5),x=34+21*cos(phase)+group*4,z=-64+sin(phase)*22+(group===1?-165:group===2?245:0);
    if(hypot(x-p.x,z-p.z)>206)continue;
    let pose=round(3+sin(phase*39)*3*clamp(2.1*sin(phase*3)));
    let gull=getG('gull'+pose,g=>{
     for(let s of [-1,1]){
       g.tri([0,0,-.24],[s*.46,.19,-.059],[0,0,.19],'#fff2d9');
       g.tri([0,0,.19],[s*.46,.19,-.059],[s*.93,.09+.067*(pose-3),.19],'#52425e')
     }
    });
    out.push(baseObject(gull,x,z,-phase,12+i%5*1.04+sin(phase)*1.2,1,205))
   }
   if(p.kind==='boat'&&abs(p.speed)>2){
    let wake=getG('wake',g=>{
     let r=rng(909);
     for(let s of [-1,1])for(let i=0;i<61;i++){
       let z=5+r()*16,x=(1.8+(z-5)*.35+1.1*r())*s;
       g.plane(x,z,.16+r()*.57,.48+r()*1.5,.06,i%2?'#b4efdf':'#78dbd6')
     }
    });
    let w=baseObject(wake,p.x,p.z,-p.yaw,-.42,24,82);w.flat=true;out.push(w)
   }
   for(let c of roster.concat(pursuit)){
     if(dist(c,p)>195)continue;
     c.body.self=c===p;
     c.body.vehicle[0]=c===p?brake:c.braking?1:0;
     c.body.vehicle[1]=+(!!c.route||c===p||!!c.bar);
     c.body.motion.set([c.spin||0,(c.steer||0)*.43,c.pitch||0,c.roll||0]);
     for(let o of [c.body,c.shadow,c.bar]){
      if(!o)continue;
      o.x=c.x;o.z=c.z;o.a=-c.yaw;o.y=o===c.shadow?ground(c.x,c.z)+.035:c.y;
      if(o===c.bar){let i=floor(state.elapsed*8)%2;o.g=getG('bar'+i,g=>bar(g,i));o.mesh=null}
      if(c!==state.vehicle||state.mode!==2||o===c.shadow)out.push(o)
     }

   }
   function human(c,seed,yaw,phase,pace,y){
    let f=pace?floor(phase/TAU*(seed?10:20))%(seed?10:20):0;
    let g=getG('person'+seed+'-'+pace+'-'+f,g=>person(g,seed,f*TAU/(seed?10:20),pace));
    out.push(baseObject(g,c.x,c.z,-yaw,y,2,87));
    if(y<-.5)return;
    let sh=baseObject(getG('feet',g=>g.plane(0,0,1.14,.88,0,'_#302739')),c.x,c.z,-yaw,ground(c.x,c.z)+.021,2,70);
    sh.flat=sh.decal=true;out.push(sh)
   }
   if(state.ped&&state.mode!==2)human(p,0,p.yaw,p.phase,p.pace,p.y);
   for(let w of crowd)if(dist(w,p)<85)human(w,w.seed,w.dir===1?PI:0,w.motion,1,ground(w.x,w.z));
   return out
 }
 function action(code){
   state.started=true;
   if(code==='KeyF')enter();
   if(code==='KeyC'){state.mode=(state.mode+1)%3;state.tilt=state.offset=0;follow=player().yaw;notify(['Chase camera','Wide camera',state.vehicle?.kind==='boat'?'Deck camera':state.vehicle?'Hood camera':'First person'][state.mode])}
   if(code==='KeyH'&&state.vehicle)sound.horn();
   if(code==='KeyR'){state.station=(state.station+1)%3;notify(['Radio off','93.7  ·  Nightwave','106.2  ·  Calypso FM'][state.station])}
   if(code==='KeyT')reset();
   if(code==='KeyL'){state.hour=state.hour<8?12:state.hour<16?17.78:state.hour<19?22:7.3;notify(state.hour<8?'Morning':state.hour<16?'Midday':state.hour<19?'Golden hour':'Night')}
 }
 return {state,key,action,player,step,scene,camera,closest,reset,down}
}
