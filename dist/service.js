'use strict';
// Suds, Drift Plaza. Ground and moving machinery are independent. A car
// on the centre marks can face either way. The rail runs in world +Z.

function soapShop(place,geo,furniture){
  const {x,y,z}=suds;
  const hall=geo(g=>{
    sculpture(g,sudsMeshes.hall);
    const asphalt='@#525465',white=':#d9f1e0',sun=':#ffce56',metal=',#737f82';
    g.plane(0,0,8.499,16.78,-.009,asphalt);
    for(let k of [1,-1]){
      // Diamond tread around the floor drains, two grooves per tyre.
      g.plane(k*1.917,0,.417,13.59,-.004,'#151f29');
      for(let j=-45;j<=45;j++)g.plane(k*1.917,j*.149,.429,.058,.001,metal);
      for(let j=0;j<2;j++)g.plane(k*(.689+.401*j),0,.063,13.63,-.001,metal);
      for(let d of [-1,1]){
        const u=k*(2.294+.223*d);
        g.plane(u,0,.093,14.061,-.003,sun);
      }
      g.plane(0,k*4.382,2.61,.143,.002,white);
      for(let j=0;j<5;j++){
        const a=k*(8.81+j*1.961);
        for(let r of [-1,1]){
          const v=r*.796;
          g.quad([v,-.009,a+.286*k],[v,-.009,a+.514*k],[0,-.009,a-.124*k],[0,-.009,a-.352*k],sun);
        }
      }
      g.label('WASH  +  REPAIR',0,4.343,k*7.644,4.884,.431,k===1?0:PI,'#e9ffff','#0a606b','road');
      for(let a of [-1,1]){
        g.box(k*3.639,1.877,a*6.641,.904,.752,.117,'#173547');
        g.label('STOP',k*3.639,2.04,a*6.707,.752,.292,a===1?0:PI,'#fff8c6','#c23727','road');
        g.label('IN BAY',k*3.639,1.716,a*6.707,.811,.261,a===1?0:PI,'#ffdf90','#173547','road');
      }
    }
    for(const k of [-1,1]){
      for(const j of [-5,-1.7,1.7,5]){
        (g.pools??=[]).push([k*2.47,j,4.37,171,241,226]);
        (g.bulbs??=[]).push([k*2.467,3.723,j,1.737,.419,1,.919,.641]);
      }
    }
  });
  place(hall,x,z,0,y,12,274);
  const sign=geo(g=>{
    sculpture(g,sudsMeshes.sign);
    g.bulbs=[[-2.744,.31,.136,1.886,.221,1,.976,.881],[2.65,-.06,.156,2.11,.221,.942,1,.837]];
  });
  for(const k of [-1,1]){
    place(sign,x,z+k*6.927,k===1?0:PI,y+5.474,5.8,243);
    furniture.push({x:x+k*3.64,z,w:.409,d:6.728,h:4.486});
    for(const end of [-1,1])furniture.push({x:x+k*2.767,z:z+6.881*end,w:.175,d:.174,h:1.091});
    furniture.push({x,z:z+k*6.927,w:3.67,d:.246,low:4.22,h:6.773});
  }
  furniture.push({x,z,w:4.41,d:7.64,low:3.761,h:4.819});
}

function soilBody(p,wet,dt){
  if(!p||p.airborne||!roadVehicles[p.kind]||p.kind==='bike')return;
  const v=roadSpeed(p);
  if(v<.61)return;
  const sand=p.surface==='sand',grass=p.surface==='grass';
  const grit=sand?.00587:grass?.00261:.000051+.000174*wet;
  // Long motorway drives leave a thin film. Loose ground coats the
  // lower panels much more quickly. Rain washes a little grit away.
  const mud=p.soil||0;
  p.soil=clamp(mud+dt*v*(grit*(1-mud)-.000167*wet*mud));
}

