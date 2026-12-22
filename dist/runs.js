'use strict';
// All vertices sit on existing streets. The centre line doubles as the preview,
// the route for the navigator, and the source of ordered timing gates.
const runCatalog=[
  ['ocean','Ocean Rush','Sprint','A straight run up Ocean Drive. Hold the throttle through the finish.',
    [15.6,18.8,24],[[0,333],[0,-333]]],
  ['bay','Across the Bay','Two turns','Brake at the waterfront, cross the causeway and turn north into Port Azure.',
    [37.5,44,55],[[0,255],[0,0],[-672,0],[-672,-240]]],
  ['sky','Skyline Loop','Street circuit','Thread six corners through the high-rises and finish on Palm Boulevard.',
    [66,77,94],[[-96,134],[-96,-288],[-384,-288],[-384,-96],[-192,-96],[-192,192],[-96,192],[-96,134]]],
  ['sunset','Sunset Circuit','Grand tour','One lap of both islands. Carry speed over the bridges and through the long straights.',
    [108,125,155],[[0,242],[0,-192],[-384,-192],[-576,-192],[-672,-192],[-672,-96],[-768,-96],
      [-768,192],[-576,192],[-384,192],[-288,192],[-288,96],[-96,96],[-96,288],[0,288],[0,242]]]
].map(([id,name,style,description,targets,points])=>makeCourse(id,name,style,description,targets,points));

function makeCourse(id,name,style,description,targets,points){
  const nodes=[],gates=[];
  let length=0;
  for(let j=0;j<points.length;j++){
    const [x,z]=points[j],n={x,z},last=nodes.at(-1);
    if(last)length+=range2D(last,n);
    n.arc=length;
    if(nodes.length>1&&abs(nearAngle(headingTo(nodes.at(-2),last),headingTo(last,n)))<.01)nodes.pop();
    nodes.push(n);
  }
  // A gate sits beyond each bend. No gate is so close to a turn that a
  // perfectly valid inside line can miss it. Include a gate on long straights.
  for(let i=0;i<nodes.length-1;i++){
    const a=nodes[i],b=nodes[i+1],yaw=headingTo(a,b),d=b.arc-a.arc;
    a.yaw=yaw;a.dx=(b.x-a.x)/d;a.dz=(b.z-a.z)/d;
    const final=i===nodes.length-2;
    const count=Math.ceil(d/193);
    for(let j=1;j<=count;j++){
      const k=final&&j===count?d:j*d/(count+(final?0:.71));
      gates.push({x:a.x+a.dx*k,z:a.z+a.dz*k,yaw,arc:a.arc+k,segment:i,finish:final&&j===count});
    }
  }
  return {id,name,style,description,targets,nodes,gates,length};
}
function runMedal(course,seconds){
  const i=course.targets.findIndex(t=>seconds<=t);
  return i<0?'Finished':['Gold','Silver','Bronze'][i];
}
function elapsedText(seconds){
  let t=round(max(seconds,0)*100);
  const part=n=>('0'+n).slice(-2);
  return floor(t/6000)+':'+part(floor(t/100)%60)+'.'+part(t%100);
}
function makeRun(course,previous){
  return {course,previous,time:0,countdown:3,index:0,penalty:0,done:false,splits:[],trace:[],
    delta:null,flash:0,penaltyFlash:0,wrongWay:false,missed:false,progress:0,record:false};
}
function gatePosition(run){
  const gate=run.course.gates[run.index-1]||run.course.nodes[0];
  const {x,z,yaw}=gate;
  return {x:x+cos(yaw)*2.22,z:z+sin(yaw)*2.22,yaw};
}
// Lines and vehicles both move less than a metre per fixed simulation tick.
// Test the swept path at the exact crossing fraction, in the driving direction.
function crossing(a,b,gate){
  const x=sin(gate.yaw),z=-cos(gate.yaw);
  const d=(gate.x-a.x)*x+(gate.z-a.z)*z;
  const travel=(b.x-a.x)*x+(b.z-a.z)*z;
  if(d<0||travel<=0||d>travel)return -1;
  const k=d/travel;
  const lateral=(mix(a.x,b.x,k)-gate.x)*z-(mix(a.z,b.z,k)-gate.z)*x;
  return abs(lateral)<8.65?k:-1;
}
function sampleTrace(trace,t){
  const i=floor(t*10),k=t*10-i,a=i*3;
  if(!trace||a<0||a+5>=trace.length)return null;
  // Never draw a car crossing buildings during a checkpoint reset.
  if(abs(trace[a+3]-trace[a])+abs(trace[a+4]-trace[a+1])>202)return null;
  return {x:mix(trace[a],trace[a+3],k)*.05,z:mix(trace[a+1],trace[a+4],k)*.05,
    yaw:trace[a+2]*.001+k*nearAngle(trace[a+2]*.001,trace[a+5]*.001)};
}
function timeRun(run,before,p,dt,sound){
  const {course,index,previous,trace}=run;
  const gate=course.gates[index];
  run.flash=max(0,run.flash-dt);run.penaltyFlash=max(0,run.penaltyFlash-dt);
  const k=crossing(before,p,gate);
  // A split is measured at the crossing. The remainder of the tick still
  // belongs to the next sector, except at the final timing line.
  const splitTime=run.time+dt*k;
  run.time=k>=0&&gate.finish?splitTime:run.time+dt;
  // Keep at most five minutes of replay data. The timer and split records
  // continue even if the driver stops for longer than the replay window.
  const samples=min(3000,1+floor(run.time*10));
  while(trace.length<samples*3)trace.push(round(p.x*20),round(p.z*20),round(p.yaw*1000));
  if(k>=0){
    run.splits.push(splitTime);
    const last=previous?.splits?.[index];
    run.delta=last==null?null:splitTime-last;
    run.index++;run.flash=1.75;run.missed=run.wrongWay=false;
    if(gate.finish){
      run.done=true;run.progress=course.length;run.ghost=null;
      run.medal=runMedal(course,run.time);
      run.record=!previous||run.time<previous.time;
    }
    sound.cue?.(gate.finish?'finish':'gate');
  }
  if(!run.done)run.ghost=sampleTrace(previous?.trace,run.time);
}
// Project only between the last two gates. A nearby road on the other side
// of a hairpin must never count as progress on the next leg of the course.
function runDirections(run,p,navigation){
  if(run.course.duel)return raceLine(run,p);
  const {course,index}=run,{gates,nodes}=course;
  const gate=gates[index];
  if(!gate)return null;
  const passed=gates[index-1]||{arc:0,segment:0};
  let nearest=Infinity,projection;
  for(let i=passed.segment;i<=gate.segment;i++){
    const n=nodes[i];
    let distance=clamp((p.x-n.x)*n.dx+(p.z-n.z)*n.dz,max(0,passed.arc-n.arc),min(nodes[i+1].arc,gate.arc)-n.arc);
    const q={x:n.x+distance*n.dx,z:n.z+distance*n.dz,arc:n.arc+distance,yaw:n.yaw};
    const d=range2D(p,q);
    if(d<nearest){projection=q;nearest=d}
  }
  run.progress=projection.arc;
  const beyond=(p.x-gate.x)*sin(gate.yaw)-(p.z-gate.z)*cos(gate.yaw);
  run.missed=beyond>3&&projection.arc>=gate.arc-.06;
  run.wrongWay=abs(nearAngle(p.yaw,projection.yaw))>2.31&&p.speed>3;
  let path=[projection,...nodes.filter(n=>n.arc>projection.arc+.4)];
  const target={...nodes.at(-1),name:'Finish line'};
  if(run.missed||nearest>19){
    path=[{x:p.x,z:p.z},gate,...nodes.filter(n=>n.arc>gate.arc+.4)];
  }
  const route=navigation.describe(p,target,path);
  route.meters=course.length-run.progress;
  return route;
}

