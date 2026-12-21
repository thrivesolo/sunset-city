'use strict';
const $=id=>document.getElementById(id),rad=(ctx,x,y,r)=>{ctx.beginPath();ctx.arc(x,y,r,0,TAU)};
function cityMap(city){
 let canvas=document.createElement('canvas');canvas.width=canvas.height=2048;
 let c=canvas.getContext('2d');c.setTransform(2,0,0,2,1720,1024);
 function rect(x,z,w,h,color){c.fillStyle=color;c.fillRect(x,z,w,h)}
 for(let delta=15;delta>=0;delta-=5){
   let fill=delta===15?'#225673':delta===10?'#276c86':delta===5?'#368294':'#20243b';
   rect(-407-delta,-419-delta,456+2*delta,838+2*delta,fill);rect(-801-delta,-321-delta,258+2*delta,642+2*delta,fill)
 }
 rect(18,-419,31,838,'#a78370');rect(22,-83,80,14,'#a2837d');rect(61,-96,39,39,'#b18a76');
 for(let [x,z] of [[-144,144],[-240,-48],[-720,-48]])rect(x-34,z-34,68,68,'#236054');
 for(let [x,z,w,d] of city.mapFootprints)rect(x-w/2,z-d/2,w,d,'#313650');
 for(let p of [10.2,7.4]){
   let fill=p>10?'#171e35':'#9fa9bf';
   for(let x of roadsX){let limit=x<-500?288:384;rect(x-p,-limit-p,p*2,2*(limit+p),fill)}
   for(let z=-384;z<=384;z+=96){
    rect(-384-p,z-p,384+2*p,2*p,fill);
    if(abs(z)<=288)rect(-768-p,z-p,192+2*p,p*2,fill);
    if(bridges.includes(z))rect(-576-p,z-p,192+2*p,p*2,fill)
   }
 }
 rect(-4.4,-389,8.8,778,'#e3e2e1');rect(-628,110,8,160,'#777e93');
 return canvas
}
function mapArtist(city,sim){
 const bg=cityMap(city),s=sim.state;
 const iconPaths={
  wheel:'M0 -10A9 9 0 1 1 -.01 -10 M0 -9V7 M-9 0H9 M-6 -7L6 6 M-6 6L6 -7 M-6 10L0 -1L6 10',
  palm:'M-4 10Q2 4 0 -4 Q-7 -1 -9 4Q-11 -4 0 -4 Q-6 -9 -11 -6Q-5 -12 0 -4 Q2 -12 9 -9Q4 -8 0 -4 Q10 -6 10 2Q6 -3 0 -4 Q6 -1 4 5Q3 1 0 -4',
  car:'M-10 5V-1L-7 -2L-5 -6H5L7 -2L10 -1V5ZM-7 -2H7M-9 5V7M9 5V7M-7 1H-5M7 1H5',
  anchor:'M0 -4a3 3 0 1 0 -.01 0M0 -4V9M-5 -2H5M-9 1Q-8 8 0 9Q8 8 9 1M-9 1L-5 4M9 1L5 4',
  city:'M-9 8V-4H-3V8M-3 -4V-9H4V8M4 -1H9V8ZM-10 8H10',
  plane:'M0 -10L2 -8V-2L10 3V5L2 2V7L5 9V10L0 9L-5 10V9L-2 7V2L-10 5V3L-2 -2V-8Z',
  star:'M0 -10L3 -3L10 -3L5 2L6 9L0 5L-6 9L-5 2L-10 -3L-3 -3Z'
 };
 let shapes=Object.fromEntries(Object.entries(iconPaths).map(([k,v])=>[k,new Path2D(v)]));
 const points=roadsX.flatMap(x=>Array.from({length:x<-500?7:9},(_,j)=>({x,z:j*96-(x<-500?288:384)})));
 const edges=points.map(p=>points.filter(q=>(p.x===q.x&&abs(p.z-q.z)===96)||(p.z===q.z&&(abs(p.x-q.x)===96||abs(p.x-q.x)===192&&min(p.x,q.x)===-576&&bridges.includes(p.z)))));
 const nearest=p=>points.reduce((a,b)=>hypot(p.x-a.x,p.z-a.z)<hypot(p.x-b.x,p.z-b.z)?a:b);
 function route(a,b){
  let start=nearest(a),goal=nearest(b),queue=[start],from=new Map([[start,null]]);
  for(let p of queue){
   if(p===goal)break;
   for(let q of edges[points.indexOf(p)])if(!from.has(q)){queue.push(q);from.set(q,p)}
  }
  let line=[b];for(let p=goal;p;p=from.get(p))line.unshift(p);line.unshift(a);
  if(line.length>2){
   for(let end of [false,true]){
    if(end)line.reverse();
    let [p,q,r]=line;
    if((q.x===r.x&&abs(p.x-q.x)<17&&(p.z-q.z)*(p.z-r.z)<=0)||(q.z===r.z&&abs(p.z-q.z)<17&&(p.x-q.x)*(p.x-r.x)<=0))line.splice(1,1);
    if(end)line.reverse()
   }
  }
  return line
 }
 function render(big=false){
  const p=sim.player(),canvas=big?$('bigmap'):$('radar'),c=canvas.getContext('2d'),W=canvas.width,H=canvas.height,r=202;
  let center=big?{x:-350,z:0}:p,scale=big?1.156:1.17,yaw=big?0:s.camera.yaw;
  c.clearRect(0,0,W,H);c.save();c.translate(W/2,H/2);
  if(!big){rad(c,0,0,r);c.clip()}
  c.fillStyle='#19435e';c.fillRect(-W/2,-H/2,W,H);
  c.save();c.rotate(-yaw);c.scale(scale,scale);c.translate(-center.x,-center.z);
  c.drawImage(bg,-860,-512,1024,1024);
  if(s.waypoint){
   let path=p.kind==="boat"||p.swim?[p,s.waypoint]:route(p,s.waypoint);c.lineJoin=c.lineCap='round';c.beginPath();for(let pt of path)c.lineTo(pt.x,pt.z);
   c.strokeStyle='#52205f';c.lineWidth=big?9:5;c.stroke();c.strokeStyle='#ff599e';c.lineWidth=big?6:3.5;c.stroke()
  }
  if(!big)for(let car of s.roster){
    if(car===s.vehicle||abs(p.x-car.x)>134||abs(p.z-car.z)>134)continue;
    c.fillStyle=car.route?'#484566':'#f3ca89';c.save();c.translate(car.x,car.z);c.rotate(car.yaw);c.fillRect(-1.7,-2.4,3.4,4.8);c.restore()
  }
  for(let car of s.pursuit){rad(c,car.x,car.z,big?9:5.5);c.fillStyle=floor(s.elapsed*5)%2?'#ff4569':'#29aaff';c.fill();c.lineWidth=2;c.strokeStyle='white';c.stroke()}
  const point=(item,fn)=>{
   c.save();c.translate(item.x,item.z);c.rotate(yaw);c.scale(1/scale,1/scale);fn();c.restore()
  };
  if(!big)for(let b of s.boats)point(b,()=>{
    c.rotate(b.yaw-yaw);c.fillStyle='#76e8ed';c.beginPath();c.moveTo(0,-10);c.lineTo(-5,7);c.lineTo(5,7);c.closePath();c.fill()
  });
  for(let item of poi)point(item,()=>{
   c.save();c.scale(big?1.6:1.14,big?1.6:1.14);rad(c,0,0,15);c.fillStyle=item.color;c.fill();c.lineWidth=2.25;c.lineJoin=c.lineCap='round';c.strokeStyle='#1d1833';c.stroke();c.stroke(shapes[item.symbol]);c.restore();
   if(big){
    c.font='800 26px Arial';c.textAlign=item.x>0?'right':item.x<-675?'left':'center';c.lineWidth=7;c.strokeStyle='#1a223a';c.fillStyle='#fff';
    c.strokeText(item.name,0,53);c.fillText(item.name,0,53)
   }
  });
  if(s.waypoint)point(s.waypoint,()=>{
    rad(c,0,0,big?17:13);c.fillStyle='#ff4284';c.fill();c.lineWidth=4;c.strokeStyle='white';c.stroke();rad(c,0,0,4);c.fillStyle='white';c.fill()
  });
  point(p,()=>{
    c.rotate(p.yaw-yaw);if(big)c.scale(1.16,1.16);
    c.beginPath();c.moveTo(0,-24);c.lineTo(17,17);c.lineTo(0,10);c.lineTo(-17,17);c.closePath();
    c.lineJoin='round';c.strokeStyle='#14172d';c.lineWidth=9;c.stroke();c.fillStyle='#fff';c.fill()
  });c.restore();c.restore();
  if(!big){
   c.save();c.translate(W/2,H/2);
   for(let [rr,width,color] of [[201,13,'#191a32'],[201,3.4,'#e7deef']]){
    rad(c,0,0,rr);c.strokeStyle=color;c.lineWidth=width;c.stroke()
   }
   for(let [a,b,color] of [[.16,.49,'#45ebc5'],[.51,.84,'#ff628f']]){
    c.beginPath();c.arc(0,0,203,a*PI,b*PI);c.strokeStyle=color;c.lineWidth=9;c.stroke()
   }
   let x=-sin(yaw)*179,y=-cos(yaw)*179;rad(c,x,y,23);c.fillStyle='#17192e';c.fill();c.font='900 29px Arial';c.fillStyle='white';c.textAlign='center';c.fillText('N',x,y+10);
   if(s.waypoint&&hypot(p.x-s.waypoint.x,p.z-s.waypoint.z)*scale>175){
    let a=atan2(s.waypoint.x-p.x,p.z-s.waypoint.z)-yaw;
    c.rotate(a);c.fillStyle='#ff589a';c.beginPath();c.moveTo(0,-188);c.lineTo(-16,-161);c.lineTo(16,-161);c.fill()
   }
   c.restore()
  }
 }
 function select(e){
   let b=$('bigmap').getBoundingClientRect(),x=((e.clientX-b.left)/b.width-.5)*1200/1.156-350,z=((e.clientY-b.top)/b.height-.5)*1080/1.156;
   let site=poi.find(v=>hypot(x-v.x,z-v.z)<32);
   if(site){x=site.x;z=site.z}
   if(!land(x,z,1)&&s.vehicle?.kind!=='boat'&&!s.ped?.swim){let pt=nearest({x,z});x=pt.x;z=pt.z}
   if(city.bounds.some(b=>abs(x-b.x)<b.w+1&&abs(z-b.z)<b.d+1)){
    let nx=roadsX.reduce((a,b)=>abs(a-x)<abs(b-x)?a:b),nz=96*round(z/96);
    if(abs(nx-x)<abs(nz-z))x=nx;else z=nz
   }
   s.waypoint={x,z,name:site?site.name:street(x,z)};
   render(true);hint()
 }
 function hint(){
   let p=sim.player(),t=s.waypoint;
   $('clearBtn').disabled=!t;
   $('mapHint').textContent=t?t.name+'   ·   '+round(hypot(p.x-t.x,p.z-t.z))+' m away':'Select a destination to set a waypoint.'
 }
 $('bigmap').onclick=select;$('clearBtn').onclick=()=>{s.waypoint=null;render(true);hint()};
 return {render,hint}
}

