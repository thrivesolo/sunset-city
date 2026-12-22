'use strict';
// High-detail Vela for the driver and nearby traffic. Body space is in metres,
// with -Z forward. Only the mirrors extend beyond the standard sport footprint.
function velaOccupant(g,seed,seat){
  person(g,seed,0,0,seat==='drive'?'pilot':'rider',true);
  const s=seat==='drive'?-1:1;
  // The shoulder harness leaves with the occupant during an exit.
  const belt=[[.701,.944,.42],[.549,.964,.211],[.521,.938,.127],[.444,.815,.087],
    [.306,.582,.043],[.245,.452,.033],[.178,.373,.156]];
  for(let i=1;i<belt.length;i++){
    const p=(j,d)=>[s*(belt[j][0]+d),belt[j][1]-.63*d,belt[j][2]];
    g.quad(p(i-1,-.018),p(i-1,.018),p(i,.018),p(i,-.018),'#191a1e');
  }
}

// Glass, pillars and the moving door skins share these boundaries.
function velaFrame(s){
  const hinge=[s*1.035,0,-.827];
  const belt=z=>[s*.898,.856+.043*(z+.827),z];
  const roof=(u,z)=>[s*u*.707,1.383-.062*u*u-.028*(z-.19)**2,z];
  const pane=(front,u,v)=>{
    const foot=front?-.827:1.426,edge=front?-.102:.551;
    const a=roof(u,edge),width=front?.898:.691;
    const y=front?.856:.987;
    return [mix(s*u*width,a[0],v),mix(y+(front?.01:.006)*(1-u*u),a[1],v)+.026*sin(v*PI),
      mix(foot,edge,v)+(front?-.025:.02)*(1-u*u)*sin(v*PI)];
  };
  const side=(u,v)=>{
    const a=pane(true,1,v),b=roof(1,.551),p=belt(.596);
    return [mix(a[0],mix(p[0],b[0],v),u),mix(a[1],mix(p[1],b[1],v),u),mix(a[2],mix(p[2],b[2],v),u)];
  };
  return {hinge,belt,roof,pane,side};
}

function velaPatch(g,m,n,point,col){
  for(let j=0;j<n;j++)for(let i=0;i<m;i++)
    g.quad(point(i/m,j/n),point((i+1)/m,j/n),point((i+1)/m,(j+1)/n),point(i/m,(j+1)/n),col);
}

function velaGlass(g){
  for(const s of [-1,1]){
    const {hinge,pane,side}=velaFrame(s);
    for(const front of [true,false])velaPatch(g,10,6,(u,v)=>pane(front,u,v),'h#8098a7');
    g.animate(12,hinge,()=>velaPatch(g,5,6,side,'h#738798'));
  }
}

