'use strict';
// A surfboard is built from tapered sections with a pair of centre stripes.
function board(g,x,z,lean,paint,height=0){
  const left='#f8e9c9';
  function p(u,k,depth){
    const q=1.205*k,w=.312*sqrt(max(0,1-k*k))*(1-.139*k);
    const d=depth+.09*k*k*k;
    return [x+u*w,height+1.19+cos(lean)*q-sin(lean)*d,z+sin(lean)*q+cos(lean)*d];
  }
  for(let i=0;i<12;i++){
    const k=i/6-1,K=(i+1)/6-1;
    for(let [l,r,c] of [[-1,-.811,paint],[-.811,-.19,left],[-.19,-.102,paint],[-.102,.102,left],[.102,1,paint]])
      g.quad(p(l,k,.054),p(r,k,.054),p(r,K,.054),p(l,K,.054),c);
    g.quad(p(-1,k,-.044),p(1,k,-.044),p(1,K,-.044),p(-1,K,-.044),paint);
    for(let s of [-1,1])g.quad(p(s,k,-.044),p(s,k,.054),p(s,K,.054),p(s,K,-.044),paint);
  }
  g.tri(p(0,-.84,.043),p(0,-.526,.048),p(0,-.788,.239),'#303b4b');
}
function boardRentals(g){
  const wood='w#ad7046',cream='#fff1d6',blue='#007b81';
  g.glow=[8,72,64,42];
  g.box(0,.127,0,5.23,.239,1.84,wood);
  for(let i=-8;i<=8;i++)g.box(i*.291,.247,.015,.272,.025,1.784,'w#deb577');
  for(let s of [-1,1]){
    g.box(s*2.396,1.483,0,.119,2.957,.127,wood);
    g.box(s*2.396,2.965,0,.153,.138,.161,cream);
    g.box(s*2.396,.522,0,.142,.578,.149,blue);
  }
  for(let y of [.573,1.529])g.box(0,y,-.073,4.89,.117,.087,wood);
  const colors=['#ed5029','#faa82b','#058898','#4e80c2','#d44e63','#2f7d65'];
  for(let j=0;j<6;j++)board(g,(j-2.5)*.767,.276,-.177-(j%2)*.109,colors[j],.243);
  g.box(0,2.822,.007,4.81,.513,.196,blue);
  g.label('BOARD RENTALS',0,2.833,.122,3.74,.454,0,cream,blue,'road');
  g.label('BOARD RENTALS',0,2.833,-.122,3.74,.454,PI,cream,blue,'road');
  g.box(0,3.071,.016,5.217,.078,.431,wood);
  g.box(0,3.038,.184,4.915,.047,.026,'*#fff2bb');
}
function picnic(g,n){
  const cloth=['#386a77','#ff8955','#6eb9bf','#185071','#eda541'][n%5],white='#f7f0de';
  g.plane(0,0,.997,1.927,.019,cloth);
  for(let s of [-1,1]){
    for(let i=0;i<3;i++)g.plane(0,s*(.673+i*.069),.987,.032,.022,white);
    for(let j=-6;j<=6;j++)g.plane(j*.074,s*.986,.034,.091,.017,white);
  }
  if(n%2){
    // Cooler with a lid and steel bail.
    g.box(.896,.174,.536,.548,.336,.414,'#194b62');
    g.box(.896,.348,.536,.572,.078,.446,white);
    g.box(.896,.201,.311,.367,.061,.048,white);
    for(let x of [.691,1.101])g.box(x,.38,.529,.026,.29,.027,',#808b97');
    g.box(.896,.527,.529,.451,.031,.036,'#354153');
    g.rod([.684,.011,-.112],[.684,.236,-.112],.064,.042,'+#398a96',7);
    g.rod([.684,.236,-.112],[.684,.26,-.112],.045,.043,white,6);
  }else{
    g.ball(-.108,.058,-.67,.294,.062,.274,'#c9a566',12,4);
    g.ball(-.108,.138,-.67,.169,.158,.176,'#d4ab74',12,6);
    g.rod([-.108,.132,-.67],[-.108,.199,-.67],.181,.159,cloth,12);
    for(let s of [-1,1]){
      g.ball(.76+s*.081,.026,-.26,.069,.024,.142,cloth);
      g.box(.76+s*.081,.049,-.297,.161,.028,.033,white,.064*s);
    }
  }
}
function sandDetails(g,seed){
  const random=rng(2377+seed),shell=['#e7c69a','#ffe4bb','#cc9161','#fff1da','#ffeed7'];
  for(let j=0;j<94;j++){
    let x=(random()-.5)*21,z=(random()-.5)*55,r=.013+random()*.036;
    g.tri([x-r,.011,z],[x+r,.011,z-r],[x,.011+r*.52,z+r],shell[j%5]);
  }
  for(let i=0;i<4;i++){
    const x=8+random()*3,z=(random()-.5)*55;
    g.ball(x,.017,z,.068,.043,.088,shell[(i+1)%5],5,3);
    if(i%2===1)for(let a=-2;a<=2;a++)g.rod([x,.036,z],[x+.137*sin(a*TAU/5),.008,z+.137*cos(a*TAU/5)],.034,.012,'#c37752',4);
  }
}
function loungeFootprints(o,props){
  const {x,z,a}=o,cs=cos(a),sn=sin(a);
  const point=(u,v)=>({x:x+cs*u+sn*v,z:z+cs*v-sn*u});
  props.push({...point(0,-.45),w:.074,d:.074,h:o.y+2.59,parasol:true});
  for(const s of [-1,1])props.push({...point(1.03*s,.421),
    w:abs(cs)*.391+abs(sn)*.939,d:abs(sn)*.391+abs(cs)*.939,h:o.y+.805});
  return point;
}
function seaside(objects,place,geo,stand,props){
  waterTiles(place,geo);
  const towels=Array.from({length:5},(_,i)=>geo(picnic,i));
  const surf=geo(boardRentals),r=rng(1420);
  for(let {rack:z} of breaks)stand(surf,27.977,z,-PI/2,-.063,4,128,5.12,1.72,2.971);
  const sand=[geo(sandDetails,59),geo(sandDetails,841)];
  for(let i=-7;i<=7;i++)stand(sand[abs(i)%2],35.81,55*i,0,-.065,33,96).flat=true;
  // Lounge poles and chairs have small individual footprints. Walkers can
  // pass between them. Transform from each anchor after artist edits.
  let j=0;
  const guests=[];
  for(let o of objects.slice()){
    if(!o.g.parasol)continue;
    const a=o.a,point=loungeFootprints(o,props);
    for(let s of [-1,1]){
      if((j+3*s)%5===0||j%7===1){
        guests.push({...point(1.03*s,.017),yaw:PI-a,seed:2+j%14,pose:'rest',y:o.y+.04});
      }
    }
    const n=j%towels.length,spot=point(-2.451,.601);
    if(j%3!==2)stand(towels[n],spot.x,spot.z,a+(r()-.5)*.41,o.y,2,68);
    if(j%4===1){
      const spot=point(1.948,2.874);
      guests.push({...spot,yaw:2.382,seed:1+j%11,pose:'idle',y:o.y});
      guests.push({x:spot.x+.785,z:spot.z+.827,yaw:-.76,seed:4+j%10,pose:'idle',y:o.y});
    }
    j++;
  }
  return guests;
}