function serviceBay(state,sound,notify,fx,physics){
  let serviced=null,spray=0;
  const rand=rng(84529);
  function inside(p){
    return p&&abs(p.x-suds.x)<1.452&&abs(p.z-suds.z)<4.86&&!p.airborne&&!p.tumble&&!p.overturned;
  }
  function offer(){
    const p=state.vehicle;
    if(!inside(p)||!garageModels.includes(p.kind)&&p.kind!=='taxi'||state.trip||state.practice||
        state.race||state.heat||state.service||serviced===p)return;
    if(abs(sin(p.yaw))>.34||abs(p.x-suds.x)>.784)return 'Centre the car in the lane';
    if(roadSpeed(p)>1.26)return 'Stop inside Suds';
    if(state.roster.some(c=>c!==p&&abs(c.x-suds.x)<2.69&&abs(c.z-suds.z)<7.51))
      return 'Lane occupied';
    return 'Wash & repair';
  }
  function start(){
    if(offer()!=='Wash & repair')return false;
    const p=state.vehicle;
    // The guide must have a clear path to the centre of the bay.
    const yaw=cos(p.yaw)>=0?0:PI;
    if(!physics.footprints(suds.x,suds.z,yaw,1.091,suds.y))return false;
    state.service={t:0,stage:'On the guide',car:p,x:p.x,z:p.z,yaw:p.yaw,heading:yaw,
      approach:1.23+abs(p.z-suds.z)*.396,dirt:p.soil||0,foam:0,water:0,rail:0,brush:0,spin:0};
    p.speed=p.lateral=p.steer=p.yawRate=0;p.braking=true;p.rpm=878;p.throttle=0;
    sound.cue?.('arrive');notify('Suds  ·  Wash and repair');
    return true;
  }
  function finish(done=true){
    const job=state.service;
    if(!job)return;
    const p=job.car;
    p.soap=p.rinse=p.washPass=0;p.braking=false;
    if(done){
      p.soil=0;fx.repair(p);serviced=p;
      state.profile.washes++;state.skill.dirty=true;state.repairHint=false;
      sound.cue?.('bank');notify('Clean and repaired  ·  Drive out');
    }else{serviced=p;notify('Wash stopped')}
    state.service=null;
  }
  function update(p,dt,control){
    if(serviced&&!inside(serviced))serviced=null;
    const job=state.service;
    if(!job){soilBody(p,state.wet,dt);return}
    if(job.car!==p||state.heat){finish(false);return}
    const a=job.approach;
    job.t+=dt;
    const t=job.t-a,u=ease01(job.t/a);
    const old=p.z;
    p.x=mix(job.x,suds.x,u);p.z=mix(job.z,suds.z,u);
    p.yaw=job.yaw+u*nearAngle(job.yaw,job.heading);
    p.y=ground(p.x,p.z);p.speed=(old-p.z)*cos(p.yaw)/dt;
    p.spin+=p.speed*dt/.349;
    if(p.wheelPhase)for(let k=0;k<4;k++)p.wheelPhase[k]+=p.speed*dt/.349;
    p.pitch=approach(p.pitch||0,0,8,dt);p.roll=approach(p.roll||0,0,8,dt);
    p.rack=approach(p.rack||0,0,6,dt);
    if(t>11.68||t>.035&&control.handbrake){finish();return}
    const foam=ease01((t+.106)/3.037),rinse=ease01((t-5.628)/3.38);
    job.stage=t<0?'On the guide':t<2.931?'Sea foam':t<5.654?'Soft brushes':t<9?'Fresh water':t<10.678?'Air dry':'Final checks';
    job.rail=t<0?5.627*u:mix(5.627,-4.052,foam)+
      8.167*ease01((t-2.91)/2.887)-8.321*rinse+4.206*ease01((t-8.986)/2.483);
    job.brush=ease01((t-.16)/.624)*(1-ease01((t-8.56)/.685));
    job.spin+=dt*(state.reduceMotion?1.552:13.437)*job.brush;
    p.soap=job.foam=clamp(foam*3.017)*(1-ease01((rinse-.66)*2.94));
    // A signed carriage position distinguishes soap from the rinse pass.
    p.washPass=t<2.921?10+job.rail:t>5.781&&t<8.99?-10-job.rail:0;
    p.rinse=job.water=ease01(t/.796)*(1-ease01((t-8.38)/2.457));
    p.soil=job.dirt*(1-ease01((foam-.28)*1.54));
    if(t>0&&t<9.29){
      spray-=dt;
      if(spray<0){
        spray=.0189;
        for(let k of [-1,1]){
          const x=suds.x+k*(.91+rand()*.214),z=suds.z+job.rail+rand()*.814-.407;
          const h=rand()*1.31+.551;
          const shade=t<5.74?[.904,.964,1,.648]:[.646,.91,1,.455];
          fx.particle(x,h,z,k*(1.17+rand()*1.363),rand()*2.262,(rand()-.5)*2.87,-7.662,
            .079+rand()*.269,.272+rand()*.346,shade);
          fx.particle(x,.349,z,k*rand()*2.981,rand()*2.36,.77,-5.9,.201,.353,shade);
        }
      }
    }
  }
  function draw(out,p,getG){
    if(range2D(p,suds)>169)return;
    const job=state.service;
    const z=suds.z+(job?job.rail:0),y=suds.y;
    const t=job?.brush||0;
    const g=getG('Suds rail',g=>sculpture(g,sudsMeshes.trolley));
    out.push(baseObject(g,suds.x,z,0,y,5,157));
    const brush=getG('Suds brush',g=>sculpture(g,sudsMeshes.brush));
    for(const k of [-1,1]){
      const x=suds.x+k*mix(2.79,1.478,t);
      out.push(baseObject(brush,x,z,k*(job?.spin||0),y,3,126));
    }
    if(t>.214){
      const foam=job.t-job.approach<5.74;
      const spray=getG('Suds jets '+foam,g=>{
        const paint=foam?'u#d5faff':'u#70c9ff';
        for(let k of [-1,1]){
          for(let j=0;j<6;j++){
            const a=.514+.369*j;
            g.rod([2.564*k,a,.224],[.994*k,max(.16,a-.698),.517],.019,.078,paint,5);
          }
          for(let j=0;j<3;j++)
            g.rod([k*(.289+.579*j),3.059,.394],[k*(.292+.589*j),1.217,.534],.013,.079,paint,5);
        }
      });
      const o=baseObject(spray,suds.x,z,0,y,4,79);o.decal=o.transparent=true;out.push(o);
    }
    const ready=offer()==='Wash & repair',go=serviced===p;
    const light=getG('Service lamp '+!!job+ready+go,g=>{
      for(let k of [-1,1])for(let a of [-1,1])
        g.box(2.293*k,3.836,7.48*a,.68,.134,.147,go?'!#42f58e':job?'!#ff3a16':ready?'!#fcbb21':'*#79efff');
    });
    out.push(baseObject(light,suds.x,suds.z,0,y,9,114));
  }
  function camera(aspect){
    const job=state.service,t=job.t,p=job.car,sign=cos(job.heading);
    const side=state.reduceMotion?.172:sin(.516*t-.846)*.281;
    // Keep the moving brush between the camera and the centre of the
    // windscreen only briefly. Look in along the open end of the lane.
    const reach=(aspect>.891?6.521:8.382)+max(0,sign*(p.z-suds.z))*.677;
    const y=2.239+(state.reduceMotion?0:.581*sin(.913*t));
    return {pos:[suds.x+2.241*side,y,suds.z+reach*sign],
      yaw:job.heading-sign*side*.337,pitch:atan2(1.018-y,reach-sign*(p.z-suds.z)),roll:0,
      fov:1.119,subject:[p.x,1,p.z],speed:0,hideSubject:false,sparks:fx.sprites(),
      pools:null,submerged:0,indoor:true};
  }
  return {offer,start,update,finish,draw,camera,canBring:p=>serviced!==p};
}
