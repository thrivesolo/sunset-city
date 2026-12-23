// All dimensions in metres. The car's nose points down the negative Z axis.
function makeCar(g, kind, paint) {
  if(kind==='bike')return bikeBody(g,paint);
  g.proxy=distantCar(kind,paint);
  if(kind==='classic')return cielo(g,paint);
  const gt = kind === 'sport', suv = utilityBody(kind), cop = kind === 'police', taxi = kind === 'taxi';
  const base = cop ? '#192439' : taxi ? '#ffb821' : (paint || '#ff391c');
  function body(multiplier) {
    return '%#' + base.slice(1).match(/../g).map(s =>
      Math.min(255, Math.round(parseInt(s,16) * multiplier)).toString(16).padStart(2,'0')).join('');
  }
  const enamel=body(1), flank=body(.85), under=body(.54), ridge=body(1.18);
  g.car=true;
  const black='#10121b', rubber='#191a23', edge='#404057', metal=',#9ca5af', chrome=',#dbe4e9';
  const darkGlass='+#0f1c33', glass='+#233a55', sky='+#48607a';
  const stop='>#ff1230', ember='>#ff6048', bulb='<#e6f4ff', amber='!#ffb648';
  const box = (...p) => g.box(...p);
  const panel = (a,b,c,d,col) => g.quad(a,b,c,d,col);
  const both = fn => {
    for (const sign of [1,-1]) {
      const reflect = p => [p[0]*sign,p[1],p[2]];
      const q = (a,b,c,d,col) => {
        if(sign>0) panel(a,b,c,d,col);
        else panel(reflect(d),reflect(c),reflect(b),reflect(a),col);
      };
      const t = (a,b,c,col) => {
        if(sign>0) g.tri(a,b,c,col);
        else g.tri(reflect(c),reflect(b),reflect(a),col);
      };
      const rod = (a,b,r,s,col,n) => g.rod(reflect(a),reflect(b),r,s,col,n);
      const block = (x,y,z,w,h,d,col,yaw=0) => box(x*sign,y,z,w,h,d,col,yaw*sign);
      fn(q,t,rod,block,sign);
    }
  };

  // Elliptical wheel arches are cut into the body stations, leaving a dark wheel well.
  const tyre = gt ? .363 : suv ? .396 : .337;
  const axle = gt ? 1.448 : suv ? 1.43 : 1.41;
  const width = gt ? 1.086 : suv ? 1.018 : .962;
  const face = width-.006;
  const arch = tyre+.044;
  const sill = suv ? .255 : gt ? .147 : .183;
  const sections=[];
  const station = (z,w,top,floor=sill) => {
    const shoulder = Math.max(top-(gt ? .117 : .092),floor+.041);
    const bevel = Math.max(floor+.025, shoulder-.091);
    sections.push([
      [w-(floor>sill?.007:.042),floor,z],[w-.012,bevel,z],[w,shoulder,z],
      [w-.108,top-.016,z],[w*.664,top,z],[0,top-(gt?.025:0),z]
    ]);
  };
  station(-2.298,width-.23,gt?.578:suv?1.03:.807);
  station(-2.144,width-.091,gt?.658:suv?1.08:.86);
  for (const k of [-1,1]) {
    const xPeak = k<0 && gt ? width-.027 : width;
    let height = gt ? (k<0 ? .825 : .975) : suv ? 1.114 : .931;
    if(k>0) {
      station(-.876,width-.047,gt?.801:suv?1.142:.941);
      station(.42,width-.05,gt?.829:suv?1.148:.973);
      station(.871,width-.036,gt?.883:suv?1.15:.995);
    }
    const foot = axle*k;
    station(foot-arch-.018,xPeak-.025,height-.042);
    const arcs = gt ? 12 : 10;
    for(let i=0;i<=arcs;i++) {
      const phase = Math.PI*i/arcs;
      station(foot-arch*Math.cos(phase),xPeak-.02*Math.abs(Math.cos(phase)),
        height-.023*Math.abs(Math.cos(phase)),tyre+arch*Math.sin(phase));
    }
    station(foot+arch+.018,xPeak-.028,height-.035);
  }
  station(gt?2.026:2.11,width-.032,gt?.984:suv?1.153:.998);
  station(gt?2.11:2.263,width-.106,gt?.963:suv?1.14:.98);
  both((q,t,rod,b,sign) => {
    const finishes=[flank,enamel,ridge,enamel,enamel];
    for(let j=1;j<sections.length;j++) {
      let u=sections[j-1], v=sections[j];
      for(let i=0;i<5;i++) q(u[i],u[i+1],v[i+1],v[i],finishes[i]);
      if(u[0][1]>sill || v[0][1]>sill) {
        q(u[0],v[0],[v[0][0]-.22,v[0][1],v[0][2]],[u[0][0]-.22,u[0][1],u[0][2]],black);
      }
    }
    for(const end of [-1,1]) {
      const cap=sections[end<0?0:sections.length-1], center=[0,sill,cap[0][2]];
      for(let i=0;i<5;i++) {
        if(end<0) t(center,cap[i+1],cap[i],i===0?flank:enamel);
        else t(center,cap[i],cap[i+1],i===0?flank:enamel);
      }
    }
    // Five spoke forged wheels, with an inset face and separate tyre shoulder.
    for(const z of [-axle,axle]) {
      const count=gt?32:24, depth=gt?.277:.226, rad=tyre;
      g.animate(1, [sign*(face-depth*.5),rad,z], () => {
      const p=(x,r,a)=>[face+x,rad+rad*r*Math.cos(a),z+rad*r*Math.sin(a)];
      // The inboard wall closes the wheel well when viewed from above.
      for(let i=0;i<count;i++){
        const angle=TAU*i/count,next=TAU*(i+1)/count;
        const inner=p(-depth,0,angle);
        t(p(-depth,.992,angle),p(-depth,.992,next),inner,black);
        if(i%3===0)q(p(-depth,.982,angle),p(-.04,.982,angle),p(-.04,.991,angle+.036),p(-depth,.991,angle+.036),'#343339');
      }
      for(let i=0;i<count;i++) {
        const a=i*2*Math.PI/count, c=(i+1)*2*Math.PI/count;
        const ring=(x,r,y,s,col) => q(p(x,r,a),p(x,r,c),p(y,s,c),p(y,s,a),col);
        ring(-depth,1,-.042,1,black);
        if(gt){
          ring(-.044,1,-.039,.97,rubber);
          ring(.001,.834,.001,.821,'#31313a');
          ring(-.01,.684,-.01,.542,',#585d6a');
          ring(-.01,.542,-.01,.304,'#393b45');
          if(i%2===0)ring(-.008,.588,-.008,.621,'#16181f');
        }
        if(gt) {
          ring(-.042,1,0,.914,rubber);
          ring(0,.914,0,.758,'#24252f');
          ring(0,.758,.004,.71,metal);
          ring(.004,.71,-.018,.67,edge);
          t(p(-.018,.67,a),p(-.018,.67,c),p(-.018,0,0),black);
        } else {
          ring(-.042,1,0,.89,rubber);
          ring(0,.89,0,.723,'#21232a');ring(0,.723,.004,.675,cop?edge:metal);
          ring(.004,.675,-.018,.628,edge);
          ring(-.018,.628,-.024,.594,black);
          ring(-.024,.594,-.024,.273,',#545962');
          if(i%3===0)ring(-.022,.46,-.022,.488,black);
          t(p(-.024,.273,a),p(-.024,.273,c),p(-.024,0,0),black);
        }
      }
      for(let i=0;i<5;i++){
        const a=i*2*Math.PI/5+.17;
        q(p(.008,.099,a-.44),p(.004,.701,a-.08),p(.004,.701,a+.12),p(.008,.099,a+.41),cop?edge:metal);
        if(suv)q(p(.02,.51,a-.12),p(.021,.665,a-.22),p(.022,.665,a+.276),p(.021,.49,a+.134),chrome);
        if(gt||!suv&&!cop)t(p(.006,.27,a+.05),p(.004,.699,a+.27),p(.004,.699,a+.36),chrome);
      }
      if(!gt)rod([face+.006,rad,z],[face+.016,rad,z],.061,.061,metal,8);
      if(gt) {
        rod([face+.006,rad,z],[face+.015,rad,z],.068,.055,edge,7);
        for(let k=0;k<5;k++){
          const a=k*Math.PI*.4;
          b(face+.016,rad+.044*Math.sin(a),z+.044*Math.cos(a),.008,.013,.013,chrome);
        }
      }
      });
      b(face-.009,rad,z+.157,.012,.182,.056,gt?'#d5552a':cop?'#212633':',#9a9197');
      // Recessed inner arch catches light that would otherwise leak through
      // the gap between the body and the moving wheel.
      for(let j=0;j<12;j++){
        const edge=(k,x)=>[face+x,rad+(arch-.004)*sin(PI*k/12),z+(arch-.004)*cos(PI*k/12)];
        q(edge(j,-.012),edge(j+1,-.012),edge(j+1,-.312),edge(j,-.312),black);
        t(edge(j,-.312),edge(j+1,-.312),[face-.312,rad,z],black);
      }
    }
  });
  box(0,sill+.062,0,width*1.53,.139,4.47,black);
  box(0,sill+.135,0,width*1.868,.279,1.983,under);

  if(gt) {
    // A slender curved glasshouse, inset into wraparound painted haunches.
    const rails=[
      [-1.026,.697,.789,darkGlass],[-.882,.688,.878,glass],
      [-.307,.594,1.236,sky],[-.245,.603,1.272,enamel],
      [.09,.61,1.307,enamel],[.48,.581,1.282,enamel],
      [.576,.569,1.25,glass],[.805,.555,1.149,darkGlass],
      [1.326,.495,.938,darkGlass]
    ];
    both((q,t,rod,b,sign) => {
      for(let i=0;i<rails.length-1;i++){
        const [z,w,h,col]=rails[i], [Z,W,H]=rails[i+1];
        q([0,h,z],[0,H,Z],[W,H-.026,Z],[w,h-.026,z],col);
      }
      const A=[.7,.792,-1.024], B=[.594,1.21,-.307], C=[.609,1.28,.09],
            D=[.581,1.256,.48], E=[.569,1.224,.576], F=[.704,.85,.76],
            G=[.745,.792,-.708], H=[.705,.858,.483];
      q(A,G,[.617,1.205,-.268],B,enamel);
      q([.70,.751,-1.024],[.744,.753,-.708],G,A,black);
      q(B,[.617,1.205,-.268],[.618,1.222,-.186],C,ridge);
      q(C,[.618,1.222,-.186],[.616,1.198,.46],D,enamel);
      q(D,[.616,1.198,.46],F,E,flank);
      q(G,[.617,1.205,-.268],[.618,1.222,-.186],H,glass);
      q(H,[.618,1.222,-.186],[.616,1.198,.46],F,darkGlass);
      q(G,H,F,[.737,.795,.433],black);
      const J=[.86,.939,1.28], K=[.495,.912,1.326], L=[.555,1.123,.805];
      q(E,F,J,L,enamel);
      q(L,J,[.81,.961,1.51],K,ridge);
      q(E,L,K,[.516,.923,1.32],darkGlass);
      // Lower glass trim, pillars and angular side mirrors.
      rod(A,B,.031,.036,enamel,6);
      rod([.747,.788,-.72],[.711,.858,.633],.021,.018,black,5);
      rod([.774,.807,-.642],[1.054,.928,-.65],.023,.033,black,5);
      g.ball(1.083*sign,.956,-.681,.13,.057,.083,enamel,12,6);
      g.ball(1.083*sign,.933,-.675,.12,.038,.081,black,10,5);
      g.ball(1.082*sign,.95,-.608,.102,.039,.012,glass,10,5);
      b(1.145,.947,-.745,.088,.01,.021,metal,.32);
      // Lower body crease, flared intake, side blade, sill and door handle.
      q([.997,.145,-1.04],[1.026,.324,-.967],[1.046,.421,.921],[1.038,.15,1.04],flank);
      q([1.05,.164,-.991],[1.043,.21,-1.03],[1.076,.215,1.011],[1.095,.156,1.021],black);
      q([1.049,.308,.15],[1.05,.336,.23],[1.063,.72,1.009],[1.072,.25,.99],black);
      t([1.066,.325,.263],[1.076,.758,1.045],[1.067,.677,.65],ridge);
      t([1.065,.651,.77],[1.08,.738,1.031],[1.075,.334,.934],edge);
      b(1.041,.699,.292,.018,.032,.19,under);
      // Pressed hood and twin extractor slots.
      q([.226,.592,-2.205],[.397,.81,-1.235],[.543,.81,-1.226],[.345,.594,-2.205],ridge);
      q([.243,.808,-1.617],[.252,.824,-1.414],[.457,.824,-1.42],[.407,.81,-1.612],black);
      // Ruled sections shape a continuous rear fascia. The rear corners sweep
      // forward into the fenders, keeping highlights moving as the camera orbits.
      const carbon=',#20242a',shadow='#0a0b10',gunmetal=',#53565a';
      const zBody=(x)=>2.354-.239*Math.pow(x,4.7);
      const shape=(x,y,push=0)=>[x,y+.053*x*x,zBody(x)+push];
      function ribbon(x0,x1,low,high,near,far,color,steps=12){
        const point=(t,top)=>{
          const a=x0+(x1-x0)*t;
          const level=top?high:low;
          const height=typeof level==='function'?level(a):level;
          return shape(a,height,top?far:near);
        };
        for(let k=0;k<steps;k++){
          const i=k/steps,j=(k+1)/steps;
          q(point(i,false),point(j,false),point(j,true),point(i,true),color);
        }
      }
      ribbon(0,1,.261,.422,-.118,.014,under);
      ribbon(0,1,.421,.707,.014,.037,enamel);
      ribbon(0,1,.705,.745,.036,.038,ridge);
      ribbon(0,1,.743,.765,.038,.014,under);
      ribbon(0,1,.763,.916,.014,.018,shadow);
      ribbon(0,1,.915,.94,.018,.036,under);
      ribbon(0,.994,.94,.974,.036,.069,flank);
      ribbon(0,.994,.974,.986,.069,.071,carbon);
      ribbon(0,.994,.986,1.,.071,.02,carbon);
      ribbon(0,.994,1.,.965,.02,-.122,enamel);
      ribbon(0,.994,.965,x=>.949-.014*x,-.122,-.314,enamel);
      // Copper-red light guides under a smoked split lens.
      ribbon(.161,.984,x=>.82+.029*x,.898,.023,.025,'#420917');
      ribbon(.161,.984,x=>.867+.009*x,x=>.882+.014*x,.03,.034,ember);
      ribbon(.161,.984,x=>.862+.009*x,x=>.874+.012*x,.031,.035,stop);
      ribbon(.269,.939,x=>.782+.039*x,x=>.795+.043*x,.032,.031,stop);
      for(let i=0;i<9;i++){
        const x=.303+i*.069;
        q(shape(x,.833,.029),shape(x+.044,.833,.029),shape(x+.062,.854,.029),shape(x+.017,.854,.029),stop);
      }
      for(let i=0;i<3;i++){
        const x=.737+.059*i;
        q(shape(x,.778,.04),shape(x+.047,.778,.04),shape(x+.05,.807,.04),shape(x+.003,.807,.04),'r#f1f8ff');
      }
      q(shape(.862,.817,.036),shape(.923,.829,.036),shape(.978,.896,.037),shape(.942,.888,.037),'t#ff7825');
      // Wrap the round tail section into the rear quarter panel.
      const profile=[[.245,-.118],[.421,.014],[.706,.037],[.75,.019],[.914,.018],[.939,.036],[.975,.06]];
      for(let i=1;i<profile.length;i++){
        const [h0,b0]=profile[i-1],[h1,b1]=profile[i];
        const side=h=>[1.048-.047*Math.max(0,h-.705)*4,h*.949+.032,1.898];
        q(shape(1,h0,b0),side(h0),side(h1),shape(1,h1,b1),i===4?shadow:flank);
      }
      q(shape(.972,.866,.037),[1.036,.842,1.956],[1.035,.889,1.939],shape(.976,.896,.035),stop);
      // Recessed plate panel, side cooling ducts and reverse reflectors.
      q(shape(0,.436,.025),shape(.388,.448,.03),shape(.541,.694,.049),shape(0,.696,.055),under);
      q(shape(.574,.454,.044),shape(.862,.475,.051),shape(.918,.671,.059),shape(.772,.68,.056),shadow);
      for(let k=0;k<4;k++){
        const t=k*.041;
        q(shape(.632+t,.478+t,.061),shape(.849,.497+t,.059),shape(.852,.514+t,.064),shape(.642+t,.49+t,.067),gunmetal);
      }
      ribbon(.649,.846,.422,.438,.037,.039,stop,5);
      ribbon(0,.951,x=>.151+.042*x*x,.384,-.053,.061,shadow);
      ribbon(0,.941,.381,.408,.063,.034,carbon);
      ribbon(0,.917,.135,.153,-.048,-.032,carbon);
      for(const x of [.095,.233,.369,.524,.891]){
        q(shape(x,.13,-.023),shape(x,.174,.076),shape(x,.347,.062),shape(x,.331,-.032),carbon);
        b(x,.257,zBody(x)+.065,.012,.173,.012,gunmetal);
      }
      for(const x of [.621,.803]){
        const z=zBody(x);
        const y=.297+.028*x;
        rod([x,y,z-.098],[x,y,z+.083],.097,.086,gunmetal,20);
        rod([x,y,z+.081],[x,y,z+.106],.086,.086,chrome,20);
        rod([x,y,z+.106],[x,y,z+.108],.071,.071,shadow,20);
        rod([x,y,z+.108],[x,y,z+.111],.051,.05,'#14131b',16);
      }
      // Rear deck inlets and vents, sill and the shut line of each door.
      q([.543,.948,1.318],[.609,.965,1.862],[.811,.96,1.893],[.745,.97,1.351],shadow);
      for(let i=0;i<8;i++)b(.681,.972,1.377+i*.063,.163,.015,.019,carbon);
      rod([1.036,.766,-.713],[1.038,.308,-.655],.005,.005,under,4);
      rod([1.038,.308,-.655],[1.051,.303,.219],.005,.005,under,4);
      rod([1.051,.303,.219],[1.053,.755,.492],.005,.005,under,4);
      rod([1.056,.31,-.704],[1.076,.322,.816],.009,.01,gunmetal,5);
      rod([.943,.804,-.844],[.761,.911,-.742],.012,.012,flank,5);
      for(let i=0;i<4;i++)b(1.07,.361+i*.049,.872+i*.018,.015,.018,.121,gunmetal);
      b(.584,1.178,.643,.029,.041,.172,carbon);
      // Inset vent fins and lower air dam at the nose.
      for(let j=0;j<4;j++){
        b(.706,.243+j*.036,-2.311,.219,.006,.014,gunmetal);
        b(.279,.263+j*.043,-2.319,.286,.009,.017,gunmetal);
      }
      for(let j=0;j<3;j++)b(.548+j*.092,.5,-2.312,.064,.026,.009,bulb);
      b(.861,.164,-2.245,.307,.029,.237,carbon,.32);
      // Low nose and split running lights.
      q([.124,.174,-2.306],[.024,.478,-2.306],[.532,.421,-2.306],[.381,.209,-2.306],black);
      q([.478,.204,-2.303],[.612,.396,-2.303],[.849,.415,-2.303],[.809,.204,-2.303],black);
      q([.387,.477,-2.303],[.282,.546,-2.303],[.852,.569,-2.303],[.82,.472,-2.303],darkGlass);
      q([.372,.514,-2.309],[.338,.537,-2.309],[.829,.554,-2.309],[.779,.517,-2.309],bulb);
      q([.762,.517,-2.309],[.813,.549,-2.309],[.99,.663,-2.117],[.988,.628,-2.111],bulb);
      t([.778,.515,-2.308],[.828,.545,-2.308],[.747,.435,-2.309],'t#ff8b1c');
    });
    for(let n=0;n<6;n++){
      const s=n/6;
      box(0,1.136-.196*s,.871+.472*s,1.115-.107*s,.021,.042,black);
    }
    box(0,.137,-2.277,1.78,.056,.129,black);
    box(0,.564,2.415,.511,.215,.019,black);
    box(0,.646,2.427,.487,.023,.012,',#414548');
    g.label('SUNDOWN',0,.564,2.432,.471,.171,0,'#20242a','#fff6da');
    g.label('V E L A',0,.837,2.389,.27,.067,0,'#cdd3d9','#080a0f');
    for(let s of [-1,1]){
      g.rod([s*.222,.627,2.434],[s*.222,.627,2.44],.008,.008,metal,6);
      g.rod([s*.222,.498,2.434],[s*.222,.498,2.44],.008,.008,metal,6);
    }
    box(0,.969,1.74,.937,.036,.427,',#171a20');
    for(let j=0;j<15;j++)box(0,.995,1.547+j*.028,.91,.014,.01,',#3c4043');
    for(let i of [-1,1])box(i*.266,1.023,2.058,.124,.125,.195,',#292933');
    for(let j=-8;j<8;j++){
      const pos=(j,k)=>[j*.115,1.105+.044*(j/8)**2+k*.025,2.065-.041*(j/8)**2+k*.19];
      panel(pos(j,0),pos(j,1),pos(j+1,1),pos(j+1,0),',#12141a');
      const lower=j=>{let v=pos(j,1);v[1]-=.026;return v};
      panel(pos(j,1),lower(j),lower(j+1),pos(j+1,1),'#101219');
    }
    box(0,1.118,2.259,.476,.015,.008,stop);
  } else {
    // Curved glasshouse. A low beltline and a tapered rear quarter distinguish
    // the commuter body from the taller, upright utility wagon.
    const roof=suv?1.802:cop?1.55:1.482;
    const baseY=suv?1.072:.907;
    const bw=width-.113,tw=bw-(suv?.118:.155),belt=width-.046;
    const front=suv?-1.175:-1.255,back=suv?2.185:1.717;
    const end=suv?1.84:.827;
    const pillars=[
      [front,baseY,bw*.931,glass],[-1.068,baseY+.052,bw*.96,glass],
      [-.506,roof-.098,tw+.034,glass],[-.411,roof-.044,tw+.004,enamel],
      [-.293,roof-.015,tw,enamel],[.199,roof,tw,enamel],
      [end-.153,roof-.019,tw-.013,enamel],[end,roof-.054,tw-.028,darkGlass],
      [back-.185,baseY+.183,bw-.04,darkGlass],[back,baseY+.067,bw-.016,darkGlass]
    ];
    const doorColor=cop?'#e8ecee':enamel;
    const inset=cop?'#1c344e':suv?'#141f28':'#151c24';
    const trim=taxi||cop?'#272935':',#bbc1c6';
    both((q,t,rod,b,sign)=>{
      for(let i=0;i<pillars.length-1;i++){
        const [z,h,w,col]=pillars[i],[Z,H,W]=pillars[i+1];
        const point=(z,h,w,u)=>[w*u,h-.044*u*u,z];
        for(let j=0;j<3;j++)q(point(z,h,w,j/3),point(Z,H,W,j/3),point(Z,H,W,(j+1)/3),point(z,h,w,(j+1)/3),col);
      }
      const A=[bw*.932,baseY-.031,front],B=[tw+.006,roof-.087,-.411],
        C=[tw,roof-.044,.199],D=[tw-.028,roof-.098,end],E=[bw-.016,baseY+.023,back],
        F=[bw-.04,baseY+.139,back-.185],S=[bw*.959,baseY+.008,-1.068],T=[tw+.034,roof-.142,-.506],
        R=[bw+.03,baseY+(suv?.084:.059),suv?1.993:1.34];
      const P=[bw+.039,baseY+.014,-.926],U=[tw+.026,roof-.102,-.338],V=[tw+.021,roof-.097,.166];
      const I=[bw+.044,baseY+.037,.153],J=[bw+.038,baseY+.044,suv?1.037:1.21],K=[tw+.008,roof-.122,suv?1.042:.789];
      q(A,S,T,B,enamel);q(A,P,U,B,enamel);q(S,T,B,P,flank);
      q(B,U,V,C,enamel);q(C,V,K,D,enamel);
      q(P,U,V,I,glass);q(I,V,K,J,darkGlass);
      q(A,[belt-.031,baseY-.038,front+.211],P,S,flank);
      q(P,I,[belt-.013,baseY-.026,.153],[belt-.012,baseY-.035,-.96],doorColor);
      q(I,J,[belt-.028,baseY+.014,J[2]],[belt-.013,baseY-.026,.153],doorColor);
      rod(A,B,.032,.037,enamel,6);
      rod(P,U,.018,.021,inset,5);rod(U,V,.024,.015,inset,5);
      rod(V,I,.045,.048,black,6);rod(V,K,.019,.018,inset,5);
      rod(P,I,.013,.012,trim,5);rod(I,J,.012,.012,trim,5);
      if(suv){
        const R2=[tw-.006,roof-.165,1.787];
        q(K,D,R2,J,enamel);q(J,K,R2,R,darkGlass);
        q(D,R2,R,F,enamel);q(F,R,E,[bw+.056,baseY+.048,2.204],flank);
        rod(K,J,.048,.039,enamel,6);rod(R2,R,.045,.051,black,5);
        rod(J,R,.013,.013,trim,4);
        // Raised rails, skid plates and rub strips.
        for(let z of [-.117,1.685])b(tw-.089,roof+.002,z,.077,.109,.154,black);
        rod([tw-.089,roof+.042,-.117],[tw-.089,roof+.042,1.685],.031,.029,trim,7);
        b(width-.039,.271,0,.19,.086,2.034,black);
        b(width+.044,.312,0,.033,.027,1.953,trim);
      }else{
        q(J,K,D,R,enamel);q(R,D,F,E,enamel);
        q(J,R,E,[bw+.095,baseY+.046,1.409],flank);
        rod(K,J,.033,.054,enamel,6);
      }
      rod(D,F,suv?.056:.073,.063,enamel,6);rod(F,E,.055,.059,enamel,5);
      // Weatherstripping, wing-mirror stalk, mirror cap and rear-facing glass.
      const mx=width+.084,my=baseY+.107;
      rod([bw-.084,baseY+.055,-.74],[mx,my-.02,-.716],.021,.042,black,6);
      g.ball(mx*sign,my,-.766,.132,.068,.09,enamel,12,6);
      g.ball((mx-.006)*sign,my-.029,-.753,.128,.047,.094,inset,10,5);
      g.ball(mx*sign,my,-.679,.112,.049,.022,glass,10,5);
      b(mx+.076,my-.012,-.829,.075,.013,.016,trim,.161);
      // Panel breaks follow the taper at the lower sill instead of floating
      // outside the door. Thin lines survive the road-level viewing angle.
      const panelX=width-.043,mid=suv?1.079:.881;
      q([panelX-.047,sill+.055,-.965],[panelX,mid,-.964],
        [panelX+.005,mid,.947],[panelX-.025,sill+.055,.938],doorColor);
      b(width-.049,sill+.054,0,.044,.047,1.946,inset);
      for(const z of [-.917,.146,.918]){
        q([panelX-.025,sill+.066,z],[panelX+.018,mid,z-.032],
          [panelX+.018,mid,z-.022],[panelX-.025,sill+.066,z+.01],inset);
      }
      if(cop||taxi){
        const color=cop?'#102845':'#22252d';
        if(cop)b(.907,.609,.01,.051,.569,1.783,'#e9edf4');
        if(taxi)for(let j=0;j<18;j++)for(let row=0;row<2;row++){
          const u=-.895+j*.098;
          if((j+row)%2===0)q([panelX+.011,.66+row*.072,u],[panelX+.011,.734+row*.072,u],
            [panelX+.011,.734+row*.072,u+.098],[panelX+.011,.66+row*.072,u+.098],color);
        }
        g.label(cop?'POLICE':'CITY CAB',.941*sign,cop?.606:.515,0,cop?1.496:1.057,cop?.346:.244,
          sign*Math.PI/2,color,cop?'#e9edf4':'#ffbd29');
      }
      for(let z of [-.085,.75]){
        b(panelX+.013,mid-.113,z,.028,.04,.172,under);
        b(panelX+.026,mid-.106,z,.025,.026,.159,trim);
      }
      if(!cop)b(panelX-.013,sill+.107,0,.066,.056,1.91,suv?black:flank);
      const z1=-2.295;
      q([.386,suv?1.031:.807,z1],[.468,suv?1.093:.879,-1.99],[.653,suv?1.145:.946,front],
        [.563,suv?1.136:.94,front],ridge);
      // Sculpted front corner. The headlight wraps around the fender.
      const h=suv?.892:.686;
      const X=width-.059;
      q([.358,h+.087,-2.339],[.717,h+.099,-2.32],[X,h+.132,-2.158],[X-.045,h-.06,-2.184],darkGlass);
      q([.358,h+.087,-2.34],[.358,h-.072,-2.34],[.724,h-.05,-2.33],[.727,h+.093,-2.329],black);
      q([.72,h+.098,-2.328],[.723,h-.071,-2.33],[X-.028,h-.029,-2.22],[X,h+.112,-2.159],glass);
      b(.556,h+.053,-2.343,.365,.025,.012,bulb);
      b(.383,h-.003,-2.345,.027,.115,.012,bulb);
      b(.712,h-.01,-2.344,.037,.085,.013,'t#ff922b');
      q([.724,h+.055,-2.34],[.724,h+.035,-2.34],[X-.018,h+.075,-2.179],[X-.018,h+.093,-2.179],bulb);
      for(let j=0;j<3;j++)b(.454+j*.099,h-.008,-2.349,.064,.047,.011,bulb);
      const low=sill+.154;
      q([.41,low+.09,-2.349],[.441,low-.05,-2.347],[.783,low-.05,-2.282],[.754,low+.092,-2.308],black);
      for(let j=0;j<3;j++)b(.584,low+j*.031,-2.339,.262,.01,.012,edge,-.155);
      b(.613,low-.039,-2.331,.253,.017,.014,suv?bulb:trim,-.143);
      // Return the outboard corner into the existing bumper rather than
      // terminating the front air curtain in a square block.
      q([.741,low+.168,-2.288],[.784,low-.074,-2.263],[width-.052,low-.062,-2.099],
        [width-.047,low+.169,-2.084],flank);
      q([.772,low+.097,-2.295],[.787,low-.043,-2.274],[.814,low-.046,-2.258],[.801,low+.112,-2.272],under);
      q([0,low-.035,-2.337],[.455,low-.035,-2.345],[.404,low+.067,-2.334],[0,low+.062,-2.328],black);
      for(let i=0;i<9;i++)b(.026+i*.046,low+.012,-2.345,.009,.08,.007,edge);
      // Rear clusters have a continuous light pipe and separate brake lenses.
      const h2=suv?.996:.831;
      b(.627,h2,2.284,.473,.177,.065,'#5d1023');
      b(.609,h2+.049,2.323,.497,.035,.012,stop);
      b(.802,h2+.009,2.323,.053,.119,.012,'t#ff762b');
      b(.576,h2-.053,2.323,.333,.018,.013,stop);
      b(.465,h2-.013,2.323,.145,.046,.011,'r#fff4dc');
      for(let j=0;j<5;j++)b(.581+j*.044,h2-.006,2.323,.025,.035,.011,j%2?ember:stop);
      q([.82,h2+.092,2.316],[.833,h2-.053,2.316],[width-.015,h2-.015,2.061],[width-.015,h2+.08,2.042],'#7f1c2e');
      q([.827,h2+.064,2.32],[.833,h2+.041,2.32],[width-.01,h2+.041,2.061],[width-.01,h2+.063,2.05],stop);
      b(.696,sill+.163,2.293,.269,.027,.045,'#b82135');
      // Rolled fender lips and matte inner arches.
      for(let z of [-axle,axle])for(let j=0;j<10;j++){
        const arcPoint=(i,r,x)=>[x-.015*abs(cos(PI*i/10)),tyre+sin(PI*i/10)*r,z-cos(PI*i/10)*r];
        const x=width+.004;
        q(arcPoint(j,arch,x),arcPoint(j+1,arch,x),arcPoint(j+1,arch+.036,x),arcPoint(j,arch+.036,x),suv?black:enamel);
      }
    });
    const grille=suv?.868:.661;
    box(0,grille-.018,-2.303,.746,suv?.294:.245,.064,black);
    for(let j=0;j<7;j++)box(0,grille+(j-3)*(suv?.042:.03),-2.339,.703,.009,.01,j%3===0?trim:edge);
    box(0,grille,-2.348,.179,.079,.021,metal);
    box(0,grille,-2.367,.113,.03,.014,inset);
    box(0,sill+.097,-2.269,width*1.693,.149,.122,black);
    box(0,sill+.083,2.246,width*1.765,.165,.117,black);
    box(0,sill+.052,-2.35,1.637,.018,.04,suv?trim:flank);
    const plateY=suv?.768:.593;
    box(0,plateY,2.286,.53,.196,.033,inset);
    box(0,plateY,2.305,.468,.154,.025,'#dde0d4');
    const badge=cop?'CB 109':taxi?'CB CAB':suv?'CB 794':'CB 452';
    g.label(badge,0,plateY,2.321,.45,.138,0,'#20242a','#fff6da');
    box(0,plateY+.188,2.289,.797,.031,.039,trim);
    box(0,suv?1.044:.882,2.302,.109,.052,.018,chrome);
    for(const s of [-1,1]){
      g.rod([s*.704,sill+.046,2.213],[s*.704,sill+.046,2.341],.075,.074,metal,12);
      g.rod([s*.704,sill+.046,2.341],[s*.704,sill+.046,2.349],.061,.061,black,12);
    }
    if(suv){
      box(0,roof-.051,1.898,1.47,.052,.214,flank);
      box(0,roof-.075,2.004,.607,.025,.01,stop);
      box(0,1.19,2.233,.65,.026,.028,black);
      box(0,.33,2.306,1.011,.104,.061,metal);
    }else{
      box(0,1.001,2.192,1.67,.036,.138,enamel);
      box(0,1.013,2.258,.514,.017,.011,stop);
      g.tri([-.03,roof-.012,.624],[0,roof+.111,.755],[.042,roof-.022,.799],black);
    }
    if(kind==='van')cargoBox(g,paint,true);
    if(taxi){
      box(0,roof+.092,.132,.711,.18,.286,'!#f4d463');
      box(0,roof+.011,.132,.758,.041,.324,black);
      for(let sign of [-1,1])g.label('TAXI',0,roof+.091,.28*sign+.132*(1-sign),.615,.151,sign===1?0:PI,'#151729','#ffdb54');
    }
    if(cop){
      box(0,1.588,.136,1.242,.071,.262,black);
      for(let j of [-1,1])box(j*.258,.555,-2.409,.049,.528,.108,black);
      box(0,.512,-2.459,.633,.057,.048,black);
    }
  }
}

