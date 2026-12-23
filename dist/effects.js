'use strict';
// Each side of the body has four crush samples, ordered left to right or
// nose to tail. Keep the original mesh shared between all cars of a colour.
// Replace the small record at impact so a saved garage pose stays intact.
function damageBody(c,x,z,nx,nz,delta,scrape){
  if(c.kind==='bike')return;
  const amount=clamp((delta-2.3)/21)+.105*clamp(scrape/15);
  if(amount<.025)return;
  const cs=cos(c.yaw),sn=sin(c.yaw);
  const u=(x-c.x)*cs+(z-c.z)*sn,v=(z-c.z)*cs-(x-c.x)*sn;
  const end=clamp((abs(v)-1.35)/.74)*(.34+.66*abs(nz*cs-nx*sn));
  const side=clamp((abs(u)-.52)/.37)*(.34+.66*abs(nx*cs+nz*sn));
  const panels=c.damage?.panels.slice()||new Float32Array(16);
  function dent(start,q,weight,spacing,radius){
    for(let j=0;j<4;j++){
      const distance=(q-(j-1.5)*spacing)/radius;
      const pressure=clamp(amount*weight)*Math.exp(-distance*distance);
      panels[start+j]+=pressure*(1-panels[start+j]);
    }
  }
  dent(v<0?0:4,u,end,.58,.47+.68*amount);
  dent(u<0?8:12,v,side,1.17,.78+.6*amount+.63*clamp(scrape/18));
  // One broken cluster dims its beam, bloom and reflection together.
  const lamps=new Float32Array(4);
  for(let i=0;i<4;i++){
    const corner=i<2?0:3,flank=i%2?12:8;
    const depth=max(.5*(panels[i*2]+panels[i*2+1]),.72*panels[flank+corner]);
    lamps[i]=1-clamp((depth-.21)*2.12);
  }
  let crack=c.damage?.crack;
  const severity=v<0?clamp((delta*end-13)/14):0;
  if(severity>(crack?.[2]||0)){
    const sill=c.kind==='sport'?.79:utilityBody(c.kind)?1.07:c.kind==='classic'?.864:.91;
    crack=new Float32Array([crack?.[0]??clamp(u*.56+.054,-.52,.52),.182,severity,sill]);
  }
  // Only deep loss of front structure affects cooling and engine output.
  // A scratched fender or a rear-end tap leaves the drivetrain alone.
  const engine=clamp((max(panels[1],panels[2])-.56)/.42);
  c.damage={panels,lamps,crack,engine,kind:c.kind};
}