function timingGate(g,finish){
  const accent=finish?'!#ffe69b':'!#70ffe5';
  for(let s of [-1,1]){
    const x=8.55*s;
    g.box(x,1.86,0,.29,3.72,.198,'#1a212c');
    g.box(x,1.91,.102,.147,3.52,.04,accent);
    g.box(x,3.8,0,.39,.21,.24,accent);
    g.box(x,.19,0,.66,.38,.64,'#161b23');
    // Inward pointing chevrons with a dark backing for daylight legibility.
    for(let j=0;j<2;j++){
      const y=1.72+1.06*j;
      const X=x-s*.58;
      g.box(X,y,0,.857,.917,.17,'#212737');
      for(let k of [-1,1]){
        g.quad([X+s*.36,y+.36*k,.089],[X+s*.013,y+.36*k,.089],
          [X-s*.362,y,.089],[X-s*.015,y,.089],accent);
      }
    }
  }
  if(finish){
    for(let j=0;j<3;j++)for(let i=0;i<34;i++)
      g.plane(-8.25+i*.5,j*.5-.5,.501,.501,.061,(i+j)%2?'#181a20':'#fffbe1');
    g.box(0,4.47,0,17.48,1.04,.22,'#151828');
    g.box(0,3.955,.111,17.48,.061,.047,accent);
    g.label('FINISH',0,4.47,.129,4.08,.77,0,'#fff3ce','#151828','sans');
  }else{
    for(let i=0;i<22;i++)g.plane((i-10.5)*.74,0,.53,.15,.061,accent);
  }
}

// Gate tangents are sampled on the same survey as the pavement. The sampled
// line overlays the race map. Only the nine sector boundaries count as gates.
function pelicanDash(){
  const length=keyway.total,nodes=[],gates=[];
  for(let i=0;i<=180;i++){
    const arc=length*i/180,q=keyway.at(arc);
    nodes.push({x:q.x,z:q.z,arc,dx:q.dx,dz:q.dz,yaw:atan2(q.dx,-q.dz)});
    if(i&&i%20===0)gates.push({...nodes[i],segment:i-1,finish:i===180});
  }
  return {id:'pelican',name:'Pelican Dash',style:'Head to head',duel:true,
    description:'Beat Sol’s Cielo 72 to Pilot Way. Brake before the bends and look for a clean pass on the straights.',
    targets:[39,45,55],length,nodes,gates};
}
const drivingEvents=[pelicanDash(),...runCatalog];

