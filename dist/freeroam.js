'use strict';
// Distance in metres. The profile contains only local play statistics.
// Select known keys so older or malformed saves cannot change game logic.
function driverHistory(saved){
  const data={cash:25,taken:0,loots:0,hits:0,stores:0,snacks:0,bestChain:0,bestDrift:0,bestJump:0,drive:0,walk:0,sail:0,fares:0,tips:0,rescues:0,rescuePay:0,cleanRescues:0,discs:0,deepest:0,flight:0,peakHeight:0,landings:0,softLandings:0,stripLandings:0,airTaxis:0,washes:0,breaks:0,surfBest:0,surfLong:0,surfRides:0,bestArrival:0,catches:0,species:0,bestFish:0,visits:0,lookouts:0,pinBest:0,pinGames:0,motorcycle:0,bestWheelie:0};
  for(let k of Object.keys(data)){
    const n=saved?.[k];
    if(Number.isFinite(n)&&n>=0&&n<=1e9)data[k]=n;
  }
  data.cash=min(99999999,floor(data.cash));
  for(const key of ['taken','loots','hits','stores','snacks'])data[key]=floor(data[key]);
  data.pinBest=min(9999999,floor(data.pinBest));data.pinGames=floor(data.pinGames);
  data.airTaxis=floor(data.airTaxis);data.washes=floor(data.washes);
  data.stripLandings=floor(data.stripLandings);data.bestArrival=min(100,floor(data.bestArrival));
  data.breaks=floor(data.breaks)&31;
  data.surfRides=floor(data.surfRides);data.surfBest=floor(data.surfBest);
  data.lookouts=floor(data.lookouts)&7;
  data.species=floor(data.species)&15;
  data.discs=floor(data.discs)&allDiscs;
  return data;
}

// Score by real distance along the track. A short confirmation period after
// landing gives a collision time to break the chain before it can be banked.
function stuntMeter(profile,sound){
  const window=1.65;
  const meter={show:false,fill:0,score:0,combo:1,label:'',meters:0,record:false,dirty:false};
  let owner,air=null,slide=0,sign=0,points=0,time=0,cooldown=0,flash=0,jump=0,drift=0;
  function reset(keep=false){
    sign=points=time=jump=drift=slide=0;air=null;
    if(!keep){
      meter.show=meter.record=false;meter.combo=1;meter.score=meter.fill=meter.meters=flash=0;
    }
  }
  function crash(force){
    if(force<4.15)return;
    if(points>=72||air){
      meter.show=true;meter.label='Chain broken';meter.score=0;meter.fill=meter.meters=0;
      meter.record=false;flash=.955;reset(true);
    }else reset();
    cooldown=.647;
  }
  function bank(){
    if(points<72){reset();return}
    meter.record=meter.score>profile.bestChain;
    profile.bestChain=max(meter.score,profile.bestChain);
    profile.bestJump=max(jump,profile.bestJump);
    profile.bestDrift=max(drift,profile.bestDrift);
    meter.label=meter.record?'Personal best':'Chain banked';
    meter.fill=1;meter.dirty=true;meter.show=true;
    sound.cue?.(meter.record?'best':'bank');
    flash=2.27;reset(true);
  }
  function gain(value,label,meters,fresh=false){
    if(flash>0)reset();
    if(points>0&&fresh)meter.combo=min(5,meter.combo+1);
    points+=value*meter.combo;
    meter.score=round(points);meter.label=label;meter.meters=meters;
    meter.show=points>=72||label==='In flight';
    time=window;meter.fill=1;
  }
  function step(c,dt){
    if(c!==owner){reset();owner=c;cooldown=0}
    if(!c)return;
    if(flash>0){
      flash-=dt;
      if(flash<=0)reset();
    }
    if(cooldown>0){cooldown-=dt;return}
    if(c.airborne&&c.speed>4.8){
      if(!air&&c.y>1.63&&c.vy>.45){
        air={x:c.x,z:c.z};slide=sign=0;
        gain(0,'In flight',0);
      }
      if(air){
        meter.meters=range2D(air,c);return;
      }
    }else if(air){
      const distance=range2D(air,c);air=null;
      if(c.speed<3.7||distance<2.8){crash(5);return}
      jump=max(jump,distance);
      gain(100+21*distance,'Jump',distance,true);
      return;
    }
    if(c.kind==='bike'&&c.wheelRun>0&&!c.airborne){
      const d=dt*max(0,c.speed);
      gain(8.34*d,'Wheelie',c.wheelRun,c.wheelRun<=d+.001);
      return;
    }
    const angle=abs(c.drift);
    const sliding=!c.airborne&&c.speed>6.25&&angle>.236&&c.surface!=='sand'&&c.surface!=='grass';
    if(sliding){
      const direction=Math.sign(c.drift),fresh=direction!==sign;
      if(fresh)slide=0;
      const travel=dt*c.speed;
      // Start a new link on a direction change, never on a single key repeat.
      gain(travel*(9+angle*16),fresh&&sign?'Switchback':'Drift',slide+travel,fresh);
      sign=direction;slide+=travel;drift=max(drift,slide);
    }else if(time>0){
      time-=dt;meter.fill=clamp(time/window);
      if(time<window-.272){sign=0;slide=0}
      if(time<=0)bank();
    }
  }
  return {meter,step,crash,reset};
}