// Built in the hinge frame. Keeping the door separate lets entry and exit
// be interrupted without changing collisions, input ownership or wheel motion.
function doorGeometry(g,kind,color,side){
  const sport=kind==='sport',suv=utilityBody(kind),classic=kind==='classic',black='#1b2029',glass='+#203545';
  const base=kind==='taxi'?'#ffb821':color;
  const y=classic?.862:suv?1.099:sport?.811:.922,h=suv?1.776:sport?1.227:1.46;
  const width=classic?1.39:sport?1.29:1.063;
  const a=[0,.247,.025],b=[0,.245,width],c=[.024*side,y,width-.052],d=[.01*side,y,0];
  const e=[-.031*side,h,.452],f=[-.031*side,h,width-.121];
  g.quad(a,b,c,d,'%'+base);if(!classic)g.quad(d,c,f,e,glass);
  g.box(-side*.044,y*.512+.13,width*.501,.079,y-.249,width-.051,classic?'#aa5f34':'#22272c');
  g.box(-side*.091,y*.625,width*.593,.044,.081,.51,black);
  g.box(-side*.119,y*.654,width*.641,.034,.034,.172,',#abaeae');
  g.box(side*.026,y-.127,width-.157,.038,.038,.174,'%'+base);
  for(let [from,to] of (classic?[[c,d]]:[[d,e],[e,f],[f,c],[c,d]]))g.rod(from,to,.018,.018,black,5);
}

