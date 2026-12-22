// Local Y-up waterfront scenery. Each prop has its own deterministic paint scheme.
function coastRandom(seed) {
  let state = Math.floor(seed * 988901) >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function palm(g, seed, height = 10) {
  const standalone=!g.n&&!g.x&&!g.y&&!g.z&&g.c===1;
  g.tree = true;
  const r = coastRandom(seed), tau = Math.PI * 2;
  const a = tau*r(), lean = .45 + r()*1.52;
  const dx = Math.cos(a)*lean, dz = Math.sin(a)*lean;
  const scale = .53 + height*.047, y = height - scale*1.81;
  const radius = (.165 + r()*.05)*Math.sqrt(scale);
  // Joined rings, with a flared root and a contracted neck below the crown.
  const rings = [[0,1.65],[.055,1.22],[.22,1.07],[.46,.92],[.7,.83],[.89,.78],[.96,.9],[1,1.36]];
  const bark = ['#85604b','#966f57','#ad8870','#b28c6e','#ba9a79','#916d53','#715c37'];
  let old;
  rings.forEach(([t,k],j) => {
    const f = t*t*(2.2 - 1.2*t);
    const ring = [];
    for (let i=0; i<6; i++) {
      const q=a+i*tau/6;
      ring.push([dx*f+Math.cos(q)*radius*k, t*y, dz*f+Math.sin(q)*radius*k]);
    }
    if (old) for(let i=0; i<6; i++) {
      const n=(i+1)%6;
      g.quad(old[i],old[n],ring[n],ring[i],'|'+bark[j-1]);
    }
    if (j===2 || j===3) {
      const ridge=ring.map(([x,h,z])=>[dx*f+(x-dx*f)*1.08,h+.046,dz*f+(z-dz*f)*1.08]);
      for(let i=0;i<6;i++) g.quad(ring[i],ring[(i+1)%6],ridge[(i+1)%6],ridge[i],'#866145');
    }
    old=ring;
  });
  for (let i=0; i<6; i++) {
    const q=a+tau*i/6;
    g.tri(old[i],old[(i+1)%6],[dx+Math.cos(q)*.46, y-.42-r()*.53,dz+Math.sin(q)*.46],i%2?'#886439':'#70572e');
  }
  const proxy=standalone?new Geometry(2400):null;
  if(proxy){proxy.raw.set(g.data);proxy.n=g.n;g.proxy=proxy}
  for(let k=0;k<7;k++){
    const t=k*2.4;
    g.ball(dx+.25*cos(t),y-.235-.34*r(),dz+.25*sin(t),.127,.181,.121,k%2?'#a2743e':'#6f6a29',6,4);
  }
  // Three tiers of swept fronds. Each leaflet has an individual tip,
  // separated from its neighbor all the way to the central ridge.
  const leafColors=[
    ['#154c3d','#185940','#156846','#20794a','#328149'],
    ['#16593e','#167348','#228446','#33994a','#58a93d'],
    ['#197248','#288844','#469f42','#66b74a','#8ec64b']
  ];
  for(let j=0; j<16; j++) {
    const tier=j<6 ? 0 : j<12 ? 1 : 2;
    const th=a + (j-[0,6,12][tier])*tau/[6,6,4][tier] + tier*1.96 + r()*.45;
    const ux=Math.cos(th), uz=Math.sin(th), bend=(r()-.5)*1.36;
    const len=([2.62,3.47,2.31][tier]+r()*.95)*scale;
    const width=(.38+r()*.24)*scale, arc=([.92,1.36,1.14][tier]+r()*.31)*scale;
    const fall=([-2.38,-.93,1.04][tier]+r()*.59)*scale;
    const roll=r()*.58-.29, tint=r()-.55;
    function leaf(t,side=0) {
      const f=len*t, lateral=t*t*bend + side*width;
      return [dx + ux*f - uz*lateral, y-.08+4*arc*t*(1-t)+fall*t-width*(Math.abs(side)*.55 + roll*side), dz+uz*f+ux*lateral];
    }
    // Long arcing midribs and individually tapering pinnae. Broken tips and
    // overlap give the crown a soft, irregular silhouette in backlight.
    if(proxy){
      // Use the same crown, arcs, bends and tip positions in the distance
      // and in reflections. Individual leaflets would be smaller than a pixel.
      for(let k=0;k<6;k++)for(let side of [-1,1]){
        const p=k/6,t=(k+1)/6;
        const w=u=>side*.654*pow(max(0,sin(PI*u)),.585);
        const pt=u=>leaf(min(1,u+.061*(1-u)),w(u));
        proxy.quad(leaf(p),leaf(t),pt(t),pt(p),'?'+leafColors[tier][k<3?1:2]);
      }
    }
    const steps=26+Math.floor(r()*9);
    for(let i=0; i<steps; i++){
      const t=i/steps,n=(i+1)/steps;
      const left=leaf(t),right=leaf(n);
      const width0=Math.pow(Math.sin(Math.PI*(t+.5/steps)),.57);
      if(i%2===0)g.quad(leaf(t,-.032),leaf(t,.032),leaf(n+1/steps,.018),leaf(n+1/steps,-.018),'?#596832');
      for(const side of [-1,1]){
        const w=side*width0*(.738+.524*r());
        const drag=(.059+r()*.136)*(1-t);
        const index=Math.max(0,Math.min(4,Math.floor(.98+2.23*t+.45*side+tint+r()*.85)));
        const tip=leaf(n+drag,w);
        tip[1]-=(.09+r()*.347)*width0;
        const mid=leaf(n-(n-t)*.127+drag*.69,w*.532);
        const near=leaf(t+drag*.72,w*.535);
        const color='?'+leafColors[tier][index];
        g.quad(left,i%3===2?leaf(t+(n-t)*.74):right,mid,near,color);
        g.tri(near,mid,tip,color);
      }
    }
  }
}

function umbrella(g,seed) {
  g.parasol=true;
  const r=coastRandom(seed), hue=['#f34b50','#00a8b0','#ff9b29','#4084e5','#fa5e85'][Math.floor(r()*5)];
  const ivory='#fff4d5', z=-.45;
  g.rod([0,0,z],[0,2.59,z],.055,.038,'#e8c28a',6);
  const point=(i,y,radius)=>[Math.sin(i*Math.PI/8)*radius,y,z+Math.cos(i*Math.PI/8)*radius];
  for(let i=0;i<16;i++) {
    const col=i%2?hue:ivory;
    g.tri([0,2.55,z],point(i,2.34,1.02),point(i+1,2.34,1.02),col);
    g.quad(point(i,2.34,1.02),point(i,1.95,1.8),point(i+1,1.95,1.8),point(i+1,2.34,1.02),col);
    g.quad(point(i,1.95,1.8),point(i,1.79,1.79),point(i+1,1.79,1.79),point(i+1,1.95,1.8),col);
    g.tri(point(i,1.79,1.79),point(i+.5,1.7,1.756),point(i+1,1.79,1.79),col);
  }
  for(const x of [-1.03,1.03]) {
    for(const u of [-.35,.35]) {
      const b=x+u;
      g.quad([b,0,-.45],[b,0,-.34],[b,.32,.2],[b,.32,.03],'#d0a56d');
      g.quad([b,0,1.31],[b,0,1.22],[b,.32,.59],[b,.32,.78],'#d0a56d');
      g.quad([b,.24,-.08],[b,.32,-.08],[b,.32,1.46],[b,.24,1.46],'#bf8952');
    }
    for(let j=0; j<5; j++) {
      const l=x-.39+j*.156,h=l+.156,col=j%2?hue:ivory;
      g.quad([l,.32,-.08],[h,.32,-.08],[h,.32,1.46],[l,.32,1.46],col);
      g.quad([l,.32,-.08],[h,.32,-.08],[h,1.01,-.7],[l,1.01,-.7],col);
    }
  }
}

function lifeguard(g,seed) {
  const r=coastRandom(seed);
  const [paint,accent]=r()<.5 ? ['#03bfbe','#ef425a'] : ['#ff8452','#06989b'];
  const white='#fff1d2',wood='#b88761',dark='#795647',glass='+#225465';
  for(const side of [-1,1]) {
    for(const dir of [-1,1]) {
      g.box(1.63*side,1.08,1.38*dir,.23,2.16,.23,wood);
      g.rod([1.63*side,.31,1.38*dir],[-1.63*side,1.96,1.38*dir],.068,.068,dark,4);
      g.rod([1.63*side,.31,1.38*dir],[1.63*side,1.96,-1.38*dir],.068,.068,dark,4);
    }
    g.box(1.63*side,1.97,0,.26,.22,4.58,dark);
    g.box(0,1.97,1.38*side,4.9,.22,.26,dark);
  }
  g.box(0,2.17,0,4.96,.22,4.56,paint);
  g.box(0,2.29,0,4.96,.05,4.56,white);
  for(const s of [-1,1]) {
    for(const z of [-2.14,0,2.14]) g.box(2.32*s,2.75,z,.095,.93,.095,white);
    for(const h of [2.74,3.17]) {
      g.box(2.32*s,h,0,.082,.08,4.33,white);
      g.box(1.61*s,h,2.14,1.43,.08,.082,white);
      g.box(0,h,-2.14,4.66,.08,.082,white);
    }
    g.box(.92*s,2.75,2.14,.1,.93,.1,white);
    g.rod([.92*s,3.2,2.14],[.92*s,.92,5.38],.048,.048,white,6);
    g.rod([.84*s,2.16,2.14],[.84*s,.01,5.25],.086,.086,wood,4);
    g.box(.92*s,.49,5.28,.1,.98,.1,white);
  }
  for(let i=0;i<12;i++) g.box(0,2.23-i*.194,2.28+i*.263,1.73,.112,.29,i%2?'#e5bc85':'#eec891');
  g.box(0,2.83,-.38,3.28,1.08,2.64,paint);
  for(const h of [2.53,3.24,3.38]) g.box(0,h,-.38,3.32,.09,2.68,white);
  g.box(0,3.92,-.38,3.23,1,2.6,glass);
  for(const side of [-1,1]) {
    for(const dir of [-1,1]) g.box(side*1.62,3.91,-.38+dir*1.3,.13,1.11,.13,white);
    for(const z of [-1.69,.93]) g.box(.54*side,3.91,z,.076,1.11,.09,white);
    g.box(1.62*side,3.91,-.38,.09,1.11,.076,white);
    g.box(1.39*side,4.14,1.1,.072,.77,.072,accent);
  }
  g.box(0,4.47,-.38,3.74,.14,3.08,white);
  g.box(0,4.61,-.31,4.08,.18,3.48,accent);
  g.box(0,4.73,-.31,3.88,.06,3.28,white);
  g.box(0,4.82,1.17,3.2,.56,.18,accent);
  g.label('LIFEGUARD',0,4.82,1.266,3.1,.53,0,'#fff9e7',accent);
  g.rod([-1.64,4.68,-1.64],[-1.64,6.8,-1.64],.042,.032,white,6);
  g.quad([-1.64,6.72,-1.64],[-.84,6.65,-1.44],[-.84,6.06,-1.44],[-1.64,6.1,-1.64],'#2ad585');
  g.quad([-.84,6.65,-1.44],[-.26,6.78,-1.49],[-.26,6.15,-1.49],[-.84,6.06,-1.44],'#21be71');
  for(let j=0; j<16; j++) {
    const buoy=i=>[1.61+Math.sin(i*Math.PI/6)*.333,2.93+Math.cos(i*Math.PI/6)*.333,2.24];
    g.rod(buoy(j),buoy(j+1),.088,.088,j%3===0?white:'#f6422a',5);
  }
  g.box(-1.65,2.94,2.22,.72,.74,.07,white);
  g.box(-1.65,2.94,2.27,.18,.56,.033,'#e9404e');
  g.box(-1.65,2.94,2.27,.56,.18,.033,'#e9404e');
}

function yacht(g,seed) {
  const r=coastRandom(seed);
  g.yacht=true;
  const scheme=floor(r()*5);
  const trim=['%#1e4472','%#138881','%#263440','%#366885','%#883731'][scheme];
  const white='#fff8ec',pearl='%#e5e8e1',glass='+#214055';
  const upholstery=['#be7947','#c69b65','#ae6848','#a9835b','#623a31'][scheme];
  const brass=',#c88d51', silver=',#cddde4';
  // Bow narrows while the gunwale sweeps up over the waterline.
  const ribs=[[-7.25,1.82,1.07],[-5.1,2.18,1.14],[-.39,2.28,1.34],[3.45,1.83,1.69],[6.12,.96,1.93],[7.5,.03,2.07]];
  const row=(i,side)=> {
    const [z,w,h]=ribs[i];
    return [[w*.66*side,-.36,z*.91],[w*.88*side,.27,z*.947],[w*.91*side,.39,z*.957],
            [w*side,h-.115,z],[w*side,h,z],[w*.95*side,h+.38,z*.978]];
  };
  for(const s of [-1,1]) for(let i=0;i<ribs.length-1;i++) {
    const a=row(i,s), b=row(i+1,s), c=row(i,-s), d=row(i+1,-s);
    for(let j=0;j<4;j++) g.quad(a[j],b[j],b[j+1],a[j+1],[trim,'#ffc963',pearl,white][j]);
    if(s===1){
      g.quad(a[4],b[4],d[4],c[4],i<2?'w#b8825a':white);
      // Close the keel so a diver cannot see through the sole of the boat.
      const peak=(left,right)=>[0,-.58,(left[2]+right[2])*.5];
      const f=peak(a[0],c[0]),k=peak(b[0],d[0]);
      g.quad(a[0],b[0],k,f,trim);g.quad(d[0],c[0],f,k,trim);
      if(!i)g.tri(c[0],a[0],f,trim);
      if(i===ribs.length-2){g.tri(d[0],b[0],k,trim);for(let j=0;j<4;j++)g.quad(b[j],d[j],d[j+1],b[j+1],white)}
    }
    if(i===0) {
      for(let j=0;j<4;j++)if(s===1)g.quad(a[j],c[j],c[j+1],a[j+1],j===0?trim:white);
    } else {
      g.rod(a[4],a[5],.025,.025,silver,4);
      g.rod(a[5],b[5],.032,.032,silver,5);
    }
    if(i>0 && i<4) {
      const port=(t,u)=>a[2].map((v,k) => {
        const x=v+(a[3][k]-v)*u, y=b[2][k]+(b[3][k]-b[2][k])*u;
        return x+(y-x)*t+(k===0?.016*s:0);
      });
      for(const t of [.19,.54])g.quad(port(t,.33),port(t+.21,.33),port(t+.21,.63),port(t,.63),glass);
    }
  }
  // Swim platform, transom, inset accent lights, leather bolster and
  // three separate cushions, all visible from the chase view.
  g.box(0,.467,-7.18,3.617,.132,1.47,pearl);
  g.box(0,.546,-7.423,3.64,.038,1.002,silver);
  for(let j=0;j<7;j++)
    g.box(0,.578,-7.832+j*.136,3.6,.038,.125,j%2?'#aa7142':'#ba8048');
  g.box(0,.976,-7.061,3.62,.456,.371,pearl);
  g.box(0,.845,-7.268,3.57,.041,.052,silver);
  g.box(0,.783,-7.224,2.784,.052,.063,'*#71f1ef');
  g.box(0,1.032,-7.277,2.251,.286,.076,'#122639');
  g.label('MARLIN   42',0,1.035,-7.318,1.709,.276,PI,'#f6dc9c','#122639');
  g.box(0,1.231,-6.164,3.344,.291,1.27,white);
  g.box(0,1.588,-6.67,3.36,.647,.269,pearl);
  g.box(0,1.804,-6.818,3.37,.041,.034,silver);
  g.box(0,1.464,-6.818,2.76,.103,.031,trim);
  for(let j=-1;j<=1;j++){
    g.box(j*1.062,1.445,-6.046,1.037,.186,.91,'#efd8ac');
    g.box(j*1.062,1.799,-6.542,1.043,.546,.301,upholstery);
    g.box(j*1.062,1.952,-6.701,1.045,.17,.327,'#ffecd1');
  }
  for(const s of [-1,1]){
    g.box(1.683*s,1.539,-6.151,.174,.455,1.282,pearl);
    g.box(1.683*s,1.787,-6.151,.192,.083,1.282,upholstery);
    g.box(1.435*s,.988,-7.27,.401,.148,.045,trim);
    g.box(1.435*s,.994,-7.305,.326,.051,.035,'*#8fcffc');
    for(let i=0;i<2;i++){
      const x=s*(1.207+.392*i);
      g.rod([x,.577,-7.537],[x,.153,-7.965],.027,.027,silver,6);
    }
    g.rod([s*1.2,.587,-7.638],[s*1.6,.587,-7.638],.031,.031,silver,6);
    g.box(s*1.938,1.775,-3.15,.037,.026,2.503,'*#ffce84');
  }
  const upper=[
    [1.18,-4.58,4.42,1.91],[1.86,-4.5,3.56,1.87],[2.11,-4.42,3.23,1.77],
    [3.19,-3.57,1.46,1.48],[3.35,-3.5,1.4,1.43]
  ];
  function corner(i,s,t) {
    const [y,z1,z2,w]=upper[i];
    return [s*w,y,t>0?z2:z1];
  }
  for(let i=0;i<4;i++)for(const s of [-1,1]) {
    const col=[pearl,white,glass,white][i];
    g.quad(corner(i,s,-1),corner(i,s,1),corner(i+1,s,1),corner(i+1,s,-1),col);
    g.quad(corner(i,-1,s),corner(i,1,s),corner(i+1,1,s),corner(i+1,-1,s),col);
  }
  for(const s of [-1,1]) {
    for(const t of [-1,1])g.rod(corner(2,s,t),corner(3,s,t),.069,.069,white,4);
    g.rod([1.79*s,2.11,.05],[1.5*s,3.21,-.9],.063,.063,'#183241',4);
    g.rod([1.79*s,2.11,-3.44],[1.5*s,3.21,-2.49],.094,.094,white,4);
    // Tapered bow loungers. Piped seams pick up the low sun.
    g.box(.61*s,1.972,4.84,1.067,.106,1.956,upholstery);
    for(let j=0;j<6;j++){
      const z=4.056+.314*j,h=2.051+.03*abs(j-2);
      g.box(.61*s,h,z,1.017,.114,.302,'#f8e1be');
      for(let a of [-1,1])g.box(.61*s+a*.476,h+.059,z,.027,.009,.294,'#c49566');
    }
    g.box(.61*s,2.236,4.117,.907,.128,.421,'#fdf1d9');
    g.rod([.222*s,2.309,4.148],[.994*s,2.309,4.148],.034,.034,upholstery,8);
    g.rod([1.096*s,2.14,5.904],[1.05*s,2.243,5.904],.048,.048,silver,6);
    g.rod([1.05*s,2.235,5.741],[1.05*s,2.235,6.067],.025,.025,silver,6);
    g.rod([1.23*s,3.42,-2.74],[1.12*s,4.61,-1.94],.121,.087,pearl,6);
  }
  // Dark mullions, hatch, wipers, cleats and navigation lamps.
  for(let side of [-1,1]){
    g.rod([side*.637,2.112,-4.467],[side*.612,3.224,-3.608],.042,.03,silver,5);
    g.rod([side*.101,2.112,3.32],[side*.101,3.224,1.486],.038,.035,'#122337',5);
    g.rod([side*.414,2.14,3.323],[side*1.036,2.678,2.451],.024,.021,'#101b26',5);
    g.rod([side*1.114,2.555,2.65],[side*.52,2.971,1.949],.033,.034,'#101b26',5);
    g.box(side*1.407,3.389,-4.117,.31,.151,.079,'*#ffd49c');
    g.box(side*1.7,3.381,1.247,.087,.137,.42,side>0?'*#f64c45':'*#17da90');
    for(const z of [-5.28,2.55]){
      const x=side*(z<0?2.03:1.831),y=z<0?1.219:1.669;
      g.box(x,y,z,.088,.2,.125,silver);
      g.box(x,y+.091,z,.087,.067,.369,silver);
    }
  }
  g.box(0,2.031,6.172,.431,.106,.706,silver);
  g.rod([0,2.067,6.066],[0,2.211,6.066],.136,.106,silver,10);
  g.rod([0,2.206,6.066],[0,2.236,6.066],.127,.127,'#28303e',10);
  g.box(0,2.124,6.81,.106,.082,1.154,silver);
  g.box(0,3.36,-1.28,3.37,.19,5.94,white);
  g.box(0,3.49,-1.28,3.19,.098,5.74,trim);
  g.box(0,3.58,-1.04,2.34,.096,2.79,pearl);
  g.box(0,4.68,-1.94,2.61,.18,.46,white);
  g.rod([0,4.69,-1.94],[0,5.06,-1.94],.32,.29,white,10);
  g.rod([-.74,4.68,-1.96],[-.74,5.61,-2.24],.027,.015,trim,5);
  g.rod([.773,4.68,-1.96],[.773,5.97,-2.34],.036,.013,white,6);
  g.rod([0,4.93,-1.94],[0,5.32,-1.94],.079,.067,white,8);
  g.rod([0,5.262,-1.94],[0,5.423,-1.94],.068,.068,'*#ffffea',8);
  g.box(0,5.087,-1.94,.611,.103,.382,silver);
  for(let i=0;i<5;i++)g.box(0,3.656,-.33-i*.454,2.412,.066,.093,silver);
}

function streetlight(g) {
  g.lamp=true;g.fixture='lamp';
  const steel='#556577', silver='#99acb5';
  g.box(0,.22,0,.32,.44,.32,steel);
  g.rod([0,.38,0],[0,6.44,0],.119,.07,steel,6);
  g.rod([0,6.41,0],[0,6.99,.64],.075,.068,steel,5);
  g.rod([0,6.99,.63],[0,7.16,1.55],.068,.06,silver,5);
  g.rod([0,7.16,1.54],[0,7.16,2.7],.06,.057,silver,5);
  g.box(0,7.13,2.88,.48,.138,1.08,steel);
  g.box(0,7.03,2.91,.4,.08,.91,'*#fff0d6');
}

function signal(g) {
  const steel='#434f5d', edge='#ffb02a';
  g.box(0,.31,0,.37,.62,.37,steel);
  g.rod([0,.58,0],[0,6.37,0],.148,.092,steel,6);
  g.rod([0,6.27,0],[0,6.27,4.05],.11,.076,steel,6);
  g.rod([0,5.29,0],[0,6.27,1.53],.061,.061,steel,5);
  g.box(0,1.28,.14,.23,.39,.15,edge);
  for(const z of [3.83,7.28]){
    if(z>4)g.rod([0,6.27,4.05],[0,6.27,z],.076,.063,steel,6);
    g.box(0,6.11,z,.138,.42,.159,steel);
    g.box(0,5.35,z,.197,1.43,.627,edge);
    g.box(.115,5.35,z,.168,1.36,.573,'#1e2634');
    for(let i=0;i<3;i++){
      const y=5.79-i*.44;
      g.rod([.19,y,z],[.229,y,z],.168,.166,['[#ff2b1c',']#ffae21','{#39ffad'][i],12);
      g.quad([.183,y+.18,z-.201],[.183,y+.18,z+.201],[.46,y+.142,z+.182],[.46,y+.142,z-.182],'#252936');
    }
  }
}

function kiosk(g,seed) {
  const r=coastRandom(seed);
  const [paint,accent,sign]=r()<.5 ? ['#15b4b2','#ff526d','FRESH JUICE'] : ['#ff754e','#168f9e','SURF TACOS'];
  const wood='#bd8054', light='#fff3d5', shade='#384456';
  g.box(0,.077,0,4.38,.154,3.3,wood);
  g.box(0,.63,0,4,1.06,2.84,paint);
  g.box(0,.32,0,4.05,.105,2.89,light);
  g.box(0,1.17,.12,4.37,.14,3.31,wood);
  g.box(0,1.24,.12,4.41,.056,3.36,light);
  g.box(0,1.94,-1.34,4,1.6,.16,paint);
  for(const s of [-1,1]) {
    for(const t of [-1,1]) g.box(s*1.91,1.98,t*1.31,.136,1.56,.136,light);
    g.box(s*.66,2.05,-1.2,1.16,.97,.11,wood);
    g.box(s*.66,2.05,-1.14,1.07,.88,.04,shade);
    for(let j=0;j<5;j++) {
      g.box(s*.66-.12,2.35-j*.15,-1.112,.4+r()*.25,.05,.018,j?light:'#ffda50');
      g.box(s*.66+.36,2.35-j*.15,-1.112,.14,.05,.018,j?light:'#ffda50');
    }
  }
  for(let i=0;i<3;i++) {
    const x=i*.271-1.49;
    g.rod([x,1.28,.94],[x,1.71,.94],.114,.099,['#ffcb36','#ff7a54','#acdc54'][i],8);
    g.rod([x,1.7,.94],[x,1.76,.94],.114,.105,light,8);
  }
  g.box(1.43,1.43,.99,.52,.3,.44,light);
  g.box(1.43,1.59,1.05,.47,.14,.18,shade);
  g.box(0,2.78,0,4.43,.2,3.16,paint);
  g.box(0,2.9,0,4.63,.1,3.35,light);
  for(let i=0;i<14;i++) {
    const l=(i-7)*.35, u=l+.35, col=i%2 ? light : accent;
    g.quad([l,2.94,1.39],[u,2.94,1.39],[u,2.54,2.17],[l,2.54,2.17],col);
    g.quad([l,2.54,2.17],[u,2.54,2.17],[u,2.32,2.17],[l,2.32,2.17],col);
    g.tri([l,2.32,2.17],[u,2.32,2.17],[l+.175,2.19,2.17],col);
  }
  g.box(0,3.36,.38,3.85,.91,.22,light);
  g.box(0,3.36,.38,3.71,.78,.28,accent);
  g.label(sign,0,3.36,.525,3.56,.65,0,light,accent);
  for(const x of [-.65,.65]){
    g.rod([x,0,2.06],[x,.71,2.06],.081,.061,shade,6);
    g.rod([x,.64,2.06],[x,.79,2.06],.26,.26,accent,10);
  }
}

function ferris(g) {
  g.glow=[32,69,60,116];g.wheel=true;
  const white='#fff7e4', teal='#1999ac', steel='#637994';
  const lights=['!#ff4471','!#ffd363','!#3be7f4'], paint=['#fc4c62','#ffb43c','#32bfbc','#a46ad7'];
  const angle=Math.PI/24, h=22.95;
  const p=(i,rad,z)=>[Math.sin(angle*i)*rad,h+Math.cos(angle*i)*rad,z];
  // Splayed frames leave the full wheel and suspended cars free to rotate.
  g.box(0,.3,0,23,.6,11.8,teal);
  g.box(0,.65,0,23.11,.18,11.98,white);
  g.box(0,.739,0,22.98,.017,11.58,'w#c99971');
  for(let s of [-1,1]){
    const z=s*5.849;
    for(let x of [-7.1,7.1]){
      g.box(x,.811,z,8.6,.13,.225,'#166377');
      for(let y of [1.172,1.665])g.box(x,y,z,8.6,.055,.064,white);
      for(let k=-3;k<=3;k++)g.box(x+1.384*k,1.29,z,.076,1.08,.078,teal);
    }
    // Embarkation stairs on both sides, with yellow nosings.
    for(let i=0;i<5;i++){
      const d=5.89+i*.328;
      g.box(0,.382-i*.074,s*d,5.811,.747-i*.148,.369,teal);
      g.box(0,.761-i*.148,s*d,5.842,.034,.366,white);
      g.box(0,.782-i*.148,s*(d+.121),5.842,.014,.094,'#e89d1c');
    }
    for(let x of [-2.822,2.822]){
      g.rod([x,1.673,z],[x,.967,z+1.432*s],.064,.064,teal,7);
      for(let i of [0,1])g.box(x,1.265-.7*i,z+i*1.422*s,.072,1.09,.087,teal);
    }
    // An enamel sun dial between inlaid concentric circles.
    for(let i=0;i<24;i++){
      const c=i%3===0?'*#ffcf6a':white;
      g.tri(p(2*i-.58,1.875,s*3.995),p(2*i,2.34,s*3.995),p(2*i+.58,1.875,s*3.995),c);
    }
    g.rod([0,h,s*4.003],[0,h,s*4.056],1.362,1.362,'#16415d',32);
    g.rod([0,h,s*4.042],[0,h,s*4.083],1.203,1.203,'!#ff9954',32);
    for(let i=0;i<4;i++)g.box(0,h-.693+.215*i,s*4.107,2.16+.096*i,.057,.037,'#16415d');
  }
  for(const side of [-1,1]) {
    for(const foot of [-1,1]) {
      g.box(foot*9.6,1.33,side*4.9,2.26,1.44,2,white);
      g.rod([foot*9.6,1.31,side*4.9],[0,h,side*3.1],.69,.413,teal,8);
      g.rod([foot*9.6,1.31,side*5.53],[0,h,side*3.5],.084,.084,'!#72f4ff',5);
    }
    g.rod([-8.14,4.77,side*4.61],[8.14,4.77,side*4.61],.23,.23,teal,6);
    g.rod([-5.83,9.75,side*4.2],[5.83,9.75,side*4.2],.2,.2,teal,6);
    g.animate(2,[0,h,0],()=>{
    const z=side*1.61;
    for(let i=0;i<48;i++) {
      const col=lights[Math.floor(i/4)%3];
      g.quad(p(i,18.68,z),p(i+1,18.68,z),p(i+1,18.26,z),p(i,18.26,z),white);
      g.quad(p(i,18.62,z*1.012),p(i+1,18.62,z*1.012),p(i+1,18.47,z*1.012),p(i,18.47,z*1.012),col);
      // Anchor the spoke pairs midway between gondolas. The cross braces
      // meet the inner rim below the car, clear of the passengers' sightline.
      const rim=z*1.058;
      g.quad(p(i,15.43,z),p(i+1,15.43,z),p(i+1,15.19,z),p(i,15.19,z),teal);
      g.quad(p(i,15.365,rim),p(i+1,15.365,rim),p(i+1,15.221,rim),p(i,15.221,rim),'*#81f2ff');
      g.quad(p(i,i%2?15.26:13.32,z),p(i,i%2?15.41:13.436,z),p(i+1,i%2?13.446:15.41,z),p(i+1,i%2?13.33:15.26,z),white);
      if(i%2){
        for(let j=0;j<4;j++){
          const l=2.6+j*3.182,u=l+3.06;
          const v=lights[(floor(i/2)+floor(j/2))%3].slice(1);
          g.quad(p(i-.37/l,l,rim),p(i+.37/l,l,rim),p(i+.37/u,u,rim),p(i-.37/u,u,rim),'*'+v);
        }
        g.quad(p(i-.043,18.49,z),p(i+.043,18.49,z),p(i+.42,1.26,z*.69),p(i-.42,1.26,z*.69),white);
        g.quad(p(i+1.945,15.23,z),p(i+2.055,15.23,z),p(i+.37,2.89,z*.73),p(i-.37,2.89,z*.73),steel);
        for(let a of [-1,1])g.rod(p(i,17.12,z),p(i+.467*a,18.38,z),.039,.054,teal,5);
      }else{
        g.rod(p(i,18.45,z),p(i,18.45,z*1.155),.244,.213,teal,10);
        g.rod(p(i,18.45,z*1.154),p(i,18.45,z*1.181),.134,.132,'*#fff0b6',9);
      }
    }
    });
    g.rod([0,h,side*3.34],[0,h,side*3.79],2.71,2.64,white,24);
    g.rod([0,h,side*3.78],[0,h,side*3.91],2.42,2.39,'!#ff587d',24);
    g.rod([0,h,side*3.89],[0,h,side*4],1.79,1.76,'!#ffbe57',24);
  }
  g.rod([0,h,-3.56],[0,h,3.56],1.42,1.42,teal,16);
  g.animate(2,[0,h,0],()=>{
  for(let i=0;i<48;i++) {
    for(const s of [-1,1]) g.quad(p(i,18.68,s*1.61),p(i+1,18.68,s*1.61),
      p(i+1,18.68,s*1.36),p(i,18.68,s*1.36),white);
  }
  });
  for(let i=0; i<48; i+=2) {
    const [x,y]=p(i,18.45,0), col=paint[(i/2)%4];
    g.animate(3,[x,y-h,0],()=>{
    g.box(x,y,0,.24,.22,3.52,white);
    g.box(x,y-.25,0,.22,.48,.26,steel);
    g.box(x,y-.54,0,2.58,.21,2.85,col);
    g.box(x,y-2.121,0,2.185,.164,2.41,'#353b4e');
    g.box(x,y-1.842,0,1.985,.346,.593,'#24566e');
    g.box(x,y-1.646,0,2.047,.108,.694,'#e6a851');
    for(let j of [-1,1]){
      g.box(x+1.083*j,y-1.973,0,.093,.245,2.492,'#2a6470');
      g.box(x,y-1.978,1.206*j,2.207,.266,.08,'#2a6470');
    }
    for(const j of [-1,1]){
      g.box(x,y-1.811,j*1.258,2.331,.09,.069,'*#ffe0a3');
      g.box(x+1.106*j,y-1.811,0,.074,.09,2.528,'*#ffe0a3');
    }
    g.box(x,y-.632,0,2.41,.061,2.76,'*#ffdfaf');
    for(const s of [-1,1]){
      const z=s*1.261;
      g.box(x,y-2.226,z,1.48,.172,.041,'*#ffde97');
      for(let edge of [-1,1]){
        g.box(x+edge*1.104,y-1.22,z,.11,1.14,.08,col);
        g.box(x+edge*1.121,y-1.296,s*.592,.058,.076,.982,white);
      }
    }
    g.box(x,y-2.19,0,2.24,.59,2.52,col);
    for(const s of [-1,1]){
      for(const k of [-1,1])g.box(x+k*.861,y-1.17,s*1.284,.058,1.17,.073,white);
      g.box(x,y-2.221,s*1.274,1.493,.184,.059,white);
    }
    });
  }
}
