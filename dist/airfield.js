'use strict';

// Azure's short waterfront strip is clear of the hangars and the stunt
// apron. Land from the bay on 36. Depart over the bay on 18.
const azure={x:-789,z:185,north:69,south:301,half:9.23,earth:.668,threshold:273};
const azureHome={x:azure.x,z:93,yaw:PI};
const onStrip=(x,z,pad=0)=>abs(x-azure.x)<=azure.half-pad&&z>azure.north+pad&&z<azure.south-pad;

function landingWheels(g){
  // Animate the four wheel hubs separately from their arms.
  for(const [part,slot,y,z] of [['main',47,-.347,-.492],['bow',48,-.478,2.966],
      ['legs',49,.169,-.592],['fork',50,.201,2.678]])
    g.animate(slot,[0,y,z],()=>sculpture(g,petrelMeshes[part]));
}
function airportCraft(boats,getG){
  const q=azureHome;
  const frame=getG('Azure amphibian',g=>{
    petrel(g,{'%#12696e':'%#234569','%#e34515':'%#17839b','%#ffad1b':'%#ff773e'});
  });
  const p=launchCraft(baseObject(frame,q.x,q.z,PI-q.yaw,azure.earth,8,423));
  p.spec={...petrelSpec,name:'Petrel 6A'};
  p.body.vehicle=new Float32Array(4);p.body.motion=new Float32Array(4);
  p.flight={paved:true,homeStrip:true,gear:1,rotation:0};
  parkAircraft(p);boats.splice(-2,0,p);
  return p;
}

function runwayDeck(g){
  const trim=':#f8f4da',ochre=':#ffc850';
  g.plane(0,0,20.38,232,-.009,'@#3e4046');
  for(const s of [-1,1]){
    g.plane(s*9.26,0,.223,227,.004,trim);
    g.plane(s*9.789,0,.733,231.96,-.003,'@#545458');
  }
  for(let j=-6;j<=6;j++)g.plane(0,j*13,.398,6.51,.009,trim);
  for(let s of [-1,1]){
    // Threshold piano keys, aiming rectangles and rubber from the mains.
    g.plane(0,s*112.6,18.58,.53,.011,trim);
    for(let k of [-1,1]){
      for(let i=0;i<5;i++)g.plane(k*(1.394+i*1.578),106.4*s,.856,9.31,.008,trim);
      g.plane(k*5.226,66*s,2.156,12.426,.012,trim);
      g.plane(k*5.226,83.55*s,1.624,5.975,.012,trim);
      for(let i=0;i<8;i++){
        const z=61.22+i*3.23+(i%3)*2.9,x=k*(1.63+.23*sin(i*4.91)+.017*i);
        g.plane(x,z*s,.148,.556+6.21*(.6+.49*sin(i*1.84)),.002+i*.00048,'@#2d3035');
      }
    }
    // Numbers face the incoming pilot.
    g.pose(0,0,92*s,s===1?0:PI);
    for(const [x,bars]of [[-2.62,s===1?'01236':'12'],[2.62,s===1?'023456':'0123456']]){
      for(const b of bars){
        const j=+b,across=j===0||j===3||j===6;
        g.plane(x+(across?0:j===1||j===2?1.617:-1.617),
          j===0?-3.52:j===6?0:j===3?3.52:j===1||j===5?-1.763:1.763,
          across?4.04:.807,across?.814:3.586,.008,trim);
      }
    }
    g.pose();
  }
  for(const s of [-1,1]){
    const p=(i,r)=>[8.745-sin(PI*i/24)*r,.014,s*(64.37+cos(PI*i/24)*r)];
    for(let j=0;j<12;j++)g.quad(p(j,8.658),p(j+1,8.658),p(j+1,8.832),p(j,8.832),ochre);
    g.plane(9.82,s*73.108,2.211,.173,.013,ochre);
  }
  const amber=[.982,.61,.17],mint=[.22,.96,.84];
  const lamps=[];
  function marker(x,z,paint,led){
    g.rod([x,-.024,z],[x,.177,z],.114,.077,'#4d5358',6);
    g.ball(x,.191,z,.089,.058,.089,paint,6,3);
    lamps.push([x,.213,z,2.23,...led,1]);
  }
  for(let s of [-1,1]){
    for(let n=-9;n<=9;n++){
      const z=n*12.14;
      marker(s*9.746,z,abs(n)>6?'*#ffc35f':'*#accdfe',abs(n)>6?amber:[.448,.654,1]);
    }
    for(let k=-4;k<=4;k++)marker(k*1.957,s*114.383,s===1?'*#33ffbd':'*#ff6552',s===1?mint:[1,.143,.109]);
  }
  g.bulbs=lamps;
}