// Four continuous tread ribbons. Track ends follow the loaded tyre, so a
// handbrake flick, front lockup and a wheel on sand leave different traces.
// One reusable mesh and a bounded history keep a long slide inexpensive.
function tyreTracks(){
  const trail=baseObject(new Geometry(640*6),0,0,0,0,1,100);
  trail.g.dynamic=trail.decal=trail.flat=true;trail.alpha=.82;
  const lines=[],tails=[null,null,null,null];
  let last=null,elapsed=0,dirty=false;
  function step(dt,p,wet){
    elapsed+=dt;
    if(p!==last){last=p;tails.fill(null)}
    dirty=lines.length>0;
    while(lines.length&&lines[0].until<=elapsed)lines.shift();
    if(!p?.patch||p.airborne||p.overturned||p.tumble||p.y-ground(p.x,p.z)>.28){
      tails.fill(null);return;
    }
    const cfg=roadVehicles[p.kind],sn=sin(p.yaw),cs=cos(p.yaw);
    for(let i=0;i<4;i++){
      if(p.kind==='bike'&&(i%2||i===0&&p.wheelie>.065)){tails[i]=null;continue}
      const wheel=p.patch[i],sand=wheel.surface==='sand',lawn=wheel.surface==='grass';
      const loose=sand||lawn,amount=loose?.54:clamp((wheel.scrub-.091)*1.7);
      if(amount<.042){tails[i]=null;continue}
      const u=p.kind==='bike'?0:(i%2?1:-1)*(cfg.width-.145),f=(i<2?1:-1)*cfg.axle*.5;
      const x=p.x+cs*u+sn*f,z=p.z+sn*u-cs*f,y=ground(x,z)+.048;
      const prev=tails[i],d=prev?hypot(x-prev.x,z-prev.z):0;
      if(prev&&d<.233)continue;
      const half=cfg.tyre*(loose?.427:.37);
      const q=prev&&d<1.91?atan2(x-prev.x,prev.z-z):p.yaw+wheel.angle;
      const pressure=amount*clamp(.609+wheel.load*1.41,.46,1);
      const end={x,y,z,u:cos(q)*half,v:sin(q)*half,pressure};
      if(prev&&d<1.91&&abs(y-prev.y)<.142){
        if(lines.length>=640)lines.shift();
        lines.push({a:prev,b:end,col:colorInfo(sand?'-#956c4b':lawn?'-#554523':'-#13141b'),
          until:elapsed+(sand?16:lawn?12:wet?6.1:13.8)});
        dirty=true;
      }
      tails[i]=end;
    }
  }
  function mesh(){
    if(!lines.length)return null;
    if(!dirty)return trail;
    const g=trail.g;
    g.n=0;dirty=false;trail.r=1;
    trail.x=lines.at(-1).b.x;trail.z=lines.at(-1).b.z;
    for(const {a,b,col,until} of lines){
      if(until<=elapsed)continue;
      const fade=clamp((until-elapsed)*.43);
      const vertex=(p,k)=>g.vertex([p.x-trail.x+k*p.u,p.y,p.z-trail.z+k*p.v],col,(1+k)*.5,p.pressure*fade);
      vertex(a,-1);vertex(a,1);vertex(b,1);
      vertex(a,-1);vertex(b,1);vertex(b,-1);
      trail.r=max(trail.r,hypot(a.x-trail.x,a.z-trail.z)+1);
    }
    return trail;
  }
  return {step,mesh,clear(){last=null;tails.fill(null);lines.length=0;elapsed=0}};
}

