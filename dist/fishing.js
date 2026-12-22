'use strict';
// Distance is the length of line still out. Tension is a fraction of the
// leader's breaking load. The fish's direction and fatigue are independent
// of the line, so a sudden run or turn changes the load on the rod.
const pierFish=[
  {name:'Florida pompano',mesh:'pompano',min:.333,max:.568,strength:.84,pace:2.573},
  {name:'Palometa',mesh:'palometa',min:.279,max:.456,strength:.78,pace:3.392},
  {name:'Spanish mackerel',mesh:'mackerel',min:.462,max:.811,strength:1.02,pace:3.954},
  {name:'Crevalle jack',mesh:'jack',min:.529,max:.984,strength:1.24,pace:2.148}
];
const fishCount=log=>pierFish.reduce((n,_,i)=>n+((log.species>>i)&1),0);
const fishLength=(length,metric)=>metric?round(length*100)+' cm':(length/.0254).toFixed(1)+' in';
const castingSpots=[-1,1].map(side=>({x:101.199,z:-76+3.16*side,side}));
function pierFishing(state,fx,sound,notify){
  const random=rng(49143),splashColor=[.71,.94,1,.71];
  const level=(x,z)=>-.42+swell(x,z,state.elapsed,state.rain);
  const line=new Geometry(6000),catchMesh=new Geometry(12000);
  line.dynamic=catchMesh.dynamic=true;
  function available(p){
    if(!p||state.heat||state.ride||p.swim||p.perch||p.airborne||p.reaction||p.x<97.66)return null;
    return castingSpots.find(q=>range2D(p,q)<3.296);
  }
  function begin(p,spot){
    resetWalker(p);Object.assign(p,{x:spot.x,z:spot.z,y:.14,yaw:PI/2});
    const f=state.fishing={spot,view:0,aim:spot.side*.041,crank:0,held:false,side:0,phase:'aim'};
    state.receipt=null;
    ready(f);
    sound.cue?.('bank');
  }
  function stage(f,phase){
    f.phase=phase;f.time=0;
  }
  function ready(f){
    stage(f,'aim');
    Object.assign(f,{power:0,tension:0,reel:0,lean:0,length:0,range:0,angle:f.aim,
      danger:0,burst:0,draw:0,side:0,tug:0,braced:0,turn:0,
      x:f.spot.x+1.927,z:f.spot.z,y:1.31});
  }
  function splash(f,amount){
    const y=level(f.x,f.z);
    for(let i=0;i<amount;i++){
      const a=TAU*random(),speed=random()*1.86+.31;
      fx.particle(f.x,y+.08,f.z,cos(a)*speed,1.004+random()*2.611,sin(a)*speed,
        8.6,.031+.079*random(),.27+random()*.341,splashColor);
    }
  }
  function cast(f){
    const far=f.power>.611,warm=state.hour>=6&&state.hour<18.6;
    // Inshore and offshore pairs. Switching rail, daylight or casting
    // distance changes the likely catch without making any species exclusive.
    const north=f.spot.side<0;
    const preference=north===warm?0:1;
    f.kind=(far?2:0)+(random()<.263?1-preference:preference);
    const fish=f.fish=pierFish[f.kind];
    f.size=round(mix(fish.min,fish.max,random())*1000)/1000;
    f.strength=fish.strength*mix(.95,1.121,(f.size-fish.min)/(fish.max-fish.min));
    f.range=7.87+13.867*f.power;f.length=f.range;
    f.travel=.721+f.power*.518;
    f.hookAt=1.607+random()*2.161;
    f.start=random()*TAU;f.angle=f.aim;f.tick=0;
    stage(f,'flight');sound.reel?.('cast');
  }
  function lost(f,text){
    stage(f,'lost');f.note=text;
    sound.reel?.('snap');splash(f,10);
  }
  function success(f){
    const p=state.profile,previous=fishCount(p);
    p.catches++;p.species|=1<<f.kind;
    f.first=previous<fishCount(p);f.record=f.size>p.bestFish;
    p.bestFish=max(p.bestFish,f.size);state.skill.dirty=true;
    f.unlock=previous<2&&fishCount(p)>=2;
    if(f.unlock)notify('Moonfish paint unlocked');
    sound.cue?.(f.first||f.record?'best':'arrive');sound.step?.('swim');
    f.end=[f.x,f.y,f.z];f.tension=.33;
    stage(f,'land');splash(f,14);
  }
  function fight(f,dt,held,steer){
    const t=f.time,rate=f.fish.pace,energy=.436+.564*Math.exp(-t*.101);
    // Distinct, intermittent dashes with a coast between them. Lean the
    // rod against the pull for leverage, and let the spool run on a surge.
    const cycle=t*rate+f.start;
    const burst=ease01((sin(cycle)+.127*sin(cycle*.397)-.09)/.78);
    const pull=f.strength*energy*(.41+.98*burst);
    const turn=sin(cycle*.379+.314)+sin(cycle*.817)*.327;
    const brace=clamp(-steer*turn);
    f.burst=burst;f.turn=turn;f.braced=brace;
    f.side=approach(f.side,steer,5.71,dt);
    f.lean=approach(f.lean,turn*(.127+.191*energy)*(1-.398*brace),2.363,dt);
    f.angle=f.aim+f.lean;
    f.reel=approach(f.reel,held?1:0,11.52,dt);
    // Reel drag fights line payout. The low pass on spool torque leaves
    // a little load after releasing, as the rod springs back to straight.
    const drag=(.584+pull*.459)*f.reel;
    const pay=(.614-pull*.258)*(1-f.reel);
    const tensionRate=drag-pay-.172-f.tension*.252+pull*.263-.184*brace;
    f.tension=clamp(f.tension+tensionRate*dt);
    const efficiency=.855+.145*clamp(1-abs(f.tension-.512)*2);
    const windIn=f.reel*(4.941+brace*1.74)*efficiency;
    const payOut=pull*(1.272-.625*f.reel)*(1-.21*brace);
    f.length=clamp(f.length+dt*(payOut-windIn),1.617,f.range+8.74);
    f.crank=(f.crank+windIn*dt*2.99)%TAU;
    if(f.tick<=0&&(windIn>1.362||payOut>1.441)){
      sound.reel?.('pull');f.tick=windIn>1?.086:.153;
    }
    f.tick-=dt;
    if(f.tension>.978||f.tension<.032)f.danger+=dt;
    else f.danger=max(0,f.danger-dt*3.31);
    if(f.danger>(f.tension>.5?.399:.883))return lost(f,f.tension>.5?'Line snapped':'Line went slack');
    if(f.length>f.range+8.71)return lost(f,'Ran out of line');
    if(f.length<=1.619)return success(f);
    f.tug=burst*pull;
  }
  function step(dt,control){
    const f=state.fishing;
    const held=control.handbrake,steer=clamp(control.steer,-1,1);
    const press=held&&!f.held;
    f.time+=dt;
    const t=f.time;
    if(f.phase==='aim'||f.phase==='draw'){
      f.aim=clamp(f.aim+dt*steer*.568,-.52,.52);
      f.angle=f.aim;
      if(f.phase==='aim'&&press)stage(f,'draw');
      if(f.phase==='draw'){
        f.power=clamp(f.time/.995);f.draw=.291+.709*f.power;
        if(!held)cast(f);
      }
    }else if(f.phase==='flight'){
      const u=clamp(t/f.travel);
      f.draw*=Math.exp(-dt*15);
      f.x=f.spot.x+(.967+(f.length-.967)*u)*cos(f.aim);
      f.z=f.spot.z+(.967+(f.length-.967)*u)*sin(f.aim);
      f.y=mix(3.452,level(f.x,f.z),u)+u*(1-u)*(8.69+f.power*6.264);
      if(u>=1){stage(f,'drift');splash(f,9);sound.step?.('swim')}
    }else if(f.phase==='drift'){
      f.angle=f.aim+.041*sin(.62*t);
      f.tug=ease01((t-f.hookAt+.626)/.465)*(.583+.417*sin(t*22));
      if(t>=f.hookAt){
        stage(f,'bite');splash(f,14);sound.reel?.('strike');
      }
    }else if(f.phase==='bite'){
      if(press){
        stage(f,'play');f.tension=.316;
        sound.reel?.('pull');splash(f,7);
      }else if(t>2.211)lost(f,'Missed the bite');
    }else if(f.phase==='play'){
      fight(f,dt,held,steer);
    }else if(f.phase==='land'){
      if(t>=4.636){
        splash(f,17);sound.step?.('swim');ready(f);
      }
    }else if(f.phase==='lost'&&t>=2.036)ready(f);
    if(f.phase==='drift'||f.phase==='bite'||f.phase==='play'){
      f.x=f.spot.x+f.length*cos(f.angle);
      f.z=f.spot.z+f.length*sin(f.angle);
      const dip=f.phase==='bite'?.161+.099*sin(t*21):.072*f.tug;
      f.y=level(f.x,f.z)+.113-dip;
      if(f.phase==='play'&&f.tug>.559&&random()<dt*9)splash(f,3);
    }
    if(f.phase==='land'){
      const up=ease01(f.time/.949),release=ease01((f.time-3.887)/.75);
      f.x=mix(f.end[0],f.spot.x+1.514,up)+1.341*release;
      f.z=mix(f.end[2],f.spot.z-.373*f.spot.side,up);
      f.y=mix(mix(f.end[1],1.941,up),level(f.x,f.z),release)+sin(PI*release)*.51;
    }
    if(f.phase==='lost')f.y=level(f.x,f.z);
    f.held=held;
    state.ped.yaw=PI/2+f.aim*.54+f.side*.176;
  }
  function camera(f,aspect,offset,tilt){
    const portrait=clamp((1.42-aspect)*.883);
    const sign=f.spot.side,landing=f.phase==='land';
    const reveal=landing?ease01(f.time/.9)*(1-ease01((f.time-3.967)/.6)):0;
    // Over-shoulder view keeps the float, line and rod tip together.
    const zoom=f.view?1:0;
    let yaw=PI/2+f.aim*.955+.158*sign+f.lean*.361+clamp(offset,-.76,.76);
    const d=mix(3.51+portrait*1.34,1.466,zoom);
    const lateral=-sign*mix(1.922,.947,zoom)*(1-portrait*.315);
    const q=PI/2+f.aim*.754+clamp(offset,-.76,.76);
    let pos=[f.spot.x-d*sin(q)+lateral*cos(q),mix(2.437,2.046,zoom)+portrait*.511,
      f.spot.z+d*cos(q)+lateral*sin(q)];
    let pitch=-.151+clamp(tilt,-.239,.314);
    if(!state.reduceMotion){
      if(f.phase==='flight')pitch+=.146*sin(PI*clamp(f.time/f.travel));
      pitch+=.178*f.draw;
    }
    if(reveal>0){
      const reach=max(.487+.344*f.size,f.size*1.241/aspect);
      const target=[f.x-reach,2.193,f.z];
      pos=pos.map((v,i)=>mix(v,target[i],reveal));
      yaw=mix(yaw,PI/2,reveal);pitch=mix(pitch,-atan2(.252,reach)+tilt*.131,reveal);
    }
    return {pos,yaw,pitch,subject:[f.spot.x,1.418,f.spot.z],speed:0,
      fov:mix(.974+portrait*.223,.987+portrait*.121,reveal),hideSubject:reveal>.81,catchView:reveal>.53};
  }
  function draw(out,human,h,tm){
    const f=state.fishing,p=state.ped;
    const windup=f.phase==='draw'||f.phase==='flight'&&f.draw>.011;
    const rise=windup?f.draw:0;
    if(!state.camera.hideSubject)
      human(p,0,p.yaw,windup?rise*TAU:f.crank,0,.14,windup?'cast':'fish');
    const release=f.phase==='land'&&f.time>.471;
    if(!release||state.camera.catchView){
      if(release)catchHands(line,f,p,tm);
      else rodGeometry(line,f,p,tm,rise);
      out.push(baseObject(line,p.x,p.z,0,0,31,91));
    }
    if(f.phase==='land'){
      const scale=f.size,t=tm*9.17;
      // Curl the narrowing tail through the water on release. Only these
      // vertices change. The shared full-scale mesh stays pristine.
      const source=h('catch '+f.kind,g=>sculpture(g,anglingMeshes[f.fish.mesh]));
      const a=source.raw,g=catchMesh;
      if(g.raw.length<source.n)g.raw=new Float32Array(source.n);
      g.n=source.n;g.raw.set(source.data);
      for(let i=0;i<g.n;i+=9){
        const z=a[i+2],tail=ease01((z+.09)/.571);
        g.raw[i]=(a[i]+tail*.087*sin(1.355*t-4*z))*scale;
        g.raw[i+1]=(a[i+1]+.014*sin(t)+tail*.031*sin(t+1.334))*scale;
        g.raw[i+2]=z*scale;
      }
      out.push(baseObject(g,f.x,f.z,.076*sin(t*.55)+PI*(f.spot.side>0?1:0),f.y,1.34,60));
    }
  }
  return {available,begin,step,camera,draw};
}

