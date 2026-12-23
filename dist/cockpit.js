'use strict';
// Driver-space measurements. The simulated eye is at zero and looks down -Z.
// A single display texture feeds the two recessed screens, leaving the mirror
// free to use its own render of the traffic behind the car.
function cabinHeight(kind){
  return kind==='sport'?1.135:utilityBody(kind)?1.535:kind==='classic'?1.173:1.307;
}
function bonnet(g,kind,paint,eye,side=.34){
  const suv=utilityBody(kind),gt=kind==='sport',classic=kind==='classic';
  const y=(gt?.811:suv?1.112:classic?.856:.943)-eye;
  const co=kind==='taxi'?'#ffb821':kind==='police'?'#192439':paint;
  const colour='%'+co,black='#191c24';
  const width=gt?1.04:.94;
  const tip=(u,k)=>{
    const lift=.074*expLine(abs(u)-.741,.159)+.019*(1-u*u);
    return [side+width*u*(1.-.133*k*k),y+lift-.062*k-(gt?.166:classic?.024:.076)*k*k,
      -.976-k*(1.527-.213*u*u)];
  };
  for(let j=-14;j<14;j++)for(let i=0;i<6;i++){
    g.quad(tip(j/14,i/6),tip((j+1)/14,i/6),tip((j+1)/14,(i+1)/6),tip(j/14,(i+1)/6),colour);
  }
  // Carry the near edge down into the cowl. This also closes the silhouette
  // when the driver looks down from the separate bonnet camera.
  if(side===0)for(let i=-14;i<14;i++){
    const a=tip(i/14,0),b=tip((i+1)/14,0);
    const low=pt=>[pt[0],pt[1]-.081,-.213];
    g.quad(a,b,low(b),low(a),colour);
  }
  for(let s of [-1,1]){
    const edge=k=>tip(s,k);
    for(let i=0;i<6;i++){
      const a=edge(i/6),b=edge((i+1)/6);
      g.quad(a,b,[b[0],b[1]-.25,b[2]],[a[0],a[1]-.25,a[2]],colour);
    }
    for(let j=0;j<7;j++){
      const a=tip(.631*s,j/7),b=tip(.631*s,(j+1)/7);
      g.rod(a,b,.003,.003,black,4);
    }
    if(classic){
      const line=(u,v)=>{let p=tip(s*u,v);p[1]+=.01;return p};
      for(let j=0;j<9;j++){
        const t=.043+j*.025;
        g.rod(line(.262,t),line(.558,t),.008,.008,black,4);
      }
      for(let j=0;j<6;j++)g.rod(line(.847,j/6),line(.847,(j+1)/6),.007,.008,',#e8d7aa',5);
    }
    if(gt){
      const point=(u,v)=>{let a=tip(s*u,v);a[1]+=.008;return a};
      g.quad(point(.235,.365),point(.434,.365),point(.42,.527),point(.274,.527),black);
      for(let j=0;j<5;j++){
        const v=.384+j*.031;
        g.rod(point(.265,v),point(.425,v),.004,.006,',#4c5158',5);
      }
    }
  }
  function expLine(x,w){return Math.exp(-x*x/(w*w))}
}
function driverCabin(g,kind,paint){
  const gt=kind==='sport',suv=utilityBody(kind),classic=kind==='classic';
  const trim=classic?',#e5bc76':gt?',#c38956':suv?'#876756':',#949ba4';
  const dash=classic?'#572f1d':'#1b2028',hide=classic?'#b76f3b':'#2a2e35',seam=classic?'#f4d397':'#646767',carbon='#10141a',rubber='#11141a';
  const silver=',#939ca8',black='#090d12',cloth='#222b31',lit='!#a7e6e0';
  const box=(...args)=>g.box(...args),rod=(a,b,r,t,col,n=7)=>g.rod(a,b,r,t,col,n);
  const plate=(x,y,z,w,h,d,col)=>box(x,y,z,w,h,d,col);
  const strip=(a,b,r,col)=>rod(a,b,r,r,col,6);
  bonnet(g,kind,paint,cabinHeight(kind));
  // Curved instrument brow. Ease the top surface away under the windscreen.
  const rise=x=>.064*Math.exp(-pow(abs(x/.258),4));
  const top=(x,k)=>[x,-.281+.055*sin(PI*k*.85)+rise(x)*(.72+.28*k)+.026*x*x,
    -1.246+.702*k+.225*(x-.339)**2];
  for(let j=0;j<44;j++){
    let x=-.594+j*.042,X=x+.042;
    for(let i=0;i<8;i++)g.quad(top(x,i/8),top(X,i/8),top(X,(i+1)/8),top(x,(i+1)/8),i>5?hide:dash);
    const a=top(x,1),b=top(X,1);
    g.quad(a,b,[X,-.67,b[2]],[x,-.67,a[2]],rubber);
    const line=(x,h)=>{let a=top(x,1);a[1]+=h;a[2]+=.003;return a};
    g.quad(line(x,-.136),line(X,-.136),line(X,-.147),line(x,-.147),trim);
    strip(line(x,-.008),line(X,-.008),.00115,seam);
    const mid=line(x+.024,-.017);
    if(abs(x)>.251)strip(line(x,-.017),mid,.00092,gt?trim:'#878e92');
  }
  // Windshield frame and A-pillars. Their inner lips catch a thin edge of sun.
  for(let s of [-1,1]){
    let x=s<0?-.566:1.235;
    const lo=[x,-.272,-1.018],hi=[.342+s*.731,.308,-.445];
    rod(lo,hi,.045,.051,dash,10);
    const edge=([x,y,z])=>[x-.033*s,y,z+.03];
    rod(edge(lo),edge(hi),.009,.01,hide);
    box(x,-.414,-.213,.084,.47,1.492,hide);
    box(x-s*.007,-.211,-.213,.082,.043,1.492,black);
    box(x-s*.037,-.263,-.213,.024,.017,1.39,silver);
    // Separate, painted backs to the door mirrors.
    g.ball(x+s*.146,-.146,-.716,.142,.081,.086,'%'+paint,16,8);
    g.ball(x+s*.146,-.15,-.684,.134,.076,.078,carbon,16,8);
    // Crop the outgoing traffic view to each side glass.
    const tint=colorInfo('(#27343f');
    const vertex=(u,v)=>{
      const px=x+s*.066+(u-.5)*.202;
      g.vertex([px,-.131+(.5-v)*.104,-.604-.003*cos(u*PI)],tint,(s<0?.025:.635)+u*.34,.168+v*.65);
    };
    for(let j=0;j<20;j++){
      const circle=k=>vertex(.5+.5*cos(k*TAU/20),.5+.5*sin(k*TAU/20));
      vertex(.5,.5);circle(j);circle(j+1);
    }
    rod([x,-.204,-.71],[x+s*.105,-.16,-.71],.02,.025,black);
  }
  // Two synchronized arms run on the same inclined windscreen plane as
  // the post-process beads. Distances are measured from each pivot.
  for(const x of [-.507,.299]){
    const pivot=[x,-.223,-1.03];
    g.animate(7,pivot,()=>{
      const a=(r,h=0)=>[x+r,pivot[1]+h,pivot[2]];
      rod(a(0),a(.21,.016),.011,.006,rubber);
      rod(a(.21,.016),a(.445),.006,.005,carbon);
      rod(a(.162),a(.723),.005,.004,black);
      rod(a(.161,.006),a(.721,.006),.0035,.0025,hide);
      g.ball(...a(.445),.026,.008,.008,dash,8,4);
    });
  }
  // Roof lining, sun visors, rear view mirror and its short mounting arm.
  if(classic){
    rod([-.42,.302,-.452],[1.103,.302,-.452],.029,.028,silver,10);
    box(.344,.288,-.457,1.482,.013,.011,black);
    box(.337,.281,-.434,.021,.084,.019,silver);
    for(let s of [-1,1])box(.351+s*.414,.277,-.436,.341,.054,.029,hide);
  }else{
    box(.351,.371,-.096,1.683,.119,.792,cloth);
    for(let s of [-1,1])box(.351+s*.414,.303,-.377,.536,.032,.196,dash);
  }
  const mx=.351,my=.207,mz=-.558;
  rod([mx,.34,-.423],[mx,.234,-.615],.019,.016,rubber);
  box(mx,my,mz-.014,.309,.101,.033,black,-.058);
  box(mx,my-.049,mz+.001,.04,.012,.025,carbon);
  box(mx+.089,my-.044,mz+.014,.004,.002,.003,lit);
  function screen(x,y,z,w,h,angle,mode,start=0,stop=1,top=0,bottom=1){
    const point=(u,v)=>[x+(u-.5)*w*cos(angle),y+(.5-v)*h,z-(u-.5)*w*sin(angle)];
    const pigment=colorInfo(mode+'#233446');
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]])
      g.vertex(point(u,v),pigment,mix(start,stop,u),mix(top,bottom,v));
  }
  screen(mx,my,mz+.005,.292,.082,-.058,'(');
  // Twin circular vents, cross vanes, alloy bezels and a central display.
  for(let x of [-.314,.786,.947]){
    const y=-.317+.035*x,d=top(x,1)[2]+.019;
    rod([x,y,d-.026],[x,y,d],.057,.057,silver,24);
    rod([x,y,d],[x,y,d+.003],.051,.051,black,24);
    for(let i=-3;i<=3;i++)box(x,y+i*.011,d+.004,.092-i*i*.003,.003,.007,seam);
    box(x,y,d+.009,.013,.018,.008,dash);
  }
  plate(0,-.288,-.506,.472,.19,.047,carbon);
  screen(0,-.288,-.481,.449,.168,0,')',.001,.498,gt?22/224:0);
  if(gt){
    // A cutout in the leather hood carries the shift lights. A small strip
    // in the same display texture drives them without an extra draw call.
    for(let j=0;j<8;j++){
      const hood=(i,v)=>{
        const u=i/4-1;
        return [u*(.124+.049*v),-.143-.059*v-.005*u*u,-.537+.009*u*u+.049*v];
      };
      g.quad(hood(j,0),hood(j+1,0),hood(j+1,1),hood(j,1),carbon);
      strip(hood(j,0),hood(j+1,0),.0017,trim);
    }
    plate(0,-.162,-.534,.233,.027,.029,black);
    screen(0,-.16,-.518,.212,.012,0,')',.002,.498,.006,18/224);
    // Stitched leather fascia, brushed bezel and mode switch.
    for(let s of [-1,1]){
      strip([s*.229,-.369,-.479],[s*.229,-.205,-.479],.0022,silver);
      strip([s*.228,-.369,-.479],[s*.192,-.378,-.478],.0022,silver);
    }
    box(.232,-.367,-.457,.042,.072,.022,carbon);
    rod([.232,-.367,-.446],[.232,-.367,-.441],.019,.019,silver,18);
    rod([.232,-.367,-.441],[.232,-.367,-.438],.016,.015,'#9e2a1d',18);
    box(.232,-.364,-.436,.012,.002,.001,'!#ffd699');
    box(.232,-.369,-.436,.008,.002,.001,'!#ffd699');
    for(let i=0;i<14;i++){
      const y=-.365-Math.sin(i*.2)*.004;
      box(-.374+i*.008,y,-.454,.005,.0019,.003,trim);
    }
  }
  plate(.464,-.307,-.519,.346,.201,.035,black);
  screen(.464,-.307,-.499,.329,.177,0,')',.501,.999);
  for(let j=0;j<11;j++)box(.33+j*.026,-.415,-.494,.021,.014,.013,rubber);
  for(let x of [.335,.584]){
    rod([x,-.45,-.508],[x,-.45,-.466],.025,.026,carbon,18);
    rod([x,-.45,-.468],[x,-.45,-.462],.024,.022,silver,18);
  }
  // The steering rim, horn, spokes and the driver's hands turn as a single rig.
  const hub=[0,gt?-.313:-.327,gt?-.396:-.386],R=.154;
  const wheel=(a,r=R,z=0)=>[r*sin(a),hub[1]+max(-R*.89,r*cos(a)),hub[2]-.219*r*cos(a)+z];
  rod([0,-.414,-.499],hub,.049,.053,black,14);
  for(let s of [-1,1]){
    box(s*.121,-.317,-.442,.014,.062,.013,silver,.14*s);
    box(s*.173,-.316,-.471,.134,.017,.028,rubber);
    box(s*.232,-.316,-.47,.041,.024,.035,dash);
    if(gt){
      box(s*.112,-.293,-.449,.026,.096,.012,silver,.14*s);
      box(s*.112,-.293,-.442,.02,.091,.007,carbon,.14*s);
      box(s*.112,-.26,-.436,.011,.002,.002,lit);
      if(s>0)box(s*.112,-.26,-.436,.002,.011,.002,lit);
    }
  }
  g.animate(5,hub,()=>{
    const rim=(a,b)=>{
      const pt=wheel(a,R+.014*cos(b),.016*sin(b));
      if(cos(a)<-.89)pt[1]+=.014*cos(b)*cos(a);
      return pt;
    };
    for(let i=0;i<64;i++){
      const a=TAU*i/64,A=TAU*(i+1)/64;
      for(let j=0;j<10;j++){
        let b=TAU*j/10,B=TAU*(j+1)/10;
        const hand=abs(sin(a))>.71;
        const col=classic?(j===0||j===7?'#d89158':'#89411c'):i===0||i===63?trim:hand?(j===0||j===1?cloth:rubber):j===3?'#353b41':dash;
        g.quad(rim(a,b),rim(A,b),rim(A,B),rim(a,B),col);
      }
      if(i%2===0)strip(rim(a,2.57),rim(a+.049,2.57),.00085,trim);
    }
    for(let s of [-1,1]){
      const inner=[.036*s,hub[1]+.014,hub[2]-.021],outer=[.154*s,hub[1]+.009,hub[2]-.007];
      rod(inner,outer,.032,.014,classic?silver:carbon);
      strip([s*.044,hub[1]-.022,hub[2]+.002],[s*.142,hub[1]-.005,hub[2]+.002],.0048,silver);
      if(!classic)for(let j=0;j<3;j++){
        const x=(.073+j*.018)*s;
        box(x,hub[1]+.01,hub[2]+.007,.013,.014,.006,hide);
        if(gt){
          box(x,hub[1]+.01,hub[2]+.011,.006,.0016,.001,lit);
          if(j===0)box(x,hub[1]+.01,hub[2]+.011,.0016,.006,.001,lit);
        }
      }
      rod([s*.018,hub[1]-.03,hub[2]],[s*.029,hub[1]-.137,hub[2]+.03],.012,.007,silver);
    }
    g.ball(0,hub[1],hub[2],.066,.058,.021,hide,20,10);
    g.ball(0,hub[1],hub[2]+.011,.061,.053,.015,carbon,20,10);
    for(let s of [-1,1]){
      const base=[0,hub[1]-.013,hub[2]+.027],peak=[s*.017,hub[1]+.008,hub[2]+.027];
      strip(base,peak,.0032,trim);
      strip(peak,[s*.027,hub[1]+.008,hub[2]+.026],.0025,silver);
    }
  });
  for(let s of [-1,1])g.animate(6,hub,()=>{
    const skin=gt?'#c77e54':'#b76c49',palm=gt?'#d38c60':'#c47c58',side=s*PI*.462;
    const wrist=[.191*s,hub[1]-.016,-.307],elbow=[.299*s,-.539,-.15];
    rod(elbow,wrist,.054,.033,skin,12);
    rod(wrist,wheel(side,R+.013,.016),.031,.039,skin,10);
    g.ball(...wheel(side,R+.014,.018),.031,.049,.03,skin,10,7);
    for(let j=0;j<4;j++){
      const a=side+(j-1.44)*.116*s;
      const base=wheel(a,R+.019,.017),bend=wheel(a,R+.018,-.015),tip=wheel(a,R-.008,-.027);
      const width=.0099-.0005*abs(j-1);
      rod(base,bend,width,width,palm,8);rod(bend,tip,width,.008,skin,8);
      g.ball(...base,width,.011,.011,palm,8,5);
    }
    const thumb=wheel(side-.167*s,R-.022,.018);
    rod(wheel(side,R+.006,.033),thumb,.017,.012,palm,10);
    g.ball(...thumb,.012,.013,.013,palm,9,6);
    const arm=t=>wrist.map((v,i)=>mix(v,elbow[i],t));
    if(s===-1){
      rod(arm(.083),arm(.184),.039,.04,'#1b202b',12);
      rod(arm(.102),arm(.136),.04,.041,silver,12);
      if(gt){
        const [x,y,z]=arm(.133);
        rod([x,y+.024,z+.019],[x,y+.035,z+.034],.025,.026,silver,16);
        rod([x,y+.035,z+.034],[x,y+.036,z+.036],.022,.022,black,16);
        strip([x,y+.036,z+.037],[x+.012,y+.041,z+.033],.0015,lit);
        strip([x,y+.036,z+.037],[x-.006,y+.044,z+.031],.0013,trim);
      }
    }
  });
}