// Distant traffic, rear mirrors and small reflections use the same axle
// positions and lamps as the detailed bodies. A 12-sided rim remains round
// at this scale without drawing the brake callipers behind every spoke.
function distantCar(kind,paint){
  const g=new Geometry(),cfg=chassis[kind],r=cfg.tyre,w=cfg.width+.015,l=cfg.axle*.5;
  const suv=utilityBody(kind),gt=kind==='sport',open=kind==='classic',police=kind==='police';
  const base=police?'#192439':kind==='taxi'?'#ffb821':paint||'#ff391c';
  const color='%'+base,black='#171b23',chrome=',#a7b2bc',glass='+#28435a';
  const sill=suv?.239:.176,H=suv?1.117:gt?.812:.942;
  const roof=suv?1.86:gt?1.288:open?1.331:1.491;
  g.car=true;
  const slice=(z,a,h)=>[[-a*.942,sill,z],[-a,h-.121,z],[-a*.88,h,z],[a*.88,h,z],[a,h-.121,z],[a*.942,sill,z]];
  const spans=[slice(-2.302,w*.799,H-.173),slice(-1.851,w*.983,H-.034),
    slice(-.777,w,H),slice(1.611,w,H+.044),slice(2.281,w*.914,H-.019)];
  for(let k=0;k<5;k++){
    const a=spans[k];
    for(let i=1;i<6;i++){
      if(k){
        const b=spans[k-1];
        g.quad(a[i-1],b[i-1],b[i],a[i],police&&k===3&&(i===5||i===1)?'#e2e8e8':color);
      }
    }
    if(k===0||k===4)for(let j=1;j<5;j++)g.tri(a[0],a[j],a[j+1],color);
  }
  g.box(0,sill+.015,0,w*1.78,.082,4.47,black);
  const X=w*.739,b=suv?1.842:gt?.786:1.005;
  const p=(s,h,z,a)=>[w*s*a,h,z];
  if(!open){
    g.quad([-X,roof,-.276],[X,roof,-.276],[X,roof,b],[-X,roof,b],color);
    g.quad(p(-1,H,-1.098,.865),p(1,H,-1.098,.865),[X,roof,-.276],[-X,roof,-.276],glass);
    g.quad(p(1,H,1.939,.861),p(-1,H,1.939,.861),[-X,roof,b],[X,roof,b],glass);
  }else{
    g.box(0,H+.017,.394,1.424,.082,1.674,'#864b32');
    for(let s of [-1,1])g.box(s*.394,H+.104,.723,.531,.319,.342,'#a86438');
    g.quad(p(-1,H,-.758,.879),p(1,H,-.758,.879),[X,roof,-.314],[-X,roof,-.314],glass);
    g.box(0,roof,-.314,2*X,.062,.073,chrome);
  }
  for(let s of [-1,1]){
    if(!open){
      const a=p(s,H-.017,-1.098,.882),e=p(s,H,1.939,.861);
      const f=p(s,roof,-.276,.739),t=p(s,roof,b,.739);
      g.quad(a,e,t,f,glass);
      for(let [i,j] of [[a,f],[p(s,H,.327,.87),p(s,roof,.327,.742)],[e,t]])
        g.rod(i,j,.058,.062,color,4);
    }
    g.box(s*w*.583,H-.263,-2.311,.393,.141,.046,'<#f5f5ff');
    g.box(s*w*.609,H-.201,2.287,.437,.137,.042,'>#ed1327');
    g.box(s*w*.814,H-.244,-2.142,.117,.098,.193,'t#ff9d29');
    g.box(s*w*.806,H-.14,2.217,.101,.071,.176,'t#fc872e');
    g.box(w*s,H-.107,-.599,.262,.122,.191,base);
    for(let z of [-l,l]){
      const x=s*(w-.066);
      g.animate(1,[x,r,z],()=>{
        g.rod([x-s*.14,r,z],[x+s*.104,r,z],r,r,black,12);
        g.rod([x+s*.106,r,z],[x+s*.124,r,z],r*.621,r*.626,chrome,9);
      });
    }
  }
  g.box(0,H-.369,-2.317,.718,.194,.062,black);
  g.box(0,H-.341,2.304,.514,.146,.033,'#efe3ce');
  g.box(0,sill+.077,-2.34,1.644,.071,.072,open?chrome:black);
  if(kind==='taxi')g.box(0,roof+.087,.132,.729,.171,.244,'!#f6cc32');
  if(kind==='van')cargoBox(g,paint,false);
  g.raw=g.data.slice();return g;
}