function raceLine(run,p){
  const {course,index}=run,gate=course.gates[index];
  if(!gate)return null;
  const nearest=keyway.nearest(p.x,p.z,17);
  const s=nearest?.s??(p.x< -580?course.length:0);
  const q=keyway.at(s);
  run.progress=clamp(s,course.gates[index-1]?.arc||0,gate.arc);
  run.missed=s>gate.arc+3||!nearest&&s>0;
  run.wrongWay=abs(nearAngle(p.yaw,atan2(q.dx,-q.dz)))>2.21&&p.speed>3;
  const meters=course.length-run.progress;
  const path=[q,...course.nodes.filter(n=>n.arc>s+.6)];
  const dist=gate.arc-s;
  // Warn about the next bend early enough to actually brake for it.
  let turn='straight',distance=dist,street=gate.finish?'Finish line':'Gate '+(index+1);
  for(let d=12;d<min(141,meters);d+=7){
    const t=keyway.at(s+d);
    if(abs(t.bend)<.0074)continue;
    if(d>dist+35)break;
    distance=d;turn=t.bend>0?'right':'left';street=turn==='right'?'Right bend':'Left bend';
    break;
  }
  if(run.missed||run.wrongWay)return {path:[p,gate],meters,street:'Return to gate',turn:'uturn',distance:0};
  return {path,meters,street,turn,distance,curve:true,pace:keyPace(p,q,run.wet,2.35,38,.865)};
}

// The Cielo feeds ordinary throttle, brake and steering commands to the
// same wheel solver as the player. There is no on-rails position update.
function raceSol(run,driver,dt,context,settle,bump){
  const c=run.rival;
  if(run.rivalTime!=null){
    if(c.speed>.1){
      driveVehicle(c,{gas:0,brake:1,steer:clamp(-c.yawRate,-1,1),handbrake:false},dt,context);
      drivetrain(c,dt);
    }else if(c.speed!==0)settle(c);
    return;
  }
  const last={x:c.x,z:c.z},q=keyway.nearest(c.x,c.z,16)||{...keyway.at(0),v:-2.45};
  const lead=keyway.nearest(driver.x,driver.z);
  let lane=-2.45;
  // Move into the empty lane before catching a slower car. Hold the chosen
  // side until its rear bumper is clear, even if the other car changes line.
  const gap=lead?lead.s-q.s:Infinity;
  if(gap>46||gap< -9)c.pass=null;
  if(c.pass==null&&gap>4&&gap<max(20,(c.speed-driver.speed)*1.9)&&abs(lead.v-lane)<3.1)c.pass=2.57;
  if(c.pass!=null)lane=c.pass;
  c.aimLane=approach(c.aimLane??-2.45,lane,1.13,dt);
  let target=keyPace(c,q,context.wet,c.aimLane,27.6,.663);
  if(gap>0&&gap<27&&abs(lead.v-q.v)<2.43)
    target=min(target,sqrt(max(0,(gap-5.42)*13)+max(0,driver.speed)**2));
  const delta=target-c.speed,steer=keySteering(c,q,1,c.aimLane);
  const input={steer,gas:clamp(delta*.36+.094),brake:clamp(-delta*.34),handbrake:false};
  if(target<.25&&c.speed<.29)Object.assign(input,{gas:0,brake:0,handbrake:true});
  driveVehicle(c,input,dt,context);
  drivetrain(c,dt);
  const hit=carContact(driver,c);
  if(hit){
    resolveCarContact(driver,c,hit,context.collision);
    c.recovering=false;
    bump(hit.approach,c,false,hit);
  }
  const finish=run.course.gates.at(-1);
  const f=crossing(last,c,finish);
  if(f>=0){
    run.rivalTime=run.time-run.penalty+dt*f;
    run.rivalArc=run.course.length;
    return;
  }
  // A spin or a pile-up can leave the rival pinned against the guardrail.
  // Use a safe recovery behind its last position, never ahead of the player.
  c.stuck=q.s<run.rivalArc-.3||abs(nearAngle(c.yaw,atan2(q.dx,-q.dz)))>1.44||
    c.overturned||run.time>4&&c.speed<1.2?c.stuck+dt:0;
  run.rivalArc=max(run.rivalArc-.29*dt,q.s);
  if(c.stuck>3.45){
    const back=keyway.point(max(0,run.rivalArc-15),lane);
    if(range2D(driver,back)>6.2){
      settle(c);Object.assign(c,back);
      c.aimLane=lane;c.stuck=0;run.rivalArc=back.s;
    }
  }
}