function runwaySign(g,text){
  for(let s of [-1,1])g.box(.994*s,.181,0,.178,.364,.219,'#243747');
  g.box(0,.68,0,3.32,.908,.128,'#242738');
  for(const s of [1,-1]){
    const a=s===1?0:PI;
    g.label(text,-.606*s,.68,.071*s,1.82,.762,a,'#fff6e5','#a42330');
    g.label(text==='36'?'A1':'A2',.994*s,.68,.071*s,1.143,.762,a,'#ffd552','#132631');
  }
}

function airSock(g){
  g.fixture='lamp';
  for(let i=0;i<8;i++)g.rod([0,i*.81,0],[0,(i+1)*.81,0],.117-i*.009,.108-i*.009,i%2?'#ec6339':'#fff6e5',7);
  g.ball(0,6.712,0,.119,.119,.119,'!#ee4c3a',8,5);
  g.bulbs=[[0,6.812,0,3.31,1,.094,.026,.899]];
  for(let j=0;j<4;j++){
    const u=j*PI*.5;
    g.rod([0,6.16,0],[.718,6.15+.444*cos(u),.444*sin(u)],.013,.012,',#9a9a9a',4);
  }
  // A tapering, open-ended fabric cone. The cloth shader anchors the
  // mouth and increases displacement continuously toward the tail.
  for(let j=0;j<12;j++){
    const p=(i,k)=>[.718+i*.563,6.15-(i/6)**2*1.073+(.444-.039*i)*cos(k*PI/6),
      (.444-.039*i)*sin(k*PI/6)];
    for(let i=0;i<6;i++)g.quad(p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j),i%2?'v#fff7e2':'v#ef5927');
  }
}

function azureAirfield(objects,place,geo,furniture){
  const {x,z}=azure;
  place(geo(runwayDeck),x,z,0,0,117,478);
  for(const s of [-1,1]){
    const X=x+10.894,Z=z+s*64.26;
    place(geo(runwaySign,s>0?'36':'18'),X,Z,PI/2,-.021,2,178);
    furniture.push({x:X,z:Z,w:.093,d:1.647,h:1.109});
  }
  furniture.push({x:x+9.93,z:235.117,w:1.86,d:.391,h:.535});
  place(geo(airSock),-779.239,279.316,-PI/2,-.031,6,287);
  furniture.push({x:-779.239,z:279.316,w:.133,d:.133,h:6.88,fixture:'lamp',index:objects.length-1});
}