// Local deliveries use a short-wheelbase commercial chassis. The same
// conversion supplies low-detail silhouettes, mirrors and reflected traffic.
const deliveryLiveries=[
  ['#f3eadb','#174c43','#f7aa2d','GROVE','FRESH PRODUCE'],
  ['#1e4265','#ffb749','#f8edd5','BAYLINE','PARCEL SERVICE'],
  ['#e97384','#6c253f','#ffe1bb','SUNDAE','GELATO & FLOATS'],
  ['#17776f','#fae1b3','#ac512b','MOKA','COFFEE ROASTERS']
];
function cargoBox(g,paint,detail){
  const type=deliveryLiveries.findIndex(q=>q[0]===paint);
  const [body,ink,pop,brand,small]=deliveryLiveries[max(0,type)];
  const color='%'+(paint||body),steel=',#a0a8ae',black='#192532';
  const b=(...args)=>g.box(...args);
  const width=.994,front=.212,back=2.292,mid=(front+back)*.5;
  // Rounded cab fairing, a raised seam and double-skin insulated panels.
  const rail=(x,y,z,w)=>[x*w,y-.049*abs(x),z];
  const rows=[[-.438,1.795,.759],[-.356,2.062,.816],[-.177,2.276,.878],
    [.124,2.39,.927],[.257,2.428,.936],[2.19,2.428,.936],[2.291,2.356,.936]];
  for(let i=1;i<rows.length;i++){
    const [z,y,w]=rows[i-1],[Z,Y,W]=rows[i];
    const n=detail?6:2;
    for(let j=0;j<n;j++){
      const x=2*j/n-1,X=2*(j+1)/n-1;
      g.quad(rail(x,y,z,w),rail(x,Y,Z,W),rail(X,Y,Z,W),rail(X,y,z,w),color);
    }
    for(const k of [-1,1])
      g.quad(rail(k,y,z,w),rail(k,Y,Z,W),[k*(W+.039),1.73,Z],[k*(w+.039),1.73,z],color);
  }
  b(0,1.718,mid,2*width,1.266,back-front,color);
  for(const k of [-1,1]){
    if(!detail){
      b(k*width,1.626,mid,.018,.647,1.965,ink);
      b(k*width,2.008,mid,.017,.093,1.961,pop);continue;
    }
    b(k*.939,1.829,.215,.082,1.028,.053,black);
    b(k*.979,1.738,back-.03,.064,1.204,.07,steel);
    b(k*.965,2.341,mid,.075,.077,2.02,steel);
    b(k*.979,1.11,mid,.071,.073,2.02,black);
    b(k*.976,2.294,.463,.058,.061,.219,'t#ffad4a');
    b(k*.978,2.294,2.104,.052,.061,.201,'>#e3462b');
    // Recessed sliding door and the horizontal cargo rail.
    g.pose(width*k,1.707,mid,k*PI/2);
    b(0,0,.004,1.885,1.011,.021,ink);
    b(0,.467,.023,1.873,.051,.018,pop);
    b(0,-.471,.023,1.873,.033,.018,pop);
    g.label(brand,.179,.082,.027,1.296,.367,0,body,ink);
    g.label(small,.179,-.229,.028,1.303,.143,0,body,ink,'road');
    const C=[-.678,.037];
    const disc=(x,y,z,r,c,n)=>g.rod([x,y,z],[x,y,z+.009],r,r,c,n);
    disc(...C,.017,.221,body,18);
    disc(...C,.027,.185,pop,18);
    if(type===1){
      b(-.676,.055,.045,.228,.196,.023,ink);
      b(-.676,.055,.064,.052,.201,.016,body);
    }else if(type===2||type===3){
      g.quad([-.784,.123,.05],[-.574,.123,.05],[-.623,-.081,.05],[-.729,-.081,.05],body);
      b(-.676,.139,.052,.251,.034,.013,ink);
      b(-.676,.047,.058,.169,.031,.012,ink);
    }else{
      for(let j=0;j<6;j++){
        const a=j*PI/3;
        g.rod([-.678,.037,.049],[-.678+.177*cos(a),.037+.177*sin(a),.049],.008,.009,body,4);
      }
    }
    g.pose();
    const X=k*.49;
    b(X,1.702,2.301,.928,1.218,.051,black);
    b(X,1.702,2.335,.891,1.182,.032,color);
    b(X,1.741,2.359,.793,.924,.024,ink);
    b(X,1.445,2.379,.786,.073,.019,pop);
    g.label(brand,X,1.867,2.377,.733,.222,0,body,ink,'road');
    b(.092*k,1.349,2.378,.045,.435,.059,steel);
    b(.123*k,1.333,2.411,.167,.049,.039,black);
    b(.902*k,1.021,2.326,.134,.183,.046,'>#ea3641');
    for(const y of [1.291,2.197])b(.904*k,y,2.37,.146,.069,.047,steel);
    for(let j=0;j<3;j++)b(k*(.156+j*.211),2.435,1.235,.038,.018,1.726,steel);
  }
  if(detail){
    b(0,2.345,2.32,.648,.046,.046,'>#f34131');
    for(let j=-2;j<=2;j++)b(.287*j,2.233,-.243,.131,.047,.051,'*#f79844');
    // Folding bumper step with a non-slip strip.
    b(0,.351,2.38,1.734,.119,.223,black);
    b(0,.418,2.411,1.692,.024,.153,steel);
    for(let i=-3;i<=3;i++)b(i*.223,.437,2.41,.113,.016,.09,black);
  }
}