// A rolling set of heel strikes. Keep the marks in world space and batch
// all the nearby soles and puddle ripples into a single transparent mesh.
function footTrails(){
  const marks=[],g=new Geometry(180*6),batch=baseObject(g,0,0,0,0,1,63);
  g.dynamic=batch.decal=batch.flat=true;batch.alpha=1;
  let time=0,shoe=null,previous=-1,salt=0,damp=0,scan=0,seen=new WeakMap();
  function push(x,z,a,side,w,l,opacity,age,color,ripple=false){
    if(marks.length===180)marks.shift();
    marks.push({x,z,a,side,w,l,opacity,start:time,age,color:colorInfo(color),ripple});
  }
  function plant(w,phase,player,rain,particle,sound){
    const step=floor(phase/PI),side=step%2?1:-1;
    const run=w.run||0,jog=w.jog||0;
    const stride=player?runnerStride(jog,run):strideLength(run);
    // Account for distance covered since the heel first touched down.
    // A faster player takes longer steps, not a faster loop in place.
    const late=min(.18,(phase-step*PI)*stride/TAU);
    const lead=(w.crouch?.314:mix(mix(.412,.39,jog),.356,run))-late;
    const off=(.087-.017*run)*side,cs=cos(w.yaw),sn=sin(w.yaw);
    const x=w.x+cs*off+sn*lead,z=w.z+sn*off-cs*lead,y=ground(x,z);
    const mat=abs(x-boxingClub.x)<2.513&&abs(z-boxingClub.z-2.602)<2.71;
    const area=mat?'mat':roadSurface(x,z);
    if(player)sound.step?.(area,w.pace===2,rain&&(area==='asphalt'||area==='paving'));
    if(mat||w.perch||abs((w.y??y)-y)>.179||!land(x,z))return;
    const a=w.yaw+side*.116,fast=run>.51;
    if(area==='sand'){
      const sea=x>45&&x<50,soaked=sea||rain||player&&damp>0;
      if(player){salt=5;damp=sea?6:max(0,damp-1)}
      const force=player?.48:.285;
      push(x,z,a,side,.103,.179,force+(soaked?.076:0),player?14.2:8.7,soaked?'#886448':'#a07d56');
      if(fast&&player)for(let j=0;j<5;j++){
        const kick=.76+1.45*sin(j*1.68+time)**2;
        particle(x-.261*sn,y+.076,z+.261*cs,-sn*kick+.65*cos(j+time),.49+.26*j,
          cs*kick+.54*sin(j+time),-8.14,.041+j*.022,.117+j*.027,[.819,.681,.462,.366]);
      }
    }else if(player&&(area==='asphalt'||area==='paving'||area==='timber')){
      if(rain){
        push(x,z,a,side,.36,.36,.285,.392,'#c2d7e4',true);
        if(fast)for(let j=0;j<4;j++){
          const ix=sin(j*2.7+time),iz=cos(j*2.7+time);
          particle(x,y+.082,z,.73*ix-sn*.67,.815+.18*j,.73*iz+cs*.67,-9.81,.047,.166+j*.023,[.748,.843,.934,.49]);
        }
        damp=5;salt=0;
      }else if(damp>0||salt>0){
        const wet=damp>0;
        push(x,z,a,side,.103,.179,wet?.071*damp:.081*salt,wet?6.38:4.3,wet?'#283745':'#ffe6ac');
        damp=max(0,damp-1);salt=max(0,salt-1);
      }
    }else if(player){damp=0;salt=0}
  }
  function tick(dt,p,s,particle,sound){
    time+=dt;
    for(let i=marks.length-1;i>=0;i--){
      const q=marks[i];
      if(time-q.start>q.age||abs(q.x-p.x)>62||abs(q.z-p.z)>62)marks.splice(i,1);
    }
    const rain=s.rain>.44&&!s.inside&&!s.visit&&!s.ride;
    if(p!==shoe){shoe=p;previous=-1;salt=damp=0}
    if(!p.kind){
      if(p.swim||p.pool){damp=7;salt=0}
      if(!p.airborne&&!p.reaction&&!p.surf&&!(p.dive>.248)&&p.pace){
        const n=floor(p.phase/PI);
        if(n!==previous){
          if(p.swim||p.pool)sound.step?.('swim',p.pace===2);
          else if(!p.stance&&!p.strike)plant(p,p.phase,true,rain,particle,sound);
          previous=n;
        }
      }
    }
    // Only sample close walkers on the beach. Their cycle is driven by
    // their measured distance, independent of which camera is active.
    scan-=dt;
    if(scan>0||!s.crowd||p.x<1&&p.z<366||p.y>12||p.swim||p.kind&&roadSpeed(p)>16)return;
    scan=.051;
    for(const w of s.crowd){
      if(!w.moving||!Number.isFinite(w.motion)||w.swim||w.watching||w.shallows||w.reaction||w.defending||
        abs(p.x-w.x)>18||abs(p.z-w.z)>18||w.x<23&&w.z<366)continue;
      const k=floor(w.motion/PI),before=seen.get(w);seen.set(w,k);
      if(before!=null&&before!==k)plant(w,w.motion,false,rain,particle,sound);
    }
  }
  function mesh(){
    if(!marks.length)return null;
    batch.x=marks.at(-1).x;batch.z=marks.at(-1).z;batch.r=1;g.n=0;
    for(const q of marks){
      const t=clamp((time-q.start)/q.age);
      const alpha=q.opacity*(q.ripple?1-t:1-ease01((t-.641)/.359));
      const color=[q.color[0],q.color[1],q.color[2],(q.ripple?-44:-43)+.4*alpha];
      const r=q.ripple?(.236+.764*t):1,cs=cos(q.a),sn=sin(q.a);
      const u=q.w*cs*r,v=q.w*sn*r,f=q.l*sn*r,h=q.l*cs*r;
      const corner=(i,j)=>{
        const x=q.x+u*i+f*j,z=q.z+v*i-h*j;
        return [x-batch.x,ground(x,z)+.03,z-batch.z];
      };
      const a=corner(-1,-1),b=corner(1,-1),c=corner(1,1),d=corner(-1,1);
      if(max(a[1],b[1],c[1],d[1])-min(a[1],b[1],c[1],d[1])>.096)continue;
      g.vertex(a,color,-q.side,-1);g.vertex(b,color,q.side,-1);g.vertex(c,color,q.side,1);
      g.vertex(a,color,-q.side,-1);g.vertex(c,color,q.side,1);g.vertex(d,color,-q.side,1);
      batch.r=max(batch.r,hypot(a[0],a[2])+1);
    }
    return g.n?batch:null;
  }
  function clear(){marks.length=0;previous=-1;shoe=null;time=damp=salt=scan=0;seen=new WeakMap()}
  return {tick,mesh,clear};
}