function drawGauge(car){
 const c=$('gauge').getContext('2d'),mph=round(abs(car.speed)*2.23694),f=clamp(mph/135);
 c.clearRect(0,0,500,400);c.save();c.translate(250,246);
 let grad=c.createRadialGradient(0,0,35,0,0,227);grad.addColorStop(0,'#0c1024a8');grad.addColorStop(.78,'#13132a7a');grad.addColorStop(1,'#1c193100');
 c.fillStyle=grad;rad(c,0,0,227);c.fill();
 function arc(r,a,b,w,color){c.beginPath();c.arc(0,0,r,(.88+1.24*a)*PI,(.88+1.24*b)*PI);c.strokeStyle=color;c.lineWidth=w;c.stroke()}
 arc(203,0,1,5,'#ffffff65');arc(203,0,max(.025,f),6,'#fff');
 for(let j=0;j<44;j++){
  let used=j<=f*44,accent=j>37?'#ff4b84':j>31?'#ffb765':'#fff';
  arc(187,j/44,(j+.68)/44,used||j%4===0?19:11,used||j>=32?accent:'#ffffff98')
 }
 arc(212,f-.004,f+.004,19,'#ff6487');
 c.textAlign='center';c.fillStyle='#fff';c.transform(1,0,-.135,1,0,0);
 c.font='900 141px Arial, sans-serif';let s=String(mph).padStart(3,'0');
 for(let i=0;i<3;i++){c.fillStyle=(i===0&&mph<100||i===1&&mph<10)?'#ffffff83':'#ffffff';c.fillText(s[i],(i-1)*77,21)}
 c.font='900 31px Arial';c.fillStyle='#fff';c.fillText('M P H',-13,69);
 c.fillStyle='#ffb878';c.font='900 26px Arial';c.fillText(car.speed<-.4?'R':mph<1?'N':String(min(6,1+floor(mph/23))),79,69);
 c.font='900 28px Arial';c.fillStyle='#ffdbc2';c.fillText(carTitles[car.kind].toUpperCase(),0,121);
 c.restore()
}
function start(){
 let canvas=$('view'),render,software=false;
 function switchRenderer(){
   let copy=canvas.cloneNode(false);canvas.replaceWith(copy);canvas=copy;
   render=softwareRenderer(canvas);software=true
 }
 try{render=renderer(canvas)}catch(e){console.warn('Switching to software renderer',e.message);switchRenderer()}
 let city=worldData(),audio=createSound(),toastUntil=0;
 function notify(msg){$('toast').textContent=msg;$('toast').classList.add('show');toastUntil=performance.now()+2100}
 const sim=game(city,audio,notify),s=sim.state,atlas=mapArtist(city,sim);
 let modal='',last=performance.now(),drag=null,priorGauge='',lastMap=-1000,unlocked=false,lastClock='',quality=1,slow=0,priorCar=null;
 function resize(){
  let px=min(window.devicePixelRatio||1,1.8,sqrt(2650000/(innerWidth*innerHeight)))*quality;
  canvas.width=max(1,round(innerWidth*px));canvas.height=max(1,round(innerHeight*px))
 }
 window.addEventListener('resize',resize);resize();
 const bindings=[['Drive or walk','WASD'],['Steer or move','Arrows'],['Enter or exit','F'],['Brake or reverse','S'],['Slide or jump','Space'],['Sprint or swim fast','Shift'],['Look around','Drag'],['Turn on foot','Q / E'],['Camera','C'],['Look back','V'],['Radio','R'],['Horn','H'],['Sound','B'],['Map','M'],['Time of day','L'],['Weather','G'],['Reset position','T']];
 document.querySelector('.shortcuts').innerHTML=bindings.map(([t,k])=>'<div>'+t+'<kbd>'+k+'</kbd></div>').join('');
 function options(){
   $('music').textContent=['Radio off','93.7 Nightwave','106.2 Calypso'][s.station];
   $('daylight').textContent=s.hour<6||s.hour>=19?'Night':s.hour<10?'Morning':s.hour<16?'Midday':'Golden hour';
   $('cycle').textContent=s.dayCycle?'Clock running':'Clock frozen'
 }
 function show(panel){
   modal=panel;sim.key.clear();drag=null;
   $('overlay').hidden=!panel;$('hud').hidden=!!panel;
   $('mapPanel').hidden=panel!=='map';$('pausePanel').hidden=panel!=='pause';
   $('panelTitle').textContent=panel==='map'?'Coral Bay':'Paused';
   if(panel==='map'){atlas.render(true);atlas.hint()}
   if(panel==='pause')options();
   if(panel){$('closeBtn').focus({preventScroll:true});document.querySelector('.panel').scrollTop=0}
   else{canvas.focus({preventScroll:true});last=performance.now();lastMap=-1000}
   mixAudio()
 }
 function mixAudio(){
   let p=sim.player();
   audio.update({speed:abs(p.speed),throttle:sim.down('KeyW','ArrowUp'),vehicle:s.vehicle?.kind||null,police:s.heat,distanceToSea:min(abs(p.x-50),abs(p.x+410),abs(p.x+543)),paused:!!modal||document.hidden,enabled:s.enabled,station:s.station})
 }
 function unlock(){if(!unlocked){audio.unlock();unlocked=true}}
 function action(code){
   if(code==='Escape'||code==='KeyP'||code==='Slash'){show(modal?'':'pause');return}
   if(code==='KeyM'){show(modal==='map'?'':'map');return}
   if(code==='KeyB'){s.enabled=!s.enabled;$('audio').querySelector('use').setAttribute('href',s.enabled?'#sound':'#mute');notify(s.enabled?'Sound on':'Sound off');mixAudio();return}
   if(!modal)sim.action(code)
 }
 const keys=new Set(['Space','KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyQ','KeyE','ShiftLeft','ShiftRight','KeyP','Slash','Escape','KeyV',...bindings.map(r=>'Key'+r[1])]);
 window.addEventListener('keydown',e=>{
   if(e.metaKey||e.altKey||e.ctrlKey||!keys.has(e.code))return;
   if(e.target.tagName==='BUTTON'&&e.code==='Space'&&modal)return;
   e.preventDefault();if(e.repeat)return;unlock();
   if(!modal)sim.key.add(e.code);action(e.code)
 });
 window.addEventListener('keyup',e=>sim.key.delete(e.code));
 window.addEventListener('blur',()=>{sim.key.clear();drag=null});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){sim.key.clear();drag=null}else last=performance.now();mixAudio()});
 document.addEventListener('pointerdown',unlock,{capture:true});
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY}};
 canvas.onpointermove=e=>{
   if(!drag||drag.id!==e.pointerId)return;
   s.offset-=(e.clientX-drag.x)*.006;s.tilt=clamp(s.tilt+(e.clientY-drag.y)*.004,-.58,.21);s.looking=1.05;drag.x=e.clientX;drag.y=e.clientY
 };
 canvas.onlostpointercapture=()=>drag=null;
 for(let b of document.querySelectorAll('[data-key]')){
   b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);s.started=true;sim.key.add(b.dataset.key);if(b.dataset.key==='Space'&&s.ped?.swim)sim.key.add('ShiftLeft')};
   b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>{sim.key.delete(b.dataset.key);if(b.dataset.key==='Space')sim.key.delete('ShiftLeft')}
 }
 for(let b of document.querySelectorAll('[data-action]'))b.onclick=()=>action(b.dataset.action);
 for(let k of ['atlas','radarBtn','mapBtn'])$(k).onclick=()=>show('map');
 for(let k of ['resume','closeBtn','backBtn'])$(k).onclick=()=>show('');
 $('tips').onclick=$('pauseBtn').onclick=()=>show('pause');
 $('overlay').onclick=e=>{if(e.target===$('overlay'))show('')};
 $('audio').onclick=()=>action('KeyB');$('time').onclick=()=>action('KeyL');
 $('music').onclick=()=>{sim.action('KeyR');options()};$('daylight').onclick=()=>{sim.action('KeyL');options()};
 $('cycle').onclick=()=>{s.dayCycle=!s.dayCycle;options()};$('respawn').onclick=()=>{sim.reset();show('')};
 function hud(now){
   let p=sim.player(),car=s.vehicle,minutes=floor(s.hour*60),t=s.waypoint;
   if(lastClock!==minutes){
    let h=floor(minutes/60);$('time').querySelector('span').textContent=(h%12||12)+':'+String(minutes%60).padStart(2,'0')+(h>=12?' PM':' AM');
    $('time').querySelector('use').setAttribute('href',h>=19||h<6?'#moon':'#sun');lastClock=minutes
   }
   if(now>=toastUntil)$('toast').classList.remove('show');
   if(priorCar!==car||p.swim!==s.wasSwimming){
    s.wasSwimming=p.swim;
    $('move').textContent=car?.kind==='boat'?'Sail':car?'Drive':p.swim?'Swim':'Walk';$('brake').textContent=car?.kind==='boat'?'Slow':car?'Handbrake':p.swim?'Swim fast':'Jump';$('enter').textContent=car?'Exit':'Enter';
    document.querySelector('[data-action="KeyF"]').textContent=car?'Exit':'Enter';
    $('brake').previousElementSibling.textContent=p.swim?'Shift':'Space';
    document.querySelector('[data-key="Space"]').textContent=car?.kind==='boat'?'Slow':car?'Slide':p.swim?'Fast':'Jump';$('speed').hidden=!car;priorCar=car
   }
   if(car){
    let val=car.kind+round(car.speed*2.23694);if(val!==priorGauge){drawGauge(car);priorGauge=val}
   }
   if(now-lastMap>54){
     atlas.render();lastMap=now;
     let district=zone(p.x,p.z);$('district').textContent=district==='Ocean Drive'?'Coral Beach':district;$('street').textContent=street(p.x,p.z);
     $('distance').hidden=!t;if(t)$('distance').textContent=round(hypot(t.x-p.x,t.z-p.z))+' m';
     $('wanted').hidden=!s.heat;
     if(s.heat){$('stars').textContent='★'.repeat(s.heat)+'☆'.repeat(5-s.heat);$('warning').textContent=s.pinned>.4?'Move to evade  ·  '+Math.ceil(4.5-s.pinned):'Police pursuit'}
     let ready=sim.closest();$('feet').hidden=!ready;
     if(ready)$('feet').textContent='F   ·   '+(ready.kind==='boat'?'Board ':'Enter ')+carTitles[ready.kind]
   }
 }
 function frame(now){
   try{
    let delta=max(0,now-last)/1000,dt=min(.084,delta);last=now;
    if(!modal&&!document.hidden){
      let n=max(1,Math.ceil(dt*80));for(let i=0;i<n;i++)sim.step(dt/n);
      let cam=sim.camera(dt,canvas.width/canvas.height);
      render(sim.scene(),cam,s.hour,s.elapsed,{wet:s.wet,rain:s.rain});hud(now);
      slow=delta>.031?slow+1:max(0,slow-2);if(!software&&slow>45&&quality>.65){quality*=.84;resize();slow=0}
    }
    mixAudio();requestAnimationFrame(frame)
   }catch(e){failure(e)}
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();show('pause')});canvas.addEventListener('webglcontextrestored',()=>location.reload());
 $('loading').hidden=true;$('hud').hidden=false;requestAnimationFrame(frame)
}
function failure(e){$('loading').hidden=false;$('loading').textContent=e.message;console.error(e)}
try{start()}catch(error){failure(error)}