function velaGT(g,paint='#ff391c'){
  g.car=true;
  const enamel='%'+paint;
  const shade=k=>'%#'+paint.slice(1).match(/../g).map(c=>min(255,round(parseInt(c,16)*k)).toString(16).padStart(2,'0')).join('');
  const lower=shade(.74),lowlight=shade(.48),glint=shade(1.08);
  const black='#0a0b10',rubber='#14151b',carbon='#1d2028',chrome=',#e3e6eb',metal=',#959eac',graphite=',#444c59',smoke='+#101521';
  const red='>#ff152d',hot='>#ff593b',white='<#eeffff',amber='t#ff8924';
  const box=(...p)=>g.box(...p);
  const rod=(a,b,r,col,n=6)=>g.rod(a,b,r,r,col,n);
  const quad=(...p)=>g.quad(...p);
  const shift=([x,y,z],dx,dy,dz)=>[x+dx,y+dy,z+dz];
  const interpolate=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
  const strip=(a,b,c,d,col)=>quad(a,b,d,c,col);
  const patch=(...p)=>velaPatch(g,...p);
  const axle=1.448,radius=.363,arch=.409;
  const inlet=-.827,latch=.596,sill=.152;
  // Longitudinal stations through the wheel arches. Belt height changes
  // independently of the raised shoulders and the recessed bonnet centre.
  const rows=[-2.366,-2.08,-1.947];
  for(const z of [-axle,axle]){
    rows.push(z-arch-.021);
    for(let i=0;i<=18;i++){
      if(z>0&&i===9)rows.push(1.426);
      rows.push(z-arch*cos(PI*i/18));
    }
    rows.push(z+arch+.021);
    if(z<0)rows.push(-.951,inlet,-.583,-.324,-.046,.23,.432,latch,.716,.852,.967);
  }
  rows.push(1.968,2.142,2.387);
  const ease=t=>clamp(t)**2*(3-2*clamp(t));
  const bump=(z,a,b)=>Math.exp(-((z-a)**2)/b**2);
  const end=z=>z===rows[0]?-1:z===rows.at(-1)?1:0;
  const width=z=>1.015+.071*bump(z,axle,.654)+.055*bump(z,-axle,.606)-.068*ease((abs(z)-1.88)/.5);
  const wrap=(z,x)=>z-end(z)*.182*(x/width(z))**2;
  const beltY=z=>z<inlet?.856-.236*((z-inlet)/1.539)**2:
    z<latch?.856+.043*(z-inlet):.917+.07*ease((z-latch)/.83)+.018*ease((z-1.426)/.54)-.026*ease((z-2.03)/.36);
  const shoulder=z=>beltY(z)+.082*bump(z,-axle,.361)+.047*bump(z,axle,.473);
  const center=z=>z<inlet?.866-.264*((z-inlet)/1.539)**2-.042*sin(PI*(z-inlet)/1.539):
    z<1.426?.993:.993+.024*sin((z-1.426)*PI/.961);
  for(const s of [-1,1]){
    const {hinge,belt,roof,pane,side}=velaFrame(s);
    const at=(x,y,z)=>[x*s,y,z];
    const section=z=>{
      const d=abs(abs(z)-axle),w=width(z),high=shoulder(z);
      const y=d>arch+1e-6?sill:radius+sqrt(max(0,arch*arch-d*d));
      const rear=ease((z-latch)/.83);
      const xIn=.898-.207*rear;
      const edge=(x,h)=>at(x,h,wrap(z,x));
      const rise=t=>mix(y+.021,high-.057,t);
      const cut=.051*bump(z,.64,.462);
      return [
        edge(w-.014,y),edge(w,y+.021),edge(w-.012-cut*.31,rise(.238)),
        edge(w-.038-cut,rise(.474)),edge(w-.013-cut*.29,rise(.746)),
        edge(w,high-.057),edge(w-.019,high-.025),edge(w-.065,high-.003),
        edge(xIn,beltY(z)),
      ];
    };
    const apron=(z,t)=>{
      const a=section(z).at(-1);
      const x=abs(a[0])*t;
      const crown=abs(z-inlet)<.001||abs(z-1.426)<.001?0:.014;
      return [s*x,mix(center(z),a[1],t*t)+crown*sin(t*PI),wrap(z,x)];
    };
    const skin=(z0,z1)=>{
      const a=section(z0),b=section(z1);
      const colors=[lower,lower,lower,enamel,enamel,glint,enamel,enamel];
      for(let j=0;j<colors.length;j++)strip(a[j],a[j+1],b[j],b[j+1],colors[j]);
      const inner=p=>[s*.777,p[1],p[2]];
      strip(a[0],b[0],inner(a[0]),inner(b[0]),black);
      if(a[0][1]>sill||b[0][1]>sill){
        const foot=p=>[s*.777,.166,p[2]];
        strip(inner(a[0]),inner(b[0]),foot(a[0]),foot(b[0]),black);
      }
      if(z1<=inlet||z0>=1.426){
        for(let i=0;i<7;i++){
          const u=i/7,v=(i+1)/7;
          strip(apron(z0,u),apron(z0,v),apron(z1,u),apron(z1,v),enamel);
        }
      }
    };
    // Sill, firewall and jambs surround a real opening, including inner seals.
    box(s*.866,.211,-.087,.248,.119,1.872,lowlight);
    box(s*.893,.273,-.091,.138,.015,1.492,graphite);
    box(s*.896,.283,-.091,.082,.006,.462,metal);
    for(const z of [inlet,latch]){
      const a=section(z),inner=i=>[s*.785,a[i][1],z];
      for(let i=1;i<a.length;i++)strip(a[i-1],a[i],inner(i-1),inner(i),lowlight);
      rod(inner(1),inner(8),.013,rubber);
    }
    for(let i=1;i<rows.length;i++)if(rows[i]<=inlet||rows[i-1]>=latch)
      skin(rows[i-1],rows[i]);
    // A shallow rolled lip highlights the edge of each wheel opening.
    for(const z of [-axle,axle]){
      const bevel=(u,v)=>{
        const offset=arch+.017*v,k=z-offset*cos(PI*u);
        return at(width(k)-.013+.016*v,radius+offset*sin(PI*u),k);
      };
      patch(18,1,bevel,glint);
    }
    // A rising intake leading into the rear haunch, with three depth vanes.
    const scoop=(u,v)=>{
      const z=.616+.381*u+.011*v;
      return at(width(z)-.017+.024*v+.015*u,.266+.083*u+v*(.092+.296*u),z);
    };
    patch(4,3,scoop,black);
    for(let i=0;i<3;i++){
      const u=.604+.147*i;
      const a=scoop(u,0),b=scoop(u,.975);
      strip(a,b,shift(a,s*.012,.003,.026),shift(b,s*.012,.002,.021),graphite);
    }
    // Curved, flared rocker with a polished upper edge.
    for(let i=0;i<8;i++){
      const lip=(t,v)=>at(1.057-.036*sin(PI*t)-.024*v,
        .127+.056*v+.045*t**5,-1.019+t*2.038);
      const u=i/8,v=(i+1)/8;
      strip(lip(u,0),lip(u,1),lip(v,0),lip(v,1),carbon);
      strip(lip(u,1),lip(v,1),at(.942,.179,lip(u,1)[2]),at(.942,.179,lip(v,1)[2]),lower);
      rod(lip(u,.23),lip(v,.23),.004,graphite,4);
    }
    // The outer and inner door, frameless side glass and mirrors turn together.
    g.animate(12,hinge,()=>{
      const span=rows.filter(z=>z>=inlet&&z<=latch);
      for(let i=1;i<span.length;i++){
        const a=span[i-1],b=span[i];
        skin(a,b);
        const inner=z=>at(.844,beltY(z)-.022,z);
        strip(belt(a),belt(b),inner(a),inner(b),rubber);
        strip(inner(a),inner(b),at(.829,.239,a),at(.829,.239,b),carbon);
        rod(belt(a),belt(b),.011,black);
        for(const j of [0,5]){
          const q=section(a)[j],r=section(b)[j];
          rod(q,r,j?.004:.009,j?lower:rubber,4);
        }
      }
      for(const z of [inlet,latch]){
        const a=section(z),inside=i=>at(.844,a[i][1],z);
        for(let i=1;i<a.length;i++){
          strip(a[i-1],a[i],inside(i-1),inside(i),carbon);
          rod(a[i-1],a[i],.005,black,4);
        }
      }
      box(s*.819,.587,-.073,.072,.065,.908,'#4e261c');
      box(s*.812,.754,-.106,.038,.013,1.131,metal);
      rod(at(.814,.613,-.344),at(.782,.74,-.483),.018,graphite);
      box(s*.797,.722,-.332,.027,.039,.183,black);
      box(s*.788,.733,-.332,.018,.014,.145,chrome);
      // Flush latch and shell mirrors with a separate glass face and repeater.
      box(s*1.03,.788,.377,.014,.041,.198,black,s*.024);
      box(s*1.041,.794,.381,.015,.015,.171,metal,s*.024);
      g.rod(at(.932,.84,-.648),at(1.08,.961,-.576),.036,.024,carbon,8);
      g.ball(...at(1.139,.958,-.568),.139,.068,.086,rubber,14,7);
      g.ball(...at(1.139,.978,-.576),.14,.056,.08,enamel,14,6);
      g.ball(...at(1.141,.963,-.517),.118,.049,.028,'+#b1c2d2',12,6);
      rod(at(1.157,.975,-.657),at(1.246,.975,-.629),.006,amber,5);
    });
    // A narrow, satin-finished roof surrounds a tinted central panel.
    patch(8,7,(u,v)=>roof(u*.845,mix(-.102,.551,v)),smoke);
    patch(3,7,(u,v)=>roof(.845+.155*u,mix(-.102,.551,v)),enamel);
    const sail=(t,h)=>{
      const p=interpolate(side(1,h),pane(false,1,h),t);
      const foot=interpolate(belt(latch),pane(false,1,0),t);
      const mid=section(mix(latch,1.426,t))[8];
      return shift(p,(mid[0]-foot[0])*(1-h)+s*.036*sin(t*PI)*(1-h), (mid[1]-foot[1])*(1-h),0);
    };
    const edgeStations=rows.filter(z=>z>=latch&&z<=1.426);
    for(let i=1;i<edgeStations.length;i++){
      const a=(edgeStations[i-1]-latch)/.83,b=(edgeStations[i]-latch)/.83;
      for(let j=0;j<6;j++){
        const h=j/6,k=(j+1)/6;
        strip(sail(a,h),sail(b,h),sail(a,k),sail(b,k),j===5?glint:enamel);
      }
    }
    for(let i=0;i<6;i++){
      const u=i/6,v=(i+1)/6;
      const a=pane(true,1,u),b=pane(true,1,v);
      rod(a,b,.036,enamel,9);
      rod(shift(a,-s*.023,-.009,.023),shift(b,-s*.023,-.009,.023),.023,black,6);
      const c=side(1,u),d=side(1,v);
      rod(c,d,.027,rubber);
      rod(pane(false,1,u),pane(false,1,v),.018,black);
      rod(pane(false,u,0),pane(false,v,0),.012,black);
      rod(pane(true,u,0),pane(true,v,0),.012,black);
      for(const z of [-.102,.551])rod(roof(u,z),roof(v,z),.021,black);
      rod(roof(1,mix(-.102,.551,u)),roof(1,mix(-.102,.551,v)),.031,enamel,9);
    }
    // Place hood shut lines and extraction fins directly on the curved skin.
    for(let i=1;i<rows.length&&rows[i]<=inlet;i++){
      const a=rows[i-1],b=rows[i];
      rod(apron(a,.71),apron(b,.71),.0038,lowlight,4);
    }
    const hood=(u,v)=>shift(apron(-1.814+.309*v,.252+.238*u+.043*v),0,.006,0);
    patch(4,5,hood,black);
    for(let i=1;i<=5;i++){
      const a=hood(.042,i/6),b=hood(.957,i/6);
      strip(a,b,shift(a,0,.014,.012),shift(b,0,.014,.012),graphite);
    }
    // A shallow louvered cover sits above the engine behind the cabin.
    const vent=(u,v)=>shift(apron(1.477+.513*v,.078+.796*u-.036*v),0,.012,0);
    patch(6,5,vent,black);
    for(let j=0;j<10;j++){
      const v=.018+.096*j;
      const slat=(u,t)=>shift(vent(u,v+.081*t),0,.013*t+.002,0);
      patch(4,1,slat,graphite);
      rod(slat(.023,1),slat(.966,1),.003,metal,4);
    }
    velaWheel(g,s,-axle);velaWheel(g,s,axle);
    // Bumpers curve around the fenders. The lights, badges and vents follow
    // the same arc so the layers remain together when a corner crumples.
    for(const front of [false,true]){
      const z=front?rows[0]:rows.at(-1),sign=end(z);
      const cap=section(z),w=width(z);
      const face=(x,y,d=0)=>at(x,y,wrap(z,x)+sign*d);
      const panel=(a,b,y,h,d,e,col,n=8)=>{
        const val=(k,x)=>typeof k==='function'?k(x):k;
        patch(n,1,(t,r)=>{
          const x=mix(a,b,t);
          return face(x,mix(val(y,x),val(h,x),r),mix(d,e,r));
        },col);
      };
      const led=(u,v,h,w,d,col)=>panel(u,v,h,x=>h(x)+w,d,d+.001,col);
      const line=(x,y,u,v,h,d,col)=>strip(face(x,y,d),face(u,v,d),face(x,y+h,d),face(u,v+h,d),col);
      const top=front?.502:.848;
      const flatten=p=>face(abs(p[0]),top);
      for(let i=5;i<8;i++)strip(cap[i],cap[i+1],flatten(cap[i]),flatten(cap[i+1]),enamel);
      for(let j=0;j<7;j++){
        const a=apron(z,j/7),b=apron(z,(j+1)/7);
        strip(a,b,flatten(a),flatten(b),enamel);
      }
      panel(0,w,sill,top,0,0,lower,15);
      if(front){
        // Floating splitter. Chevron upper and lower DRLs frame three projectors.
        panel(0,.923,.119,x=>.171+.017*x*x,.044,.035,carbon);
        panel(0,.941,.179,.457,.005,.017,black);
        panel(.021,.413,.194,x=>.442-.063*x,.014,.024,carbon);
        for(let i=0;i<7;i++){
          const x=.039+i*.051;
          line(x,.198,x+.037,.414-.049*x,.004,.03,graphite);
        }
        for(let i=0;i<5;i++){
          const y=.219+.041*i;
          line(.561+.014*i,y,.882,y+.018,.011,.034,graphite);
        }
        quad(face(.391,.164,.047),face(.518,.173,.048),face(.609,.454,.035),face(.475,.453,.031),enamel);
        panel(0,.93,.427,x=>.464+.034*x*x,.02,.023,enamel);
        panel(.302,.909,x=>.458+.025*x,x=>.527+.069*x,.026,.014,smoke,9);
        led(.299,.916,x=>.516+.069*x,.016,.027,white);
        for(let j=0;j<3;j++){
          const x=.489+.087*j;
          line(x,.495+.027*x,x+.062,.499+.027*x,.028,.034,white);
        }
        line(.79,.503,.865,.51,.016,.031,amber);
        line(.887,.487,.916,.579,.013,.035,white);
        const tip=face(.914,.577,.031);
        rod(tip,at(1.013,.667,-2.064),.009,white);
        line(.002,.469,.091,.504,.013,.032,chrome);
      }else{
        // Paired crescent light guides in a smoked black panel.
        panel(0,.929,x=>.729+.019*x*x,x=>.909+.025*x*x,.025,.021,black,14);
        panel(.156,.914,x=>.769+.029*x*x,x=>.882+.038*x*x,.028,.027,'+#380c15',10);
        led(.142,.92,x=>.872+.031*x*x,.019,.033,red);
        led(.162,.902,x=>.873+.03*x*x,.006,.035,hot);
        led(.296,.821,x=>.769+.055*x*x,.011,.037,red);
        for(let j=0;j<8;j++){
          const x=.21+.076*j;
          line(x,.814+.039*x*x,x+.044,.841+.038*x*x,.016,.037,red);
        }
        line(.827,.813,.917,.891,.018,.039,red);
        line(.823,.785,.887,.787,.016,.042,amber);
        line(.685,.772,.796,.777,.017,.043,'r#f2fcff');
        rod(face(.916,.903,.041),at(.984,.879,2.115),.011,red);
        panel(0,.955,x=>.401+.052*x*x,x=>.719+.026*x*x,.022,.032,enamel);
        panel(0,.359,.427,.69,.032,.037,lowlight,6);
        panel(.544,.868,x=>.431+.073*x,x=>.632+.069*x,.038,.044,black);
        for(let j=0;j<5;j++){
          const y=.46+.038*j;
          line(.583+j*.012,y+.031,.861,y+.054,.009,.057,graphite);
        }
        led(.565,.847,x=>.421+.055*x,.014,.042,red);
        panel(0,.93,x=>.128+.028*x*x,x=>.398+.052*x*x,.015,.03,black);
        panel(0,.937,x=>.382+.054*x*x,x=>.412+.058*x*x,.046,.039,graphite);
        panel(0,.932,.126,x=>.164+.056*x*x,-.036,.014,carbon);
        for(const x of [.071,.213,.411,.87]){
          strip(face(x,.11,-.089),face(x,.139,.062),face(x,.309,-.092),face(x,.355,.069),carbon);
          rod(face(x,.139,.063),face(x,.355,.068),.006,graphite,4);
        }
        // Four rolled exhaust rims. Open throats are recessed behind each lip.
        for(const x of [.562,.746]){
          const mouth=face(x,.291+.028*x,.091);
          const point=(t,r,d)=>shift(mouth,r*cos(t*TAU),r*sin(t*TAU),d);
          for(const [r,q,d,e,col] of [[.092,.086,-.165,-.016,carbon],[.086,.084,-.016,0,metal],[.084,.071,0,0,chrome],[.071,.07,0,-.066,graphite]]){
            patch(16,1,(u,v)=>point(u,mix(r,q,v),mix(d,e,v)),col);
          }
          for(let i=0;i<16;i++)g.tri(point(i/16,.07,-.066),point((i+1)/16,.07,-.066),shift(mouth,0,0,-.066),black);
        }
      }
    }
    // Sculpted trailing lip with a central high stop lamp.
    const lip=(u,v)=>at(.891*u,1.016+.068*v+.036*u**3,2.053+.202*v-.123*u*u);
    patch(10,3,lip,carbon);
    const underside=(u,v)=>shift(lip(u,v),0,-.021,0);
    patch(10,2,underside,black);
    for(const edge of [0,1]){
      patch(10,1,(u,v)=>shift(lip(u,edge),0,-.021*v,0),graphite);
      patch(1,1,(u,v)=>shift(lip(edge,u),0,-.021*v,0),graphite);
    }
    // Twin swept supports, separated so the deck vents remain visible.
    box(s*.574,1.03,2.08,.048,.069,.191,graphite,.14*s);
  }
  box(0,1.075,2.258,.471,.013,.01,red);
  box(0,.557,2.425,.494,.191,.022,rubber);
  g.label('SUNDOWN',0,.557,2.439,.471,.171,0,'#20242a','#fff6da');
  g.label('V E L A',0,.837,2.419,.27,.067,0,'#cdd3d9','#080a0f');
  for(const s of [-1,1])for(const y of [.488,.625])
    rod([s*.214,y,2.439],[s*.214,y,2.444],.006,metal);
  // A solid belly pan under the seats and engine. The wheels retain their
  // full steering envelope independent of the sprung body above.
  box(0,.171,.007,1.571,.048,4.331,black);
  // Skid plates, service panels and rear transaxle are visible during rolls.
  box(0,.145,-.36,1.376,.019,1.768,carbon);
  box(0,.147,1.289,.488,.059,1.218,graphite);
  for(let j=0;j<10;j++)box(0,.113,1.092+j*.058,.36,.014,.021,metal);
  for(const s of [-1,1]){
    box(s*.677,.132,-.227,.082,.021,1.971,graphite);
    for(let i=0;i<3;i++)box(s*(.233+i*.17),.128,-.369,.054,.018,1.38,rubber);
    for(let j=0;j<4;j++)rod([s*.677,.117,-1.12+j*.584],[s*.677,.126,-1.12+j*.584],.016,metal);
    for(const z of [-axle,axle]){
      const joint=[s*.774,.15,z];
      rod([s*.775,.305,z],joint,.032,graphite);
      rod([s*.383,.139,z],joint,.032,graphite);
      for(const k of [-1,1])rod([s*.519,.125,z+k*.285],joint,.025,metal);
    }
    rod([s*.619,.109,.493],[s*.106,.109,1.024],.019,graphite);
    const pipe=[[.248,.166,.768],[.358,.143,1.058],[.358,.145,1.831],[.637,.175,2.141],[.652,.304,2.25]];
    for(let i=1;i<pipe.length;i++){
      const point=([x,y,z])=>[s*x,y,z];
      rod(point(pipe[i-1]),point(pipe[i]),.039,',#877867',8);
    }
    box(s*.646,.248,2.214,.43,.2,.156,graphite);
  }
  velaInterior(g);
}