function roadEffects(){
  const random=rng(82731),particles=[],pieces=[];
  const tracks=tyreTracks(),foot=footTrails();
  // One streaming mesh for all tumbling fragments and hot metal trails.
  const debris=baseObject(new Geometry(1300),0,0,0,0,6,66);
  debris.g.dynamic=true;debris.flat=true;
  let emit=0,smoke=0,dirty=false;
  function particle(x,y,z,vx,vy,vz,gravity,radius,ttl,color,limit=145){
    if(particles.length<limit)particles.push({x,y,z,vx,vy,vz,gravity,radius,ttl,life:ttl,color,sub:y<-.61&&gravity>0});
  }
  function hit(c,force,landed=false,contact=null,other=null){
    const sn=sin(c.yaw),cs=cos(c.yaw);
    if(landed){
      // A landing kicks up grit at the contact patches, not bonnet sparks.
      for(let sign of [-1,1])for(let end of [-1,1]){
        const t=roadVehicles[c.kind].axle*.5*end,w=sign*(c.kind==='bike'?.073:.86);
        const x=c.x+sn*t+cs*w,z=c.z-cs*t+sn*w;
        for(let j=0;j<3;j++){
          const v=sign*(random()*1.83+.77);
          particle(x,c.y+.128,z,cs*v+sn*c.speed*.18,random()*1.31,sn*v-cs*c.speed*.18,-.83,
            .34+random()*.47,.29+random()*.37,[.63,.61,.57,.24*clamp(force/6)]);
        }
      }
      return;
    }
    const direction=c.speed<0?-1:1;
    const nx=contact?.nx??-sn*direction,nz=contact?.nz??cs*direction;
    const x=contact?.x??c.x-nx*2.29,z=contact?.z??c.z-nz*2.29;
    const scrape=abs(contact?.scrape||0);
    damageBody(c,x,z,nx,nz,contact?.deltaA??force,scrape);
    if(other)damageBody(other,x,z,-nx,-nz,contact?.deltaB??force,scrape);
    const energy=clamp(force/25),rub=clamp(scrape/21);
    const along=clamp((contact?.tangent??(sn*nz+cs*nx)*c.speed)*.43,-9,9);
    const sparks=round(energy*13+rub*12),shards=round(clamp((force-4)/18)*19);
    dirty=true;
    for(let i=0;i<sparks+shards;i++){
      const hot=i<sparks;
      // Preserve motion down the wall. Eject laterally on a head-on strike.
      const tangent=along+(random()-.5)*(hot?20:12)*(.44+.56*energy);
      const normal=(random()-(other?.5:0))*(hot?6:4);
      const spread=(random()-.5)*.51;
      const size=hot?.008:.025+random()*(.046+.089*energy);
      const paint=(i%2&&other?other:c).color||'#373a41';
      const color=hot?(i%3?'!#ff9224':'!#fff1a9'):i%4===0?'%'+paint:i%4===1?'#20232e':',#94aeb7';
      pieces.push({x:x+nx*.057+nz*spread,z:z+nz*.057-nx*spread,
        y:c.y+(hot?.197:.416)+random()*.37,
        vx:tangent*nz+normal*nx,vz:-tangent*nx+normal*nz,vy:random()*(hot?4.3:3.1)+.37,
        roll:random()*TAU,spin:random()*21+6,angle:random()*TAU,hot,size,color,
        life:hot?.126+random()*.36:3.15+random()*3.81});
    }
    if(pieces.length>96)pieces.splice(0,pieces.length-96);
    for(let i=0;i<2+energy*6;i++){
      const v=(random()-.5)*5.5+along*.34;
      particle(x+nx*.19,c.y+.28,z+nz*.19,nx+v*nz,random()*1.47+.38,nz-v*nx,
        -.25,.39+random()*.71,.46+random()*.59,[.55,.54,.52,.18+.16*energy]);
    }
  }
  function moveDebris(dt){
    if(!pieces.length)return;
    dirty=true;
    for(let i=pieces.length-1;i>=0;i--){
      const d=pieces[i];d.life-=dt;
      if(d.life<=0){pieces.splice(i,1);continue}
      if(d.rest)continue;
      d.vy-=9.81*dt;d.y+=d.vy*dt;
      d.x+=d.vx*dt;d.z+=d.vz*dt;d.roll+=d.spin*dt;
      const floorY=ground(d.x,d.z)+.042;
      if(d.y>floorY)continue;
      d.y=floorY;d.vy*=-.35;d.vx*=.59;d.vz*=.59;d.spin*=.47;
      if(d.vy<.4){d.roll=0;d.rest=true}
    }
  }
  function fragments(stamps){
    if(!pieces.length)return stamps;
    if(!dirty)return stamps.concat(debris);
    dirty=false;
    const g=debris.g;
    g.n=0;debris.x=pieces[0].x;debris.z=pieces[0].z;debris.r=1;
    for(let d of pieces){
      const x=d.x-debris.x,y=d.y,z=d.z-debris.z;
      debris.r=max(debris.r,hypot(x,z)+1);
      if(d.hot){
        const length=min(.037,d.life*.27),w=d.size*clamp(d.life*11);
        const tail=[x-d.vx*length,y-d.vy*length,z-d.vz*length];
        g.tri([x-w,y,z],[x+w,y,z],tail,d.color);
        g.tri([x,y-w,z-w],[x,y+w,z+w],tail,d.color);
      }else{
        const r=d.size*min(1,d.life),a=r*cos(d.angle),b=r*sin(d.angle);
        const h=sin(d.roll)*r,v=cos(d.roll);
        const pt=(u,t)=>[x+a*u-b*t*v,y+t*h,z+b*u+a*t*v];
        g.tri(pt(-.63,-.25),pt(.81,-.12),pt(.22,.61),d.color);
        g.tri(pt(-.63,-.25),pt(.22,.61),pt(-.39,.37),'#383d43');
      }
    }
    return stamps.concat(debris);
  }
  function step(dt,p,state,sound){
    moveDebris(dt);
    for(let i=particles.length-1;i>=0;i--){
      const q=particles[i];
      q.life-=dt;q.x+=q.vx*dt;q.z+=q.vz*dt;
      q.vy+=q.gravity*dt;q.y+=q.vy*dt;
      if(q.life<0||(q.sub?q.y>-.42:q.y<-.6))particles.splice(i,1);
    }
    const walk=!p.kind,water=!!(p.swim||p.pool||p.kind==='boat'),onGround=!p.airborne;
    const slide=(p.slip||0)>.19&&onGround,wet=max(state.wet||0,p.wetPatch||0)>.36;
    const s=hypot(p.speed,p.lateral||0),cs=cos(p.yaw),sn=sin(p.yaw);
    // Vapour from a crushed radiator rises at idle, trails off with speed.
    smoke-=dt;
    if(smoke<=0&&p.damage&&!water&&!walk){
      const a=p.damage.panels,crush=max(a[0],a[1],a[2],a[3]);
      smoke=.088+.059*clamp(s/15);
      if(crush>.584){
        const u=.46*(a[2]+a[3]-a[1]-a[0])+.29*(random()-.5);
        const t=1.41+random()*.31,h=utilityBody(p.kind)?1.24:1.043;
        particle(p.x+sn*t+cs*u,p.y+h,p.z-cs*t+sn*u,.44+sn*p.speed*.31,1.23+random()*.78,
          -cs*p.speed*.31,-.26,.49+random()*.43,1.08+random()*.52,[.74,.76,.76,(crush-.51)*.55]);
      }
    }
    tracks.step(dt,p,wet);
    // A low rotor blows dry sand away from the pad or lifts spray over
    // open water. Never emit through the deck of a bridge or a roof.
    const h=state.tern;
    if(h&&h.y<12&&h.flight.spool>.48&&abs(h.x-p.x)<75&&abs(h.z-p.z)<75){
      const power=h.flight.spool*clamp(1-h.y/12);
      if(random()<1.71*power){
        const a=random()*TAU,r=3.741+3.85*random(),u=sin(a),v=cos(a);
        const x=h.x+r*u,z=h.z+r*v,sea=!land(x,z);
        const sand=x>23.4&&x<49&&!pierDeck(x,z)||onKey(x,z);
        if(sea||sand||wet){
          const q=sea?[.747,.882,.932,.261*power]:sand?[.922,.749,.534,.204*power]:[.72,.766,.841,.122*power];
          const speed=(3.781+random()*5.13)*power;
          particle(x,sea?-.269:ground(x,z)+.139,z,u*speed,.641+random()*1.28,v*speed,
            sea?-4.9:-1.53,.32+.38*random(),.49+random()*.43,q);
        }
      }
    }
    foot.tick(dt,p,state,particle,sound);
    if(p.surf||walk&&p.dive>.248||p.flight&&(p.airborne||p.flight.paved))return;
    emit-=dt;
    if(emit>0||s<.54&&!(p.burnout>.18)||!onGround)return;
    if(!walk&&water){
      // Throw the bow fan in the direction of the moving hull. Whitewater
      // keeps a fraction of its momentum, then drops behind the transom.
      emit=.0108;
      const {length,beam}=p.spec,drive=clamp((s-.4)/21),fast=clamp((s-7)/25);
      if(p.airTime>.119)return;
      for(const sign of [-1,1]){
        const level=clamp(drive-sign*p.roll*.711+p.slam*.65);
        const spray=(distance,u,rise,forward,side,size,alpha,ttl)=>{
          const x=p.x+sn*distance+cs*sign*u,z=p.z-cs*distance+sn*sign*u;
          const y=p.y+.124-p.pitch*distance-p.roll*sign*u*.263;
          particle(x,y,z,sn*forward+cs*sign*side,rise,-cs*forward+sn*sign*side,-9.81,
            size,ttl,[.947,.989,1,alpha*level],465);
        };
        const nose=length*(.31+.13*random())*Math.sign(p.speed);
        const fan=(2.961+1.48*random())*level;
        spray(nose,beam*.957,fan*.63,p.speed*(.47+random()*.29),fan,.41+random()*.476,.43,.26+random()*.234);
        if(fast>.051){
          spray(nose,beam*(.806+random()*.237),fan*(.54+.47*random()),p.speed*.622,fan*(.82+.78*random()),
            .046+random()*.111,.86,.361+random()*.33);
          spray(-length*.771,beam*.847,1.61+fast*random()*1.68,p.speed*.373,fan*.873,
            .647+random()*.4,.273,.469);
          if(random()<.78)spray(-length*.936,.117,fan*(.45+random()*.375),p.speed*.051,fan*.394,.538,.378,.414);
        }
      }
      return;
    }
    const spray=water||wet&&s>12;
    if(!walk&&!spray&&!slide&&p.surface!=='sand')return;
    if(walk&&!water)return;
    emit=water?.035:slide?.025:.061;
    for(let sign of [-1,1]){
      const left=sign<0?0:1;
      const front=p.patch&&p.patch[left].scrub>p.patch[left+2].scrub+.093;
      const tyre=p.patch?.[left+(front?0:2)];
      if(tyre&&slide&&!spray&&tyre.scrub<.095&&tyre.surface!=='sand')continue;
      const shift=p.kind==='bike'?0:sign*(walk?.302:water?1.88:roadVehicles[p.kind].width-.145);
      const t=walk?.27:water?5.96:roadVehicles[p.kind].axle*(front?-.5:.5);
      const x=p.x-sn*t+cs*shift,z=p.z+cs*t+sn*shift;
      const v=sign*(.41+random()*(water?3.4:1.44));
      if(spray){
        particle(x,p.pool?lapPool.level+.042:water?-.353+swell(x,z,state.elapsed,state.rain):p.y+.13,z,cs*v-sn*s*.074,random()*(walk?1.48:2.16),sn*v+cs*s*.074,-4.93,
          (walk?.166:.38)+random()*.276,.32+random()*.34,[.749,.826,.879,water?.37:.18]);
      }else if(slide||p.surface==='sand'){
        particle(x,p.y+.088,z,cs*v,random()*.994+.56,sn*v,-.271,.76+random()*.683,
          .651+random()*.58,p.surface==='sand'?[.793,.569,.316,.36]:[.518,.55,.61,.32]);
      }
    }
  }
  function sprites(){
    const buffer=[];
    for(let q of particles){
      const f=q.life/q.ttl,c=q.color,scale=.71+2.31*(1.-f);
      // Negative diameters mark soft, alpha-blended dust and spray.
      buffer.push([q.x,q.y,q.z,-q.radius*scale,c[0],c[1],c[2],c[3]*f]);
    }
    for(let d of pieces)if(d.hot)buffer.push([d.x,d.y,d.z,.246,1,.52,.093,min(1,d.life*7)]);
    return buffer;
  }
  function clear(){particles.length=pieces.length=0;tracks.clear();foot.clear();smoke=emit=0}
  function repair(c){c.damage=null}
  return {step,get stamps(){
    const prints=foot.mesh(),pieces=fragments(prints?[prints]:[]),ribbons=tracks.mesh();
    return ribbons?pieces.concat(ribbons):pieces;
  },hit,sprites,clear,repair,particle};
}