// Short lap swims clear of the public launches, lighthouse and pier.
// Each swimmer has a persistent position. A passing hull causes a few
// hurried strokes or a shallow dive, never an instant disappearance.
function beachSwimmers(s,random,fx){
  const zones=[[-407,-370],[-363,-338],[-302,-270],[-254,-213],[-207,-164],[-152,-108],
    [-37,-7],[5,41],[69,98],[127,161],[173,206],[217,256],[266,301],[310,357],[365,397]];
  const people=s.bathers=zones.map(([low,high],i)=>{
    const dir=random()<.5?1:-1;
    return {x:53.4+random()*2.51,z:mix(low,high,random()),low,high,dir,yaw:dir===1?PI:0,
      pace:.693+random()*.553,phase:random()*TAU,seed:[6,10,8,9,4,5,13,14][i%8],swim:true,
      hold:0,dive:0,glide:0,rest:0,swimming:true};
  });
  function spray(w,size=1){
    for(let i=0;i<7;i++){
      const a=i*2.398;
      fx.particle(w.x+.16*sin(a),-.327,w.z+.16*cos(a),size*sin(a),(.83+1.21*random())*size,
        size*cos(a),-4.91,.32+.123*random(),.21*size,[.837,.936,.987,.64]);
    }
  }
  function step(p,dt){
    for(const w of people){
      w.rest=max(0,w.rest-dt);w.hold=max(0,w.hold-dt);
      let dx=.94*(54.34+1.62*sin(w.z*.114+w.seed)-w.x),dz=w.dir;
      const local=abs(p.z-w.z)<105&&abs(p.x-w.x)<113;
      if(local){
        const boat=p.kind==='boat';
        if(boat||p.surf||p.swim){
          const a=w.x-p.x,b=w.z-p.z,d=hypot(a,b);
          const sign=boat&&p.speed<0?-1:1;
          const sn=sign*sin(p.yaw),cs=sign*cos(p.yaw);
          const along=sn*a-cs*b,lat=a*cs+b*sn;
          const width=boat?p.spec.beam:1,reach=boat?p.spec.length:p.surf?2.3:.469;
          if(d<4.13+width||along>0&&along<reach+abs(p.speed)*1.67&&abs(lat)<width+2.94){
            const side=Math.sign(lat)||w.dir;
            const avoid=along>0&&abs(p.speed)>1.51;
            w.rest=0;dx=avoid?side*cs:a;dz=avoid?side*sn:b;
            if(boat&&!p.airborne&&along> -reach-1&&along<reach+2.31+abs(p.speed)*.65&&abs(lat)<width+1.79)
              w.hold=.649;
          }
        }
        for(const c of s.boats){
          if(abs(c.z-w.z)>12||abs(c.x-w.x)>12||c.flight&&(c.airborne||c.flight.paved))continue;
          if(overlapsHull(c,w.x,w.z,1.76)){
            dx=w.x-c.x;dz=w.z-c.z;
            if(overlapsHull(c,w.x,w.z,.854))w.hold=.661;
          }
        }
      }
      const risk=w.hold>0;
      if(!w.rest){
        const length=hypot(dx,dz)||1,step=dt*(risk?2.156:w.pace);
        w.yaw=smoothTurn(w.yaw,atan2(dx,-dz),risk?7.94:4.75,dt);
        w.x=clamp(w.x+step*dx/length,51.79,59.43);
        w.z+=step*dz/length;
        if(w.dir>0&&w.z>w.high||w.dir<0&&w.z<w.low){
          w.dir=-w.dir;if(!risk)w.rest=1.21+1.86*random();
        }
      }
      w.swimming=w.rest<=0;
      w.phase=(w.phase+dt*(risk?7.14:w.swimming?4.118*w.pace:1.375))%TAU;
      const depth=w.dive;
      w.dive=approach(w.dive,risk?2.224:0,risk?6.69:2.25,dt);
      w.glide=.322*clamp((w.dive-depth)/(dt*3),-1,1);
      if(local&&((depth<.18&&w.dive>=.18)||(depth>.15&&w.dive<=.15)))spray(w);
    }
  }
  function recover(w,dt){
    // A fall into deep water gives way to a crawl, then a wading gait
    // as the sand comes back under the feet. Keep the original actor.
    if(!w.shallows){
      if(!w.reaction?.doll||w.x<50.27||w.y>.131||abs(w.z)>418||land(w.x,w.z))return false;
      w.reaction=null;w.shallows=true;w.swim=true;w.dive=w.glide=0;
      w.phase=0;w.flee=2.91;w.startle=2.6;w.dodge=0;w.immune=.41;
      w.yaw=-PI/2;w.motion=0;w.pace=1.373;w.gait=1;w.run=0;spray(w,1.524);
    }
    const depth=ease01((w.x-48.929)/2.41);
    w.x-=dt*mix(2.38,1.51,depth);
    w.phase=(w.phase+dt*5.743)%TAU;w.motion+=TAU*dt*1.36;
    w.wading=depth<.68;w.moving=true;
    w.y=mix(ground(w.x,w.z),-1.739+swell(w.x,w.z,s.elapsed,s.rain),depth);
    if(w.x<48.64){w.swim=w.shallows=w.wading=false;w.flee=1.446}
    return true;
  }
  return {step,recover};
}

