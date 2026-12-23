// Sunset Circuit • procedural audio. The game clock pumps the radio scheduler.
// Sample nearby wall faces using the same height and orientation as collision.
// Each reflection travels to the face and back. Crossfade between fixed delay
// lines to avoid pitch jumps at a doorway or when a wall leaves the view.
const reflectionRanges=[2.15,5.3,10.8,17.66,25.1,34.2];
function streetEcho(world,p,yaw,enclosed=false){
  const taps=reflectionRanges.map(()=>({level:0,balance:0}));
  function add(index,level,side){
    taps[index].level+=level;
    taps[index].balance+=level*side;
  }
  function reflect(d,level,side){
    let i=0;
    while(i<reflectionRanges.length-2&&d>reflectionRanges[i+1])i++;
    const w=clamp((d-reflectionRanges[i])/(reflectionRanges[i+1]-reflectionRanges[i]));
    add(i,level*(1-w),side);add(i+1,level*w,side);
  }
  const ear=p.y+1.44,cs=cos(yaw),sn=sin(yaw);
  if(underSpan(p)){
    // Concrete ceiling and a weaker second return via the water.
    const crossing=p.z>363&&keyway.nearest(p.x,p.z,12.24);
    const height=crossing?keySurface(crossing):deckLift(p.x+480);
    reflect(max(1.8,height-ear-.715),.191,0);
    reflect(max(2.1,2*height-1.31),.096,0);
  }else if(enclosed){
    reflect(2.518,.066,-.38);reflect(4.916,.051,.43);
  }
  if(!p.airborne||p.y<95){
    for(let i=0;i<16;i++){
      const dx=cos(i*PI/8),dz=sin(i*PI/8);
      trace:for(let d=.61;d<=34.5;d+=.673){
        const x=p.x+dx*d,z=p.z+dz*d;
        for(const face of world.near(x,z)){
          if(face.h<ear+.22||face.low>ear||face.w+face.d<1.83||
             abs(face.x-x)>face.w+.36||abs(face.z-z)>face.d+.36||
             !world.active(face)||boxGap(face,x,z)>.36**2)continue;
          const weight=.026*clamp((35-d)/7)/(1+.047*d);
          reflect(d,weight,(dx*cs+dz*sn)*.91);
          break trace;
        }
      }
    }
  }
  const total=taps.reduce((a,t)=>a+t.level,0);
  for(const t of taps){
    if(t.level)t.balance/=t.level;
    t.level*=min(1,.483/max(.001,total));
  }
  return taps;
}
function createSound() {
  let local,reflections=[],nextSample=0;
  const random=rng(566236);
  let intake,throat,contact,wind,squeal,skidTone,skidBand,passing,passGain,passNote;
  let rainfall,roof,patrol,uiBus,waterFilter,blades,wash,chop;
  let nextRain=0,nextBird=7,lastBlade=-1,lastStep=-1;
  let ctx, out, motor, rumble, tires, ocean, gust, siren, alarm, overtone, noise;
  let enabled = true, paused = false, vehicle = null, lastMix = -1, radio = null;
  let gear = 0, previousCar, shiftAt = -1, lastImpact = -1, lastHorn = -1;
  let lastDoor = -1, nextBeat = 0, tick = 0, suspended = true;
  const bound = (x, lo, hi) => Math.max(lo, Math.min(x, hi));
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  const gain = (dest, value = 0) => {
    const node = ctx.createGain();
    node.gain.value = value;
    node.connect(dest);
    return node;
  };
  function filter(dest, type, frequency, q = .7) {
    const node = ctx.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    node.connect(dest);
    return node;
  }
  function source(dest, wave, pitch, at) {
    let node;
    if (wave === 'noise') {
      node = ctx.createBufferSource();
      node.buffer = noise;
      node.loop = true;
      node.playbackRate.value = pitch;
    } else {
      node = ctx.createOscillator();
      node.type = wave;
      node.frequency.value = pitch;
    }
    node.connect(dest);
    node.start(at);
    return node;
  }
  const glide = (param, value, seconds = .05) =>
    param.setTargetAtTime(value, ctx.currentTime, seconds);
  function init() {
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Context) return;
    ctx = new Context();
    radio = null;
    suspended = true;
    lastImpact = lastHorn = lastDoor = shiftAt = -1;
    const limiter=ctx.createDynamicsCompressor();
    limiter.threshold.value=-10;limiter.knee.value=8;limiter.ratio.value=4.75;
    limiter.attack.value=.004;limiter.release.value=.16;
    limiter.connect(ctx.destination);
    waterFilter=filter(limiter,'lowpass',20600);
    out = gain(waterFilter);uiBus=gain(limiter,.45);
    noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = 2 * random() - 1;
    const now = ctx.currentTime;
    local=gain(out,1);
    reflections=[];nextSample=0;
    motor = gain(local);
    const pipes = filter(motor, 'lowpass', 440);
    // A slightly irregular pulse train gives a low exhaust note, with the
    // firing harmonics opening up as load climbs. No sample downloads.
    function exhaust(bank){
      const re=new Float32Array(29),im=new Float32Array(29);
      const pulses=bank?[0,.251,.626,.874]:[0,.129,.497,.75];
      for(let k=1;k<re.length;k++){
        for(let j=0;j<pulses.length;j++){
          const phase=2*Math.PI*k*(pulses[j]+.009*j);
          const strength=(j===0?1:.79)*Math.exp(-k*.114);
          re[k]+=Math.cos(phase)*strength;im[k]+=Math.sin(phase)*strength;
        }
      }
      const node=ctx.createOscillator();
      node.setPeriodicWave(ctx.createPeriodicWave(re,im));
      node.frequency.value=25;node.connect(gain(pipes,.59));node.start(now);return node;
    }
    rumble=[exhaust(0),exhaust(1),source(gain(pipes,.31),'sine',59,now),
      source(gain(pipes,.091),'triangle',119,now),source(gain(pipes,.036),'sine',314,now)];
    rumble.filterNode=pipes;
    // Three blades modulate the filtered rotor wash independently of
    // engine rpm. Also audible as a called flight comes in over the pad.
    wash=gain(out);blades=gain(wash,.46);
    source(filter(blades,'bandpass',254,.86),'noise',.798,now);
    source(gain(blades,.285),'sine',48.64,now);
    chop=source(gain(blades.gain,.437),'sine',16.2,now);
    intake=gain(out);
    throat=filter(intake,'bandpass',340,.91);source(throat,'noise',.57,now);
    tires=gain(out);
    contact=filter(tires,'bandpass',710,.51);
    source(contact,'noise',.97,now);
    wind=gain(out);source(filter(wind,'lowpass',772),'noise',.86,now);
    squeal=gain(local);
    skidTone=source(gain(squeal,.168),'sine',712,now);
    skidBand=filter(squeal,'bandpass',1715,3.7);source(skidBand,'noise',1.27,now);
    const stereo=dest=>{
      if(!ctx.createStereoPanner)return {input:dest,pan:null};
      const input=ctx.createStereoPanner();input.connect(dest);
      return {input,pan:input.pan};
    };
    // Only near-field sounds pass through the street. Keep music, alerts
    // and distant ambience clear. There is no feedback path or recording.
    if(ctx.createDelay){
      const send=filter(out,'highpass',103);
      const high=filter(send,'lowpass',3570);
      for(const distance of reflectionRanges){
        const placement=stereo(high),level=gain(placement.input);
        const delay=ctx.createDelay(.25);
        delay.delayTime.value=distance*2/343;
        local.connect(delay);delay.connect(level);
        reflections.push({volume:level.gain,pan:placement.pan});
      }
    }
    passing=stereo(out);passGain=gain(passing.input);
    source(filter(passGain,'bandpass',981,.64),'noise',1.48,now);
    passNote=source(gain(filter(passGain,'lowpass',400),.24),'triangle',67,now);
    ocean=gain(out);
    gust=filter(ocean,'lowpass',980);
    source(gust,'noise',.71,now);
    source(filter(ocean,'bandpass',2480,.8),'noise',1.17,now);
    rainfall=gain(out);
    for(const side of [-1,1]){
      const rainChannel=stereo(rainfall);
      if(rainChannel.pan)rainChannel.pan.value=side*.76;
      source(filter(rainChannel.input,'highpass',1180),'noise',side<0?.85:1.19,now);
    }
    roof=filter(gain(rainfall,.69),'bandpass',710,1.26);
    source(roof,'noise',.611,now);
    patrol=stereo(out);siren=gain(patrol.input);
    alarm=source(siren,'sine',620,now);
    overtone=source(gain(siren,.13),'sine',1240,now);
  }
  function unlock() {
    try {
      if (!ctx || ctx.state === 'closed') init();
      if (!ctx || !out) return;
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      lastMix = -1;
    } catch (_) {
      // A partially supported context must not leave an incomplete mixer active.
      out = null;
    }
  }
  function voice(bus, at, wave, pitch, volume, duration, attack = .005, slide, cut) {
    const env = gain(bus);
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(volume, at + attack);
    env.gain.exponentialRampToValueAtTime(.00001, at + duration);
    const dest = cut ? filter(env, cut < 0 ? 'highpass' : 'lowpass', Math.abs(cut)) : env;
    const node = source(dest, wave, pitch, at);
    if (slide) {
      node.frequency.setValueAtTime(pitch, at);
      node.frequency.exponentialRampToValueAtTime(slide, at + duration * .62);
    }
    node.stop(at + duration + .01);
    node.onended = () => {
      node.disconnect();
      if (cut) dest.disconnect();
      env.disconnect();
    };
  }
  function audible() {
    return ctx && out && ctx.state === 'running' && enabled && !paused;
  }
  function hail(pan){
    if(!audible())return;
    const now=ctx.currentTime,bus=ctx.createStereoPanner?ctx.createStereoPanner():out;
    if(bus!==out){bus.pan.value=bound(-pan,-1,1);bus.connect(out)}
    for(const t of [0,.36]){
      voice(bus,now+t,'sawtooth',166,.071,.254,.034,161,723);
      voice(bus,now+t,'sawtooth',213,.056,.242,.026,208,712);
    }
  }
  function chirp(volume,pan){
    if(!audible())return;
    const now=ctx.currentTime,bus=ctx.createStereoPanner?ctx.createStereoPanner():local;
    if(bus!==local){bus.pan.value=bound(pan*.85,-1,1);bus.connect(local)}
    for(const t of [0,.165]){
      voice(bus,now+t,'sawtooth',409,volume*.052,.129,.013,417,1891);
      voice(bus,now+t,'sawtooth',512,volume*.041,.137,.014,520,1737);
    }
  }
  function horn() {
    if (!audible() || !vehicle || ctx.currentTime - lastHorn < .18) return;
    const now = lastHorn = ctx.currentTime;
    const low=vehicle==='boat'?132:vehicle==='van'?222:vehicle==='suv'?303:353;
    voice(local, now, 'sawtooth', low, .125, .47, .045, low - 4, 1600);
    voice(local, now + .012, 'sawtooth', low * 1.245, .1, .44, .045, low * 1.23, 1850);
  }
  function impact(force=.6,kind='wall',pan=0,scrape=0){
    if(!audible()||ctx.currentTime-lastImpact<.094)return;
    const now=lastImpact=ctx.currentTime,f=bound(force,0,1),v=.046+.355*f;
    const soft=kind==='body'||kind==='step',drop=kind==='landing';
    const bus=ctx.createStereoPanner?ctx.createStereoPanner():local;
    if(bus!==local){bus.pan.value=bound(pan*.67,-1,1);bus.connect(local)}
    // Give the load-bearing thump a centre, then locate tearing metal,
    // grit and the separate little contacts of fragments on the road.
    voice(local,now,'sine',soft?87:drop?104:127,v,soft?.23:.32,.003,soft?51:34);
    voice(bus,now,'noise',.79+random()*.19,v,.19,.002,null,soft?700:drop?1150:2010);
    if(soft){
      voice(bus,now+.043,'noise',.62,v*.48,.21,.008,null,1328);
    }else if(drop){
      voice(bus,now+.063,'sine',94,v*.69,.23,.008,47);
      voice(bus,now+.094,'noise',1.3,v*.4,.29,.016,null,1841);
    }else{
      const tearing=kind==='scrape'?1:bound(scrape/26,0,1);
      const pitch=kind==='metal'?328:214;
      voice(bus,now+.026,'triangle',pitch,v*.34,.244,.004,pitch*.41);
      if(tearing>.12){
        voice(bus,now+.009,'noise',1.2,v*.49*tearing,.45,.015,null,-1705);
        voice(bus,now+.03,'sawtooth',718+random()*161,.043*tearing,.328,.024,279,1420);
      }
      if(f>.23){
        voice(bus,now+.016,'noise',.84,v*.63,.235,.002,null,-3123);
        voice(bus,now+.078,'triangle',161,v*.39,.34,.004,67);
      }
      if(f>.52)for(let j=0;j<7;j++){
        const t=now+.045+random()*.37,frequency=1320+random()*3320;
        voice(bus,t,'sine',frequency,v*.037,.09,.002,frequency*.87);
        voice(bus,t,'noise',1.47,v*.106,.08,.002,null,-2950);
      }
    }
  }
  function indicator(on){
    if(!audible())return;
    const t=ctx.currentTime;
    voice(out,t,'sine',on?937:724,.041,.034,.001,on?581:366);
    voice(out,t,'noise',1,.044,.021,.001,null,on?3491:2910);
  }
  function parking(clearance,side){
    if(!audible())return;
    const freq=clearance<.54?1081:877;
    voice(out,ctx.currentTime,'sine',freq,.07,clearance<.54?.105:.073,.006,freq+side*15);
  }
  function roadKnock(amount,side,joint){
    if(!audible())return;
    const now=ctx.currentTime,volume=(joint?.173:.228)*bound(amount,0,1);
    voice(out,now,'sine',joint?128:93,volume,.124,.002,joint?73:41);
    voice(out,now,'noise',1.12+.08*side,.61*volume,.082,.002,null,joint?1906:930);
  }
  function door(volume=1) {
    if (!audible() || ctx.currentTime - lastDoor < .17) return;
    const now = lastDoor = ctx.currentTime;
    voice(local, now, 'noise', 1.3, volume*.1, .046, .001, null, 3200);
    voice(local, now + .092, 'sine', 143, volume*.22, .18, .003, 51);
    voice(local, now + .096, 'noise', .79, volume*.18, .12, .002, null, 1300);
  }
  function footstep(surface,run,wet=false){
    if(!audible()||ctx.currentTime-lastStep<.098)return;
    const now=lastStep=ctx.currentTime;
    const f=.91+random()*.18,v=run?.215:.137;
    if(surface==='swim'){
      voice(local,now,'noise',.53*f,.16,.44,.037,null,2140);
      voice(local,now+.041,'noise',1.04,.086,.225,.034,null,4920);
      voice(local,now+.038,'sine',202*f,.043,.131,.011,81);
      return;
    }
    if(surface==='mat'){
      voice(local,now,'sine',109*f,.077,.126,.004,61);
      voice(local,now+.022,'noise',.81,v*.69,.121,.005,null,1872);
      voice(local,now+.047,'sine',695*f,.013,.074,.014,879);
      return;
    }
    if(wet){
      voice(local,now+.012,'noise',.914*f,v*.63,.095,.006,null,5694);
      voice(local,now+.035,'noise',.761*f,v*.46,.214,.042,null,2952);
      voice(local,now+.044,'sine',431*f,.022,.114,.004,831);
    }
    if(surface==='metal'){
      voice(local,now,'noise',1.33,v*.624,.071,.004,null,3267);
      voice(local,now,'sine',179*f,.085,.128,.004,106);
      for(const k of [1,1.416,2.812]){
        voice(local,now+.009,'sine',418*k*f,.027/k,.249,.003);
        voice(local,now+.093,'sine',418*k*f,.008/k,.179,.007);
      }
      return;
    }
    const soft=surface==='sand'||surface==='grass';
    const cut=surface==='sand'?1604:soft?3076:surface==='paving'?4050:2687;
    voice(local,now,'sine',f*(soft?88:135),v*.51,.085,.004,54*f);
    voice(local,now+.006,'noise',f,v,soft?.261:.109,.002,null,cut);
    voice(local,now+(run?.041:.074),'noise',f*1.13,v*.473,.2,.003,null,cut*1.49);
  }
  function buoy(level){
    if(!audible())return;
    const now=ctx.currentTime;
    for(const [note,gain] of [[301,.181],[602,.116],[811,.069],[1593,.03]]){
      voice(out,now,'sine',note,level*gain,2.271,.004);
      voice(out,now+.037,'sine',note*1.003,level*gain*.717,2.115,.008);
    }
  }
  function reel(type){
    if(!audible())return;
    const now=ctx.currentTime;
    if(type==='cast'){
      voice(out,now,'noise',1.961,.197,.346,.035,null,2435);
      voice(out,now+.037,'sine',408,.026,.33,.014,128);
    }else if(type==='pull'){
      const f=.94+.121*random();
      voice(out,now,'noise',1.4,.063,.036,.001,null,4950);
      voice(out,now,'sine',1745*f,.024,.032,.002,824*f);
    }else if(type==='strike'){
      footstep('swim',true);
      voice(uiBus,now,'sine',864,.142,.43,.002,910);
      voice(uiBus,now+.1,'sine',1153,.11,.511,.002,1238);
    }else{
      voice(out,now,'noise',.74,.121,.115,.002,null,3691);
      voice(out,now,'sine',1083,.086,.295,.001,126);
    }
  }
  let lastRail=-1;
  function pin(kind,index=0){
    if(!audible())return;
    const now=ctx.currentTime;
    if(kind==='rail'&&now-lastRail<.069)return;
    const bell=(pitch,length=.147,amp=.073,start=0)=>{
      voice(uiBus,now+start,'sine',pitch,amp,length,.002);
      voice(uiBus,now+start,'sine',pitch*2.518,amp*.265,length*.69,.001);
    };
    if(kind==='flip'||kind==='rubber'||kind==='rail'||kind==='kick'){
      lastRail=now;
      const hit=kind==='flip'||kind==='kick';
      voice(out,now,'noise',1,hit?.072:.031,hit?.082:.04,.002,null,hit?1847:3104);
      voice(out,now,'sine',hit?193:357,hit?.097:.041,.052,.001,hit?43:101);
    }else if(kind==='launch'){
      voice(out,now,'noise',1.4,.072,.27,.006,null,3883);
      voice(out,now,'triangle',91,.099,.17,.002,626);
    }else if(kind==='hit')bell([988,1319,1175,784,1175,880,1047,659,587][index]);
    else if(kind==='lane')bell(1174*pow(2,index/4),.261);
    else if(kind==='tilt'||kind==='lost')voice(uiBus,now,'triangle',kind==='tilt'?193:476,.17,.407,.003,62);
    else{
      const line=kind==='jackpot'?[523,659,784,1046,1318,1568,2093]:kind==='save'?[988,1318,988]:[587,739,880,1174];
      line.forEach((n,i)=>bell(n,.253,.051,i*.062));
    }
  }
  function drink(kind){
    if(!audible())return;
    const now=ctx.currentTime;
    if(kind==='glass'){
      for(const note of [1198,1957,3021])
        voice(uiBus,now,'sine',note,.023,.187+.107*random(),.002);
    }else for(let i=0;i<9;i++)
      voice(uiBus,now+i*.038,'sine',423+random()*454,.011,.043,.012,829+random()*413);
  }
  function swing(power){
    if(!audible())return;
    const now=ctx.currentTime+.037;
    voice(local,now,'noise',1.18,.094*power,.163,.053,null,947);
    voice(local,now+.035,'noise',.64,.037*power,.121,.042,null,2366);
  }
  function guard(pan,timed){
    if(!audible())return;
    const t=ctx.currentTime,bus=ctx.createStereoPanner?ctx.createStereoPanner():local;
    if(bus!==local){bus.pan.value=bound(pan,-1,1);bus.connect(local)}
    // A flat palm against fabric has a brighter attack and much less
    // bass than an unguarded body hit.
    voice(bus,t,'noise',1.24,timed?.154:.131,.112,.002,null,2827);
    voice(bus,t+.009,'sine',timed?203:155,.093,.115,.005,87);
    voice(bus,t+.05,'noise',.72,.064,.184,.012,null,991);
  }
  function gymBell(finish=false){
    if(!audible())return;
    const now=ctx.currentTime;
    // Short inharmonic partials from the rim of the bell.
    for(let j=0;j<(finish?2:1);j++){
      const t=now+j*.196;
      voice(local,t,'noise',1.72,.064,.041,.001,null,2596);
      for(const [frequency,level,fall] of [[782,.052,1.29],[793,.038,.921],[1618,.024,.68],[2216,.016,.438],[3131,.008,.316]])
        voice(local,t,'sine',frequency,level,fall,.002);
    }
  }
  function heavyBag(power,pan){
    if(!audible())return;
    const t=ctx.currentTime,bus=ctx.createStereoPanner?ctx.createStereoPanner():local;
    if(bus!==local){bus.pan.value=bound(pan,-1,1);bus.connect(local)}
    const v=bound(power,.07,1.28);
    // A leather thump, then the hanging chain takes up the load.
    voice(bus,t,'sine',121,.218*v,.22,.002,43);
    voice(bus,t,'noise',.842,.241*v,.173,.002,null,1090);
    voice(bus,t+.011,'noise',1.23,.096*v,.096,.008,null,3534);
    for(let j=0;j<3;j++){
      const at=t+.052+j*.041+.013*random();
      voice(bus,at,'sine',1841+1176*random(),.014*v,.119,.002);
      voice(bus,at,'noise',1.43,.033*v,.068,.004,null,-3298);
    }
  }
  function scuff(dx,dz,heading){
    if(!audible())return;
    const bus=ctx.createStereoPanner?ctx.createStereoPanner():local;
    if(bus!==local){bus.pan.value=bound((dx*Math.cos(heading)+dz*Math.sin(heading))*.48,-1,1);bus.connect(local)}
    const t=ctx.currentTime;
    voice(bus,t,'noise',.932+random()*.212,.056,.141,.025,null,1489);
    voice(bus,t+.073,'sine',132,.042,.091,.004,76);
  }
  function checkout(sale){
    if(!audible())return;
    const now=ctx.currentTime;
    if(sale){
      voice(local,now,'sine',1642,.037,.069,.005);
      voice(local,now+.069,'sine',2282,.026,.087,.004);
    }else{
      voice(local,now,'noise',.88,.069,.27,.015,null,1603);
      voice(local,now+.086,'sine',1212,.057,.466,.005);
      voice(local,now+.196,'noise',.71,.118,.098,.009,null,846);
      voice(local,now+.214,'triangle',158,.078,.092,.011,67);
    }
  }
  function pocket(){
    if(!audible())return;
    const now=ctx.currentTime;
    voice(local,now,'noise',1.46,.053,.264,.028,null,3654);
    for(const [i,hz] of [1293,1759,2137].entries()){
      voice(uiBus,now+.054*i,'sine',hz,.06,.216);
      voice(uiBus,now+.054*i,'sine',hz*1.47,.014,.129);
    }
  }
  function radioCall(direct){
    if(!audible())return;
    const now=ctx.currentTime;
    voice(uiBus,now,'noise',1.08,.069,.172,.003,null,2263);
    voice(uiBus,now+.019,'sine',direct?873:681,.086,.196,.006);
    voice(uiBus,now+.132,'sine',direct?614:891,.068,.153,.006);
    voice(uiBus,now+.263,'noise',.912,.049,.208,.012,null,1732);
    voice(uiBus,now+.448,'noise',1.073,.062,.103,.003,null,2041);
  }
  function cue(id){
    if(!audible())return;
    const now=ctx.currentTime;
    const notes={count:[60],go:[72,79],gate:[74,81],finish:[64,69,73,76,81],arrive:[71,78],bank:[67,71],best:[67,71,78,83]};
    const seq=notes[id];
    if(!seq)return;
    for(let j=0;j<seq.length;j++){
      const freq=hz(seq[j]),t=now+j*(id==='finish'?.093:.062);
      voice(uiBus,t,'sine',freq,id==='gate'?.076:.108,id==='count'?.385:.62,.007);
      voice(uiBus,t+.003,'sine',freq*2.008,.019,.3,.011);
    }
  }
  function edgeSounds(now,state,shore,rev){
    if(vehicle&&vehicle===previousCar&&state.gear>1&&state.gear>gear&&now-shiftAt>.167){
      shiftAt=now;
      // Transmission clunk and a brief overrun as the throttle closes.
      voice(out,now,'sine',118,.109,.141,.005,55);
      voice(out,now+.018,'noise',.713,.12,.151,.003,null,950);
      if(vehicle==='sport'&&state.throttle>.69){
        voice(out,now+.072,'noise',.53,.095,.099,.002,null,1300);
        voice(out,now+.067,'sine',85,.104,.125,.006,32);
      }
    }
    gear=state.gear;previousCar=vehicle;
    const blade=Math.floor((state.time||0)*5.09/Math.PI);
    if(state.cabin&&state.rain&&blade!==lastBlade&&lastBlade>=0&&!state.reduceMotion){
      voice(out,now,'noise',.617,.045,.438,.067,null,956);
      voice(out,now,'sine',202,.011,.178,.018,114);
    }
    lastBlade=blade;
    if(state.rain&&now>=nextRain){
      nextRain=now+.067+random()*.26;
      voice(out,now,'noise',.93+random(),.019+random()*.029,.055,.003,null,3207);
    }
    if(now>=nextBird&&shore>.53&&!state.rain&&state.day&&rev<.39){
      nextBird=now+8+random()*18;
      const f=670+random()*160;
      const v=shore*(vehicle?.012:.027);
      voice(out,now,'sine',f,v,.521,.069,f*1.57);
      voice(out,now+.176,'sine',f*1.42,.91*v,.667,.066,f*.84);
      voice(out,now+.217,'triangle',f*2.86,.18*v,.58,.092,f*1.68);
    }
  }
  // Each row contains bass, three chord tones and an eight-bar melodic motif.
  const sunset = [
    [42, 57, 61, 68, 76, 73, 69], [38, 54, 61, 64, 73, 69, 68],
    [33, 56, 61, 64, 71, 73, 76], [40, 56, 59, 64, 68, 71, 73],
    [42, 57, 61, 68, 76, 78, 80], [38, 54, 61, 64, 81, 76, 73],
    [33, 56, 61, 64, 71, 69, 73], [40, 56, 59, 64, 68, 66, 64]
  ];
  const lagoon = [
    [43, 54, 59, 62, 74, 71, 69], [35, 54, 57, 62, 71, 69, 66],
    [33, 55, 60, 64, 67, 69, 72], [38, 54, 60, 64, 69, 66, 64],
    [43, 54, 59, 62, 74, 76, 78], [35, 54, 57, 62, 81, 78, 74],
    [33, 55, 60, 64, 76, 72, 71], [38, 54, 60, 64, 69, 67, 66]
  ];
  function step(at, index, tropical) {
    const bus = radio.bus, bar = (index >> 4) % 8, part = index % 16;
    const chord = (tropical ? lagoon : sunset)[bar];
    if (part % (tropical ? 4 : 8) === 0 || (!tropical && part === 11))
      voice(bus, at, 'sine', 135, .31, .29, .003, 39);
    if (part === 4 || part === 12)
      voice(bus, at, 'noise', .9, .095, .19, .004, null, -1040);
    if (part % 4 === 2 || (tropical && part % 4 === 3))
      voice(bus, at, 'noise', 1.22, part % 2 ? .024 : .05, .1, .001, null, -6400);
    if ((tropical ? [0, 3, 6, 10, 14] : [0, 4, 6, 8, 12, 14]).includes(part))
      voice(bus, at, 'triangle', hz(chord[0] + (part === 14 ? 7 : 0)), .24, .45, .01);
    if (tropical ? part === 2 || part === 10 : part === 0) {
      for (let i = 1; i < 4; i++)
        voice(bus, at + .013 * i, 'triangle', hz(chord[i]), .076,
          tropical ? .76 : 3.8, tropical ? .014 : .31);
    }
    const slot = (tropical ? [1, 7, 12] : [2, 8, 11]).indexOf(part);
    if (slot !== -1) {
      const note = hz(chord[4 + slot]);
      voice(bus, at, 'sine', note, .087, tropical ? .66 : 1.2, .013);
      voice(bus, at + .004, 'triangle', note * 2.003, .025, .24, .005);
      voice(bus, at + (tropical ? .39 : .48), 'sine', note, .023, .74, .026);
    }
  }
  function schedule(station, now) {
    if (radio && radio.id !== station) {
      const old = radio.bus;
      glide(old.gain, 0, .035);
      setTimeout(() => old.disconnect(), 300);
      radio = null;
    }
    if (!station) return;
    if (!radio) {
      radio = {id:station, bus:gain(out)};
      glide(radio.bus.gain, .46, .12);
      tick = 0;
      nextBeat = now + .02;
    }
    const span = 15 / (station === 2 ? 114 : 93);
    if (nextBeat < now - span) nextBeat = now + .01;
    while (nextBeat < now + .16) {
      step(Math.max(now, nextBeat), tick++, station === 2);
      nextBeat += span;
    }
  }
  function update(state) {
    vehicle = state.vehicle;
    enabled = state.enabled !== false;
    paused = !!state.paused;
    if (!ctx || !out || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if(state.hidden||!enabled){if(uiBus.gain.value!==0)uiBus.gain.value=0}
    else if(uiBus.gain.value===0)uiBus.gain.value=.45;
    if (suspended !== (!enabled || paused)) {
      suspended = !enabled || paused;
      glide(out.gain, suspended ? 0 : .51, suspended ? .009 : .045);
      lastMix = -1;
    }
    if (suspended || now - lastMix < .024) return;
    lastMix = now;
    glide(waterFilter.frequency,state.submerged?326+90*Math.sin(now*1.36):20600,.116);
    if(reflections.length&&state.world&&state.listener&&now>=nextSample){
      nextSample=now+.087;
      const taps=streetEcho(state.world,state.listener,state.yaw,state.enclosed);
      for(let i=0;i<reflections.length;i++){
        const {volume,pan}=reflections[i];
        glide(volume,taps[i].level*(state.cabin?.347:state.submerged?0:1),.069);
        if(pan)glide(pan,taps[i].balance,.083);
      }
    }
    const speed=bound(state.speed||0,0,60);
    const power=bound(Number(state.throttle)||0,0,1),wanted=bound(state.police||0,0,5);
    const boat=vehicle==='boat',cabin=state.cabin,wet=state.wet||0;
    const rev=boat?bound(((state.rpm||795)-795)/(state.plane?2045:state.runabout?5475:3955),0,1):bound(((state.rpm||876)-876)/6494,0,1);
    const factor=boat?(state.plane?1.133:state.runabout?1.241:.772):vehicle==='bike'?1.468:vehicle==='classic'?.872:vehicle==='van'?.772:vehicle==='suv'?.94:vehicle==='sport'?1.07:1;
    const pitch=factor*(27.1+rev*87.3+power*1.41+.43*Math.sin(now*21.6)+.23*Math.sin(now*13.8));
    const shore=bound(1-(state.distanceToSea??300)/138,0,1)*(state.indoor?.16:1);
    edgeSounds(now,state,shore,rev);
    const shifting=state.shift>0||now-shiftAt<.09;
    glide(wash.gain,(state.tern||0)*(state.cabin?.264:.54),.053);
    glide(chop.frequency,11.47+5.72*(state.rotor||state.tern||0),.156);
    const ratios=state.rotor?[.438,.904,1.891,5.282,7.913]:state.plane?[.526,1,1.501,2.991,4.52]:[1,1.004,2.002,3.01,8.003];
    rumble.forEach((node,i)=>glide(node.frequency,pitch*ratios[i],shifting?.033:.047));
    glide(rumble.filterNode.frequency,(239+rev*459+power*657)*(cabin?.72:1));
    glide(motor.gain,vehicle?(.118+rev*.083+power*.112)*(shifting?.51:1)*(cabin?.775:1):0,.031);
    glide(throat.frequency,274+rev*1003);
    glide(intake.gain,vehicle&&!boat?rev*.055+power*.061:0);
    const rough=state.surface==='sand'||state.surface==='grass';
    const hull=boat&&!state.paved;
    const slip=boat?0:bound(state.slip||0,0,1);
    glide(contact.frequency,rough?459:hull?1459+speed*34+state.slam*549:855+speed*15+wet*884,.17);
    glide(tires.gain,vehicle&&!state.aloft?Math.min(1,speed/35)*(hull?.24+state.slam*.161:state.paved?.128+wet*.093:rough?.198:.084+wet*.075)*(cabin?.56:1):0);
    glide(wind.gain,Math.pow(speed/60,1.75)*(state.aloft?cabin?.168:.327:cabin?.071:.133),.143);
    glide(squeal.gain,vehicle&&!rough?slip*.174*bound(speed/8+(state.burnout||0),0,1):0,.036);
    glide(skidBand.frequency,1560+Math.sin(now*22)*118-slip*328,.041);
    glide(skidTone.frequency,691+speed*6.34+Math.sin(now*12.2)*22+Math.sin(now*29.4)*26,.025);
    const proximity=Math.pow(bound(1-(state.nearest??60)/26,0,1),2);
    if(passing.pan)glide(passing.pan,state.pan||0,.069);
    glide(passGain.gain,proximity*(.057+.137*bound((state.relative||0)/36,0,1))*(cabin?.47:1),.077);
    glide(passNote.frequency,86+bound((state.closing||0)*1.09,-46,46),.086);
    const wave=Math.sin(now*.79)*.32+Math.sin(now*1.18)*.13;
    glide(gust.frequency,1020+760*wave,.19);
    glide(ocean.gain,shore*(.7+wave)*(vehicle?.068:.159)*(cabin?.39:1),.25);
    glide(rainfall.gain,((state.rain||0)+(state.spray||0)*2.33)*(state.indoor?.008:cabin?.024:.054),.28);
    glide(roof.frequency,cabin?621:1770,.22);
    const wail=756+252*Math.sin(now*(wanted>2?5.6:3.3));
    glide(alarm.frequency,wail,.025);glide(overtone.frequency,wail*2,.025);
    const closeness=bound(1-(state.patrolDistance??90)/113,0,1);
    glide(siren.gain,wanted?(.006+.039*closeness)*(cabin?.68:1):0,.2);
    if(patrol.pan)glide(patrol.pan,state.patrolPan||0,.113);
    schedule(state.record||(vehicle&&(state.station===1||state.station===2)?state.station:0),now);
  }
  return {unlock,update,horn,chirp,hail,radioCall,checkout,pocket,swing,guard,scuff,gymBell,heavyBag,impact,indicator,parking,roadKnock,door,step:footstep,reel,cue,buoy,drink,pin};
}