// A short strip of recent bow positions stays in world space. The water
// shader uses it to bend the wash around turns and let it dissipate at rest.
function wakeTrail(){
  const samples=new Float32Array(13*4);
  let owner=null,age=0;
  function bow(p){
    const lead=p.kind==='boat'?(p.speed<-.35?-.88:.693)*p.spec.length:.21;
    return [p.x+lead*sin(p.yaw),p.z-lead*cos(p.yaw)];
  }
  function record(p,dt){
    if(p.flight&&(p.airborne||p.flight.paved)||p.dive>.281||!p.swim&&!p.surf&&p.kind!=='boat'){owner=null;return}
    const [x,z]=bow(p);
    if(owner!==p||hypot(x-samples[0],z-samples[1])>7){
      owner=p;age=0;
      for(let i=0;i<samples.length;i+=4)samples.set([x,z,0,0],i);
    }
    age+=dt;
    if(age>=.149){
      samples.copyWithin(4,0,samples.length-4);
      age-=.149;
    }
    samples[0]=x;samples[1]=z;
    samples[2]=clamp(abs(p.speed)/(p.swim?2.5:p.surf?6:17));
    samples[3]=0;
    for(let i=4;i<samples.length;i+=4)samples[i+3]=min(1,samples[i+3]+dt*.58);
  }
  function view(p){
    if(!owner)return null;
    const [x,z]=bow(p);
    const trail=samples.slice();
    trail[0]=x;trail[1]=z;
    return {trail,kind:p.swim||p.surf?2:p.flight||p.body.g.kestrel?3:1};
  }
  return {record,view,clear(){owner=null}};
}