function velaWheel(g,s,z){
  const black='#0c0d12',rubber='#171821',metal=',#9198a6',graphite=',#444c59';
  const chrome=',#dfdfdc',brass=',#bf854c',r=.363;
  const p=(x,b,a)=>[s*x,r+b*cos(a),z+b*sin(a)];
  // The caliper steers with its hub but stays still behind the spinning rotor.
  const pivot=[s*.9415,r,z];
  g.animate(13,pivot,()=>g.box(s*1.019,.381,z-Math.sign(z)*.194,.052,.153,.074,'#c22812'));
  g.animate(1,pivot,()=>{
    const rings=[
      [.803,.338,black],[.826,r,rubber],[1.043,r,black],[1.077,.339,rubber],
      [1.082,.319,'#22232c'],[1.082,.312,rubber],[1.082,.279,graphite],
      [1.09,.272,metal],[1.09,.263,chrome],[1.049,.256,graphite],
      [.993,.248,black],[.993,.226,metal],[.993,.133,graphite],[.993,.091,black],
    ];
    const n=36;
    for(let i=0;i<n;i++){
      const a=i*TAU/n,b=(i+1)*TAU/n;
      for(let j=1;j<rings.length;j++){
        const [x,r0,c]=rings[j-1],[y,r1]=rings[j];
        g.quad(p(x,r0,a),p(x,r0,b),p(y,r1,b),p(y,r1,a),c);
      }
      g.tri(p(.803,.338,a),p(.803,.338,b),p(.803,0,0),black);
      g.tri(p(.993,.091,a),p(.993,.091,b),p(.993,0,0),black);
      if(i%2===0){
        g.quad(p(.994,.185,a),p(.994,.188,a+.075),p(.994,.203,a+.087),p(.994,.2,a+.015),black);
        g.quad(p(.839,.3635,a),p(1.033,.3635,a+.123),p(1.033,.3635,a+.161),p(.839,.3635,a+.039),'#22232a');
      }
    }
    // Split five-spoke alloy with a curved concave face and polished edges.
    for(let i=0;i<5;i++){
      const a=TAU*i/5;
      const spoke=(angle,r,x,w)=>[p(x,r,angle-w),p(x,r,angle+w)];
      const hub=spoke(a,.041,1.073,.431),fork=spoke(a+.094,.132,1.055,.2);
      g.quad(hub[0],hub[1],fork[1],fork[0],metal);
      for(const q of [-1,1]){
        const branch=spoke(a+.094+q*.1,.132,1.055,.104);
        const rim=spoke(a+.138+q*.286,.267,1.089,.049);
        g.quad(branch[0],branch[1],rim[1],rim[0],metal);
        for(let j=0;j<2;j++){
          const b=branch[j],c=rim[j],back=pt=>[pt[0]-s*.028,pt[1],pt[2]];
          g.quad(b,c,back(c),back(b),graphite);
        }
        g.rod(branch[0],rim[0],.004,.0025,chrome,4);
      }
      const lug=a+.544;
      g.rod(p(1.069,.047,lug),p(1.088,.047,lug),.011,.009,graphite,6);
    }
    g.rod(p(1.005,0,0),p(1.081,0,0),.073,.057,graphite,12);
    g.rod(p(1.081,0,0),p(1.087,0,0),.038,.034,brass,12);
  });
}

