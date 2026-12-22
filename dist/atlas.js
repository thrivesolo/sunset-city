'use strict';
// A single cached chart backs the rotating dashboard and the zoomable atlas.
// Positions use the simulation's metres in both directions.
function cityChart(city,network){
  const canvas=document.createElement('canvas');
  canvas.width=2600;canvas.height=2400;
  const c=canvas.getContext('2d');
  c.setTransform(2,0,0,2,1940,1200);
  function rect(x,z,w,h,color){c.fillStyle=color;c.fillRect(x,z,w,h)}
  rect(-970,-600,1300,1200,'#173f4b');
  for(let margin of [40,22,10,2.5,0]){
    const tint=margin===0?'#212b34':margin===2.5?'#56787b':margin===10?'#295560':margin===22?'#214c59':'#1c4753';
    for(let [x,z,w,h] of [[-407,-419,456,838],[-801,-321,258,642]])
      rect(x-margin,z-margin,w+margin*2,h+margin*2,tint);
  }
  for(const [margin,tint] of [[19,'#214c59'],[10,'#295560'],[2,'#ba9472'],[0,'#416649']]){
    const {x,z,rx,rz}=pelicanKey;
    c.beginPath();c.ellipse(x,z,rx+margin,rz+margin,0,0,TAU);
    c.fillStyle=tint;c.fill();
  }
  rect(-266,462,64,20,'#394853');rect(-241,487,14.52,7.4,'#6ba29b');
  rect(18,-419,31,838,'#836e5b');
  rect(18,-419,3,838,'#ba9472');
  rect(22,-83,80,14,'#b5997c');
  rect(61,-96,39,39,'#95795c');
  const q=gannet;
  rect(q.start,q.z-q.path,q.west-q.start,2*q.path,'#a78c74');
  rect(q.west,q.z-q.half,q.east-q.west,2*q.half,'#c2a587');
  c.beginPath();c.arc(q.x,q.z,5,0,TAU);c.fillStyle='#634c40';c.fill();
  for(let [x,z] of [[-144,144],[-240,-48],[-720,-48]]){
    rect(x-34,z-34,68,68,'#2d6553');rect(x-2,z-34,4,68,'#739384');rect(x-34,z-2,68,4,'#739384');
    c.beginPath();c.arc(x,z,11,0,TAU);c.fillStyle='#438d99';c.fill();
  }
  for(let [x,z] of [[-48,240],[-624,192]])rect(x-36,z-36,72,x===-48?72:134,'#394853');
  for(const {x,z} of city.ramps){
    rect(x-3.4,z-5,6.8,10,'#c88b46');
    c.strokeStyle='#ffefd8';c.lineWidth=.98;
    for(let a of [0,3]){
      c.beginPath();c.moveTo(x-2.1,z-1+a);c.lineTo(x,z-3+a);c.lineTo(x+2.1,z-1+a);c.stroke();
    }
  }
  for(let [x,z,w,h] of city.mapFootprints){
    rect(x-w/2,z-h/2,w,h,'#435059');
    rect(x-w/2+1,z-h/2+2,w-2,h-2,'#36434e');
  }
  for(let [d,paint] of [[18,'#101b26'],[13,'#81929c'],[10,'#a0afb6']]){
    c.beginPath();
    for(let {a,b} of network.edges){c.moveTo(a.x,a.z);c.lineTo(b.x,b.z)}
    c.moveTo(0,384);
    for(let q of keyway.samples)c.lineTo(q.x,q.z);
    c.lineCap='round';c.strokeStyle=paint;c.lineWidth=d;c.stroke();
  }
  for(let x of roadsX)if(x===0||x===-384||x===-768){
    let lim=x===-768?288:384;rect(x-4.5,-lim,9,lim*2,'#cdd2d4');
  }
  for(let z of bridges)rect(-768,z-4.2,768,8.4,'#c0c9cd');
  for(let z=-336;z<384;z+=96){
    rect(-407,z-36,13,72,'#837363');rect(-401.46,z-36,2.1,72,'#ab6658');
  }
  rect(azure.x-9.8,azure.north,19.6,azure.south-azure.north,'#485764');
  for(let i=-8;i<=8;i++)rect(azure.x-.91,azure.z+11*i-3,1.82,6,'#dae6eb');
  for(let s of [-1,1]){
    rect(azure.x+s*9.04-1,azure.north,2,azure.south-azure.north,'#a0acb2');
    for(let j=-2;j<=2;j++)rect(azure.x+3.16*j-.77,azure.z-7+s*105,1.54,14,'#eee6c6');
  }
  return canvas;
}
function createAtlas(city,sim,onPin){
  const s=sim.state,bg=cityChart(city,sim.network);
 const iconPaths={
  diner:'M-10 -2H5V2Q5 8 -2 8Q-10 8 -10 2ZM5 -1H8Q13 1 9 4H5M-10 10H8M-6 -5Q-9 -7 -6 -10M0 -5Q-3 -7 0 -10',
  surf:'M-6 5Q-3 -8 7 -10Q9 -1 2 5M5 -7L-2 3M-10 8Q-8 5 -5 8T0 8T5 8T10 8',
  pool:'M-10 3Q-8 0 -5 3T0 3T5 3T10 3M-10 8Q-8 5 -5 8T0 8T5 8T10 8M-5 2V-7Q-5 -11 -1 -9M4 2V-7Q4 -11 8 -9M-5 -5H4M-5 -1H4',
  light:'M-5 9L-3 -4H3L5 9ZM-6 9H6M-5 -4H5M-3 -4V-9L0 -11L3 -9V-4M-10 -8L-6 -7M10 -8L6 -7M-4 3L3 -1',
  fish:'M-10 -5L-10 5L-5 2Q3 9 10 0Q3 -9 -5 -2ZM-5 -2L-5 2M5 0L5.2 0',
  wheel:'M0 -10A9 9 0 1 1 -.01 -10 M0 -9V7 M-9 0H9 M-6 -7L6 6 M-6 6L6 -7 M-6 10L0 -1L6 10',
  palm:'M-4 10Q2 4 0 -4 Q-7 -1 -9 4Q-11 -4 0 -4 Q-6 -9 -11 -6Q-5 -12 0 -4 Q2 -12 9 -9Q4 -8 0 -4 Q10 -6 10 2Q6 -3 0 -4 Q6 -1 4 5Q3 1 0 -4',
  car:'M-10 5V-1L-7 -2L-5 -6H5L7 -2L10 -1V5ZM-7 -2H7M-9 5V7M9 5V7M-7 1H-5M7 1H5',
  anchor:'M0 -4a3 3 0 1 0 -.01 0M0 -4V9M-5 -2H5M-9 1Q-8 8 0 9Q8 8 9 1M-9 1L-5 4M9 1L5 4',
  city:'M-9 8V-4H-3V8M-3 -4V-9H4V8M4 -1H9V8ZM-10 8H10',
  wash:'M-10 0L-7 -2L-5 -6H5L7 -2L10 0V6H8V8H5V6H-5V8H-8V6H-10ZM-5 -2H5L4 -4H-4ZM-7 -7L-9 -9L-10 -8L-8 -6ZM7 -7L9 -9L10 -8L8 -6ZM0 -8L-1 -10L0 -12L1 -10Z',
  heli:'M-9 -8H9V-6H1V-4H5L9 0V4H-4V1L-10 -1V-5H-8L-7 -2H-5L-3 -4H-1V-6H-9ZM-2 5H0V7H4V5H6V7H9V9H-6V7H-2Z',
  plane:'M0 -10L2 -8V-2L10 3V5L2 2V7L5 9V10L0 9L-5 10V9L-2 7V2L-10 5V3L-2 -2V-8Z',
  star:'M0 -10L3 -3L10 -3L5 2L6 9L0 5L-6 9L-5 2L-10 -3L-3 -3Z'
 };
  const marks=Object.fromEntries(Object.entries(iconPaths).map(([n,d])=>[n,new Path2D(d)]));
  const pinPath=new Path2D('M-8 -3A8 8 0 1 1 8 -3Q8 2 0 12Q-8 2 -8 -3Z');
  const arrow=new Path2D('M0 -13L9 9L0 5L-9 9Z');
  const mini=$('radar'),large=$('bigmap');
  const map={x:-351,z:58,zoom:1},pointers=new Map();
  let scale=1,previous=null,pan=false,miniScale=1;
  const labels=[];
  function overview(){
    Object.assign(map,{x:-351,z:58,zoom:1});paint(large);
  }
  function locate(){
    const p=sim.player();Object.assign(map,{x:p.x,z:p.z,zoom:2.84});paint(large);
  }
  function zoom(factor,u=0,v=0){
    let amount=clamp(map.zoom*factor,.76,5.4)/map.zoom;
    map.x+=u*(1-1/amount)/scale;map.z+=v*(1-1/amount)/scale;
    map.zoom*=amount;paint(large);
  }
  function paint(canvas,course=null){
    const small=canvas===mini,full=canvas===large,p=sim.player(),run=s.race;
    const W=canvas.clientWidth,H=canvas.clientHeight;
    if(!W||!H)return;
    const ratio=min(devicePixelRatio||1,2.5);
    if(canvas.width!==round(W*ratio)||canvas.height!==round(H*ratio)){
      canvas.width=round(W*ratio);canvas.height=round(H*ratio);
    }
    const c=canvas.getContext('2d');
    let yaw=0,origin=map,k=min(W/1020,H/1055)*map.zoom;
    if(small){
      origin=p;yaw=s.camera.yaw??p.yaw;
      const target=W/(p.flight&&p.airborne?581:p.kind==='boat'?370:p.kind?245+abs(p.speed)*2.73:162);
      miniScale=approach(miniScale,target,8,.05);k=miniScale;
    }else if(course){
      const xs=course.nodes.map(n=>n.x),zs=course.nodes.map(n=>n.z);
      origin={x:(max(...xs)+min(...xs))/2,z:(max(...zs)+min(...zs))/2};
      k=min(W/(max(...xs)-min(...xs)+168),H/(max(...zs)-min(...zs)+149));
    }else{
      map.x=clamp(map.x,-946,296);map.z=clamp(map.z,-575,575);
      scale=k;
    }
    const cx=W/2,cy=H*(small?.616:.5);
    c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
    c.lineJoin=c.lineCap='round';
    c.fillStyle='#133845';c.fillRect(0,0,W,H);
    c.save();
    c.translate(cx,cy);c.rotate(-yaw);c.scale(k,k);c.translate(-origin.x,-origin.z);
    c.drawImage(bg,-970,-600,1300,1200);
    const mark=(obj,draw)=>{
      c.save();c.translate(obj.x,obj.z);c.rotate(yaw);c.scale(1/k,1/k);draw();c.restore();
    };
    const fillCircle=(r,color,x=0,y=0)=>{
      c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill();
    };
    const line=(list,width,col)=>{
      c.beginPath();for(const v of list)c.lineTo(v.x,v.z);
      c.lineWidth=width/k;c.strokeStyle=col;c.stroke();
    };
    function label(str,x,y,size=12,align='center',color='#fbfcfd'){
      c.font='bold '+size+'px Arial,sans-serif';c.textAlign=align;c.textBaseline='middle';
      c.strokeStyle='#0c1b25db';c.lineWidth=3.55;c.strokeText(str,x,y);c.fillStyle=color;c.fillText(str,x,y);
    }
    if(!small){
      c.lineWidth=.55/k;c.strokeStyle='#ddeeff0c';c.beginPath();
      for(let x=-960;x<=310;x+=96){c.moveTo(x,-590);c.lineTo(x,590)}
      for(let z=-576;z<590;z+=96){c.moveTo(-960,z);c.lineTo(310,z)}
      c.stroke();
      if(full){
        for(let [x,z,name] of [[-477,-52,'AZURE BAY'],[132,0,'CORAL SEA'],[-176,334,'SOUTH PALMS'],[-287,-240,'MIDTOWN']]){
          if(k<.58&&x>-300)continue;
          mark({x,z},()=>label(name,0,0,clamp(k*14,10,14),'center','#d0e5e7a8'));
        }
        if(k>1.01){
          const road=(x,z,angle)=>{
            c.save();c.translate(x,z);c.rotate(angle);
            c.font='700 '+min(8,11/k)+'px Arial';c.textAlign='center';c.textBaseline='middle';
            c.fillStyle='#293a4c';c.fillText(street(x,z),0,0,76);c.restore();
          };
          for(let x of roadsX)for(let z of [-240,-48,144])road(x,z,-PI/2);
          for(let z=-384;z<=384;z+=96){
            road(-144,z,0);if(bridges.includes(z))road(-480,z,0);
          }
        }
      }
    }
    if(!run&&!course){
      if(!s.practice&&(small||k>1.18))for(let car of s.roster){
        if(car===s.vehicle||abs(origin.x-car.x)*k>W||abs(origin.z-car.z)*k>H)continue;
        c.save();c.translate(car.x,car.z);c.rotate(car.yaw);
        c.fillStyle=car.route?'#435969':'#ffcf7e';c.fillRect(-1.49,-2.6,2.98,5.2);c.restore();
      }
      for(let b of s.boats)if(b!==p)mark(b,()=>{
        c.rotate(b.yaw-yaw);
        if(b.flight){c.fillStyle='#f49f64';c.scale(.79,.79);c.fill(b.rotor?marks.heli:marks.plane);return}c.fillStyle=b.crew?'#639aaa':'#90ede9';c.beginPath();
        if(b.body.g.kestrel)c.scale(.83,.83);
        c.moveTo(0,-4.6);c.lineTo(2.59,.16);c.lineTo(2.22,3.5);c.lineTo(-2.22,3.5);c.lineTo(-2.59,.16);
        c.closePath();c.fill();c.strokeStyle='#20444c';c.lineWidth=1;c.stroke();
      });
    }
    if(s.trip&&!course&&!run&&full){
      const trip=s.trip;
      if(trip.stage==='pickup'||trip.stage==='boarding'){
        line(sim.network.path(trip.from,trip.to),3,'#78f2d984');
        mark(trip.to,()=>{fillCircle(6.25,'#0f2435');fillCircle(4.65,'#7bf4d6');fillCircle(2.26,'#183548')});
      }
    }
    const path=course?course.nodes:s.route?.path;
    if(s.tour&&!course){
      const gates=skyTrail.slice(s.tour.index);
      c.save();c.setLineDash([5,5]);line(gates,2,'#92e3f6a3');c.restore();
      for(const gate of gates.slice(1))mark(gate,()=>{
        fillCircle(3.7,'#102536');fillCircle(2.6,'#89dfef');
      });
    }
    if(path){
      const color=course||run||s.trip||s.rescue?'#7df3d9':'#ffb649';
      line(path,small?6:7,'#0a1726e0');line(path,small?3.34:4.46,color);
      if(full&&k>1&&!run?.rival)for(const joint of path.slice(1,-1))if(joint.parkway==null)mark(joint,()=>fillCircle(2.45,'#fff4c9'));
    }
    if(!course&&!run&&s.route?.leg){
      c.save();
      c.setLineDash([2.23/k,4.7/k]);
      line(s.route.leg,5.2,'#0a1726de');line(s.route.leg,2.93,'#ffce7a');
      c.restore();
    }
    // Street-level attractions cluster around Ocean Drive. Place the
    // captions in screen pixels, reserving the icons and player arrow first.
    // The captions double as larger tap targets on the full map.
    const obstacles=[];
    const xy=v=>[cx+(v.x-origin.x)*k,cy+(v.z-origin.z)*k];
    const radius=clamp(k*19,9.5,15);
    if(full){
      labels.length=0;
      const reserve=(q,r)=>obstacles.push([...xy(q),r,r]);
      reserve(p,15);
      if(s.waypoint)reserve(s.waypoint,12);
      if(s.parked)reserve(s.parked,13);
      for(let item of sights)reserve(item,radius+1);
      for(let d of sunDiscs)if(!(s.profile.discs&d.mask))reserve(d,clamp(k*9.62,5.1,10));
      obstacles.push([W-29,H-93,28,92],[W-27,36,25,32]);
    }
    function caption(item,r,colour){
      const [x,y]=xy(item),size=clamp(k*17,10.6,13);
      if(x<0||x>W||y<0||y>H)return;
      c.font='bold '+size+'px Arial,sans-serif';
      const a=.5*c.measureText(item.name).width+2,b=size*.5+2;
      const side=r+a+3,row=r+b+1;
      const across=item.x< -670||item.x>0?1:-1;
      const horizontal=[[across*side,0],[-across*side,0]],vertical=[[0,row],[0,-row]];
      const slots=across>0?[...horizontal,...vertical]:[...vertical,...horizontal];
      for(const d of [-1,1])for(const way of [across,-across])
        slots.push([way*(a+r*.68+2),d*(b+r*.68+1)],[way*a*.57,d*row]);
      for(const [u,v] of slots){
        const X=x+u,Y=y+v;
        if(X<a+2||X>W-a-2||Y<b+2||Y>H-b-2||
          obstacles.some(([i,j,h,t])=>abs(i-X)<a+h+.82&&abs(j-Y)<b+t+.82))continue;
        obstacles.push([X,Y,a,b]);labels.push({item,x:X-W*.5,z:Y-H*.5,a,b});
        label(item.name,u,v,size,'center',colour);return;
      }
    }
    if(!run&&!course)for(let item of sights){
      if(s.waypoint?.name===item.name||small&&range2D(item,p)*k<20)continue;
      mark(item,()=>{
        const r=small?9:radius;
        fillCircle(r+1.1,'#101f2d');fillCircle(r,item.color);
        c.save();c.scale(r/14.82,r/14.82);
        c.strokeStyle='#152532';c.lineWidth=2.16;c.stroke(marks[item.symbol]);c.restore();
        if(full&&k>.375)caption(item,r);
      });
    }
    if(!course&&!run&&!s.practice&&(full||p.swim||p.kind==='boat')){
      for(const d of sunDiscs){
        if(s.profile.discs&d.mask||small&&range2D(d,p)*k<8)continue;
        mark(d,()=>{
          const r=small?5.2:clamp(k*9.62,5.1,10);
          fillCircle(r+1.45,'#101f2d');fillCircle(r,'#ef4939');
          c.beginPath();c.lineWidth=r*.421;c.moveTo(-r*.701,-r*.701);c.lineTo(r*.701,r*.701);
          c.strokeStyle='#fff9d7';c.stroke();
          if(full&&k>1.09)caption(d,r,'#ffebb8');
        });
      }
    }
    if(!course&&!run&&s.parked&&s.waypoint!==s.parked&&range2D(s.parked,p)*k>17){
      mark(s.parked,()=>{
        const radius=small?9:12;
        fillCircle(radius+1.4,'#0d2231');fillCircle(radius,'#a7efdc');
        c.scale(radius/13,radius/13);c.strokeStyle='#122a34';c.lineWidth=2.13;c.stroke(marks.car);
      });
    }
    if(!course&&s.heat){
      if(!s.seen&&s.report)mark(s.report,()=>{
        const r=clamp(16+5*(s.elapsed-s.report.when),16,65)*k;
        c.strokeStyle='#85ceffb8';c.lineWidth=1.25;c.setLineDash([4,3]);
        fillCircle(r,'#3a9cfd2b');c.stroke();
        c.setLineDash([]);fillCircle(4.3,'#142d44');fillCircle(2.4,'#9ed9ff');
      });
      for(const unit of s.pursuit)if(unit.responding){
        if(unit.vision){
          const f=unit.vision;
          const eye=unit.walker||unit;
          c.beginPath();c.moveTo(eye.x,eye.z);
          for(let i=0;i<f.length;i++){
            const a=eye.yaw+patrolAngle*(i/12-1);
            c.lineTo(eye.x+sin(a)*f[i],eye.z-cos(a)*f[i]);
          }
          c.closePath();c.fillStyle=unit.sight?'#ff44444a':'#42aaff44';c.fill();
          c.lineWidth=1/k;c.strokeStyle=unit.sight?'#ff433394':'#73c6ff98';c.stroke();
        }
        if(unit.walker)mark(unit.walker,()=>fillCircle(3.3,'#cfdbed'));
        mark(unit,()=>{
          fillCircle(5.5,'white');fillCircle(4,floor(s.elapsed*4)%2?'#fd3f52':'#339af2');
        });
      }
    }
    if(course||run){
      const track=course||run.course;
      if(course||full)for(let i=course?0:run.index;i<track.gates.length;i++){
        if(track.gates[i].finish)continue;
        mark(track.gates[i],()=>{fillCircle(3.6,'#182535');fillCircle(2,'#e8fff9')});
      }
      if(!course&&run.rival)mark(run.rival,()=>{
        c.rotate(run.rival.yaw-yaw);c.scale(.722,.722);c.fillStyle='#ffac40';
        c.strokeStyle='#341d06';c.lineWidth=3.4;c.stroke(arrow);c.fill(arrow);
      });
      if(!course&&run.ghost)mark(run.ghost,()=>{
        c.rotate(run.ghost.yaw-yaw);c.scale(.795,.795);c.fillStyle='#e0e1f5bf';
        c.strokeStyle='#122137';c.lineWidth=2;c.stroke(arrow);c.fill(arrow);
      });
      if(!course&&!run.done)mark(track.gates[run.index],()=>{
        fillCircle(6.25,'#101f27');fillCircle(4.75,'#7ff4dd');fillCircle(2.2,'#18222a');
      });
      const first=track.nodes[0],last=track.nodes.at(-1);
      if(course&&range2D(first,last)>5)mark(first,()=>{fillCircle(7,'#152632');fillCircle(4.9,'#fff')});
      mark(last,()=>{
        fillCircle(11.9,'#121d25');
        for(let i=-2;i<2;i++)for(let j=-2;j<2;j++)if((i+j)%2===0){c.fillStyle='#fff';c.fillRect(4*i,4*j,4,4)}
      });
    }else if(s.waypoint)mark(s.waypoint,()=>{
      c.translate(0,-9);c.fillStyle=s.trip||s.rescue?'#7bf4d6':'#ffb649';c.strokeStyle='#1a1c26';c.lineWidth=3.51;c.stroke(pinPath);c.fill(pinPath);
      fillCircle(2.87,'#172033',0,-3);
    });
    if(!course)mark(p,()=>{
      c.rotate((p.kind?p.yaw:s.camera.yaw??p.yaw)-yaw);
      if(small)c.scale(.846,.846);
      const icon=p.rotor?marks.heli:p.flight?marks.plane:arrow;
      c.strokeStyle='#0a1826';c.lineWidth=4.59;c.stroke(icon);
      c.fillStyle='#fff';c.fill(icon);
    });
    c.restore();
    if(small){
      // Keep the compass and the off-screen destination on the actual edge
      // of this rectangle for any camera angle, including portrait layouts.
      const edge=(theta,margin)=>{
        const x=sin(theta),y=-cos(theta);
        const distance=min((cx-margin)/(abs(x)||1e-7),((y<0?cy:H-cy)-margin)/(abs(y)||1e-7));
        return [cx+x*distance,cy+y*distance,distance];
      };
      const [x,z]=edge(-yaw,10);
      fillCircle(8.65,'#0d1927ec',x,z);label('N',x,z+.44,9);
      const target=run?run.course.gates[run.index]:s.waypoint;
      if(target){
        const bearing=headingTo(p,target)-yaw;
        const [u,v,d]=edge(bearing,7.5);
        if(range2D(target,p)*k>d+3){
          c.save();c.translate(u,v);c.rotate(bearing);c.scale(.58,.58);
          c.strokeStyle='#152031';c.lineWidth=4;c.stroke(arrow);c.fillStyle=run||s.trip||s.rescue?'#70ffe5':'#ffb649';c.fill(arrow);c.restore();
        }
      }
    }
  }
  function local(e){
    const box=large.getBoundingClientRect();
    return {x:e.clientX-box.left-box.width*.5,z:e.clientY-box.top-box.height*.5};
  }
  function centroid(){
    const [a,b]=pointers.values();
    if(!b)return a&&{...a,d:0};
    return {x:(a.x+b.x)*.5,z:(a.z+b.z)*.5,d:range2D(a,b)};
  }
  large.addEventListener('wheel',e=>{
    e.preventDefault();const {x,z}=local(e);zoom(Math.exp(-clamp(e.deltaY,-244,244)*.00294),x,z);
  },{passive:false});
  large.onpointerdown=e=>{
    if(e.button!==0)return;
    large.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,local(e));previous=centroid();pan=pointers.size>1;
  };
  large.onpointermove=e=>{
    if(!pointers.has(e.pointerId))return;
    pointers.set(e.pointerId,local(e));const q=centroid();
    if(!pan&&range2D(previous,q)<4.1)return;
    pan=true;map.x-=(q.x-previous.x)/scale;map.z-=(q.z-previous.z)/scale;
    if(q.d&&previous.d)zoom(q.d/previous.d,q.x,q.z);
    else paint(large);
    previous=q;
  };
  large.onpointerup=large.onpointercancel=large.onlostpointercapture=e=>{
    if(!pointers.has(e.pointerId))return;
    pointers.delete(e.pointerId);previous=centroid();
    if(e.type!=='pointerup'||pan||s.race||s.trip||s.rescue||s.tour)return;
    const q=local(e),x=map.x+q.x/scale,z=map.z+q.z/scale;
    const text=labels.find(d=>abs(q.x-d.x)<=d.a&&abs(q.z-d.z)<=d.b);
    if(text){onPin(text.item.x,text.item.z,text.item);return}
    const site=s.parked&&hypot(x-s.parked.x,z-s.parked.z)*scale<13?s.parked:
      sunDiscs.find(v=>!(s.profile.discs&v.mask)&&hypot(x-v.x,z-v.z)*scale<10)||
      sights.filter(v=>hypot(x-v.x,z-v.z)*scale<17).sort((a,b)=>hypot(a.x-x,a.z-z)-hypot(b.x-x,b.z-z))[0];
    onPin(x,z,site);
  };
  return {overview,locate,zoom,refresh:()=>paint(large),radar:()=>paint(mini),course:trial=>paint($('course'),trial)};
}
