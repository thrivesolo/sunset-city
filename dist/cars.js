// All dimensions in metres. The car's nose points down the negative Z axis.
function makeCar(g, kind, paint) {
  const gt = kind === 'sport', suv = kind === 'suv', cop = kind === 'police', taxi = kind === 'taxi';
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
    const arcs = gt ? 12 : 7;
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
      const count=gt?32:18, depth=gt?.277:.226, rad=tyre;
      g.animate(1, [sign*(face-depth*.5),rad,z], () => {
      const p=(x,r,a)=>[face+x,rad+rad*r*Math.cos(a),z+rad*r*Math.sin(a)];
      const hub=p(.002,0,0);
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
          ring(-.042,1,0,.694,rubber);
          t(p(0,.694,a),p(0,.694,c),hub,cop?black:edge);
        }
      }
      for(let i=0;i<5;i++){
        const a=i*2*Math.PI/5+.17;
        q(p(.008,.099,a-.44),p(.004,.701,a-.08),p(.004,.701,a+.12),p(.008,.099,a+.41),cop?edge:metal);
        if(gt) t(p(.006,.27,a+.05),p(.004,.699,a+.27),p(.004,.699,a+.36),chrome);
      }
      if(gt) {
        rod([face+.006,rad,z],[face+.015,rad,z],.068,.055,edge,7);
        for(let k=0;k<5;k++){
          const a=k*Math.PI*.4;
          b(face+.016,rad+.044*Math.sin(a),z+.044*Math.cos(a),.008,.013,.013,chrome);
        }
      }
      });
      if(gt)b(face-.008,rad,z+.157,.012,.207,.067,'#d5552a');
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
    both((q,t,rod,b) => {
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
      b(1.083,.954,-.681,.211,.095,.149,enamel,.17);
      b(1.082,.951,-.601,.18,.065,.013,glass,.17);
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
        q(shape(x,.788,.033),shape(x+.047,.788,.033),shape(x+.05,.803,.033),shape(x+.003,.803,.033),'#dfdedd');
      }
      q(shape(.862,.817,.036),shape(.923,.829,.036),shape(.978,.896,.037),shape(.942,.888,.037),ember);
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
      t([.778,.515,-2.308],[.828,.545,-2.308],[.747,.435,-2.309],bulb);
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
    const y=suv?1.807:cop?1.555:1.488;
    const lower=suv?1.099:.914, x=width-.148, r=x-.134;
    const start=suv?-1.07:-1.148, end=suv?2.213:1.558;
    const back=suv?1.83:.88;
    panel([-x,lower,start],[-r,y-.041,-.459],[r,y-.041,-.459],[x,lower,start],glass);
    panel([-x,lower,end],[x,lower,end],[r,y-.034,back],[-r,y-.034,back],darkGlass);
    box(0,y-.024,(back-.459)/2,2*r+.042,.067,back+.499,enamel);
    both((q,t,rod,b,sign) => {
      q([x,lower,start],[r,y-.041,-.459],[r,y-.034,back],[x,lower,end],darkGlass);
      q([x+.004,lower,start+.073],[r+.004,y-.044,-.432],[r+.005,y-.044,.036],[x+.004,lower,.065],glass);
      rod([x,lower,start],[r,y-.041,-.459],.036,.043,enamel,5);
      rod([x,lower,end],[r,y-.034,back],suv?.066:.093,.064,enamel,5);
      rod([x,lower,.092],[r,y-.042,.092],.029,.037,black,4);
      b(width-.002,lower+.027,-.702,.249,.116,.16,enamel,.126);
      if(suv) {
        b(r-.063,y+.045,.735,.064,.066,1.966,black);
        b(width-.039,.26,0,.179,.083,1.99,black);
      }
      if(cop) {
        b(.907,.6,.005,.044,.57,1.79,'#e9edf4');
        g.label('POLICE',.934*sign,.607,0,1.54,.392,sign*Math.PI/2,'#172544','#e9edf4');
      } else {
        const handleX=width-.043;
        for (let z of [-.178,.721])
          q([handleX,lower-.165,z-.083],[handleX,lower-.13,z-.083],
            [handleX,lower-.13,z+.083],[handleX,lower-.165,z+.083],metal);
      }
      const h=suv?1.01:.765;
      b(.666,h,2.275,.385,.16,.044,'#780f2b');
      b(.671,h+.029,2.299,.352,.064,.013,stop);
      b(.539,h-.043,2.299,.078,.042,.012,bulb);
      b(.795,h-.043,2.299,.092,.042,.012,amber);
      b(.56,suv?.87:.668,-2.305,.349,.148,.032,darkGlass);
      b(.554,suv?.872:.666,-2.325,.318,.084,.014,bulb);
    });
    box(0,suv?.852:.651,-2.303,.707,.219,.042,black);
    box(0,suv?.856:.653,-2.327,.703,.038,.024,metal);
    box(0,sill+.098,-2.266,width*1.643,.173,.112,black);
    box(0,sill+.083,2.246,width*1.765,.165,.117,black);
    box(0,suv?.768:.569,2.271,.468,.154,.025,'#dde0d4');
    const badge=cop?'CB 109':taxi?'CB CAB':suv?'CB 794':'CB 452';
    g.label(badge,0,suv?.768:.569,2.29,.45,.138,0,'#20242a','#fff6da');
    for(const s of [-1,1]){
      box(s*.338,suv?.768:.569,2.299,.092,.022,.021,chrome);
      g.rod([s*.799,.263,2.213],[s*.799,.263,2.319],.057,.055,metal,10);
      g.rod([s*.799,.263,2.319],[s*.799,.263,2.325],.042,.042,black,10);
    }
    for(let j=0;j<5;j++)box(0,(suv?.813:.603)+j*.029,-2.34,.628,.009,.011,',#787a80');
    box(0,suv?1.171:1.007,2.267,1.694,.022,.021,metal);
    if(taxi) {
      box(0,y+.09,.132,.711,.18,.286,'#fff0af');
      g.label('TAXI',0,y+.091,.28,.615,.169,0,'#151729','#ffdb54');
    }
    if(cop) box(0,1.588,.136,1.242,.071,.262,black);
  }
}

// Built in the hinge frame. Keeping the door separate lets entry and exit
// be interrupted without changing collisions, input ownership or wheel motion.
function doorGeometry(g,kind,color,side){
  const sport=kind==='sport',suv=kind==='suv',black='#1b2029',glass='+#203545';
  const base=kind==='taxi'?'#ffb821':color;
  const y=suv?1.099:sport?.811:.922,h=suv?1.776:sport?1.227:1.46;
  const width=sport?1.29:1.063;
  const a=[0,.247,.025],b=[0,.245,width],c=[.024*side,y,width-.052],d=[.01*side,y,0];
  const e=[-.031*side,h,.452],f=[-.031*side,h,width-.121];
  g.quad(a,b,c,d,'%'+base);g.quad(d,c,f,e,glass);
  g.box(-side*.044,y*.512+.13,width*.501,.079,y-.249,width-.051,'#22272c');
  g.box(-side*.091,y*.625,width*.593,.044,.081,.51,black);
  g.box(-side*.119,y*.654,width*.641,.034,.034,.172,',#abaeae');
  g.box(side*.026,y-.127,width-.157,.038,.038,.174,'%'+base);
  for(let [from,to] of [[d,e],[e,f],[f,c],[c,d]])g.rod(from,to,.018,.018,black,5);
}