// Low, reclined bucket seats. A raised bolster runs around the cushion and
// carries through to the head restraint. Seat centres match pilot and rider.
function velaInterior(g){
  const carbon='#181c24',black='#0c0e15',leather='#8f472f',panel='#aa5936';
  const thread='#db9e61',alloy=',#9ca7b3',graphite=',#414954';
  const box=(...args)=>g.box(...args);
  const rod=(a,b,r,col,n=6)=>g.rod(a,b,r,r,col,n);
  const patch=(...p)=>velaPatch(g,...p);
  box(0,.493,-.83,1.608,.607,.055,carbon);
  box(0,.538,.692,1.651,.699,.158,carbon);
  box(0,.912,1.014,1.542,.089,.827,black);
  box(0,.703,-.653,1.657,.234,.315,carbon);
  box(0,.686,-.481,1.656,.014,.039,alloy);
  box(0,.66,-.459,.303,.163,.039,black);
  for(let j=0;j<6;j++)box(-.102+j*.04,.63,-.437,.024,.009,.005,j===3?'!#ed5342':'#5ca7b1');
  box(-.401,.796,-.495,.464,.121,.052,black);
  for(const x of [-.535,-.267]){
    rod([x,.79,-.469],[x,.79,-.463],.052,graphite,12);
    rod([x,.79,-.463],[x,.79,-.461],.045,black,12);
    rod([x,.79,-.459],[x+.031,.806,-.459],.002,'!#ec8549');
  }
  box(0,.347,-.071,.233,.309,1.361,carbon);
  box(0,.51,.189,.216,.06,.586,leather);
  box(0,.516,-.281,.179,.029,.301,graphite);
  rod([0,.524,-.237],[0,.611,-.207],.015,alloy);
  g.ball(0,.606,-.207,.04,.03,.051,black,8,4);
  for(const s of [-1,1]){
    const x=s*.401;
    const loops=[
      [-.211,.357,.194,.042],[-.163,.383,.243,.063],[.054,.323,.258,.086],
      [.25,.334,.238,.062],[.335,.376,.221,.088],[.375,.589,.241,.1],
      [.428,.818,.253,.091],[.445,.925,.212,.07],[.464,.962,.141,.04],
      [.463,1.107,.129,.034],[.477,1.151,.104,.015],
    ];
    const shape=(i,u,back=false)=>{
      const [z,y,width,depth]=loops[i];
      const lift=depth*abs(u)**3;
      return [x+u*width,y+(i<4?(back?-.091:lift):0),z+(i<4?0:back?.097:-lift)];
    };
    for(let i=1;i<loops.length;i++){
      for(let j=-5;j<5;j++){
        const a=j/5,b=(j+1)/5;
        const c=j< -3||j>=3?leather:j===-3||j===2?carbon:panel;
        g.quad(shape(i-1,a),shape(i-1,b),shape(i,b),shape(i,a),c);
        if(j===-3||j===2){
          const u=j===-3?a:b;
          rod(shape(i-1,u),shape(i,u),.002,thread,4);
        }
      }
      for(const edge of [-1,1])g.quad(shape(i-1,edge),shape(i,edge),shape(i,edge,true),shape(i-1,edge,true),carbon);
      g.quad(shape(i-1,-1,true),shape(i-1,1,true),shape(i,1,true),shape(i,-1,true),black);
    }
    for(const i of [0,loops.length-1]){
      for(let j=-5;j<5;j++){
        const a=j/5,b=(j+1)/5;
        g.quad(shape(i,a),shape(i,b),shape(i,b,true),shape(i,a,true),leather);
      }
    }
    for(let i=0;i<6;i++){
      const y=.503+i*.056,z=.356+i*.013;
      for(const k of [-1,1])rod([x,y,z],[x+k*.093,y+.032,z-.007],.0024,leather,4);
    }
    for(const k of [-1,1]){
      box(x+k*.091,.89,.395,.085,.055,.018,graphite);
      box(x+k*.091,.89,.383,.067,.037,.009,black);
    }
    rod([x,.208,-.16],[x,.302,-.16],.127,black,8);
    box(s*.677,.388,.253,.04,.112,.043,'#8e1716');
  }
  // Brushed pedals with raised rubber pads.
  for(const x of [-.449,-.312]){
    const w=x<-.4?.092:.058;
    const pad=(u,v)=>[x+w*(u-.5),.211+.104*v,-.654-.049*v];
    patch(1,1,pad,alloy);
    for(let i=1;i<5;i++)rod(pad(.12,i/5),pad(.88,i/5),.005,black,4);
    rod(pad(.5,.94),[x,.559,-.764],.011,graphite);
  }
  const hub=[-.401,.824,-.22];
  rod([hub[0],.745,-.485],hub,.048,black,10);
  g.animate(5,hub,()=>{
    const rim=(a,b)=>{
      const r=.174+.016*cos(b);
      return [hub[0]+r*sin(a),hub[1]+r*cos(a),hub[2]-.037*cos(a)+.016*sin(b)];
    };
    patch(36,7,(u,v)=>rim(u*TAU,v*TAU),carbon);
    rod([hub[0],hub[1],hub[2]-.021],[hub[0],hub[1],hub[2]+.024],.061,black,14);
    for(const a of [-PI/2,PI/2,PI])rod(hub,rim(a,0),.022,graphite,6);
    for(const s of [-1,1])rod([-.401,.811,-.193],[-.401+s*.023,.837,-.193],.004,alloy);
  });
  box(0,1.217,-.184,.249,.068,.031,carbon);
  rod([0,1.213,-.184],[0,1.319,-.139],.009,graphite);
}