// Taxiing and the roll-out both use the actual wheel track. The brace
// compresses at touchdown. Above taxi speed the rudder takes over from
// nose-wheel steering and the centreline assist eases in.
function pavedRoll(p,input,dt,state,sound,notify,impact){
  const f=p.flight,v=p.speed,absV=abs(v),{gas,brake,handbrake}=input;
  f.landing=max(0,f.landing-dt);
  if(brake<.05||gas>.05||handbrake)f.brakeTime=0;
  else if(v<.12)f.brakeTime+=dt;
  const backing=brake>.05&&f.brakeTime>.626&&v<.12;
  const direction=cos(p.yaw)>=0?1:-1;
  const remain=direction>0?p.z-azure.north:azure.south-p.z;
  const centre=nearAngle(p.yaw,direction>0?0:PI);
  const other=state.boats.find(q=>q!==p&&!q.rotor&&q.flight?.paved&&abs(q.x-p.x)<5&&
    (p.z-q.z)*direction>=0&&(p.z-q.z)*direction<absV*absV/12+12);
  const brakes=handbrake||other||remain<8.74+v*v/12&&v>0;
  const pressure=brakes?1:backing?0:brake;
  p.throttle=approach(p.throttle,brakes||pressure>0?0:gas,5.21,dt);
  const acceleration=backing&&!brakes?-2.78*brake:p.throttle*(6.48-.0064*v*v);
  const drag=.438+.00237*v*v+pressure*(7.26-1.2*state.wet);
  const free=v+acceleration*dt;
  p.speed=clamp(Math.sign(free)*max(0,abs(free)-drag*dt),-3.61,27.3);
  if(absV<.2&&pressure>.7)p.speed=0;
  p.steer=approach(p.steer,input.steer,5.6,dt);
  const trim=clamp(1.95*centre-(p.x-azure.x)*direction*.247,-.51,.51);
  const assist=ease01((v-1.4)/7)*(1-clamp(abs(p.steer)*1.55));
  const yaw=clamp(p.steer*v/(3.91+.124*v*v)+trim*assist,-1.23,1.23);
  p.yawRate=approach(p.yawRate,yaw,6.14,dt);
  p.yaw+=dt*p.yawRate;
  const x=p.x+sin(p.yaw)*p.speed*dt,z=p.z-cos(p.yaw)*p.speed*dt;
  if(!onStrip(x,z,2.283)){p.speed=0;f.caution='Use reverse to turn';return}
  for(const q of state.roster){
    if(abs(q.z-z)<5.64&&abs(q.x-x)<2.574&&q.y<2.95){
      if(absV>7.5){impact();return}
      p.speed=0;f.caution='Runway occupied';return;
    }
  }
  p.x=x;p.z=z;
  p.lateral=p.drift=0;p.vy=0;
  p.rpm=approach(p.rpm,781+1941*p.throttle,4.7,dt);
  const rise=ease01((v-12.17)/6.48);
  f.trim=approach(f.trim,.18*rise,5.76,dt);
  f.bank=approach(f.bank,.034*p.steer,8.44,dt);
  p.roll=approach(p.roll,clamp(p.yawRate*v*.008,-.061,.061),9.1,dt);
  p.pitch=approach(p.pitch,-.186*rise+.028*pressure*clamp(absV/6),7.39,dt);
  const shake=clamp(v/14)*.006*sin(1.53*z);
  const spring=f.rolling||0;
  p.y=azure.earth+.492*max(0,-p.pitch)+2.966*max(0,p.pitch)+shake-max(0,spring)*.038;
  f.rolling=approach(spring,0,6.24,dt);
  f.flaps=approach(f.flaps,.41+.322*rise,2.67,dt);
  f.caution=other?'Aircraft ahead':brakes&&!handbrake?'End of runway':backing?'Reverse':
    f.landing>0?f.grade:abs(centre)>.81?'Line up with the runway':v>8?'Takeoff roll':'';
  if(v>17.7+.811*state.rain&&gas>.37&&!handbrake&&abs(centre)<.381&&f.landing<.16){
    p.airborne=true;p.airTime=0;p.vy=1.18;p.pitch=-.178;
    p.yawRate*=.38;p.rollRate=p.pitchRate=0;
    f.paved=false;f.climb=3.471;f.turn=0;f.timer=0;f.gear=1;
    f.caution='Positive climb';
    sound.cue?.('arrive');notify('Airborne  ·  Wheels retracting');
  }
}

// Capture the approach only while landing is requested within the marked
// corridor. The pilot can interrupt it at once by releasing the button.
function runwayApproach(p,input){
  const f=p.flight,dx=azure.x-p.x,h=p.y-azure.earth;
  if(!input.handbrake||p.airTime<1.4||p.z>523||p.z<149||cos(p.yaw)<.793||h>67)return null;
  const gap=max(0,p.z-244);
  // A small hysteresis keeps a strong crosswind at the outside of the
  // capture cone from alternating the land and water profiles each tick.
  const reach=clamp(12+gap*.247,12,64)+(f.approach?clamp(.1*gap,1.4,14):0);
  if(abs(dx)>reach||gap>73&&h<3.21&&p.z>330)return null;
  const drift=atan2(p.lateral,max(15,p.speed));
  const aim=clamp(atan2(dx,max(18,min(gap*.692,48))),-.53,.53)-drift;
  const correction=nearAngle(p.yaw,aim);
  const align=clamp(4.38*correction-1.44*p.yawRate,-.887,.887);
  const lateral=clamp(align+input.steer*.43,-1,1);
  const sink=max(-7.61,-.169*p.speed+(.169*gap-h)*.617);
  const flare=h<8.419;
  const target=flare?max(-.395-.308*max(0,h),sink):sink;
  return {lateral,target:min(target,flare?-.395:1.11),flare};
}

