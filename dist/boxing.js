'use strict';

// An open-air training spot, reachable directly from the beach. The
// hanging bag and the trainer belong to the current game, not the city
// template, so neither animation nor contacts leak between playthroughs.
const boxingClub={x:32.54,z:38.36,y:-.06};
function boxingCorner(place,geo,props){
  const {x,z,y}=boxingClub;
  const ink='#112938',aqua='#178d8a',sand='#ffedbf',hot='#e44e30',steel=',#9daeb1';
  function stand(g){
    g.bulbs=[];
    for(const side of [-1,1]){
      const u=side*2.619;
      // Cantilevered lamps over the two corners of the exercise mat.
      g.box(u,2.973,.823,.096,.116,1.793,ink);
      g.rod([u,2.332,.063],[u,2.944,.955],.039,.037,steel,7);
      g.box(u,2.866,1.488,.603,.146,.443,ink);
      g.box(u,2.791,1.488,.573,.039,.402,steel);
      const warm=side<0;
      for(let i=-1;i<=1;i++)g.box(u,2.759,1.487+.111*i,.51,.028,.089,warm?'*#ffd590':'*#d0f8ff');
      g.bulbs.push([u,2.712,1.49,2.53,warm?1:.69,warm?.81:.89,warm?.46:1,.695]);
      g.box(u,1.627,0,.153,3.324,.157,ink);
      g.box(u,.522,0,.243,1.09,.251,aqua);
      for(const h of [.201,.352,.873])g.box(u,h,0,.251,.052,.259,sand);
      g.box(u,.059,0,.55,.127,.52,'#786858');
      g.rod([u,2.14,0],[u-side*.724,2.853,0],.058,.056,ink,8);
      for(const shift of [-1,1]){
        g.box(u+shift*.155,.124,0,.176,.046,.219,steel);
        g.rod([u+shift*.198,.123,0],[u+shift*.198,.167,0],.036,.036,ink,6);
      }
    }
    g.box(0,2.916,0,5.626,.195,.214,ink);
    g.box(0,3.3,0,5.316,.697,.146,aqua);
    g.box(0,3.625,.008,5.613,.086,.267,ink);
    g.box(0,3.028,0,5.327,.047,.175,sand);
    g.box(0,2.847,.107,4.03,.017,.029,'*#ffeec0');
    for(const side of [-1,1]){
      g.label('CORAL BOXING',0,3.344,side*.081,3.93,.46,side<0?PI:0,sand,aqua,'road');
      for(const k of [-1,1])for(let j=0;j<3;j++)
        g.box(k*(2.122+j*.161),3.34,.001,.072,.317-.053*j,.165,sand);
    }
    g.box(0,2.838,0,.219,.097,.273,steel);
    g.rod([0,2.858,0],[0,2.738,0],.043,.035,ink,10);
    // A flat exercise mat with a taped seam, corner marks and a faded
    // central sunburst. The sand around it stays fully traversable.
    g.plane(0,2.602,5.037,5.431,.014,'#167e7d');
    for(const side of [-1,1]){
      g.plane(2.447*side,2.602,.041,5.31,.019,sand);
      g.plane(0,2.602+side*2.617,4.91,.041,.019,sand);
      g.plane(side*.842,2.602,.012,5.192,.019,'#216062');
      for(const k of [-1,1])for(let j=0;j<3;j++)
        g.plane(side*(2.305-j*.133),2.602+2.433*k,.067,.15,.024,sand);
    }
    for(let j=0;j<48;j++){
      const a=j*TAU/48,b=(j+.984)*TAU/48;
      const spot=(r,t)=>[r*sin(t),.021,2.66+r*cos(t)];
      g.quad(spot(1.34,a),spot(1.34,b),spot(1.404,b),spot(1.404,a),'#9fc3ad');
      if(j%3===0)g.tri(spot(1.105,a),spot(.822,b+.067),spot(1.105,b),'#5fa59a');
    }
    // Small equipment bench with a folded towel, rope and water bottles.
    for(const side of [-1,1])g.box(-2.987,.223,1.86+side*.782,.44,.431,.078,ink);
    for(let i=0;i<4;i++)g.box(-3.205+i*.145,.466,1.86,.137,.071,2.19,'w#be7744');
    g.box(-2.997,.562,2.346,.451,.131,.568,'#f6e1c5');
    for(const dz of [-.154,.127])g.box(-2.997,.631,2.346+dz,.459,.009,.043,hot);
    for(let k=0;k<2;k++){
      const u=-2.944-k*.106,v=1.006+k*.342;
      g.rod([u,.505,v],[u,.814,v],.092,.076,k?hot:aqua,12);
      g.rod([u,.814,v],[u,.858,v],.078,.032,ink,12);
      g.rod([u,.858,v],[u,.895,v],.029,.024,sand,10);
    }
    for(let j=0;j<26;j++){
      const node=t=>[-3+.193*cos(t*TAU/26),.513,1.776+.267*sin(t*TAU/26)];
      g.rod(node(j),node(j+1),.012,.012,ink,5);
    }
    for(let j=0;j<2;j++)g.rod([-3.2,.535,1.657+j*.071],[-2.925,.535,1.682+j*.051],.028,.028,hot,7);
    // Suspended speed ball and leather swivel.
    g.rod([1.753,2.88,0],[1.753,2.204,0],.034,.034,steel,8);
    g.rod([1.753,2.207,0],[1.753,2.14,0],.379,.371,'w#a35f3d',18);
    g.rod([1.753,2.15,0],[1.753,1.978,0],.036,.027,ink,8);
    g.ball(1.753,1.916,0,.114,.167,.113,hot,12,6);
    g.rod([1.753,1.889,0],[1.753,1.932,0],.116,.116,sand,12);
  }
  place(geo(stand),x,z,0,y,7,177);
  for(const k of [-1,1])props.push({x:x+k*2.619,z,w:.155,d:.164,h:3.61},
    {x:x+k*2.619,z:z+.824,w:.283,d:.91,low:y+2.704,h:y+3.04});
  props.push({x,z,w:2.806,d:.135,low:2.747,h:3.623},
    {x:x-2.987,z:z+1.86,w:.286,d:1.096,h:.62},
    {x:x+1.753,z,w:.206,d:.206,low:1.658,h:2.853});
}
function heavyBag(g){
  const ink='#1c2b38',red='#cd452c',leather='#922b22',white='#ffe8bc';
  for(let j=0;j<4;j++){
    const a=TAU*j/4+.734,x=cos(a)*.175,z=sin(a)*.175;
    g.rod([0,0,0],[x,-.614,z],.011,.014,',#b9c3bf',6);
    g.rod([x,-.578,z],[x,-.814,z],.029,.039,ink,8);
    for(let k=1;k<8;k++)g.ball(x*k/8,-.614*k/8,z*k/8,.019,.026,.019,',#7b8583',6,3);
  }
  const parts=[[-.677,.181,ink],[-.747,.23,ink],[-.863,.232,white],[-.906,.232,red],
    [-1.017,.232,red],[-1.431,.252,red],[-1.784,.233,leather],[-1.805,.236,ink],
    [-1.868,.237,white],[-1.906,.235,ink],[-2.096,.218,ink],[-2.151,.158]];
  for(let i=0;i<parts.length-1;i++){
    const [a,r,c]=parts[i],[b,q]=parts[i+1];
    g.rod([0,a,0],[0,b,0],r,q,c,20);
  }
  for(const k of [-1,1]){
    for(let i=0;i<3;i++)g.box(0,-1.128-.062*i,k*.243,.161-i*.029,.029,.018,white);
    g.rod([k*.226,-.908,0],[k*.249,-1.431,0],.009,.009,leather,6);
    g.rod([k*.249,-1.431,0],[k*.231,-1.784,0],.009,.009,leather,6);
  }
}
function beachBoxing(s,world,sound,getG){
  const {x,z,y}=boxingClub;
  const coach={coach:true,x,z:z+1.176,y,yaw:0,seed:43,moving:false,motion:0,
    dir:1,gait:0,speed:0,run:0,pace:1.458,immune:0,dodge:0,flee:0,wait:0,startle:0};
  s.crowd.push(coach);
  const bag={x,z,y,bag:true,w:.239,d:.239,h:y+2.08};
  const punchbag=baseObject(getG('punchbag',heavyBag),x,z,0,y+2.766,3.02,114);
  punchbag.motion=new Float32Array(4);
  let tilt=0,sway=0,du=0,dv=0,wait=.486,combo=0,beat=null,rest=0;
  let remove=world.indexVolume(bag,true),ix=x,iz=z;
  const home={x,z:z+1.176},aside={x:x+1.694,z:z+1.581};
  const welcome={x:x+.887,z:z+1.368};
  function strike(nx,nz,power,pan,audible=true){
    du=clamp(du+nx*power,-1.47,1.47);
    dv=clamp(dv-nz*power,-1.47,1.47);
    if(audible){
      if(sound.heavyBag)sound.heavyBag(power,pan);
      else sound.impact?.(.39*power,'body',pan);
    }
  }
  function swing(dt){
    if(abs(du)+abs(dv)+abs(tilt)+abs(sway)<.00007)return;
    const u=sway,v=tilt;
    const drag=Math.exp(-dt*.872);
    du=(du-9.81/1.382*sin(sway)*dt)*drag;dv=(dv-9.81/1.382*sin(tilt)*dt)*drag;
    sway=clamp(sway+du*dt,-.474,.474);tilt=clamp(tilt+dv*dt,-.474,.474);
    const px=x+sin(sway)*cos(tilt)*1.377,pz=z-sin(tilt)*1.377;
    // The bag yields to someone who has stepped in while it was swung
    // away. Use the same rounded clearance as the walking collision test.
    function blocks(body,r){
      if(!body||abs(body.x-px)>1||abs(body.z-pz)>1||body.y>bag.h)return false;
      const gap=hypot(max(0,abs(body.x-px)-bag.w),max(0,abs(body.z-pz)-bag.d));
      return gap<r&&gap*gap<boxGap(bag,body.x,body.z);
    }
    if(blocks(s.ped,.326)||blocks(coach,.3)){
      sway=u;tilt=v;du*=-.24;dv*=-.24;
    }else{bag.x=px;bag.z=pz}
    if(abs(ix-bag.x)+abs(iz-bag.z)>.213){
      remove();ix=bag.x;iz=bag.z;remove=world.indexVolume(bag,true);
    }
    punchbag.motion[2]=tilt;punchbag.motion[3]=sway;
  }
  function range(p,view,radius=2.07){
    if(!p||!s.ped||s.sparring||s.rival||p.swim||p.reaction||p.airborne)return false;
    const d=range2D(p,bag);
    if(d>radius||d<.327||abs(p.y-y)>.329)return false;
    const a=headingTo(p,bag);
    if(min(abs(nearAngle(view,a)),abs(nearAngle(p.yaw,a))+.26)>1.03)return false;
    const point={x:bag.x-sin(a)*.414,z:bag.z+cos(a)*.414,y};
    return streetSight(world,s,p,point);
  }
  function available(p,view){
    if(!p||s.sparring||s.heat||s.call||s.interaction||p.reaction||p.swim||p.airborne||s.rival||s.warning||
       coach.reaction||coach.calling||coach.defending||coach.threat||coach.flee||!s.crowd.includes(coach))return false;
    const a=headingTo(p,coach);
    return range2D(p,coach)<3.24&&abs(p.y-y)<.53&&abs(nearAngle(view,a))<1.508&&
      range2D(p,home)<5.32&&streetSight(world,s,p,coach);
  }
  let waypoint=null;
  function move(w,goal,dt,pace,look=null){
    const gap=range2D(w,goal);
    // If the coach ends up on the far side of the equipment after a
    // dodge, go round the leather bag, then turn back to the mat.
    if(waypoint&&(waypoint.goal!==goal||range2D(waypoint,w)<.085))waypoint=null;
    if(!waypoint&&gap>.52&&range2D(w,bag)<4.7&&goal!==w){
      const ax=goal.x-w.x,az=goal.z-w.z;
      const t=clamp(((bag.x-w.x)*ax+(bag.z-w.z)*az)/(gap*gap));
      if(t>.001&&boxGap(bag,w.x+t*ax,w.z+t*az)<.108){
        const side=Math.sign(w.x-bag.x)||Math.sign(goal.x-bag.x)||1;
        waypoint={x:bag.x+side*.947,z:w.z<bag.z+.316&&abs(w.x-bag.x)<.767?min(w.z,bag.z-.674):bag.z+.804,goal};
      }
    }
    const dest=waypoint||goal,a=headingTo(w,dest);
    const d=min(dt*pace,max(0,range2D(w,dest)-.042));
    const dx=sin(a)*d,dz=-cos(a)*d;
    let travel=0;
    if(d>.00003&&world.clear(w.x+dx,w.z+dz,.296,w.y)&&
       !s.roster.some(c=>bodyContact({x:w.x+dx,z:w.z+dz},c,.321))){
      w.x+=dx;w.z+=dz;travel=d;
      w.motion=(w.motion+d*TAU/strideLength(w.run))%TAU;
    }
    const facing=travel?a:look?headingTo(w,look):0;
    w.yaw=smoothTurn(w.yaw,facing,10.7,dt);
    w.speed=travel/dt;w.moving=travel>.00003;
    w.run=approach(w.run,clamp((w.speed-1.98)/1.78),12,dt);
    w.gait=approach(w.gait,+w.moving,13,dt);
    w.y=world.elevation(w.x,w.z);
    return gap;
  }
  function step(p,dt){
    swing(dt);
    if(!s.crowd.includes(coach))return;
    const w=coach,gap=range2D(p,w);
    w.training=null;
    if(w.reaction||w.defending||w.calling||w.threat||w.talking){
      beat=null;wait=.97;rest=1.016;return;
    }
    w.immune=max(0,w.immune-dt);w.dodge=max(0,w.dodge-dt);w.flee=max(0,w.flee-dt);
    rest=max(0,rest-dt);
    if(p.kind&&gap<7&&roadSpeed(p)>2.74){
      const speed=roadSpeed(p),a=p.yaw+(p.speed<0?PI:0),dx=w.x-p.x,dz=w.z-p.z;
      if(dx*sin(a)-dz*cos(a)>0&&gap<2.61+speed*.61&&abs(dx*cos(a)+dz*sin(a))<1.82){
        const k=Math.sign(dx*cos(a)+dz*sin(a))||1;
        w.flee=1.17;w.away={x:w.x+k*2.57*cos(a),z:w.z+k*2.57*sin(a)};
      }
    }
    if(w.flee>0){
      if(!w.away)w.away={x:x+2.07,z:z+3.16};
      beat=null;move(w,w.away,dt,3.749,p);return;
    }
    w.away=null;
    const pass=range2D(p,home)<1.363||range2D(p,bag)<1.787;
    if(pass)rest=1.175;
    if(pass||rest>0||!p.kind&&range2D(p,home)<3.72){
      beat=null;wait=.616;
      // Step out of the bag lane as the player approaches. Keep both
      // targets visible, and leave a straight path to the equipment.
      const goal=pass||rest>0||range2D(p,welcome)<1.16?aside:welcome;
      const a=headingTo(w,goal),step={x:w.x+sin(a)*dt*1.772,z:w.z-cos(a)*dt*1.772};
      const goingCloser=gap<.98&&range2D(step,p)<gap;
      move(w,goingCloser?w:goal,dt,1.772,p);return;
    }
    if(move(w,home,dt,1.52,bag)>.164||abs(nearAngle(w.yaw,0))>.231){beat=null;return}
    if(gap>80){beat=null;wait=.49;return}
    if(!beat){
      wait-=dt;
      if(wait<=0){
        const hook=combo%3===2;
        beat={t:0,duration:hook?.763:.61,contact:hook?.322:.248,side:combo%2?-1:1,hook};
        combo=(combo+1)%6;
      }
    }
    if(beat){
      beat.t+=dt;
      if(beat.t>=beat.contact&&!beat.hit){
        beat.hit=true;
        if(range2D(bag,w)<1.457){
          const pan=(bag.x-p.x)*cos(p.yaw)+(bag.z-p.z)*sin(p.yaw);
          const power=beat.hook?.825:.576;
          strike(.137*beat.side,-1,power,0,false);
          if(gap<12)sound.heavyBag?.(power*(1-gap/12)**1.3,clamp(pan/max(1,gap),-1,1));
        }
      }
      if(beat.t>=beat.duration){beat=null;wait=combo%3===0?1.17:.164}
    }
    w.training=beat||{idle:true};
  }
  return {coach,bag,step,range,available,strike,
    draw(out,p){if(range2D(p,bag)<118)out.push(punchbag)}};
}