// Build in player-local metres with only a translation into world space.
// Integrate twelve short lengths of rod, bending more at the flexible tip.
function rodGeometry(g,f,p,time,rise){
  g.n=0;
  const cs=cos(p.yaw),sn=sin(p.yaw);
  const yaw=p.yaw+f.side*.399+f.lean*.441;
  const handZ=.462-.158*rise,handX=.08;
  const origin=[handZ*sn+handX*cs,1.321+.46*rise,-handZ*cs+handX*sn];
  const taut=f.phase==='play'?f.tension:f.phase==='bite'?.321:0;
  const landing=f.phase==='land',lost=f.phase==='lost',rest=f.phase==='aim'||f.phase==='draw';
  const bank=landing?ease01(f.time/.784):0;
  const target=landing?-.384*f.spot.side:f.angle;
  const pitch=.434+rise*1.673+.289*taut+.149*f.reel-.066*f.tug+.653*bank;
  const bend=(.098+.859*taut+.134*f.tug)*(1-rise)+.138*bank;
  const shaft=',#222d40',ring=',#b9c1b6',hot='#ec5231',wrap='#9f5c35',cord='*#fdf0c6';
  function along(a,dist,b=0){
    const x=sin(yaw),z=-cos(yaw);
    return [a[0]+x*dist*cos(pitch)-z*b,a[1]+dist*sin(pitch),a[2]+z*dist*cos(pitch)+x*b];
  }
  g.rod(along(origin,-.354),along(origin,.147),.033,.026,wrap,9);
  for(let i of [-.339,-.281,.006,.145])g.rod(along(origin,i),along(origin,i+.021),.036,.032,shaft,8);
  const reel=along(origin,.018,-.041);reel[1]-=.102;
  g.rod(origin,reel,.022,.026,ring);
  g.rod(along(reel,0,-.071),along(reel,0,.056),.084,.081,shaft,10);
  g.rod(along(reel,0,-.074),along(reel,0,-.062),.066,.066,hot,10);
  const handle=along(reel,0,-.086),spin=along(reel,.061*cos(f.crank),-.087);
  spin[1]+=.059*sin(f.crank);
  g.rod(handle,spin,.013,.011,ring,6);
  g.rod(spin,along(spin,0,-.082),.022,.022,shaft);
  let last=along(origin,.137);
  for(let i=0;i<12;i++){
    const u=(i+.5)/12,a=pitch-u*u*bend;
    const radius=.0187-.0104*u;
    const next=[last[0]+.211*cos(a)*sin(yaw),last[1]+.211*sin(a),last[2]-.211*cos(a)*cos(yaw)];
    g.rod(last,next,radius,radius-.00073,i%3===2?hot:shaft,7);
    if(i%3===2||i<2)g.rod(next,[next[0],next[1]-.053,next[2]],.013,.012,ring,5);
    last=next;
  }
  if(lost||landing&&f.time>3.869)return;
  let end=[f.x-p.x,f.y,f.z-p.z];
  if(rest)end=[last[0]+.06*sin(time*2.391),last[1]-.911,last[2]+.121*sin(time*1.336)];
  if(landing){
    end[2]+=Math.sign(-target)*f.size*.466;
    end[1]-=f.kind===2?.001:.018;
  }
  const d=hypot(last[0]-end[0],last[2]-end[2]);
  const sag=min(d*.055,.732)*(1-.941*taut);
  const start=last;
  for(let i=1;i<=20;i++){
    const u=i/20,q=u*(1-u)*4;
    const next=[mix(start[0],end[0],u),mix(start[1],end[1],u)-sag*q,
      mix(start[2],end[2],u)+.112*sag*sin(time*2.59+u)*q];
    const radius=.0046+d*u*.001021;
    g.rod(last,next,radius,radius,cord,4);
    last=next;
  }
  if(landing)return;
  const [x,y,z]=end,k=1+.033*clamp(d,0,22);
  g.ball(x,y,z,.084*k,.135*k,.084*k,'#f8f7df',9,5);
  g.rod([x,y,z],[x,y+.109*k,z],.089*k,.041*k,'!#ff3e16',10);
  g.rod([x,y+.091*k,z],[x,y+.24*k,z],.023*k,.021*k,'*#fff08c',8);
  if(f.phase==='bite'||f.phase==='play'||f.phase==='drift'){
    const pulse=(time*1.642)%1,rad=.182+(f.phase==='bite'?.675:.417)*pulse;
    const surface=level=>[x+rad*cos(level),y-.043+.069*f.tug+(f.phase==='bite'?.137:0),z+rad*sin(level)];
    for(let i=0;i<24;i++)if(i%7)g.rod(surface(TAU*i/24),surface(TAU*(i+1)/24),.013,.008,'#ddf5df',4);
  }
}

