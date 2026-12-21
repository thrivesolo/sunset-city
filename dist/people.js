// All poses share the same skeleton. The phase advances one turn per full stride.
function person(g, seed, phase = 0, pace = 0, action = 'walk', detail = false) {
  const rest=action==='rest',passenger=action==='passenger'||rest,wave=action==='wave';
  const seated=action==='drive'||passenger,swimming=action==='swim',jump=action==='jump',idle=action==='idle';
  const hero = seed === 0, near=hero||detail;
  let state = (seed + 127) >>> 0;
  const pick = a => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return a[((state >>> 12) % a.length)];
  };
  const skin = hero ? '#bc764d' : pick(['#854e38','#c28054','#d9976c','#663d32','#efb78e','#995f45','#e5a675']);
  const hair = hero ? '#271f2a' : pick(['#633c2f','#392c30','#241d24','#dba55d','#b16237','#463a38','#9c928a']);
  const shirt = hero ? '#079691' : pick(['#297ca3','#ea584d','#ffae27','#f6dfbb','#258c92','#f486a3','#8459ac','#f7f5e3','#195575','#a5d447','#ce4050']);
  const pants = hero ? '#273550' : pick(['#242c46','#455779','#ae7651','#24597b','#31314a','#d9ba89']);
  const accent = hero ? '#ffd16a' : pick(['#fdba3c','#e6563e','#36334c','#15838c','#f8e2d7']);
  const white = '#f9f2de', sole = '#d6d8cb', dark = '#1f2335';
  const style = hero ? 0 : pick([1,2,3,4,5,6]);
  const short = !hero && pick([true,true,false]);
  const narrow = style === 1 || style === 3 || style === 5;
  const sy = hero ? 1 : pick([0.90,0.95,0.98,1.02,1.04]);
  const sx = hero ? 1 : (narrow ? .87 : pick([.96,1,1.08,1.13]));
  const walk = swimming?.49:Math.min(1,pace), run = swimming?0:Math.max(0,pace-1);
  const swing = Math.sin(phase)*walk, lift = Math.cos(phase)*walk;
  const chat=idle&&!hero&&seed%3!==0;
  const breath=idle?.008*Math.cos(phase*2+seed):0;
  const drop = (.049 + .056*run)*swing*swing-breath+(jump?.057:0);
  const lean = (seated?-.066:0)+.048*walk + .139*run+(jump?.142:0);
  const turn = swing*(.16 + .12*run)+(idle?.073*Math.sin(phase+seed):0);
  const sway = -.026*lift+(idle?.013*Math.sin(phase):0), res = hero ? 10 : near ? 8 : 5;
  // Local coordinates follow the pelvis, the chest twists opposite the hips.
  function body(x,y,z) {
    const u = y - .937;
    return [(x+sway)*sx,(y-drop)*sy,z-u*lean + x*turn*Math.min(1,u/.51)];
  }
  const tri = (a,b,c,col) => g.tri(body(...a),body(...b),body(...c),col);
  const face = (a,b,c,d,col) => g.quad(body(...a),body(...b),body(...c),body(...d),col);
  const outline = [[-.62,1],[.62,1],[1,.48],[1,-.52],[.62,-1],[-.62,-1],[-1,-.52],[-1,.48]];
  const ring = (y,w,d,z=0) => outline.map(([i,k]) => body(i*w,y,z+k*d));
  function join(a,b,c) {
    for(let i=0;i<a.length;i++) {
      const k = (i+1)%a.length;
      g.quad(a[i],a[k],b[k],b[i],c);
    }
  }
  function cap(a,c,top=true) {
    for(let i=2;i<a.length;i++)
      g.tri(a[0],a[top ? i-1 : i],a[top ? i : i-1],c);
  }
  function tube(a,b,r,t,c,n=res) {
    // A single reference axis keeps adjoining frames in phase through a
    // running stride. Switching axes at the knee would twist the mesh.
    if(!near){g.rod(a,b,r*sx,t*sx,c,n);return}
    const w=norm(sub(b,a)),u=norm(cross(w,abs(w[0])>.962?[0,1,0]:[1,0,0])),v=cross(w,u);
    let prev,tail;
    for(let i=0;i<=n;i++){
      const theta=i*TAU/n,s=sin(theta)*sx,k=cos(theta)*sx;
      const x=u[0]*k+v[0]*s,y=u[1]*k+v[1]*s,z=u[2]*k+v[2]*s;
      const head=[a[0]+x*r,a[1]+y*r,a[2]+z*r],tip=[b[0]+x*t,b[1]+y*t,b[2]+z*t];
      if(i){g.quad(prev,head,tip,tail,c);g.tri(a,head,prev,c);g.tri(b,tail,tip,c)}
      prev=head;tail=tip;
    }
  }
  const mix = (a,b,f) => a.map((v,i) => v+(b[i]-v)*f);

  // Two-link leg IK keeps the supporting sneaker flat. Swing leg folds at the knee.
  for(const s of [-1,1]) {
    if(seated){
      const hip=[s*.117,.947,0],knee=[s*.132,rest?.976:1.04,rest?-.442:-.362],ankle=[s*.127,rest?.914:.813,rest?-.835:-.69];
      tube(hip,knee,.107,.079,pants);tube(knee,ankle,.079,.054,short?skin:pants);
      if(rest){
        tube(mix(knee,ankle,.81),ankle,.058,.056,white);
        g.ball(ankle[0],ankle[1]+.048,ankle[2]-.024,.071,.133,.063,white,8,5);
      }
      continue;
    }
    const p = s*swing, free = Math.max(0,s*lift);
    const hipZ = -.042*p, footZ = -(.29+.135*run)*p+(idle?s*.051:0);
    const hipY = .937-drop, footY = .1+free*(.067+.206*run)+(jump?(s<0?.315:.167):0);
    const dy = footY-hipY, dz = footZ-hipZ;
    const bend = Math.sqrt(Math.max(0,.419*.419/(dy*dy+dz*dz)-.25));
    const hip = [(s*.099+sway)*sx,hipY*sy,hipZ];
    const knee = [(s*.10+sway*.4)*sx, (hipY+dy*.5-dz*bend)*sy, hipZ+dz*.5+dy*bend];
    const foot = [s*(.118-.048*walk)*sx,footY*sy,footZ];
    if(hero){
      tube(mix(hip,knee,-.103),mix(hip,knee,.39),.113,.108,pants);
      tube(mix(hip,knee,.37),mix(hip,knee,.797),.108,.083,pants);
      tube(mix(knee,foot,.102),mix(knee,foot,.391),.078,.085,pants);
      tube(mix(knee,foot,.39),mix(knee,foot,.87),.085,.059,pants);
      tube(mix(knee,foot,.814),mix(knee,foot,.96),.063,.067,'#323d56');
      tube(mix(hip,knee,.731),mix(hip,knee,.967),.084,.074,'#2e3b54');
    }else tube(mix(hip,knee,-.10),mix(hip,knee,.79),.103,.083,pants);
    tube(mix(hip,knee,.70),mix(hip,knee,1.09),.076,.064,short ? skin : pants);
    tube(mix(knee,foot,-.085),mix(knee,foot,1.04),.074,.046,short ? skin : pants);
    if(near&&!hero){
      tube(mix(hip,knee,.638),mix(hip,knee,.767),.088,.086,pants);
      tube(mix(knee,foot,.088),mix(knee,foot,.338),.075,.078,short?skin:pants);
      tube(mix(knee,foot,.338),mix(knee,foot,.863),.078,.053,short?skin:pants);
      g.ball(...knee,.069*sx,.072,.075,short?skin:pants,7,4);
    }
    if(hero || short) tube(mix(knee,foot,.81),mix(knee,foot,.94),.061,.058,short ? white : '#465879',res);

    const tilt = free*(.29+.66*run);
    function shoe(x,y,z) {
      return [foot[0]+x*sx-s*.11*z, foot[1]+(y+z*tilt)*sy,footZ+z-y*tilt];
    }
    if(near) {
      const layer = (y,w,d,offset) => outline.map(([x,z]) => shoe(w*x,y,z*d+offset));
      const soleBase = layer(-.10,.068,.143,-.059);
      const base = layer(-.071,.068,.143,-.059);
      const upper = layer(-.005,.062,.115,-.034);
      cap(soleBase,dark,false);
      join(soleBase,base,sole);
      join(base,upper,white);
      cap(upper,white);
      g.quad(shoe(-.04,-.052,.086),shoe(.04,-.052,.086),shoe(.037,-.004,.083),shoe(-.037,-.004,.083),shirt);
      for(let j=0;j<4;j++){
        const z=-.14+j*.023;
        g.quad(shoe(-.042,.001,z),shoe(.042,.001,z+.018),shoe(.042,.001,z+.024),shoe(-.042,.001,z+.006),'#aec3c1');
      }
      for (const k of [-1,1]) {
        g.quad(shoe(.069*k,-.068,-.04),shoe(.069*k,-.068,-.073),shoe(.064*k,-.009,-.005),shoe(.064*k,-.009,.027),shirt);
      }
    } else {
      const shoeLoop = (y,w,f,b) => [shoe(-w,y,b),shoe(w,y,b),shoe(w,y,f),shoe(-w,y,f)];
      const base = shoeLoop(-.10,.062,-.201,.076);
      const top = shoeLoop(-.01,.056,-.14,.065);
      join(base,top,white);
      cap(top,white);
      cap(base,sole,false);
    }
  }
  const hipRing = ring(.866,.192,.124);
  join(hipRing,ring(1.033,.166,.107),pants);
  cap(hipRing,pants,false);
  const hem = ring(.966,.211,.141);
  const waist = ring(1.167,narrow ? .163 : .19,.123);
  const chest = ring(1.412,.22,.146,-.006);
  const shoulders = ring(1.487,.216,.118,-.004);
  const collar = ring(1.536,.099,.091,-.008);
  cap(hem,shirt,false);
  join(hem,waist,shirt);
  join(waist,chest,shirt);
  join(chest,shoulders,shirt);
  if(hero){
    const cuff=ring(1.395,.227,.147,-.006);
    join(cuff,ring(1.401,.226,.147,-.005),'#076e70');
    for(let s of [-1,1]){
      face([s*.012,.919,.136],[s*.142,.919,.129],[s*.147,.996,.123],[s*.012,.996,.133],'#31415f');
      face([s*.019,.965,.142],[s*.132,.958,.135],[s*.136,.971,.131],[s*.018,.975,.142],'#435371');
    }
  }
  join(shoulders,collar,shirt);
  if (hero) {
    // Repeat the printed fabric on both sides, following each panel's taper.
    const depth = (y,s) => {
      if(y<1.167) return s*(.144-.018*(y-.966)/.201);
      const t = (y-1.167)/.245;
      return s*(.126+t*.023)-t*.006;
    };
    for (const s of [1,-1]) {
      const cloth = (x,y) => [x,y,depth(y,s)];
      for(let i=0;i<6;i++) {
        const x = ((i%2)*2-1)*(.049+.013*Math.sin(i*4));
        const y = 1.036 + Math.floor(i/2)*.145 + .03*(i%2);
        const dir = i%3===0 ? -1 : 1;
        const center = cloth(x,y);
        // Split-leaf print.
        for(let k=0;k<3;k++) {
          const u = k*.031-.042;
          const c = i%3===1 ? '#70dbb6' : '#4ac8aa';
          tri(cloth(x+dir*u*.46,y+u),cloth(x+dir*.052,y+u+.026),cloth(x+dir*(u+.026)*.46,y+u+.026),c);
          tri(cloth(x+dir*u*.46,y+u),cloth(x-dir*.045,y+u+.04),cloth(x+dir*(u+.026)*.46,y+u+.026),c);
        }
        for(let k=0;k<5;k++) {
          const a = k*2*Math.PI/5;
          const petal = b => [x+.026*Math.cos(b),y+.026*Math.sin(b),depth(y+.026*Math.sin(b),s)+.002*s];
          tri(center,petal(a),petal(a+.91),i%2===1 ? '#ff9672' : accent);
        }
      }
      // Side panels and shoulder prints.
      for(let k=0;k<4;k++) {
        const y = 1.036+.105*k;
        const width = v => .19 + (v<1.167 ? .021*(1.167-v)/.201 : .03*(v-1.167)/.245);
        const panel = (u,v) => [s*(width(v)+.003)*(1-.38*u),v,depth(v,1)*(.48+.52*u)];
        tri(panel(.19,y-.04),panel(.92,y+.026),panel(.57,y+.019),'#67d1b5');
        tri(panel(.19,y-.04),panel(.1,y+.05),panel(.33,y+.019),'#66bc99');
        tri(panel(.23,y-.01),panel(.5,y+.022),panel(.41,y-.021),k%2 ? accent : '#ff9672');
      }
      face([s*.012,1.409,-.157],[s*.116,1.46,-.142],[s*.084,1.545,-.086],[s*.015,1.479,-.134],'#106d70');
    }
    face([-.061,1.538,-.104],[.061,1.538,-.104],[.042,1.469,-.131],[-.042,1.469,-.131],skin);
    tri([-.042,1.469,-.131],[.042,1.469,-.131],[0,1.414,-.157],skin);
    for(let i=0;i<5;i++) {
      const y = 1.006+i*.091;
      const z = depth(y,-1)-.005;
      face([-.007,y,z],[.007,y,z],[.007,y+.013,z],[-.007,y+.013,z],white);
    }
    join(collar,ring(1.551,.091,.086,-.008),'#116c6a');
    face([-.088,1.538,.086],[.088,1.538,.086],[.106,1.489,.108],[-.106,1.489,.108],'#116c6a');
    join(hem,ring(.989,.212,.142),'#116c6a');
  } else if(style===4 || style===6) {
    join(ring(1.302,.212,.142,-.004),ring(1.351,.217,.148,-.005),accent);
  }
  if(!hero&&near){
    // Collar seam, breton stripes, stitched pockets and contrast hems.
    const ink=style===1||style===5?white:accent;
    join(ring(1.533,.111,.093,-.008),ring(1.548,.093,.086,-.008),ink);
    join(ring(.966,.213,.144),ring(.981,.212,.143),ink);
    if(style===1||style===3){
      for(let j=0;j<4;j++){
        const t=j*.202+.121,band=k=>ring(1.167+.245*k,.192+.03*k,.125+.023*k,-.006*k);
        join(band(t),band(t+.048),ink);
      }
    }else if(style===2||style===5){
      face([.031,1.392,-.159],[.119,1.392,-.157],[.114,1.316,-.146],[.034,1.316,-.146],ink);
      tri([.034,1.316,-.146],[.114,1.316,-.146],[.075,1.294,-.144],ink);
    }
    for(let s of [-1,1]){
      face([.03*s,.96,.141],[.15*s,.96,.121],[.133*s,.911,.126],[.03*s,.906,.136],pants);
    }
  }
  const armsBegin=g.n/9;
  for(const s of [-1,1]) {
    const p = swing*s;
    const stroke=pace?phase+(s===1?Math.PI:0):-.672+.304*sin(phase+s);
    const a = wave&&s>0?-2.462:passenger?-.177:seated?-.683:swimming?stroke:p*(.47+.29*run) - .028 + .27*run+(jump?s*.83-.31:idle?.042*Math.sin(phase+s):0);
    const b = chat&&s===(seed%2?1:-1)?-1.31+.51*sin(phase*2+seed):wave&&s>0?-3.064+.396*sin(phase*2):passenger?-1.073:seated?-1.94:swimming?stroke-.72:a-.17-.299*walk-.83*run-(jump?.721:0);
    const shoulder = body(.221*s,1.445,-.002);
    const elbow = [shoulder[0]+(seated?-.03:jump?.221:swimming?.162:.063)*s*sx,shoulder[1]-.319*sy*Math.cos(a),shoulder[2]+.319*Math.sin(a)];
    const wrist = [elbow[0]-(seated?.024:.012)*s*sx,elbow[1]-.255*sy*Math.cos(b),elbow[2]+.255*Math.sin(b)];
    tube(mix(shoulder,elbow,-.124),mix(shoulder,elbow,.62),.093,.079,shirt);
    if(near)g.ball(...shoulder,.092*sx,.085,.097*sx,shirt,hero?9:7,hero?6:4);
    if(hero) tube(mix(shoulder,elbow,-.173),mix(shoulder,elbow,-.10),.046,.085,shirt);
    tube(mix(shoulder,elbow,.57),mix(shoulder,elbow,1.091),.058,.044,skin);
    tube(mix(elbow,wrist,-.10),mix(elbow,wrist,1.09),.055,.034,skin);
    if(hero){
      tube(mix(elbow,wrist,.074),mix(elbow,wrist,.33),.054,.059,skin);
      tube(mix(elbow,wrist,.327),mix(elbow,wrist,.913),.06,.036,skin);
      tube(mix(elbow,wrist,.988),mix(elbow,wrist,1.273),.036,.044,skin);
      g.ball(...elbow,.054,.051,.052,skin,8,5);
      for(let j=0;j<4;j++){
        const finger=(t,d)=>{const q=mix(elbow,wrist,t);q[2]+=(j-1.5)*.019;q[0]-=s*d;return q};
        tube(finger(1.22,0),finger(1.39,.005),.014,.012,skin,6);
        tube(finger(1.386,.005),finger(1.494-.032*Math.abs(j-1),.017),.012,.009,skin,6);
      }
    }else if(near){
      tube(mix(elbow,wrist,.028),mix(elbow,wrist,.272),.055,.057,skin);
      tube(mix(elbow,wrist,.27),mix(elbow,wrist,.789),.057,.041,skin);
      tube(mix(elbow,wrist,.987),mix(elbow,wrist,1.365),.039,.043,skin);
      tube(mix(elbow,wrist,1.346),mix(elbow,wrist,1.52),.041,.029,skin);
      const thumb=mix(elbow,wrist,1.18);thumb[0]-=s*.041;thumb[2]-=.023;
      tube(thumb,mix(elbow,wrist,1.318),.021,.018,skin,5);
      tube(mix(shoulder,elbow,.556),mix(shoulder,elbow,.633),.082,.081,style%2?white:accent);
      if(style%2&&s===1)tube(mix(elbow,wrist,.826),mix(elbow,wrist,.923),.046,.046,accent);
    }else tube(mix(elbow,wrist,.98),mix(elbow,wrist,1.49),.046,.035,skin);
    if(hero) {
      tube(mix(shoulder,elbow,.565),mix(shoulder,elbow,.64),.079,.08,'#116c6a');
      const palm = mix(elbow,wrist,1.19);
      tube([palm[0]-.023*s,palm[1],palm[2]-.035],mix(elbow,wrist,1.41),.024,.016,skin,5);
      if(s===-1) {
        tube(mix(elbow,wrist,.826),mix(elbow,wrist,.956),.044,.043,dark);
        const watch=mix(elbow,wrist,.889);
        tube([watch[0]-.035,watch[1],watch[2]],[watch[0]-.05,watch[1],watch[2]],.026,.026,accent);
      }
    }
  }
  if(seated&&!passenger)(g.parts??=[]).push([armsBegin,g.n/9,9,-.401,.827,-.22]);
  tube(body(0,1.509,-.007),body(0,1.653,-.013),.08,.064,skin);
  const headStart=g.n;
  const chin = ring(1.577,.054,.067,-.052), cheek = ring(1.683,.096,.108,-.024);
  const temple = ring(1.785,.096,.109,-.02);
  cap(chin,skin,false);
  if(near){
    const jaw=ring(1.614,.084,.09,-.036);
    join(chin,jaw,skin);join(jaw,cheek,skin);
  }else join(chin,cheek,skin);
  join(cheek,temple,skin);
  const hairline = outline.map(([x,z]) => body(x*.096,1.699-.069*z,.106*z-.026));
  const crown = ring(1.812,.098,.121,-.013);
  const top = ring(1.855,.064,.073,-.028);
  join(hairline,crown,hair);join(crown,top,hair);cap(top,hair);cap(hairline,hair,false);
  if(hero) {
    // Tapered hairline, swept tufts and the stitching of a close-cut collar.
    const roots=ring(1.759,.102,.115,-.018);
    join(roots,ring(1.813,.099,.126,-.024),'#201e26');
    const jitter=rng(55411);
    for(let j=0;j<25;j++){
      const a=j*TAU/25;
      const P=(t,y,r)=>body(.092*r*sin(t),y,-.018+.114*r*cos(t));
      const tip=P(a+.288,1.852+jitter()*.034,.713);
      g.tri(P(a-.054,1.792,1.1),P(a+.358,1.782,1.023),tip,j%3?'#31242c':hair);
      g.tri(P(a+.356,1.78,1.02),tip,P(a+.63,1.835,.755),'#251b26');
    }
    join(ring(1.609,.076,.084,-.041),ring(1.627,.079,.088,-.04),'#5c392e');
    for(let s of [-1,1]){
      const ear=body(.094*s,1.703,-.007);
      g.ball(...ear,.019,.036,.021,skin,7,5);
    }
    face([-.028,1.641,-.125],[.028,1.641,-.125],[.018,1.635,-.124],[-.018,1.635,-.124],'#874334');
    join(ring(1.589,.064,.077,-.044),ring(1.61,.072,.085,-.041),'#54312f');
    for(let i=0;i<5;i++) {
      const x = -.079+i*.036;
      tri([x,1.801,-.137],[x+.013,1.866,-.104],[x+.043,1.818,-.133],'#352434');
    }
  } else if(style===1 || style===5) {
    tube(body(0,1.755,.071),body(0,1.493,.152),.081,.059,hair,6);
    if(near){
      const tie=body(0,1.735,.091);
      g.ball(...tie,.075,.06,.061,hair,9,5);
      tube(body(0,1.694,.093),body(0,1.662,.104),.078,.076,accent);
      for(let j=-3;j<=3;j++){
        const t=body(j*.017,1.592,.159),end=body(j*.012,1.454+.012*cos(j*2),.165+.024*cos(j*.8));
        tube(t,end,.025,.013,hair,5);
      }
    }
  } else if(style===2 || style===4) {
    join(ring(1.782,.107,.127,-.016),ring(1.837,.094,.11,-.026),accent);
    cap(ring(1.84,.094,.11,-.026),accent);
    face([-.072,1.795,-.122],[.072,1.795,-.122],[.066,1.79,-.211],[-.066,1.79,-.211],accent);
  }
  if(!hero&&near){
    const scalp=ring(1.778,.099,.116,-.017);
    join(scalp,ring(1.813,.099,.121,-.01),hair);
    for(let s of [-1,1]){
      const ear=body(.098*s,1.69,-.014);
      g.ball(...ear,.018,.036,.02,skin,7,4);
      if(narrow)g.ball(...body(.104*s,1.664,-.019),.009,.01,.009,accent,7,4);
      // Tapered hair at the temples.
      face([.1*s,1.791,.056],[.097*s,1.782,-.083],[.101*s,1.714,-.047],[.098*s,1.671,.051],hair);
      tri([.101*s,1.768,-.067],[.1*s,1.686,-.046],[.099*s,1.739,-.009],hair);
    }
    if(style===3||style===6){
      for(let i=0;i<10;i++){
        const t=TAU*i/10;
        g.ball(...body(.067*cos(t),1.815+.011*cos(i*3),.081*sin(t)-.025),.045,.048,.057,hair,6,4);
      }
    }else if(narrow){
      for(let i=0;i<6;i++){
        const x=i*.024-.078;
        tri([x-.016,1.814,-.134],[x,1.757+.019*sin(i*1.05),-.139],[x+.045,1.811,-.136],hair);
      }
    }
  }
  const shades = hero || style===2 || style===3 || style===6;
  for (const s of [-1,1]) {
    if(shades) {
      face([.005*s,1.745,-.153],[.096*s,1.745,-.131],[.081*s,1.684,-.136],[.016*s,1.687,-.157],'#101729');
      face([.009*s,1.741,-.156],[.092*s,1.743,-.134],[.085*s,1.725,-.138],[.011*s,1.732,-.158],'#365562');
      face([.087*s,1.744,-.132],[.105*s,1.735,-.014],[.105*s,1.723,-.014],[.087*s,1.726,-.132],dark);
    } else {
      if(near){
        const lens=(x,y,d=.135)=>[s*x,y,-d];
        face(lens(.016,1.716),lens(.033,1.725),lens(.059,1.722),lens(.045,1.709),white);
        face(lens(.027,1.722,.137),lens(.046,1.722,.137),lens(.045,1.71,.137),lens(.029,1.71,.137),dark);
        tri(lens(.015,1.716,.138),lens(.044,1.728,.138),lens(.062,1.721,.138),hair);
        face(lens(.016,1.74),lens(.052,1.748),lens(.063,1.739,.134),lens(.019,1.734),hair);
        tri(lens(.05,1.748),lens(.06,1.738),lens(.075,1.732,.118),hair);
      }else{
        face([s*.022,1.725,-.135],[s*.052,1.725,-.135],[s*.052,1.714,-.135],[s*.022,1.714,-.135],dark);
      }
    }
    if(near&&!hero){
      tri([0,1.729,-.132],[s*.019,1.673,-.131],[0,1.667,-.155],skin);
      tri([s*.019,1.673,-.131],[0,1.658,-.132],[0,1.667,-.155],skin);
      const mouth=narrow?'#913d40':'#633732';
      tri([0,1.637,-.132],[s*.033,1.64,-.13],[0,1.63,-.132],mouth);
      tri([0,1.63,-.132],[s*.015,1.631,-.131],[0,1.624,-.132],mouth);
    }
    if(hero) {
      tube(body(s*.09,1.671,-.019),body(s*.097,1.719,-.019),.016,.019,skin,5);
      tri([0,1.729,-.13],[s*.019,1.673,-.129],[0,1.672,-.15],skin);
    }
  }
  if(shades) face([-.015,1.73,-.158],[.015,1.73,-.158],[.015,1.718,-.158],[-.015,1.718,-.158],dark);
  if(hero){
    face([-.031,1.639,-.131],[.031,1.639,-.131],[.022,1.631,-.13],[-.022,1.631,-.13],'#763d31');
    tri([-.023,1.661,-.139],[.019,1.661,-.139],[0,1.693,-.154],'#a56240');
  }
  // Let the head lead a glance while the shoulders keep their own rhythm.
  if(near&&(idle||walk||wave)&&!swimming){
    const angle=idle?.225*sin(phase+seed):wave?.156*sin(phase):-.093*swing;
    const center=body(0,1.689,-.019),sn=sin(angle),cs=cos(angle);
    for(let i=headStart;i<g.n;i+=9){
      const x=g.raw[i]-center[0],z=g.raw[i+2]-center[2];
      g.raw[i]=center[0]+cs*x+sn*z;
      g.raw[i+2]=center[2]+cs*z-sn*x;
    }
  }
  if(seated){
    for(let i=0;i<g.n;i+=9){
      if(rest){
        const v=(g.raw[i+1]-.947)*.72;
        g.raw[i+1]=.364+v;g.raw[i+2]+=max(0,v)*.74-.102;
      }else{
        g.raw[i]+=passenger?.401:-.401;g.raw[i+1]=g.raw[i+1]/sy-.499;g.raw[i+2]+=.226;
      }
    }
  }
  if(swimming){
    // Pitch about the shoulders to keep the head above the water. A rolling
    // torso and alternating reach are independent of the overland gait.
    const dive=pace?1.071:.25,roll=pace?Math.cos(phase)*.18:0;
    const cp=Math.cos(dive),sp=Math.sin(dive),cr=Math.cos(roll),sr=Math.sin(roll);
    for(let i=0;i<g.n;i+=9){
      const a=g.raw,x=a[i],y=a[i+1]-1.49,z=a[i+2];
      const f=clamp((.22-y)*3.2);
      a[i]=x*cr-z*sr;
      a[i+1]=1.442+y*(1-f+f*cp)+(z*cr+x*sr)*sp*f;
      a[i+2]=z*(1-f+f*cp)-y*sp*f;
    }
  }
}