function landOnWheels(p,profile,state,notify,sound,impact){
  const f=p.flight;
  const sink=max(0,-p.vy),offset=abs(p.x-azure.x);
  const miss=abs(nearAngle(p.yaw,0));
  const effort=sink+abs(p.roll)*7.23+miss*2.19;
  if(effort>6.43||miss>.45||offset>6.85||f.gear<.967||p.pitch>.241){impact();return}
  f.paved=true;f.approach=f.practice=false;f.gear=1;
  p.airborne=false;p.airTime=0;p.vy=0;p.lateral=0;p.drift=0;
  p.pitchRate=p.rollRate=f.climb=f.turn=f.timer=f.bank=0;
  p.y=azure.earth-.492*p.pitch;f.landing=4.9;f.rolling=clamp(.43*sink);
  const score=round(clamp(100-max(0,effort-.77)*16.94-max(0,abs(p.z-232)-4)*.46-5.96*offset,1,100));
  f.grade='Landing  ·  '+score+' / 100';
  profile.stripLandings++;profile.bestArrival=max(profile.bestArrival,score);
  state.skill.dirty=true;
  sound.roadKnock?.(clamp(effort/4),0,true);sound.cue?.(score>82?'best':'arrive');
  notify('Runway 36  ·  '+score+' / 100  ·  '+sink.toFixed(1)+' m/s');
}

// A parked aircraft occupies the same space for a driver, a walker and
// a camera. Remove all three boxes atomically when the pilot boards.
function wheelChocks(p,physics,parked){
  const f=p.flight;
  for(const release of f.chocks||[])release();
  f.chocks=[];
  if(!parked||!f.paved)return;
  const box=(t,w,d,low,h)=>{
    const b=orientBounds({x:p.x+t*sin(p.yaw),z:p.z-t*cos(p.yaw),low,h},-p.yaw,w,d);
    f.chocks.push(physics.indexVolume(b,true));
  };
  if(p.rotor){
    box(.392,2.288,3.875,p.y-.261,p.y+2.778);
    box(-3.756,.624,4.87,p.y+1.271,p.y+2.14);
    box(-6.11,.208,.943,p.y+.63,p.y+3.228);
    return;
  }
  box(.089,3.55,5.78,-1,1.216);
  box(-1.212,1.542,7.144,1.058,3.393);
  box(.138,12.34,1.557,3.201,3.613);
}

// Four approach lamps use the aircraft's actual height above the target
// path. Two red and two pale lights mean it is on the game's glide path.
function guidanceBox(g,count){
  g.bulbs=[];
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.946;
    g.box(x,.143,0,.581,.28,.461,'#373e46');
    g.box(x,.367,0,.814,.342,.623,'#e55a3a');
    g.box(x,.367,.346,.724,.269,.113,'#252939');
    const white=i<count;
    for(let j=-1;j<=1;j++)g.rod([x+.22*j,.366,.416],[x+.22*j,.366,.46],.092,.084,
      white?'!#fff8cf':'!#ff3414',8);
    g.bulbs.push([x,.37,.54,3.241,1,white?.92:.06,white?.636:.03,.953]);
  }
}
function approachLights(out,getG,p){
  if(abs(p.x-azure.x)>382||p.z< -144)return;
  const width=max(.371,(p.z-244)*.0118),aim=max(.28,(p.z-244)*.169);
  const level=p.y-azure.earth-aim;
  const lit=clamp(round(2+level/width),0,4);
  const head=getG('Azure lights '+lit,g=>guidanceBox(g,lit));
  out.push(baseObject(head,azure.x+9.93,235.117,0,-.031,3.21,348));
}