function instrumentDisplay(){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=224;
  const c=canvas.getContext('2d');
  let lastTime=-1,key='';
  function draw(data,settings,t){
    const {kind,speed,rpm,gear,station,hour,route}=data;
    const units=settings.metric?'KM/H':'MPH',value=round(abs(speed)*(settings.metric?3.6:2.23694));
    const identifier=[kind,value,gear,station,floor(hour*60),route?.turn,units,data.blink].join('-');
    if(lastTime>=0&&abs(t-lastTime)<.052&&identifier===key)return false;
    key=identifier;lastTime=t;
    const vintage=kind==='classic',gt=kind==='sport',white=vintage?'#fff0cc':'#eff4f6',ice=vintage?'#f7c47a':gt?'#76efd1':'#93e9e6',amber='#ffbf66',red='#ff6859';
    const write=(str,x,y,size,color=white,align='center')=>{
      c.font='bold '+size+'px Arial';c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(str,x,y);
    };
    const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
    const arc=(x,y,r,a,b,width,color)=>{
      c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=color;c.lineWidth=width;c.stroke();
    };
    c.fillStyle=vintage?'#1b1512':'#0b1420';c.fillRect(0,0,1024,224);
    function instrument(x,v,amount,step,label){
      const angle=n=>PI*(.737+n*1.526);
      if(vintage){
        arc(x,111,99,0,TAU,6,'#c9b596');arc(x,111,94,0,TAU,2,'#966633');
        arc(x,111,88,0,TAU,3,'#69432c');
      }
      arc(x,111,88,angle(0),angle(1),5,vintage?'#332f2b':'#354352');
      arc(x,111,88,angle(0),angle(v),5,v>.85?red:ice);
      for(let j=0;j<=amount*4;j++){
        const pos=j/(amount*4),a=angle(pos);
        const col=pos>.85?red:'#d8e6eb';
        arc(x,111,79,a-.008,a+.008,j%4?6:12,col);
        if(j%4===0)write(String(j/4*step),x+cos(a)*61,111+sin(a)*61,14,col);
      }
      const a=angle(v);
      c.beginPath();c.moveTo(x-5*sin(a),111+5*cos(a));c.lineTo(x+cos(a)*72,111+sin(a)*72);
      c.lineTo(x+5*sin(a),111-5*cos(a));c.fillStyle=amber;c.fill();
      arc(x,111,6,0,TAU,7,white);write(label,x,175,13,ice);
    }
    const transmission=gear<0?'R':gear===0?'N':gear;
    if(kind==='bike'){
      rect(0,0,512,224,'#071624');
      for(let j=0;j<22;j++)
        rect(9+j*22.63,8,18,24,j<rpm/340?(j>18?red:j>15?amber:ice):'#263441');
      write(value,194,122,157,white);
      write(units,196,201,29,ice);
      rect(369,55,115,138,gear?amber:ice);
      write(transmission,427,129,101,'#0f2631');
    }else if(gt){
      // The first 20 rows are reserved for the separate shift-light array.
      const ratio=clamp(rpm/7200);
      const glow=ratio>.915?red:ratio>.76?amber:ice;
      rect(0,0,512,224,'#090e14');
      for(let j=0;j<15;j++){
        const on=ratio>.44+.035*j;
        const col=j<8?ice:j<12?amber:red;
        rect(6+j*34,2,25,16,on?col:'#212b34');
        if(on)rect(9+j*34,4,19,4,white);
      }
      for(let j=0;j<35;j++){
        const u=j/35,col=u>.91?red:u>.75?amber:ice;
        rect(152+j*6,52,4,j%5===0?19:13,u<ratio?col:'#273441');
      }
      write(value,222,112,80,white);
      write(units,222,158,17,ice);
      rect(308,81,56,59,glow);
      rect(311,84,50,53,'#0b151b');
      write(transmission,336,114,42,glow);
      write('GEAR',336,158,15,'#abb7bd');
      for(const x of [79,432])rect(x,47,2,148,'#37434a');
      write(round(rpm/10)*10,46,87,22,glow);
      write('RPM',46,111,14,'#98a8b2');
      write('VELA',470,83,19,white);
      write('G T',470,107,17,amber);
    }else{
      instrument(103,clamp(rpm/8000),8,1,'RPM × 1000');
      instrument(409,clamp(value/(settings.metric?240:160)),8,settings.metric?30:20,units);
      write(value,256,97,55);write(units,256,137,14,ice);
      write(transmission,256,176,29,amber);
      write(carTitles[kind].toUpperCase(),256,32,15,'#9daeBE');
    }
    if(data.blink)for(let side of [-1,1]){
      if(data.blink!==2&&data.blink!==side)continue;
      write(side>0?'➜':'⬅',256+side*(gt?117:26),gt?86:54,gt?28:19,data.blink===2?amber:'#66ffba');
    }
    const minutes=floor(hour*60);
    const clock=String(floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
    c.save();c.translate(512,0);
    rect(0,0,512,224,vintage?'#1c1513':'#101a26');
    write(route?'NAVIGATION':'CORAL BAY',28,25,17,ice,'left');write(clock,485,25,19,white,'right');
    rect(26,45,461,2,'#3c4856');
    if(route&&settings.radar?.width){
      c.drawImage(settings.radar,23,60,238,145);
      write(route.turn.toUpperCase(),281,86,14,amber,'left');
      write(distanceLabel(route.distance,settings.metric),281,125,31,white,'left');
      write(route.street,281,167,16,ice,'left');
    }else{
      const bands=16;
      for(let j=0;j<bands;j++){
        const level=station?.46+.4*sin(j*17.3+t*6.7):.067+.17*(j%3===1?1:0);
        rect(30+j*9,135-level*51,6,level*102,j<7?ice:amber);
      }
      write(station?'NOW PLAYING':'SUNSET CIRCUIT',208,94,17,amber,'left');
      write(station?stationNames[station]:'Radio off',208,132,27,white,'left');
      write(timeNames[periodOf(hour)],208,170,18,ice,'left');
    }
    c.restore();return true;
  }
  return {draw,canvas};
}