function coastalVisitors(p,time,guests,swimmers,human,rain,wave=null){
  for(const guest of guests)if(range2D(p,guest)<71){
    if(guest.pair?.pose==='idle'&&guest.pose==='idle'&&!guest.pair.calling){
      const beat=(time+guest.chatStart)%10.74;
      if(beat<8.36){
        const speaking=(beat<4.18)===guest.speaker;
        human(guest,guest.seed,guest.yaw,TAU*(beat%4.18)/4.18,0,guest.y,speaking?'talk':'listen');
        continue;
      }
    }
    human(guest,guest.seed,guest.yaw,guest.pose==='idle'?time*1.1%TAU:guest.pose==='dine'?time*.91%TAU:0,0,guest.y,guest.pose);
  }
  if(p.x<-56||p.x>140)return;
  for(const w of swimmers)if(range2D(p,w)<69){
    human(w,w.seed,w.yaw,w.phase,+w.swimming,
      -1.739+swell(w.x,w.z,time,rain)+(wave?surfHeight(w.x,w.z,wave):0)-w.dive,'swim');
  }
}

// People at parasols, benches and outdoor tables share the street contact
// solver. Move the actual person, with their wallet and any call in progress,
// into the crowd until they can safely return. A chair stays solid throughout.
function visitorSystem(s,city,physics,random){
  const active=new Set();
  // Do not put two copies of one outfit under the same umbrella. Use
  // separate session objects for the pair so interrupting a chat works.
  const sand=s.guests.filter(w=>w.x>23.5&&w.x<49);
  const styled=[];
  for(const w of sand){
    const seated=w.pose==='rest';
    for(let i=0;i<24;i++){
      const seed=1+floor(random()*31);
      if(seated&&[3,11,19,25,29].includes(seed)||styled.some(q=>q.seed===seed&&range2D(q,w)<23))continue;
      w.seed=seed;break;
    }
    styled.push(w);
    if(seated)continue;
    const q=sand.find(q=>q!==w&&q.pose==='idle'&&range2D(q,w)<2);
    if(q&&!q.pair){
      w.pair=q;q.pair=w;w.speaker=true;q.speaker=false;
      w.chatStart=q.chatStart=random()*10.74;
    }
  }
  const paths=walkingPaths(physics,city,s.roster,.61,.276);
  const nearby=(a,b,r)=>abs(a.x-b.x)<r&&abs(a.z-b.z)<r;
  function occupied(q,ignore){
    for(const w of s.crowd)if(w!==ignore&&nearby(w,q,.65))return true;
    for(const w of s.guests)if(w!==ignore&&nearby(w,q,.67))return true;
    return false;
  }
  // Find a footfall beside the actual rotated chair, favoring the
  // sheltered side. Avoid the parasol pole and the occupied next seat.
  function beside(w,c){
    let best=null,score=-Infinity;
    for(let j=0;j<14;j++){
      const angle=w.yaw+(j%2?-1:1)*(.5+floor(j/2)/7)*PI;
      const dx=sin(angle),dz=-cos(angle);
      for(let k=0;k<=8;k++){
        const r=.59+.116*k,x=w.x+r*dx,z=w.z+r*dz;
        if(!physics.clear(x,z,.311,.12))continue;
        const q={x,z};
        const separation=range2D(q,c)-range2D(w,c);
        const value=separation*1.23-r-.076*j-(occupied(q,w)?1.5:0)-
          (vehicleWitness(c)&&bodyContact(q,c,.39)?8:0);
        if(value>score){score=value;best=q}
        break;
      }
    }
    return best;
  }
  function wake(w,c){
    const index=s.guests.indexOf(w);
    if(index<0||w.indoor||w.y>2)return false;
    const seat=w.pose!=='idle',spot=seat?beside(w,c):{x:w.x,z:w.z};
    if(!spot)return false;
    w.visitHome={x:w.x,z:w.z,y:w.y,yaw:w.yaw,pose:w.pose,perch:w.perch,
      spot,c,away:6+random()*5,route:null,retry:0,returning:false};
    w.rising=seat?0:1;
    w.pose=null;w.perch=null;w.y=ground(w.x,w.z);w.pace=1.21+random()*.28;
    w.gait=w.motion=w.run=w.speed=w.immune=w.wait=w.flee=w.dodge=0;
    w.dir=w.z<c.z?-1:1;w.base=w.x;w.moving=false;
    s.guests.splice(index,1);s.crowd.push(w);active.add(w);
    return true;
  }
  function settle(w){
    const a=w.visitHome;
    w.x=a.x;w.y=a.y;w.z=a.z;w.yaw=a.yaw;w.pose=a.pose;w.perch=a.perch;
    w.visitHome=null;w.look=w.startle=w.flee=w.dodge=w.walkSpeed=0;
    active.delete(w);
    const index=s.crowd.indexOf(w);
    if(index>=0){s.crowd.splice(index,1);s.guests.push(w)}
  }
  function dodge(w,c,dx,dz){
    const a=w.visitHome;
    a.c=c;a.away=max(a.away,5.5);a.returning=false;a.route=null;
    const n=hypot(dx,dz)||1;
    w.escapeX=dx/n;w.escapeZ=dz/n;
    w.startle=1.36;w.flee=1.71+random()*1.9;w.dodge=.55;w.wait=0;
    w.talking=false;w.hello=0;
  }
  function warn(c,horn){
    const car=vehicleWitness(c);
    if(!car&&(c!==s.ped||c.swim||s.ride||s.visit))return;
    const vx=car?sin(c.yaw)*c.speed+cos(c.yaw)*(c.lateral||0):c.vx;
    const vz=car?-cos(c.yaw)*c.speed+sin(c.yaw)*(c.lateral||0):c.vz;
    const v=hypot(vx,vz),fx=vx/(v||1),fz=vz/(v||1);
    const length=car?halfBody(c):.31,width=car?roadSpec(c).width:.31;
    const area=min(36,max(horn?11:5.1,length+1.2*v));
    function alarm(w){
      if(!nearby(w,c,area)||w.indoor||w.y>2||abs(c.y-w.y)>1.69||w.reaction)return;
      const dx=w.x-c.x,dz=w.z-c.z,d2=dx*dx+dz*dz;
      const chair=w.pose&&w.pose!=='idle';
      const along=dx*fx+dz*fz,side=dz*fx-dx*fz;
      const soon=along>.18&&along<length+v*((chair?.833:.482)+.045*(w.seed%6));
      const crossing=soon&&abs(side)<width+(chair?1.53:car?.944:.38)&&v>(car?1.34:5);
      const close=car?d2<16&&!!bodyContact(w,c,chair?1.46:.473):!chair&&d2<.612**2;
      const honk=horn&&d2<109;
      if(!crossing&&!close&&!honk)return;
      if(!w.visitHome&&!wake(w,c))return;
      if(!car&&!crossing)return;
      if(w.startle>0&&w.visitHome.c===c&&!w.visitHome.returning)return;
      const sign=Math.sign(side)||(w.seed%2?1:-1);
      if(crossing)dodge(w,c,-sign*fz+.094*fx,sign*fx+.094*fz);
      else dodge(w,c,dx,dz);
    }
    if(car||v>4.6)for(const w of active)alarm(w);
    for(let i=s.guests.length-1;i>=0;i--)alarm(s.guests[i]);
  }
  function move(w,p,dt){
    const a=w.visitHome;
    if(w.reaction){
      // A light shove can interrupt standing before the actor has
      // cleared the side rail. Finish that step after the stumble.
      if(w.reaction.doll||physics.clear(w.x,w.z,.259,.1))w.rising=1;
      a.route=null;a.away=6;a.returning=false;return;
    }
    w.immune=max(0,w.immune-dt);w.startle=max(0,(w.startle||0)-dt);
    const danger=w.flee>0||w.dodge>0||w.calling||w.threat||w.defending;
    if(danger){
      a.returning=false;a.away=max(a.away,4);a.route=null;
    }
    if(a.returning||w.rising<1){
      // The feet swing off the lounger and the hips lift before running.
      const duration=a.returning?.819:.461;
      w.rising=clamp(w.rising+dt*(a.returning?-1:1)/duration);
      const k=ease01((w.rising-.098)/.677);
      w.x=mix(a.x,a.spot.x,k);w.z=mix(a.z,a.spot.z,k);
      w.y=ground(w.x,w.z);w.yaw=a.yaw;
      if(w.rising<=0)settle(w);
      return;
    }
    if(w.calling||w.threat||w.defending||w.talking||w.watching?.t>=0){
      w.moving=false;w.speed=w.gait=0;
      if(w.talking)w.yaw=smoothTurn(w.yaw,headingTo(w,p),7,dt);
      return;
    }
    w.flee=max(0,w.flee-dt);w.dodge=max(0,w.dodge-dt);
    w.wait=max(0,w.wait-dt);a.away-=dt;a.retry-=dt;
    const oldX=w.x,oldZ=w.z;
    let dx=0,dz=0,target=0;
    if(w.flee>0||w.dodge>0){
      const source=a.c===p?a.c:nearby(w,p,7)?p:a.c;
      const angle=headingTo(source,w);
      const side=w.dodge>0;
      dx=side?w.escapeX:sin(angle);dz=side?w.escapeZ:-cos(angle);
      target=side?4.68:3.762;
      // Try either shoulder when a cooler, lounger or wall blocks the way.
      const steer=atan2(dx,-dz);
      for(const bias of [0,.64,-.64,1.27,-1.27,1.946,-1.946]){
        const yaw=steer+bias*w.dir,x=sin(yaw),z=-cos(yaw);
        if(!physics.clear(w.x+.45*x,w.z+.45*z,.278,.12))continue;
        dx=x;dz=z;break;
      }
    }else if(a.away<=0&&!w.wait){
      if(!a.route&&a.retry<=0){
        a.retry=2.2+random()*2.6;
        if(!nearby(a,p,p.kind?4:1.3)&&!occupied(a.spot,w)){
          a.route=paths.local(w,a.spot,true);a.index=1;
        }
      }
      if(a.route){
        const q=a.route[a.index],dist=range2D(w,q);
        if(dist<.086){
          if(++a.index===a.route.length){
            a.route=null;
            if(nearby(a,p,p.kind?4:1.15)||occupied(a.spot,w))return;
            if(a.pose==='idle')settle(w);
            else{a.returning=true;w.gait=w.speed=0}
          }
          return;
        }
        dx=(q.x-w.x)/dist;dz=(q.z-w.z)/dist;target=min(w.pace,dist/dt);
      }
    }
    w.speed=approach(w.speed,target,target>0?11:21,dt);
    if(target>0){
      const stride=dt*min(w.speed,target);
      if(!physics.translate(w,dx*stride,dz*stride,.263)&&a.route)a.route=null;
      w.y=ground(w.x,w.z);
    }
    const travel=hypot(w.x-oldX,w.z-oldZ);
    w.moving=travel>.051*dt;w.gait=approach(w.gait,+w.moving,12,dt);
    w.run=approach(w.run,clamp((travel/dt-1.81)/1.88),12,dt);
    if(w.moving)w.motion+=TAU*travel/strideLength(w.run);
    w.yaw=smoothTurn(w.yaw,w.moving?atan2(dx,-dz):headingTo(w,a.c),w.dodge?14:6.71,dt);
    w.look=approach(w.look||0,w.flee?clamp(nearAngle(w.yaw,headingTo(w,a.c)),-.91,.91):0,9,dt);
  }
  function step(p,dt,hazards){
    warn(p,s.horn>0);
    for(const c of hazards)if(c!==p&&nearby(p,c,78))warn(c,false);
    for(const w of active)if(!w.shallows)move(w,p,dt);
  }
  return {wake,step};
}