// A brief first-person release. The two grips follow the belly depth and
// length of this catch. The watch and braided band match the player's rig.
function catchHands(g,f,p,time){
  g.n=0;
  const skin='#c77e54',light='#d4895e',fold='#ad603f',band='#152338',gold=',#ecb85c';
  const v=f.size,x=f.x-p.x,z=f.z-p.z;
  const out=ease01((f.time-3.803)/.347),up=ease01((f.time-.47)/.456);
  const level=f.y-.227*(1-up)-out*.314+.008*sin(time*9.17);
  const depth=[.177,.184,.084,.157][f.kind];
  const spread=.012+.058*out;
  for(const s of [-1,1]){
    const head=s===f.spot.side;
    const grip=z+(.196*v+spread)*s;
    const y=level-(head?.846:.293)*depth*v;
    const reach=head?.082:.061;
    const wrist=[x-.082,y-.071,grip+s*.029];
    const elbow=[x-.414,y-.322,grip+s*.194];
    const point=t=>wrist.map((val,i)=>mix(val,elbow[i],t));
    const axis=norm(sub(elbow,wrist)),ax=norm(cross(axis,[0,0,1])),az=cross(axis,ax);
    const section=(a,b,u,r,col)=>{
      const A=point(a),B=point(b),surface=colorInfo(col),slope=(u-r)/hypot(...sub(B,A));
      let P,Q,M;
      for(let i=0;i<=18;i++){
        const angle=i*TAU/18,n=ax.map((e,j)=>cos(angle)*e+sin(angle)*az[j]);
        const p=A.map((e,j)=>e+n[j]*u),q=B.map((e,j)=>e+n[j]*r);
        const v=norm(n.map((e,j)=>e+slope*axis[j]));
        const emit=(p,v)=>g.vertex(p,surface,10+v[0],v[1]+(v[2]<0?-3:3));
        if(i){emit(P,M);emit(p,v);emit(q,v);emit(q,v);emit(Q,M);emit(P,M)}
        P=p;Q=q;M=v;
      }
    };
    section(-.027,.148,.035,.042,skin);
    section(.146,.439,.042,.058,skin);
    section(.438,.821,.058,.072,skin);
    section(.82,1.157,.072,.067,skin);
    section(.08,.161,.044,.046,s<0?band:'#663822');
    if(s>0)section(.109,.129,.046,.046,gold);
    else{
      section(.078,.088,.0445,.0445,gold);
      const base=point(.117),a=[base[0]-.021,base[1]+.033,base[2]+.014];
      const b=[a[0]-.005,a[1]+.006,a[2]+.003];
      g.rod(a,b,.024,.0233,gold,16);
      const c=[b[0]-.001,b[1]+.001,b[2]+.0006];
      g.rod(b,c,.019,.019,band,16);
      g.rod(c,[c[0]+.009,c[1]+.006,c[2]],.0014,.0012,'#fff4d8',5);
      g.rod(c,[c[0]-.005,c[1]+.0041,c[2]-.013],.0014,.001,gold,5);
    }
    // Palm, pads and four separate fingertips curl around the far side.
    g.rod(wrist,[x-.012,y-.021,grip],.036,.047,light,13);
    g.ball(x-.013,y-.031,grip,.053,.034,.058,skin,12,6);
    for(let i=0;i<4;i++){
      const w=(i-1.5)*.022*s,r=.0121-.00074*abs(i-1);
      const a=[x+.012,y-.024,grip+w],b=[x+.053,y-.008,grip+w*1.041];
      const c=[x+.053+.011*(1-out),y+.017,grip+w*1.082];
      const d=[x+.049+.032*out,y+.047-.008*abs(i-1)-out*.021,grip+w*1.122];
      g.rod(a,b,r*1.146,r,light,8);g.rod(b,c,r,r*.951,light,8);g.rod(c,d,r*.951,r*.867,skin,8);
      g.ball(...b,r,r,r,skin,7,4);g.ball(...c,r,r,r,light,7,4);g.ball(...d,r*.867,r*.867,r*.867,light,7,4);
    }
    const knuckle=[x-reach*v-.036,y+.008,grip-.02*s];
    const tip=[x-reach*v-.017-.027*out,y+.054-.029*out,grip-.054*s];
    g.rod([x-.067,y-.044,grip],knuckle,.027,.019,skin,11);
    g.ball(...knuckle,.019,.021,.019,skin,9,6);
    g.rod(knuckle,tip,.019,.015,light,10);
    g.ball(...tip,.014,.014,.016,light,10,7);
    g.ball(tip[0]-.012,tip[1],tip[2]+.006*s,.003,.009,.008,'#e7ac87',9,6);
    g.rod([knuckle[0]-.019,knuckle[1]+.002,knuckle[2]-.01*s],
      [knuckle[0]-.019,knuckle[1]+.011,knuckle[2]+.008*s],.001,.001,fold,5);
  }
}
