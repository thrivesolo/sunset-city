'use strict';

// Share distant keyframes. Only the closest people stream a mesh each frame.
// The finite set of sample keys never contains a continuous speed or angle.
function characterRenderer(getG,elevation=ground){
  const buffers=[],sampleCache=new Map(),distantCache=new Map();
  let index=0,x=0,z=0,time=0;
  const once=new Set(['jump','land','seat','coupeSeat','cast','sip','malt','dodge','impact','stumble','punch','hook','cross','absorb','peace','warn','truce','taunt','hands','drawer','demand','pickup','refresh','reach','check','selfie','stretch','talk','listen','unfold','stand','lower','unload','rummage','watch','film','flinch','aid']);
  function begin(camera,t){
    index=0;x=camera[0];z=camera[2];time=t;
  }
  function sample(key,seed,phase,pace,action,near,club,umbrella){
    // A larger crowd has many combinations of clothing and gestures.
    // Keep a bounded set of recently seen silhouettes so driving across
    // town does not retain every bystander's hands and clothes forever.
    if(!near){
      let g=distantCache.get(key);
      if(g)distantCache.delete(key);
      else{
        g=new Geometry(1920);
        person(g,seed,phase,pace,action,false,false,umbrella);
        if(g.raw.length>g.n*1.27)g.raw=g.data.slice();
        if(distantCache.size>=638)distantCache.delete(distantCache.keys().next().value);
      }
      distantCache.set(key,g);
      return g;
    }
    const cached=sampleCache.get(key);
    if(cached){
      sampleCache.delete(key);sampleCache.set(key,cached);
      return cached;
    }
    const g=new Geometry(seed?8192:11520);
    g.captureRig=true;
    person(g,seed,phase,pace,action,true,club,umbrella);
    g.raw=g.data.slice();
    if(sampleCache.size>=128)sampleCache.delete(sampleCache.keys().next().value);
    sampleCache.set(key,g);
    return g;
  }
  function pose(c,seed,phase,pace,action,umbrella=false,fold=0){
    const near=!seed||((x-c.x)**2+(z-c.z)**2<14.4**2&&index<12);
    const gait=c.gait??1,run=c.run??0,low=c.low??0,jog=!seed?c.jog||0:0;
    const keys=[];
    function layer(kind,angle,rate,weight){
      if(weight<.012)return;
      const single=once.has(kind);
      const frames=kind==='impact'?(near?32:16):single?(near?16:7):!near?10:kind==='idle'?12:18;
      const span=frames*(single?clamp(angle/TAU):((angle%TAU+TAU)%TAU)/TAU);
      const i=min(frames-1,floor(span)),k=span-i;
      function add(j,w){
        if(!single)j%=frames;
        const club=!seed&&!!c.club;
        const key=(club?'club-':umbrella?'rain-':'person-')+seed+'-'+rate+'-'+kind+'-'+j;
        keys.push({g:sample(key,seed,j*TAU/frames,rate,kind,near,club,umbrella),w});
      }
      if(!near)add(i+(k>=.5?1:0),1);
      else{add(i,weight*(1-k));if(k>.0001)add(i+1,weight*k)}
    }
    // Settle onto the stationary pose as the feet stop. Keep walk and run
    // on the same foot and blend them before adding a landing or turn.
    const idle=(time*1.33+seed)%TAU;
    const locomotion=action==='gait';
    const greeting=locomotion?c.hello||0:0;
    if(!near&&greeting>.45){
      layer('wave',time*5.38,0,1);
    }else if(!near&&locomotion){
      layer(gait<.2?'idle':'walk',gait<.2?idle:phase,gait<.2?0:run>.48?2:1,1);
    }else if(locomotion){
      const landing=c.landTime>0?ease01(c.landTime/.21):0;
      const standing=(1-landing)*(1-low)*(1-greeting);
      layer('wave',time*5.38,0,(1-landing)*(1-low)*greeting);
      layer('land',TAU*(1-c.landTime/.38),0,landing);
      layer('idle',idle,0,standing*(1-gait));
      layer('walk',phase,1,standing*gait*(1-run)*(1-jog));
      layer('walk',phase,1.5,standing*gait*(1-run)*jog);
      layer('walk',phase,2,standing*gait*run);
      layer('crouch',idle,0,low*(1-gait)*(1-landing));
      layer('crouch',phase,1,low*gait*(1-landing));
    }else if(action==='guard'&&near&&(c.stance||c.defending)){
      // The arms close around the head while a block is held, even if a
      // foot is mid-step. Never put a continuous weight into a mesh key.
      const d=c.stance||c.defending;
      const brace=d.brace?clamp(1-d.brace/(seed?.269:.226)):1;
      const contact=d.brace?1-ease01((brace-.621)/.379):0;
      const cover=clamp(d.cover||0),moving=clamp(d.gait||0);
      layer('absorb',TAU*brace,0,contact);
      layer('cover',phase,0,(1-contact)*cover);
      layer('shuffle',d.steps,d.direction||1,(1-contact)*(1-cover)*moving);
      layer('guard',phase,0,(1-contact)*(1-cover)*(1-moving));
    }else if(action==='surf'){
      // The two poses use identical topology. Bring the legs under the
      // shoulders while the rider pushes off the board.
      layer('paddle',phase,1,1-c.boardRise);
      const rail=clamp(c.rail||0,-1,1);
      layer('surf',phase,0,c.boardRise*(1-abs(rail)));
      layer('surf',phase,Math.sign(rail),c.boardRise*abs(rail));
    }else if(!seed&&c.settling!=null){
      layer('idle',idle,0,1-c.settling);
      layer(action,phase,pace,c.settling);
    }else layer(action,phase,pace,1);
    const first=keys[0].g;
    if(!near||keys.some(k=>k.g.n!==first.n))return first;
    const g=buffers[index++]??=new Geometry();
    g.dynamic=true;g.soles=null;
    if(g.raw.length<first.n)g.raw=new Float32Array(first.n);
    g.n=first.n;g.headStart=first.headStart;g.armsBegin=first.armsBegin;
    const a=g.raw;
    a.set(first.data);
    // The colors and materials don't change between poses. Interpolate
    // positions and the encoded surface normals, respecting hemisphere.
    let total=keys[0].w,px=0,pz=0;
    for(let j=0;j<keys.length;j++){
      const {g:frame,w}=keys[j];
      if(frame.headPivot){
        px+=frame.headPivot[0]*w;pz+=frame.headPivot[2]*w;
      }
      if(!j||!w)continue;
      total+=w;
      const k=w/total,b=frame.raw;
      for(let i=0;i<g.n;i+=9){
        a[i]+=(b[i]-a[i])*k;a[i+1]+=(b[i+1]-a[i+1])*k;a[i+2]+=(b[i+2]-a[i+2])*k;
        if(a[i+7]>8&&b[i+7]>8){
          if(a[i+8]*b[i+8]>0){
            a[i+7]+=(b[i+7]-a[i+7])*k;a[i+8]+=(b[i+8]-a[i+8])*k;
          }else if(k>.5){a[i+7]=b[i+7];a[i+8]=b[i+8]}
        }
      }
    }
    if(fold>.001&&first.canopy){
      // Bring the ribs toward the shaft before tilting the umbrella
      // out to the side in a tight pass. Leave the grip in the palm.
      let x=0,y=0,z=0;
      const {grip,cloth,end,sx,sy}=first.canopy;
      for(const {g:frame,w} of keys){
        x+=w*frame.canopy.x;y+=w*frame.canopy.y;z+=w*frame.canopy.z;
      }
      x/=total;y/=total;z/=total;
      const k=1-.893*ease01(fold*1.28);
      const twist=ease01((fold-.17)/.83),u=sin(.59*twist),v=cos(.59*twist);
      const tilt=sin(.826*twist),ct=cos(.826*twist);
      for(let i=grip;i<end;i+=9){
        let dx=(a[i]-x)/sx,dy=(a[i+1]-y)/sy,dz=a[i+2]-z;
        if(i>=cloth){
          const ax=dx+.172*dy,az=dz-.082*dy;
          dy=1.062-sqrt(max(0,(1.062-dy)**2+(ax*ax+az*az)*(1-k*k)));
          dx=k*ax-.172*dy;dz=k*az+.082*dy;
        }
        const vertical=v*dy-u*dx;
        a[i]=x+(v*dx+u*dy)*sx;
        a[i+1]=y+(vertical*ct+dz*tilt)*sy;
        a[i+2]=z+dz*ct-vertical*tilt;
      }
    }
    if(locomotion||['guard','cross','hook','punch','warn','truce','taunt','peace','flinch','film','watch'].includes(action)){
      if(first.rig&&!c.perch&&!c.swim){
        // Sample each sole separately. Ease the ankle offset up to the
        // hip so the shoe stays solid as the leading foot finds a step.
        const sn=sin(c.yaw),cs=cos(c.yaw),base=elevation(c.x,c.z);
        g.soles=[];
        for(const side of ['L','R']){
          let x=0,z=0,y=0;
          for(const {g:frame,w} of keys){
            const joints=frame.rig.points,q=joints['ankle'+side],toe=joints['toe'+side];
            x+=w*mix(q[0],toe[0],.41);z+=w*mix(q[2],toe[2],.41);
            y+=w*max(0,min(q[1]-.102,toe[1]-.054));
          }
          g.soles.push({x:x/total,z:z/total,height:y/total});
          const level=elevation(c.x+(x*cs-z*sn)/total,c.z+(z*cs+x*sn)/total);
          const lift=clamp(level-base,-.184,.184);
          if(abs(lift)<.001)continue;
          for(const [lo,hi,part] of first.rig.ranges){
            if(part==='foot'+side)for(let i=lo;i<hi;i+=9)a[i+1]+=lift;
            if(part==='leg'+side)for(let i=lo;i<hi;i+=9){
              const k=clamp((a[i+1]-.142)/.72);
              a[i+1]+=lift*(1-k);
              a[i+2]-=sin(k*PI)*lift*.52;
            }
          }
        }
      }
      if(!locomotion)return g;
      const lean=(c.lean||0)*(1-.7*low),bank=c.bank||0;
      let look=c.look||0;
      if(!seed&&c.salute&&first.rig){
        // Keep the planting leg, hips and opposite arm on the running
        // cycle. Attach a single open hand gesture to the moving shoulder.
        const {side,t}=c.salute;
        const strength=ease01(t/.197)*ease01((.864-t)/.284);
        const name=side>0?'R':'L',joint='shoulder'+name;
        const palm=sample('palm-'+Number(!!c.club),0,PI*.901,0,'salute',true,!!c.club,false);
        if(palm.n===g.n&&palm.rig){
          const shift=palm.rig.points[joint].map((v,i)=>
            keys.reduce((n,f)=>n+f.g.rig.points[joint][i]*f.w,0)/total-v);
          for(const [lo,hi,part] of first.rig.ranges){
            if(part!=='arm'+name&&part!=='hand'+name)continue;
            for(let i=lo;i<hi;i+=9){
              for(let k=0;k<3;k++)a[i+k]+=strength*(palm.raw[i+k]+shift[k]-a[i+k]);
              if(strength>.5&&palm.raw[i+7]>8&&a[i+7]>8){
                a[i+7]=palm.raw[i+7];a[i+8]=palm.raw[i+8];
              }
            }
          }
        }
        look=mix(look,.922*side,strength);
      }
      if(abs(look)>.006&&first.headPivot){
        const sn=sin(look),cs=cos(look);
        px/=total;pz/=total;
        for(let i=first.headStart;i<first.headEnd;i+=9){
          const u=a[i]-px,v=a[i+2]-pz;
          a[i]=px+u*cs-v*sn;a[i+2]=pz+u*sn+v*cs;
          if(a[i+7]>8){
            const nx=a[i+7]-10,sign=Math.sign(a[i+8]),ny=a[i+8]-3*sign;
            const nz=sign*sqrt(max(0,1-nx*nx-ny*ny));
            a[i+7]=10+nx*cs-nz*sn;a[i+8]=ny+(nx*sn+nz*cs<0?-3:3);
          }
        }
      }
      const plant=c.plant||0;
      if(abs(lean)+abs(bank)+plant>.002){
        // Bend above the planted legs. The sneakers stay in their IK poses.
        for(let i=0;i<g.n;i+=9){
          const h=max(0,a[i+1]-.59);
          a[i]+=h*bank;a[i+2]-=h*lean;
          a[i+1]-=plant*.082*ease01((a[i+1]-.14)/.74);
        }
      }
    }
    return g;
  }
  return {begin,pose};
}
