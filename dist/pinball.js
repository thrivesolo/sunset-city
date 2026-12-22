'use strict';
// Riptide. Distances on the inclined bed are in millimetres. A rolling
// solid sphere on a slope accelerates at 5/7 g sin(theta). Use short
// substeps so a fast steel ball cannot cross a rubber or a rotating bat.
const ripWidth=536,ripLength=1080,ripMiddle=246,ripRadius=13.49;
const ripSlope=Math.tan(6.5*PI/180),ripGravity=9806.65*sin(6.5*PI/180)*5/7;
const ripBumpers=[[149,271],[341,271],[246,402]];
const ripFlipper={length:105,radius:10,x:121,z:936,low:.412,high:-.537};
const ripPosts=[[122,133,9],[206,133,9],[286,133,9],[370,133,9]];
const ripLane=[164,246,328];
const ripRails=(()=>{
  const list=[];
  const rail=(ax,az,bx,bz,r=3,type='rail',n=-1)=>{
    const dx=bx-ax,dz=bz-az;
    list.push({ax,az,bx,bz,r,dx,dz,q:1/(dx*dx+dz*dz),type,n});
  };
  const arc=(x,z,r,a,b,n)=>{
    const point=i=>[x+cos(mix(a,b,i/n))*r,z+sin(mix(a,b,i/n))*r];
    for(let i=0;i<n;i++)rail(...point(i),...point(i+1));
  };
  arc(210,214,207,PI,PI*1.5,16);
  rail(210,7,326,7);
  arc(326,214,207,PI*1.5,TAU,16);
  rail(533,214,533,1067);
  rail(491,215,491,1067,3,'lane');
  rail(491,1067,533,1067);
  for(let [x,z,r] of ripPosts)rail(x,z-26,x,z+26,r,'post');
  for(let i=0;i<2;i++){
    const mirror=x=>i?2*ripMiddle-x:x;
    const q=(x,y,u,v,...args)=>rail(mirror(x),y,mirror(u),v,...args);
    if(i)q(1,215,1,829);
    else q(3,214,3,829);
    // Two banks of standup targets, a short upper rubber and an inlane.
    q(55,272,88,396,6,'rubber');
    q(6,471,42,532,6,'target',2*i);
    q(42,532,48,606,6,'target',2*i+1);
    q(48,606,6,674,4);
    q(i?1:3,829,121,936,5);
    q(72,726,76,819,7);
    q(76,819,168,873,7);
    q(72,726,168,873,7,'sling',i);
    q(121,936,145,1048,4);
    q(145,1048,145,1080,4);
  }
  return list;
})();
function pinballState(){
  return {score:0,ball:1,stage:'ready',phase:0,clock:0,drawback:0,release:true,
    multiplier:1,targets:0,lanes:0,bonus:0,streak:0,hits:0,lastHit:-6,
    cue:'',flash:0,save:0,insurance:false,nudges:0,tilt:0,nudgeReady:0,
    switches:new Float64Array(9).fill(-1),stall:0,plunges:0,bounce:0,launchSpeed:0,
    bats:[-1,1].map(side=>({side,angle:ripFlipper.low,speed:0,hit:false})),
    x:512,z:934,vx:0,vz:0,spin:0,lastX:512,lastZ:934,force:0};
}
function ripCue(q,label,seconds=1.02){
  q.cue=label;q.flash=seconds;
}
function ripPoints(q,points,n,sound){
  if(q.tilt>0)return;
  q.streak=q.clock-q.lastHit<1.416?min(5,q.streak+1):1;
  q.lastHit=q.clock;q.hits++;
  const value=points*q.multiplier+25*(q.streak-1);
  q.score=min(9999999,q.score+value);
  q.switches[n]=q.clock;
  if(q.flash<.26)ripCue(q,'+'+value,.452);
  sound?.('hit',n,value);
}
function ripNudge(q,sound){
  if(q.stage!=='live'||q.tilt||q.nudgeReady>0)return;
  q.nudgeReady=.35;
  q.nudges+=1;
  if(q.nudges>2.58){
    q.tilt=2.673;q.nudges=0;q.save=0;
    ripCue(q,'TILT  ·  Bats locked',q.tilt);sound?.('tilt');
  }else{
    q.vx+=(q.x>ripMiddle?-1:1)*227;
    q.vz-=314;q.stall=0;
    ripCue(q,q.nudges>=1.87?'Careful!':'Nudge',.664);
    sound?.('kick');
  }
}
function ripDrain(q,sound){
  q.stage='lost';q.phase=0;q.drawback=0;
  q.insurance=q.save>0;
  q.vx=q.vz=q.spin=0;q.z=ripLength+60;
  sound?.(q.insurance?'save':'lost');
  ripCue(q,q.insurance?'Ball saved':q.ball===3?'Last ball':'Ball '+q.ball+' drained',1.12);
}
function ripReset(q){
  if(!q.insurance){
    if(q.ball===3){
      q.stage='over';q.phase=0;return;
    }
    q.ball++;q.multiplier=1;q.targets=q.lanes=0;
  }
  q.x=512;q.z=934;q.vx=q.vz=q.spin=0;
  q.stage='ready';q.phase=0;q.drawback=0;q.release=true;q.stall=0;
  q.tilt=q.nudgeReady=q.nudges=q.save=0;q.switches.fill(-1);
}
function ripContact(q,ax,az,bx,bz,r,type,n,sound,bat=null,inv=0){
  const extent=ripRadius+r,dx=bx-ax,dz=bz-az;
  const t=clamp(((q.x-ax)*dx+(q.z-az)*dz)*inv);
  const u=ax+t*dx,v=az+t*dz;
  let nx=q.x-u,nz=q.z-v;
  const d2=nx*nx+nz*nz;
  if(d2>=extent*extent)return;
  let d=sqrt(d2);
  if(d<.00001){nx=0;nz=1;d=1}
  nx/=d;nz/=d;
  q.x+=nx*(extent-d+.009);q.z+=nz*(extent-d+.009);
  // Subtract the velocity of the rubber at the actual point of contact.
  const ux=bat?bat.side*bat.speed*(v-az):0;
  const uz=bat?-bat.side*bat.speed*(u-ax):0;
  const vx=q.vx-ux,vz=q.vz-uz,approach=nx*vx+nz*vz;
  if(approach>=0)return;
  const spring=type==='bumper'||type==='sling';
  const restitution=type==='rail'||type==='lane'?.54:bat?.567:spring?.853:.739;
  let impulse=-(1+restitution)*approach;
  if(type==='bumper'&&q.clock-q.switches[n]>.123&&approach<-38&&!q.tilt){
    impulse=max(impulse,-approach+1344);
    ripPoints(q,250,n,sound);
  }else if(type==='target'&&q.clock-q.switches[3+n]>.113&&approach<-63&&!q.tilt){
    ripPoints(q,500,3+n,sound);
    q.targets|=1<<n;
    if(q.targets===15){
      q.targets=0;q.score=min(9999999,q.score+4000*q.multiplier);
      q.bonus++;ripCue(q,'Riptide  +'+4000*q.multiplier,1.419);sound?.('jackpot');
    }
  }else if(type==='sling'&&q.clock-q.switches[7+n]>.137&&approach<-55&&!q.tilt){
    impulse=max(impulse,-approach+798);ripPoints(q,125,7+n,sound);
  }else if(bat&&approach<-89){
    q.bounce++;sound?.('rubber');
  }else if(approach<-655&&q.clock-q.lastHit>.071)sound?.('rail');
  // A glancing hit transfers tangential impulse into spin. The underside
  // of a raised flipper cannot fire the ball back up through the rubber.
  const tangent=-nz*vx+nx*vz-q.spin;
  const friction=clamp(-tangent/3.5,-impulse*.183,impulse*.183);
  q.vx+=nx*impulse-nz*friction;q.vz+=nz*impulse+nx*friction;
  q.spin=clamp(q.spin-friction*2.5,-3100,3100);
}
function ripStep(q,dt,input,sound){
  const {left,right,handbrake}=input;
  q.lastX=q.x;q.lastZ=q.z;
  q.clock+=dt;q.phase+=dt;
  for(const k of ['flash','save','tilt','nudgeReady'])q[k]=max(0,q[k]-dt);
  q.nudges=max(0,q.nudges-dt*.27);
  if(!handbrake)q.release=false;
  if(q.stage==='over')return;
  if(q.stage==='lost'&&q.phase>1.14){ripReset(q);return}
  if(q.stage==='ready'){
    if(handbrake&&!q.release){
      q.drawback=clamp(q.drawback+dt*1.23);q.z=934+81*q.drawback;
    }else if(!handbrake&&q.drawback>0){
      q.launchSpeed=1541+1236*sqrt(q.drawback);
      q.vz=-q.launchSpeed;q.drawback=0;q.stage='live';q.phase=0;
      q.save=q.insurance?0:5.8;q.insurance=false;q.plunges++;
      sound?.('launch');
    }
  }
  const parts=max(1,Math.ceil(dt*630-.00001)),h=dt/parts;
  for(let part=0;part<parts;part++){
    for(const b of q.bats){
      const raise=!q.tilt&&(b.side>0?right:left);
      if(!!raise!==b.hit){
        b.hit=!!raise;
        if(raise)sound?.('flip',b.side);
      }
      const aim=raise?ripFlipper.high:ripFlipper.low;
      const omega=raise?20.8:11.4;
      const angle=b.angle+clamp(aim-b.angle,-h*omega,h*omega);
      b.speed=(angle-b.angle)/h;b.angle=angle;
    }
    if(q.stage!=='live')continue;
    const ox=q.x,oz=q.z;
    q.vz+=ripGravity*h;
    q.vx*=1-.123*h;q.vz*=1-.123*h;q.spin*=1-h*1.264;
    q.x+=q.vx*h;q.z+=q.vz*h;
    // The wire at the end of the shooter lane only swings one way.
    if(oz<=209&&q.z>209&&q.x>492){
      q.z=208.93;q.vz=-abs(q.vz)*.692;q.vx=min(q.vx,-247);
    }
    if(q.z>1084){ripDrain(q,sound);break}
    if((oz-136)*(q.z-136)<0&&!q.tilt){
      for(let j=0;j<3;j++){
        if(abs(q.x-ripLane[j])>39||q.lanes&(1<<j))continue;
        q.lanes|=1<<j;q.score=min(9999999,q.score+750*q.multiplier);
        sound?.('lane',j);
        if(q.lanes===7){
          q.lanes=0;q.multiplier=min(5,q.multiplier+1);q.score=min(9999999,q.score+2000);
          ripCue(q,'Surf bonus  ×'+q.multiplier,1.31);sound?.('jackpot');
        }else ripCue(q,'Lane  +'+750*q.multiplier,.74);
      }
    }
    for(const e of ripRails){
      const {ax,az,bx,bz,r}=e;
      if(q.x<min(ax,bx)-r-14||q.x>max(ax,bx)+r+14||q.z<min(az,bz)-r-14||q.z>max(az,bz)+r+14)continue;
      ripContact(q,ax,az,bx,bz,r,e.type,e.n,sound,null,e.q);
    }
    if(q.z<470)for(let j=0;j<3;j++){
      const [x,z]=ripBumpers[j];
      ripContact(q,x,z,x,z,36,'bumper',j,sound);
    }
    if(q.z>837)for(const b of q.bats){
      const f=ripFlipper,x=ripMiddle+(ripMiddle-f.x)*b.side;
      ripContact(q,x,f.z,x-b.side*f.length*cos(b.angle),f.z+f.length*sin(b.angle),
        f.radius,'bat',0,sound,b,1/(f.length*f.length));
    }
    const speed=hypot(q.vx,q.vz);
    if(speed>3970){q.vx*=3970/speed;q.vz*=3970/speed}
    // Clearing a stalled ball is free. A player trapping it deliberately
    // on a raised bat can hold indefinitely to line up the next shot.
    q.stall=speed<71&&!(q.z>838&&(left||right))?q.stall+h:0;
    if(q.stall>1.434||q.x>491&&q.z>1034&&q.vz>0){
      if(q.x>491){q.stage='ready';q.z=934;q.x=512;q.drawback=0;q.release=true;q.vx=q.vz=0}
      else{q.vz=-612;q.vx=q.x<ripMiddle?309:-309}
      q.stall=0;
    }
    if(q.x<-8||q.x>ripWidth+8||q.z<-4){
      q.x=clamp(ox,22,ripWidth-22);q.z=clamp(oz,22,ripLength);q.vz=352;q.vx=0;
    }
  }
}