// Cut a real opening only for the short interval while the front door
// swings. Each paint and side is built at most once. The original body
// stays intact for the other cars, including their animated wheel ranges.
function openCabin(g,source,kind,side){
  const utility=utilityBody(kind),classic=kind==='classic';
  const roof=classic?.918:utility?1.703:1.373,belt=utility?1.106:.91;
  const front=classic?-.68:-.798,rear=classic?.623:.153;
  const planes=[
    v=>side*v[0]-(classic?.721:.041),v=>v[1]-(utility?.314:.271),
    v=>roof-v[1],v=>v[2]-front,v=>rear-v[2]
  ];
  if(!classic)planes.push(v=>v[2]-front-(v[1]-belt)*(utility?.817:1.021));
  const parts=source.parts||[],offsets=new Map();
  for(const [i,j] of parts){offsets.set(i,0);offsets.set(j,0)}
  const raw=source.raw;
  g.raw=new Float32Array(raw.length+25920);
  g.car=g.openCabin=true;g.roadster=classic;
  function append(v){
    if(g.n+v.length>g.raw.length){
      const old=g.raw;g.raw=new Float32Array(old.length*2);g.raw.set(old);
    }
    g.raw.set(v,g.n);g.n+=v.length;
  }
  function emit(points){
    for(let n=2;n<points.length;n++){
      append(points[0]);append(points[n-1]);append(points[n]);
    }
  }
  for(let i=0;i<source.n;i+=27){
    if(offsets.has(i/9))offsets.set(i/9,g.n/9);
    if(max(raw[i+2],raw[i+11],raw[i+20])<front||
       min(raw[i+2],raw[i+11],raw[i+20])>rear||
       max(raw[i]*side,raw[i+9]*side,raw[i+18]*side)<0){
      append(raw.subarray(i,i+27));continue;
    }
    let poly=[raw.subarray(i,i+9),raw.subarray(i+9,i+18),raw.subarray(i+18,i+27)];
    // Split once at each jamb. Emit the part outside the aperture and
    // pass the other part down, keeping winding, UVs and paint intact.
    for(const plane of planes){
      const keep=[],cut=[];
      let a=poly[poly.length-1],u=plane(a);
      for(const b of poly){
        const v=plane(b);
        if((u>=0)!==(v>=0)){
          const t=u/(u-v),mid=new Array(9);
          for(let j=0;j<9;j++)mid[j]=mix(a[j],b[j],t);
          keep.push(mid);cut.push(mid);
        }
        (v>=0?cut:keep).push(b);a=b;u=v;
      }
      if(keep.length>=3)emit(keep);
      if(cut.length<3)break;
      poly=cut;
    }
  }
  offsets.set(source.n/9,g.n/9);
  g.parts=parts.map(([i,j,...rest])=>[offsets.get(i),offsets.get(j),...rest]);
  const black='#161924',rubber='#24242c',steel=',#aeb4bc';
  const w=roadVehicles[kind].width,mid=(front+rear)/2;
  g.box(side*(w-.139),utility?.289:.244,mid,.316,.102,rear-front+.08,black);
  g.box(side*(w-.107),utility?.342:.299,mid,.136,.016,rear-front-.063,steel);
  if(!classic){
    const y=utility?.184:0,seat=kind==='taxi'?'#624336':utility?'#66483b':'#303b48';
    const leather=kind==='taxi'?'#996b4c':utility?'#926446':'#485669';
    const x=side*.437;
    g.box(0,.265,mid,w*1.746,.092,rear-front+.158,black);
    g.box(side*.063,.611,mid,.158,.719,.996,rubber);
    g.box(x,.423+y,-.084,.578,.244,.486,rubber);
    g.box(x,.537+y,-.117,.563,.121,.512,seat);
    g.box(x,.811+y,.115,.542,.572,.145,seat);
    g.box(x,.831+y,.036,.442,.39,.038,leather);
    for(let i=-3;i<=3;i++){
      g.box(x+i*.052,.605+y,-.176,.044,.031,.327,leather);
      g.box(x+i*.052,.846+y,.014,.045,.344,.021,seat);
    }
    for(const sign of [-1,1]){
      g.box(x+sign*.246,.818+y,.027,.074,.497,.174,leather);
      g.rod([x+sign*.093,1.052+y,.146],[x+sign*.093,1.178+y,.146],.013,.013,steel,7);
    }
    g.box(x,1.206+y,.146,.316,.196,.145,seat);
    g.box(x,.561+y,-.788,.789,.549,.168,rubber);
    g.box(x,.87+y,-.706,.777,.13,.311,black);
    g.box(x,.745+y,-.673,.525,.184,.072,'#373e4a');
    g.box(x,.763+y,-.627,.094,.029,.018,steel);
    if(side<0){
      g.rod([x,.742+y,-.764],[x,.967+y,-.509],.041,.036,black,9);
      for(let i=0;i<14;i++){
        const point=t=>[x+.193*cos(t*TAU/14),.961+y+.164*sin(t*TAU/14),-.498-.081*sin(t*TAU/14)];
        g.rod(point(i),point(i+1),.018,.018,rubber,6);
      }
      g.box(x,.961+y,-.503,.321,.056,.043,black);
    }
    // The upper trim stops below the roof rail.
    g.box(side*(w-.21),roof+.008,-.091,.134,.036,.505,black);
    g.box(side*(w-.161),belt*.619,rear,.217,belt*.664,.041,black);
    g.box(side*(w-.142),belt*.763,rear-.027,.071,.054,.023,steel);
  }
  g.raw=g.data.slice();
}
