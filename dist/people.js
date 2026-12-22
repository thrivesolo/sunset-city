'use strict';
// The local front is -Z. A full gait cycle begins at the left heel strike.
// One-shot actions use the same phase range but sample the endpoint as well.
function person(g,seed,phase=0,pace=0,action='walk',detail=false,club=false){
  const aviator=action==='aviator',helm=action==='helm'||aviator,hero=seed===0,near=hero||detail,officer=seed>=80&&seed<=83;
  const angler=action==='fish'||action==='cast',windup=action==='cast'?ease01(phase/TAU):0;
  const idle=action==='idle',wave=action==='wave'||action==='help',crouch=action==='crouch';
  const coupeSeat=action==='coupeSeat',coupe=action==='pilot'||action==='rider';
  const surfing=action==='surf',paddle=action==='paddle',trimRail=surfing?pace:0;
  const jump=action==='jump',land=action==='land',swim=paddle||action==='swim'||action==='help',seat=action==='seat'||coupeSeat;
  const impact=action==='impact',stumble=action==='stumble',dodge=action==='dodge';
  const malt=action==='malt',sipping=action==='sip'||malt;
  const rest=action==='rest',dine=action==='dine'||action==='observe'||sipping,passenger=action==='passenger'||action==='rider'||rest,seated=helm||action==='drive'||passenger||coupe;
  const random=rng(seed+127);
  const pick=list=>list[(floor(random()*1048576)%list.length)];
  const style=hero?0:officer?2:pick([1,2,3,4,5,6]),slim=style%2===1;
  const hair=hero?'#251e23':pick(['#503026','#382a23','#241e22','#c98c4a','#8e4932','#493830','#a29083']);
  const shirt=club?'#263858':officer?'#364e68':hero?'#0c8785':pick(['#3079a0','#e85442','#ffba36','#f6dfbb','#258c92','#de7a89','#7663b7','#f6f3e4','#244866','#88ab71','#af3647']);
  const pants=club?'#d25132':officer?'#253246':hero?'#303952':pick(['#242c46','#455779','#b07d59','#27557a','#39334b','#d9ba89']);
  const trim=club?'#ffcc6f':officer?'#152639':hero?'#ffc172':pick(['#fdba3c','#e6563e','#36334c','#15838c','#f8e2d7']);
  const skin=hero?'#c77e54':pick(['#854e38','#c28054','#d9976c','#663d32','#efb78e','#995f45','#e5a675']);
  const shorts=!hero&&!officer&&pick([true,true,false]),shades=hero||style===2||style===3||style===6;
  const sy=hero||officer?1:pick([.89,.94,.98,1.02,1.04]),sx=hero||officer?1:slim?.88:pick([.93,1,1.05,1.14]);
  const broad=!slim&&!hero&&!officer&&seed%3===1;
  const vest=style===1||style===4,jersey=style===6;
  const white=officer?'#283347':'#f7f2e5',sole=officer?'#171b24':'#d6d6c8',dark='#171f30',seam=club?'#18253f':hero?'#085859':trim;
  const start=g.n,t=clamp(phase/TAU);
  // Ragdolls need exactly the same joints as the moving clothes and shoes.
  // Store offsets in float components, since a buffer may contain other people.
  const rig=g.captureRig&&!seated&&!swim&&!dine ? {points:{},ranges:[]} : null;
  if(g.captureRig)g.rig=rig;
  function mark(name,p,s){
    rig.points[name+(s===undefined?'':s<0?'L':'R')]=[p[0]*sx,p[1]*sy,p[2]];
  }
  function region(name,s){
    const from=rig.ranges.at(-1)?.[1]??start;
    rig.ranges.push([from,g.n,name+(s===undefined?'':s<0?'L':'R')]);
  }
  function ease(u){u=clamp(u);return u*u*(3-2*u)}
  const ramp=(a,b)=>ease((t-a)/(b-a));
  const peak=(a,b,c)=>ramp(a,b)*(1-ramp(b,c));
  const tasting=sipping?ramp(.092,.381)*(1-ramp(.631,.938)):0;
  const lerp=(a,b,f)=>[mix(a[0],b[0],f),mix(a[1],b[1],f),mix(a[2],b[2],f)];
  const walk=action==='walk'||crouch?clamp(pace):0,run=action==='walk'?clamp(pace-1):0;
  const swing=walk*cos(phase),step=walk*sin(phase);
  // Back first, then the legs swing through. The shoulders rise before the
  // hips as one arm takes the load. The rise ends in a low balancing step.
  const fall=impact?ramp(.012,.237):0,flat=fall*(1-ramp(.445,.735));
  const down=fall*(1-ramp(.621,.941)),rise=impact?peak(.544,.761,.986):0;
  const recoil=impact?peak(0,.16,.37):stumble?peak(0,.262,.615):0;
  const catchStep=stumble?peak(.22,.565,1):0;
  const duck=dodge?peak(0,.38,1):0,brace=land?peak(0,.294,1):0;
  const leap=jump?peak(0,.414,1):0;
  const fold=seat?1-ramp(.16,.96):0,reach=seat?peak(.035,.438,.973):0;
  const bucket=coupe?1:coupeSeat?1-ramp(.032,.358):0;
  const bob=idle||crouch&&!walk?cos(phase*2+seed):0;
  const shift=idle?.024*sin(phase+seed):0;
  const sprintLift=run*sin(phase*2-.355);
  const hips=[shift-.032*step*(1-.56*run)+.043*rise+.066*duck+.055*pace*reach,
    .941+.004*bob-walk*(.047-.04*step*step)-run*(.035+.067*sprintLift)
      -.773*down-.058*recoil*(1-flat)-.086*catchStep-.204*duck-.233*brace-.037*leap-(crouch?.307:0)
      +.029*(impact?peak(.25,.293,.374):0),
    .017+.072*brace+.036*recoil+.117*rise+.045*duck+(crouch?.106:0)];
  if(surfing){
    hips[0]=.084*trimRail;hips[1]=.698+.047*sin(phase)-.085*abs(trimRail);hips[2]=.045;
  }
  const lean=.034+(surfing?.217+.071*cos(phase):0)+.061*walk+.21*run+(crouch?.516:0)+.427*duck+.498*brace+.199*leap
    -.193*recoil*(1-flat)+.308*catchStep-1.565*flat+.7*rise+.723*reach-(seated&&!coupe?.112:0)-.221*bucket+(dine?.11:0)+(angler?.081-.193*windup:0);
  const turn=(surfing?.923:0)-walk*cos(phase-.123)*(.172+.104*run)+.084*sin(phase+seed)*(idle||dine&&!sipping)+.144*rise+.23*duck+.342*pace*reach-(angler?.135+.19*windup:0);
  const bank=-.148*trimRail-.048*step+.034*sin(phase+seed)*idle-.061*flat+.144*rise-.18*duck+.094*catchStep-.163*pace*reach;
  const chestRise=.005*bob+.006*recoil;
  // Everything above the hips is oriented as a unit before the spine and
  // head counter-rotate. A crouch, for instance, keeps the gaze level.
  function spine(x,y,z,pitch=lean,twist=turn){
    const a=y-.941,b=clamp(a/.49),sn=sin(twist*b),cs=cos(twist*b);
    const dx=x*cs-z*sn,dz=z*cs+x*sn;
    const dy=(a+chestRise*b)*cos(pitch)+dz*sin(pitch);
    return [hips[0]+dx*cos(bank)-dy*sin(bank),hips[1]+dy*cos(bank)+dx*sin(bank),
      hips[2]+dz*cos(pitch)-(a+chestRise*b)*sin(pitch)];
  }
  const neck=spine(0,hero?1.54:1.548,-.024);
  const glance=surfing?-.285+.269*trimRail:paddle?.031*sin(phase):swim&&pace?.914*peak(.213,.439,.621):sipping?-.031:idle||dine?.33*sin(phase+seed+.48):wave?.17*sin(phase):.5*duck+.24*rise+.037*swing+.414*pace*reach;
  const nod=.046+.032*bob+.054*run+.062*leap+.09*brace+.08*duck+.13*rise+.023*walk*sin(phase*2-.25);
  const headPitch=-1.386*flat+.224*lean+(swim&&pace?.373:0)+nod+.117*reach;
  function head(x,y,z){
    const h=y-1.572,k=z+.024,a=turn*.28+glance,dx=x*cos(a)-k*sin(a),dz=k*cos(a)+x*sin(a);
    return [neck[0]+dx-h*bank*.55,neck[1]+h*cos(headPitch)+dz*sin(headPitch)+dx*bank*.55,
      neck[2]+dz*cos(headPitch)-h*sin(headPitch)];
  }
  if(rig){
    mark('hips',hips);mark('chest',spine(0,1.318,0));
    mark('neck',neck);mark('head',head(0,1.696,-.018));
  }

  // Continuous cross sections keep the elbows and knees joined throughout
  // the cycle. Near meshes store a smooth normal in the spare material UVs.
  const sides=hero?12:near?9:6;
  const loop=(n,fn)=>Array.from({length:n},(_,i)=>fn(sin(TAU*i/n),cos(TAU*i/n),i));
  function cap(row,color){
    for(let i=2;i<row.length;i++)g.tri(row[0],row[i-1],row[i],color);
  }
  function band(a,b,color){
    const c=colorInfo(color);
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      for(const p of [a[i],a[j],b[j],a[i],b[j],b[i]])g.vertex(p,c,p[3],p[4]);
    }
  }
  function loft(rows,colors,closed=false){
    const n=rows[0].length;
    if(near)for(let i=0;i<rows.length;i++){
      const a=rows[max(0,i-1)],p=rows[i],b=rows[min(rows.length-1,i+1)];
      for(let j=0;j<n;j++){
        const u=p[(j+1)%n],v=p[(j+n-1)%n];
        const dx=u[0]-v[0],dy=u[1]-v[1],dz=u[2]-v[2];
        const ax=b[j][0]-a[j][0],ay=b[j][1]-a[j][1],az=b[j][2]-a[j][2];
        const x=dy*az-dz*ay,y=dz*ax-dx*az,z=dx*ay-dy*ax,m=hypot(x,y,z)||1;
        p[j][3]=10+x/m;p[j][4]=y/m+(z<0?-3:3);
      }
    }
    for(let i=1;i<rows.length;i++)band(rows[i-1],rows[i],colors[i-1]);
    if(closed){cap(rows[0],colors[0]);cap(rows.at(-1),colors.at(-1))}
  }
  function profile(transform,sections,n=sides){
    const rows=sections.map(([y,w,d,z=0])=>loop(n,(x,k)=>transform(x*w,y,z+k*d)));
    loft(rows,sections.slice(1).map(row=>row[4]),true);
    return rows;
  }
  // Construct a local frame pinned to the limb's outside edge so that
  // vertices never swap places as the leg swings through the vertical.
  function section(center,axis,w,d=w,n=sides){
    const [x,y,z]=axis,r=hypot(y,z),m=hypot(x,r);
    if(r<1e-7)return loop(n,(i,k)=>[center[0],center[1]+w*i,center[2]+d*k]);
    return loop(n,(i,k)=>[
      center[0]+w*i*r/m,
      center[1]-w*i*x*y/(m*r)-d*k*z/r,
      center[2]-w*i*x*z/(m*r)+d*k*y/r
    ]);
  }
  function limb(a,b,c,sections,n=sides){
    const u=norm(sub(b,a)),v=norm(sub(c,b));
    const rows=sections.map(([q,w,d,color,fold])=>{
      const axis=lerp(u,v,ease((q-.78)/.44));
      const row=section(q<1?lerp(a,b,q):lerp(b,c,q-1),axis,w,d,n);
      // Angle neighboring fabric ridges in opposite directions, so the
      // folds gather at the outside instead of making rigid circular bands.
      if(fold)for(let j=0;j<n;j++){
        const skew=fold*sin(TAU*j/n+.84);
        for(let k=0;k<3;k++)row[j][k]+=skew*axis[k];
      }
      return row;
    });
    loft(rows,sections.slice(1).map(row=>row[3]),true);
    return rows;
  }
  function strap(a,b,r,s,color,n=6,closed=true){
    const axis=sub(b,a),A=section(a,axis,r,r,n),B=section(b,axis,s,s,n);
    band(A,B,color);if(closed){cap(A,color);cap(B,color)}
  }
  // Intersect the two bone-length spheres. The pole selects which way the
  // knee or elbow bends, including when the thigh moves out to clear a sill.
  function joint(a,b,pole,upper,lower){
    const vector=sub(b,a),d=max(.001,hypot(...vector)),axis=norm(vector);
    const k=dot(axis,pole),side=norm(pole.map((v,i)=>v-k*axis[i]));
    const along=(upper*upper-lower*lower+d*d)/(2*d);
    const height=sqrt(max(0,upper*upper-along*along));
    return a.map((v,i)=>v+along*axis[i]+height*side[i]);
  }

  // 1.52 m walk, 3.12 m sprint, 1.02 m crouch. During stance the sole
  // travels backwards exactly as fast as the root advances. The trailing
  // heel rolls over the toe before the knee folds for the return swing.
  for(const s of [-1,1]){
    const u=(t+(s>0?.5:0))%1;
    const stance=crouch?.606:mix(.54,.28,run);
    const stride=crouch?1.02:mix(1.52,3.12,run);
    const lead=crouch?.263:mix(.359,.353,run);
    const q=clamp((u-stance)/(1-stance)),mid=sin(PI*q);
    const strike=crouch?.038:.162;
    const heel=strike*(1-ease(u/.094)),toe=(.435+.533*run)*ease((u-stance+.114)/.114);
    let tilt=walk*(q?toe*(1-ease(q/.771))+.273*mid-strike*ease((q-.7)/.3):toe-heel);
    let z=walk*(stride*min(stance,u)-lead-stride*stance*ease((q-.087)/.795)+.027*sin(TAU*q))+(1-walk)*s*.051;
    // Pivot around the actual contact patch instead of sliding the shoe as
    // the heel comes up. Let the toes trail freely after leaving the ground.
    z+=((tilt>0?.201:-.075)*(cos(tilt)-1)-.099*sin(tilt))*(1-ease(q/.55));
    let y=walk*(.089+.232*run)*mid**2;
    let x=s*(.124-walk*(.039+.02*run)+.013*step+.034*run*mid);
    const lift=.012*step,twist=.042*swing;
    const hip=[hips[0]+s*sqrt(.093**2-lift*lift-twist*twist),hips[1]+s*lift,hips[2]+s*twist];
    if(surfing){
      x=-.028+.023*s;z=s*.349;
    }else if(jump){
      z+=(s<0?-.298:.436)*leap;y+=(s<0?.294:.363)*leap;
      tilt+=(s<0?.223:1.02)*leap;x+=s*.044*leap;
    }else if(land||dodge||stumble){
      x+=s*(.047*brace+.085*duck+.031*recoil);
      z+=s*(.07*brace+.19*duck)+(s<0?.327*recoil:.293*catchStep);
      y+=s<0?.076*recoil:.066*catchStep;
    }else if(impact){
      // The heels lead the slide and then plant under the body, one at
      // a time. Negative shoe pitch points the toes up on the ground.
      const kick=s<0?peak(.04,.203,.379):peak(.084,.272,.444);
      tilt=-1.235*flat+.26*kick+.227*rise;
      x+=s*(.089*down+.049*rise);
      z=mix(z,-.724+s*.108,flat)-.199*down*(1-flat)+s*.107*rise;
      y+=kick*(s<0?.361:.255);
    }else if(seat||coupe){
      const outer=s===pace,leg=coupe?1:1-ramp(outer?.183:.312,outer?.711:.849);
      const inside=coupeSeat||coupe;
      x=mix(x,s*.139,leg)+pace*(outer?.227:.093)*reach;
      y+=leg*(inside?.73:.631)+.094*reach;
      z=mix(z,inside?-.758:-.571,leg)-.097*reach;
      tilt=(inside?-.548:.243)*leg;
    }else if(dine){
      z=-.29+s*.093;y=.391/sy;x=s*.146;
    }else if(swim){
      z=.182*s*sin(phase*3)+.031;y=.032+.022*s*cos(phase*3);tilt=1.021;
    }
    const ankle=[x,y+.099*cos(tilt)+max(.201*sin(tilt),-.075*sin(tilt)),z];
    const femur=.431,shin=.423;
    const reachY=sqrt(max(0,(femur+shin-.002)**2-(x-hip[0])**2-(z-hip[2])**2));
    ankle[1]=max(hip[1]-reachY,ankle[1]);
    const bend=surfing?[1,.23,s*.23-.49]:[s*(.107+.159*rise+.361*reach),.239*(fold+bucket),-1];
    const knee=joint(hip,ankle,bend,femur,shin);
    if(seated&&!coupe){
      knee.splice(0,3,s*.132,rest?.976:helm?.912:1.04,rest?-.442:-.362);
      ankle.splice(0,3,s*.127,rest?.914:helm?.412:.813,rest?-.835:helm?-.346:-.69);
      if(helm)g.ball(ankle[0],.365,-.411,.071,.073,.137,white,7,4);
      strap(hip,knee,.101,.076,pants);strap(knee,ankle,.077,.049,shorts?skin:pants);
      if(rest)g.ball(ankle[0],ankle[1]+.048,ankle[2]-.024,.071,.133,.063,white,7,4);
      continue;
    }
    const low=shorts?skin:pants,cuff=hero?'#404b62':shorts?white:pants;
    const leg=limb(hip,knee,ankle,club?[
      [-.035,.078,.084],[.107,.096,.108,pants],[.33,.097,.112,pants],
      [.487,.098,.101,pants,.009],[.524,.098,.102,trim,.007],[.592,.097,.097,'#ec7440',.008],
      [.624,.098,.1,white],[.717,.097,.097,pants],[.739,.097,.096,'#962c29'],
      [.797,.069,.079,skin],[.945,.057,.067,skin],[1.071,.059,.062,skin],
      [1.249,.062,.076,skin],[1.373,.064,.078,skin],[1.531,.058,.064,skin],
      [1.709,.046,.053,skin],[1.838,.036,.043,skin],[1.941,.037,.041,skin],[2.041,.032,.038,skin]
    ]:hero?[
      [-.028,.074,.085],[.106,.092,.109,pants],[.25,.095,.113,pants],
      [.44,.091,.102,pants,.012],[.597,.084,.09,pants,.017],
      [.677,.087,.092,pants,.022],[.73,.083,.085,'#2e374f',.022],
      [.79,.078,.083,pants,.006],[.854,.081,.089,'#354058',-.01],
      [.902,.074,.079,'#2a334b',-.013],[1,.074,.082,pants],
      [1.103,.069,.073,pants,.004],[1.142,.073,.08,'#354058',.006],
      [1.307,.078,.086,pants],[1.497,.069,.072,pants],[1.655,.059,.064,pants,.013],
      [1.734,.065,.067,'#364157',.013],[1.792,.056,.063,pants,.007],
      [1.81,.063,.063,cuff],[1.905,.061,.061,cuff],[1.913,.055,.054,'#273147'],
      [2.04,.043,.046,dark]
    ]:near?[
      [-.03,.079,.082],[.18,.09,.102,pants],[.49,.087,.104,pants],[.717,.081,.09,pants],
      [.756,.083,.091,hero?'#353e55':pants],[.801,.071,.077,low],[.955,.067,.079,low],
      [1.061,.063,.07,low],[1.286,.074,.084,low],[1.491,.065,.069,low],
      [1.756,.051,.055,low],[1.824,.055,.059,cuff],[1.914,.054,.054,cuff],[2.04,.043,.046,shorts?white:dark]
    ]:[
      [-.046,.088,.094],[.74,.079,.089,pants],[1,.068,.073,low],[1.38,.074,.08,low],[2.04,.041,.047,low]
    ],hero?10:near?8:5);
    if(hero){
      const out=(i,u)=>{
        const a=leg[i],k=s>0?2:7;
        return lerp(lerp(a[(k+5)%10],a[(k+6)%10],.5),lerp(a[k],a[k+1],u),1.009);
      };
      for(let i=1;i<(club?9:19);i++)g.quad(out(i-1,.29),out(i-1,.4),out(i,.4),out(i,.29),club?trim:'#253145');
      for(let i=1;i<5;i++)g.quad(out(i,.71),out(i,.93),out(i+1,.47),out(i+1,.25),club?'#b03f2f':'#424d65');
    }
    if(rig){
      mark('hip',hip,s);mark('knee',knee,s);mark('ankle',ankle,s);region('leg',s);
    }
    function shoe(a,b,c){
      const toeOut=surfing?(s>0?1.44:.851):.116*s;
      return [x+a*cos(toeOut)-c*sin(toeOut),ankle[1]+b*cos(tilt)+c*sin(tilt),
        z+c*cos(tilt)+a*sin(toeOut)-b*sin(tilt)];
    }
    if(club){
      // The sole follows the ankle angle right through the flutter kick.
      const arch=(h,w,d,b)=>loop(10,(u,v)=>shoe(u*w,h-.017*v*v,d*v+b));
      loft([arch(-.081,.051,.118,-.047),arch(-.068,.054,.127,-.05),
        arch(-.031,.051,.106,-.043),arch(.022,.039,.066,-.009)],['#ba6a4c',skin,skin],true);
      for(let i=0;i<5;i++){
        const x=s*(-.039+.019*i),r=.013-.001*i,z=-.172+.009*i;
        strap(shoe(x,-.075,z+.018),shoe(x,-.081,z-.014),r,r*.853,skin,6);
      }
      if(rig){mark('toe',shoe(0,-.067,-.174),s);region('foot',s)}
      continue;
    }
    const sneaker=near?[[0,.075],[.043,.061],[.057,.019],[.059,-.051],[.067,-.112],
      [.06,-.162],[.037,-.194],[0,-.201],[-.049,-.183],[-.065,-.123],[-.053,-.057],[-.049,.044]]:
      [[-.054,.075],[.054,.075],[.064,-.186],[-.064,-.186]];
    const layer=(h,w,l,r)=>sneaker.map(([a,c])=>shoe(a*w,h+max(0,-c-.102)*r,c*l));
    const bottom=layer(-.099,1,1,.027),rubber=layer(-.068,1.012,1,.061),top=layer(.026,.798,.39,.024);
    cap(bottom,dark);
    if(hero){
      const tread=layer(-.091,1.016,1.007,.03),welt=layer(-.075,1.027,1.007,.04);
      band(bottom,tread,'#9e734f');band(tread,welt,sole);band(welt,rubber,white);
    }else band(bottom,rubber,sole);
    if(near){
      const toeBox=layer(-.027,.929,.933,.056);
      band(rubber,toeBox,white);band(toeBox,top,white);
      const heel=layer(.007,.955,.966,0);
      for(let j of [0,1,sneaker.length-1]){
        const k=(j+1)%sneaker.length;
        g.quad(rubber[j],rubber[k],heel[k],heel[j],seam);
      }
      if(hero)for(let i=0;i<4;i++){
        const c=-.12+.048*i;
        g.quad(shoe(-.046,-.0995,c),shoe(.047,-.0995,c+.012),shoe(.046,-.0995,c+.022),shoe(-.046,-.0995,c+.01),'#505668');
      }
      // Leather tongue, dark eye stays and crossed cotton laces sit above
      // the sloped toe box, even when the heel rolls into the next step.
      const tongue=(x,u,h=0)=>shoe(x,-.001+.05*u+h,-.149+.104*u);
      g.quad(tongue(-.035,0),tongue(.035,0),tongue(.032,1),tongue(-.032,1),'#a6b8bb');
      for(const k of [-1,1]){
        g.quad(tongue(k*.033,0),tongue(k*.049,.20,-.008),tongue(k*.044,.954,-.003),tongue(k*.032,1),'#70888f');
        g.quad(tongue(k*.032,1),tongue(k*.044,.954,-.003),shoe(k*.044,.027,-.01),shoe(k*.03,.028,-.012),seam);
        for(let i=0;i<4;i++){
          const u=.087+i*.193,h=k*.0009+.0022;
          g.quad(tongue(k*-.039,u,h),tongue(k*.038,u+.13,h),tongue(k*.038,u+.194,h),tongue(k*-.039,u+.059,h),white);
        }
        if(hero)g.quad(shoe(.021*k,-.03,.072),shoe(.008*k,-.03,.075),shoe(0,-.049,.076),shoe(.009*k,-.049,.075),trim);
        if(hero){
          g.quad(shoe(.019*k,.007,.072),shoe(0,.007,.075),shoe(0,.034,.058),shoe(.016*k,.033,.056),dark);
          g.quad(shoe(.017*k,-.004,.074),shoe(0,-.004,.077),shoe(0,.008,.077),shoe(.018*k,.008,.074),shirt);
          g.quad(shoe(.063*k,-.065,-.051),shoe(.064*k,-.065,-.029),shoe(.051*k,-.004,.022),shoe(.052*k,.001,-.004),seam);
          for(let i=0;i<3;i++){
            const x=.014*k,y=-.015-i*.004,z=-.159-i*.009;
            g.quad(shoe(x,y,z),shoe(x+k*.004,y,z),shoe(x+k*.004,y+.001,z+.004),shoe(x,y+.001,z+.004),'#9faaaa');
          }
        }
      }
      g.quad(tongue(-.018,.9,.006),tongue(.018,.9,.006),tongue(.018,1,.006),tongue(-.018,1,.006),shirt);
      for(const k of [-1,1]){
        g.quad(shoe(.067*k,-.064,-.061),shoe(.067*k,-.064,-.096),shoe(.059*k,-.011,-.039),shoe(.058*k,-.011,-.006),shirt);
      }
    }else band(rubber,top,white);
    cap(top,white);
    if(rig){mark('toe',shoe(0,-.051,-.166),s);region('foot',s)}
  }
  // The split shirt is made of shaped panels. Artwork follows the actual
  // mesh, including under a shoulder twist and while folding at the waist.
  profile(spine,[[.847,.105,.071,.007],[.889,.153,.106,.016,pants],[.934,.178,.116,.013,pants],[1.019,.154,.105,0,pants]]);
  const waist=slim?.144:broad?.191:.17;
  const chest=hero?.217:slim?.191:broad?.226:.209;
  const shirtRows=hero?[
    [.911,.198,.143,.005],[.923,.197,.146,.006,seam],[.928,.196,.146,.006,'#29a098'],
    [.979,.195,.143,.009,shirt],[1.018,.189,.132,.01,shirt],[1.042,.191,.139,.013,shirt],
    [1.073,.182,.128,.01,shirt],[1.108,.187,.131,.009,shirt],[1.134,.178,.125,.01,shirt],
    [1.205,.181,.132,.001,shirt],[1.276,.195,.142,-.002,shirt],
    [1.339,.21,.15,-.008,shirt],[1.384,chest,.151,-.01,shirt],
    [1.426,chest+.002,.133,-.008,shirt],[1.466,chest-.015,.102,-.004,shirt],
    [1.493,.151,.083,-.005,shirt],[1.508,.105,.078,-.007,shirt]
  ]:near?[
    [.934,.203,.145,.004],[.953,.203,.146,.004,seam],[1.019,.193,.135,.01,shirt],
    [1.126,waist,.12,.007,shirt],[1.21,waist+.009,.128,.002,shirt],
    [1.316,chest-.013,.143,-.005,shirt],[1.389,chest,.149,-.011,shirt],
    [1.442,chest+.002,.123,-.004,shirt],[1.485,chest-.036,.087,0,shirt],
    [1.509,.09,.071,-.007,shirt]
  ]:[
    [.934,.204,.146,.004],[1.126,waist,.122,.007,shirt],[1.389,chest,.149,-.011,shirt],
    [1.472,chest-.016,.106,0,shirt],[1.509,.09,.071,-.007,shirt]
  ];
  if(broad)for(const row of shirtRows)row[2]+=.037*clamp(1-abs(row[0]-1.102)/.307);
  if(slim)for(const row of shirtRows)row[2]-=.012*clamp(1-abs(row[0]-1.151)/.233);
  function cotton(x,y,z){
    const hem=clamp((1.165-y)/.18),side=clamp(abs(x)/.167);
    const flutter=walk*sin(phase+13*x+2*z);
    y+=hem*(.009*sin(22*x+.5)+.018*side+.016*flutter);
    y+=clamp(1-abs(y-1.061)/.133)*(.174*x+.008*sin(x*22+y*13));
    z+=hem*(.007*sin(x*49+y*4)+.014*flutter+.037*run);
    return spine(x,y,z);
  }
  if(club)for(const row of shirtRows){
    row[1]*=.957;row[2]*=.931;
    if(row[0]===.928)row[4]=trim;
  }
  const cloth=profile(hero&&!club?cotton:spine,shirtRows,near?12:6);
  function fabric(x,y,side,offset=.002){
    let row=1;
    while(row<shirtRows.length-1&&y>shirtRows[row][0])row++;
    const depth=i=>{
      const points=cloth[i],j=side>0?0:6,dir=Math.sign(x*side)||1;
      const f=abs(x)/shirtRows[i][1],k=f<=.5?0:f<=.8660254?1:2;
      const u=k===0?f*2:k===1?(f-.5)/.3660254:(f-.8660254)/.1339746;
      return lerp(points[(j+dir*k+12)%12],points[(j+dir*(k+1)+12)%12],u);
    };
    const a=shirtRows[row-1][0],b=shirtRows[row][0];
    const p=lerp(depth(row-1),depth(row),(y-a)/(b-a));
    p[1]+=offset*side*sin(lean);p[2]+=offset*side*cos(lean);
    return p;
  }
  function patch(side,color,a,b,c,d,offset){
    const point=p=>fabric(p[0],p[1],side,offset);
    if(d)g.quad(point(a),point(b),point(c),point(d),color);
    else g.tri(point(a),point(b),point(c),color);
  }
  if(club){
    // An inset sunrise and two piped side panels on the club rash guard.
    for(const s of [-1,1]){
      for(let j=0;j<6;j++){
        const y=1.167+.028*j,a=.122*sqrt(1-(j/6)**2),b=.122*sqrt(1-((j+1)/6)**2);
        patch(1,j<2?'#e0583e':j<4?'#ff8649':trim,[0,y],[s*a,y],[s*b,y+.024],[0,y+.024],.007);
      }
      for(let j=0;j<4;j++){
        const y=1.14-.019*j,r=.13-.012*j;
        patch(1,j%2?white:'#62ded2',[0,y],[s*r,y+.023],[s*r,y+.013],[0,y-.009],.007);
      }
      for(let side of [-1,1])for(let i=0;i<7;i++){
        const y=.948+i*.065,w=j=>s*(.137+.022*sin(4.171*j));
        patch(side,'#60c9bc',[w(y),y],[w(y)+s*.011,y],[w(y+.065)+s*.011,y+.065],[w(y+.065),y+.065],.006);
      }
      patch(-1,trim,[0,1.349],[s*.061,1.383],[s*.053,1.396],[0,1.377],.008);
      patch(-1,'#5cd2c5',[0,1.315],[s*.061,1.349],[s*.053,1.36],[0,1.339],.008);
    }
  }else if(hero){
    // A sunset and two windswept palms embroidered across the back yoke.
    for(let i=0;i<8;i++){
      const y=i*.125,h=(i+1)*.125,L=k=>.091*sqrt(1-k*k);
      const a=1.229+y*.099,b=1.229+h*.099+.0005;
      for(const s of [-1,1])patch(1,i<3?'#fa9161':trim,[0,a],[s*L(y),a],[s*L(h),b],[0,b]);
    }
    for(let i=0;i<5;i++){
      const y=1.221-i*.014,w=.114-.011*i;
      for(const s of [-1,1])patch(1,i<2?'#fff1ce':'#64c6ae',[0,y],[s*w,y],[s*(w-.009),y-.006],[0,y-.006]);
    }
    for(const s of [-1,1]){
      const x=s*.079,h=s<0?1.361:1.312;
      const stem=([a,b])=>[x+s*a,h+b];
      const leaf=(a,b,c,d)=>patch(1,seam,stem(a),stem(b),stem(c),d&&stem(d),.006);
      leaf([.016,1.206-h],[.029,1.206-h],[.003,0],[-.004,0]);
      for(let k=0;k<7;k++){
        const dx=.067*cos(k*.72-.52),dy=.041*sin(k*.72-.52);
        leaf([0,0],[dx*.49,dy*.63+.014],[dx,dy-.008],[dx*.52,dy*.51-.002]);
      }
    }
    for(const s of [-1,1]){
      for(let j=0;j<4;j++){
        const a=.042*j,b=.042*(j+1),h=1.394+a*.168,k=1.394+b*.168;
        patch(1,'#086c6c',[s*a,h],[s*b,k],[s*b,k+.007],[s*a,h+.007],.006);
        patch(1,'#22a198',[s*a,h+.007],[s*b,k+.007],[s*b,k+.01],[s*a,h+.01],.006);
      }
      // Small offset leaves frame the print without obscuring the sunset.
      for(const [y,w] of [[.972,.159],[1.048,.149],[1.108,.14],[1.331,.179]]){
        patch(1,'#0d7b79',[s*w,y],[s*(w-.076),y+.027],[s*(w-.026),y+.016],null,.006);
        patch(1,'#21968e',[s*w,y],[s*(w-.063),y+.006],[s*(w-.026),y+.014],null,.005);
      }
      const inset=shirtRows.map(([y])=>[y,.027+.034*(y-.911)/.597]);
      for(let j=1;j<inset.length;j++){
        const [y,w]=inset[j-1],[h,r]=inset[j];
        patch(-1,h<=1.426?'#eee5cd':skin,[0,y],[s*w,y],[s*r,h],[0,h],.005);
        patch(-1,seam,[s*w,y],[s*(w+.008),y],[s*(r+.008),h],[s*r,h],.006);
      }
      patch(-1,skin,[0,1.393],[s*.057,1.426],[0,1.428],null,.009);
      patch(-1,white,[0,1.386],[s*.057,1.419],[s*.057,1.426],[0,1.394],.009);
      patch(-1,'#31a19b',[s*.059,1.343],[s*.122,1.445],[s*.065,1.498],[s*.062,1.427],.015);
      patch(-1,seam,[s*.065,1.502],[s*.131,1.445],[s*.09,1.45],null,.018);
      const chain=(u,h)=>fabric(s*.052*u,1.409+.065*u*u+h,-1,.014);
      for(let j=1;j<=6;j++){
        const a=(j-1)/6,b=j/6;
        g.quad(chain(a,0),chain(b,0),chain(b,.0045),chain(a,.0045),j%2?trim:'#fbd794');
      }
      for(let i=0;i<3;i++){
        const h=.987+i*.048,d=s*(.138-i*.008);
        patch(-1,'#17928c',[d,h],[s*.042,h+.036],[d,h+.014]);
      }
    }
    for(let i=0;i<5;i++){
      const y=.974+i*.082,x=.039+i*.005;
      const p=fabric(x,y,-1,.009);
      cap(loop(7,(u,v)=>[p[0]+.005*u,p[1]+.005*v,p[2]]),trim);
    }
    patch(-1,trim,[0,1.415],[.008,1.401],[0,1.39],[-.008,1.401],.019);
    patch(-1,'#107475',[-.062,1.386],[-.124,1.391],[-.116,1.301],[-.062,1.294],.006);
    patch(-1,'#45aca7',[-.062,1.385],[-.124,1.39],[-.12,1.379],[-.062,1.374],.009);
  }else if(officer&&near){
    // Sewn shield, pocket flap, shoulder radio, reflective back tab and belt.
    const gold=',#e2bc61';
    for(let side of [-1,1]){
      patch(-1,trim,[0,1.454],[side*.084,1.508],[side*.108,1.467],[side*.045,1.411],.011);
      patch(-1,'#223448',[side*.041,1.345],[side*.122,1.342],[side*.125,1.294],[side*.062,1.281],.01);
      patch(1,'#ccd6cd',[0,1.383],[side*.133,1.384],[side*.131,1.352],[0,1.348],.008);
    }
    patch(-1,gold,[.049,1.397],[.095,1.399],[.094,1.369],[.052,1.369],.018);
    patch(-1,gold,[.052,1.369],[.094,1.369],[.073,1.348],null,.018);
    patch(-1,trim,[-.132,1.441],[-.079,1.443],[-.077,1.372],[-.136,1.369],.014);
    for(let y of [1.398,1.411,1.424])
      patch(-1,'#7893a6',[-.127,y],[-.086,y],[-.086,y-.006],[-.127,y-.006],.018);
    profile(spine,[[.937,.214,.149,0],[.991,.211,.155,.007,'#172330']],near?12:6);
    patch(-1,gold,[-.032,.981],[.032,.981],[.031,.947],[-.031,.947],.026);
  }else if(near){
    const ink=style===1||style===5?white:trim;
    if(vest){
      for(const s of [-1,1]){
        patch(-1,skin,[0,1.38],[s*.063,1.442],[0,1.442],null,.009);
        patch(-1,skin,[0,1.442],[s*.063,1.442],[s*.059,1.486],[0,1.486],.009);
        patch(-1,trim,[0,1.366],[s*.075,1.442],[s*.062,1.442],[0,1.382],.011);
      }
    }else if(style===3||jersey){
      for(let r of [4,5,6]){
        const a=cloth[r],b=cloth[r+1];
        const line=v=>a.map((p,i)=>{const q=lerp(p,b[i],v),o=spine(0,mix(shirtRows[r][0],shirtRows[r+1][0],v),0);return lerp(o,q,1.023)});
        band(line(.19),line(jersey?.667:.323),ink);
      }
    }else{
      patch(-1,ink,[.042,1.385],[.101,1.387],[.096,1.32],[.042,1.316],.006);
      patch(-1,shirt,[.045,1.375],[.098,1.378],[.096,1.365],[.045,1.361],.009);
    }
  }
  profile(spine,[[1.478,.071,.065,-.007],[1.539,.061,.064,-.013,skin],[1.615,.066,.067,-.023,skin]],near?9:6);
  if(hero&&!club){
    // An open collar wraps the nape only. Bring its tips forward to meet
    // the lapels, leaving the necklace and throat exposed between them.
    for(const s of [-1,1]){
      const rows=[[1.475,.119,.089],[1.51,.094,.079],[1.535,.084,.075]].map(([y,w,d],j)=>{
        const row=Array.from({length:7},(_,i)=>{
          const a=2.19*i/6;
          return spine(s*w*sin(a),y-.006*i/6,d*cos(a)-.004);
        });
        row.push(fabric(s*(.075-j*.005),1.459+j*.018,-1,.015));
        return row;
      });
      for(let i=1;i<8;i++)for(let j=1;j<3;j++)
        g.quad(rows[j-1][i-1],rows[j-1][i],rows[j][i],rows[j][i-1],j===1?seam:'#168f8b');
      g.tri(spine(s*.057,1.5,-.05),spine(s*.039,1.552,-.072),fabric(s*.013,1.469,-1,.006),'#b76b45');
    }
  }else if(near)profile(spine,[[1.474,.121,.086,-.008],[1.504,.087,.078,-.01,seam],
    [1.515,.076,.068,-.01,club?trim:hero?'#1b9791':shirt]],10);

  if(rig)region('body');
  const armsBegin=g.n/9;
  for(const s of [-1,1]){
    const shoulder=spine(s*(chest-.02),1.406,.003);
    const pump=s*walk*cos(phase-.144);
    let upper=.148-pump*(.472+.328*run)+.153*run;
    let lower=upper-.351-.198*walk-.955*run-.174*pump-.101*s*step;
    const backswing=run*max(0,-pump);
    let spread=.173+.019*walk+.076*run+.127*backswing,inward=-.043-.271*run+.167*backswing-.137*pump;
    if(idle){
      upper+=.035*sin(phase+s);
      lower+=.078*sin(phase+s)-(!hero&&seed%3&&s===(seed%2?1:-1)?1.192+.278*cos(phase):0);
    }else if(crouch){
      upper=.276-pump*.531;lower=upper-1.028;spread=.309;inward=-.291;
    }else if(wave&&s>0){
      upper=-2.268;lower=-3.172+.162*cos(phase*2);spread=.713;inward=.413*sin(phase*2);
    }else if(seated){
      upper=passenger?-.18:-.683;lower=passenger?-1.073:-1.94;spread=-.074;inward=-.078;
    }else if(swim){
      const stroke=phase+(s<0?0:PI);
      upper=pace?stroke:-.657+.375*sin(stroke);
      lower=pace?stroke-.865+.417*cos(stroke):-1.201+.363*sin(stroke);
      spread=.646-.239*cos(stroke);inward=.079;
    }else if(jump||land){
      upper-=(.672+.923*s)*leap-.658*brace;lower-=(1.286+.988*s)*leap+.293*brace;
      spread+=.552*leap+.625*brace;inward+=.421*leap+.217*brace;
    }else if(seat){
      upper-=.622*fold+(s===pace?.559:.334)*reach;
      lower-=1.209*fold+1.034*reach;spread+=s===pace?.931*reach:.069*reach;
      inward+=s===pace?.63*reach:-.156*reach;
    }else if(dodge||stumble){
      const defense=duck+recoil;
      upper-=(.944+s*.285)*defense-.463*catchStep;
      lower-=(2.54+s*.29)*defense+1.165*catchStep;
      spread+=.416*defense+.631*catchStep;inward-=.615*defense;
    }else if(impact){
      const shield=s<0?peak(.01,.177,.401):peak(.035,.142,.293);
      upper=mix(upper,-1.494+s*.074,down)-.641*shield;
      lower=mix(lower,-2.055+s*.254,down)-.873*shield;
      spread+=.576*down+.353*shield;inward+=.242*down-.694*shield;
      const prop=s>0?peak(.442,.647,.829):0;
      upper+=1.914*prop+.678*rise;lower+=1.736*prop-.337*rise;
      spread-=.5*prop;inward-=.358*rise;
    }
    function along(p,a,b,l){
      return [p[0]+s*l*sin(b),p[1]-l*cos(a)*cos(b),p[2]+l*sin(a)*cos(b)];
    }
    let elbow=along(shoulder,upper,spread,.309),wrist=along(elbow,lower,inward,.267);
    if(surfing){
      const reach=.092+.087*sin(phase+s);
      wrist=[.044*trimRail+.184+s*.177,shoulder[1]-.242-reach+s*.127*trimRail,shoulder[2]+s*.409];
      elbow=joint(shoulder,wrist,[s*.146,-1,s*.26],.309,.267);
    }else if(angler){
      const cycle=action==='fish'?phase:0;
      const grip=s===1?[.106,1.157,-.392]:[-.045,1.116+.043*sin(cycle),-.402+.053*cos(cycle)];
      const lift=s===1?[.122,1.637,-.245]:[-.058,1.575,-.289];
      wrist=lerp(grip,lift,windup);
      elbow=joint(shoulder,wrist,[s*.324,-1,.209],.309,.267);
    }else if(officer&&idle){
      // Radio at the left shoulder and the right palm held up to signal stop.
      wrist=s<0?spine(-.138,1.328,-.216):spine(.247,1.337+.041*sin(phase),-.516);
      elbow=joint(shoulder,wrist,[.371*s,-1,.128],.309,.267);
    }else if(helm){
      wrist=aviator?[s*.143,1.112,-.456]:[s*.186,1.146,-.356];elbow=joint(shoulder,wrist,[s*.25,-1,.116],.309,.267);
    }else if(coupe||coupeSeat){
      // The wrist is behind the rim by one palm length. Keep both hands
      // on the wheel until the driver reaches for the door with the outer arm.
      const rider=passenger||coupeSeat&&pace>0;
      const target=rider?[s*.145,1.135,-.222]:[s*.161,1.337,-.355];
      const bend=joint(shoulder,target,[s*.271,-1,.071],.309,.267);
      const weight=coupe?1:1-ramp(s===pace?.029:.115,s===pace?.329:.432);
      elbow=lerp(elbow,bend,weight);wrist=lerp(wrist,target,weight);
      if(coupeSeat&&s===pace){
        // Project the inner door pull through the same hinge arc and hip
        // turn used for the exit. Let go before taking the final step.
        const open=sin(t*PI)*1.041,k=ramp(.105,.885),twist=s*sin(k*PI)*1.23;
        const dx=s*(.946+.998*sin(open)-mix(.401,1.73,k));
        const dz=-.827+.998*cos(open)-.203*(1-k);
        const goal=[(dx*cos(twist)+dz*sin(twist))/sx,(.797+.52*(1-ramp(.21,.77)))/sy,
          dz*cos(twist)-dx*sin(twist)];
        const toward=norm(sub(goal,shoulder)),length=clamp(hypot(...sub(goal,shoulder))-.061,.19,.568);
        const handhold=shoulder.map((v,i)=>v+length*toward[i]);
        const blend=ramp(.031,.23)*(1-ramp(.608,.864));
        wrist=lerp(wrist,handhold,blend);
        elbow=lerp(elbow,joint(shoulder,handhold,[s*.45,-1,.22],.309,.267),blend);
      }
    }else if(dine){
      const gesturing=action==='dine'&&seed%3===0&&s<0;
      wrist=action==='observe'?[s*.129,1.048,-.311]:gesturing?[s*.158,1.309,-.331]:[s*.159,.941+.275/sy,-.414];
      if(sipping&&s>0)wrist=lerp(malt?[.225,1.172,-.515]:[.196,1.278,-.416],
        malt?[.084,1.414,-.309]:[.081,1.448,-.309],tasting);
      elbow=joint(shoulder,wrist,[s*.31,-1,.054],.309,.267);
    }
    if(impact){elbow[1]=max(.072,elbow[1]);wrist[1]=max(.079,wrist[1])}
    const sleeve=vest?.258:slim?.452:.649;
    limb(shoulder,elbow,wrist,club?[
      [-.241,.021,.031],[-.195,.046,.063,shirt],[-.122,.073,.085,shirt],
      [.023,.083,.097,shirt],[.167,.081,.09,shirt],[.32,.077,.082,shirt],
      [.435,.076,.081,'#264c64'],[.49,.074,.079,'#57ccc5'],[.549,.073,.076,trim],
      [.596,.065,.073,seam],[.749,.057,.063,skin],[.895,.051,.053,skin],
      [1,.047,.053,skin],[1.147,.054,.059,skin],[1.308,.055,.059,skin],
      [1.501,.046,.05,skin],[1.791,.034,.037,skin],[1.943,.031,.034,skin],[2.035,.029,.031,skin]
    ]:hero?[
      [-.242,.023,.034],[-.195,.047,.064,shirt],[-.124,.075,.088,shirt],
      [.025,.089,.101,shirt],[.171,.088,.098,shirt],[.347,.082,.092,shirt,.013],
      [.402,.086,.092,'#118e89',.014],[.437,.081,.085,'#0c7f7d',.008],
      [.552,.083,.088,shirt,-.007],[.577,.085,.09,'#29a098',-.007],[.63,.085,.09,seam,-.007],
      [.648,.061,.066,skin],[.78,.057,.061,skin],[.897,.05,.052,skin],
      [1,.047,.053,skin],[1.147,.054,.059,skin],[1.308,.055,.059,skin],
      [1.501,.046,.05,skin],[1.791,.034,.037,skin],[1.943,.031,.034,skin],[2.035,.029,.031,skin]
    ]:near?[
      [-.233,.021,.034],[-.172,.06,.074,shirt],[-.011,.082,.1,shirt],
      [.166,.082,.087,shirt],[sleeve-.062,.081,.077,shirt],[sleeve,.081,.079,seam],
      [sleeve+.008,.056,.061,skin],[.849,.052,.052,skin],[1,.046,.05,skin],
      [1.201,.052,.058,skin],[1.426,.046,.049,skin],[1.853,.031,.036,skin],[2.039,.028,.032,skin]
    ]:[
      [-.13,.065,.082],[.17,.081,.086,shirt],[sleeve,.071,.076,shirt],
      [sleeve+.011,.051,.056,skin],[1,.047,.048,skin],[1.34,.052,.052,skin],[2.05,.028,.031,skin]
    ],hero?10:near?7:5);
    if(rig){
      mark('shoulder',shoulder,s);mark('elbow',elbow,s);mark('wrist',wrist,s);region('arm',s);
    }
    // Rotate the thumb and fingertips with the forearm. Fingers close into a
    // loose fist with effort, then open for a fall or a catch.
    const stop=officer&&idle&&s>0;
    const curl=stop?.055:sipping&&s>0?.831:clamp(.403+.51*run+.271*leap+.494*max(+seated,bucket)-.327*(duck+recoil+down+wave)-.281*reach);
    const fingers=stop?norm([.034,1,-.117]):norm(sub(wrist,elbow));
    const across=stop?norm([1,-.034,0]):norm([0,-fingers[2],fingers[1]]);
    const palm=norm(cross(fingers,across));
    function hand(a,b,c){
      const p=wrist.map((v,j)=>v+fingers[j]*a+across[j]*b-palm[j]*c*s);
      if(impact)p[1]=max(hero?.016:.043,p[1]);
      return p;
    }
    if(sipping&&s>0){
      // The cup and the straw follow the hand, with a slight tip at the lip.
      const center=hand(.074,0,.045);
      const cup=(x,y,z)=>[center[0]+x-.018*tasting,center[1]+y-.027*tasting,
        center[2]+z+y*.379*tasting];
      const rim=(height,r)=>loop(10,(x,z)=>cup(x*r,height,r*z));
      if(malt){
        loft([rim(-.113,.057),rim(-.104,.058),rim(-.096,.031),rim(-.081,.035),rim(.042,.058),
          rim(.069,.072),rim(.081,.069),rim(.091,.057),rim(.121,.039),rim(.132,.012)],
          ['#e6f7fc','#bed2da','#eaf2f5','#ec8694','#ffbca7','#fff6da','#e9e1cb','#fff4dd','#fff8f1'],true);
        strap(cup(.029,.112,.008),cup(.032,.137,.004),.021,.018,'#c32832',8);
      }else loft([rim(-.102,.044),rim(-.093,.048),rim(.029,.058),rim(.061,.062),
        rim(.074,.066),rim(.087,.064)],['#f3ede1','#e49326','#ffbf45','#f8f0c9','#ee8b37'],true);
      strap(cup(0,.079,.018),cup(-.041,.177,.072),.005,.005,'#ea6b70',6);
      strap(cup(-.041,.177,.072),cup(-.049,malt?.207:.173,.119),.005,.005,'#fff8db',6);
      if(!malt)strap(cup(.04,.081,-.012),cup(.045,.081,-.015),.039,.039,'#91cb48',10);
    }
    if(near){
      const palmRows=[[0,.028,.031],[.035,.029,.042],[.066,.026,.043],[.085,.022,.041],[.098,.019,.038]];
      loft(palmRows.map(([a,w,d])=>loop(8,(x,z)=>hand(a,z*d,w*x))),[skin,skin,skin,skin],true);
      if(hero||officer)for(let j=0;j<4;j++){
        const b=(j-1.5)*.02,l=.089-abs(j-1.92)*.012;
        const bend=clamp(curl+.036*(2-j));
        let a=.084,c=0;
        const rows=[[0,.011,.2],[.45,.01,.703],[.33,.009,1.764],[.22,.006,2.47]].map(([h,r,k],i)=>{
          const angle=bend*k;
          a+=l*h*cos(angle);c+=l*h*sin(angle);
          return loop(5,(x,z)=>hand(a-z*r*sin(angle),b*(1+.071*i*(1-bend))+x*r,c+z*r*cos(angle)));
        });
        loft(rows,[skin,skin,skin],true);
        g.quad(rows[2][2],rows[2][3],rows[3][3],rows[3][2],'#d78c69');
      }else{
        const mid=hand(.114,0,.013*curl),tip=hand(.151-.038*curl,0,.067*curl);
        limb(hand(.086,0,0),mid,tip,[[0,.023,.039],[1,.022,.036,skin],[2,.013,.03,skin]],6);
      }
      const thumb=hand(.05,.045,.016);
      strap(hand(.029,.022,.009),thumb,.019,.016,skin,6);
      strap(thumb,hand(.09,.045,.035+.018*curl),.016,.011,skin,6);
      if(hero&&s<0||!hero&&slim&&s>0){
        strap(lerp(elbow,wrist,.796),lerp(elbow,wrist,.916),.041,.039,hero?dark:trim,9);
        const a=hand(-.033,0,-.037),b=hand(-.033,0,-.045);
        strap(a,b,.021,.021,trim,9);
        if(hero){
          strap(b,hand(-.033,0,-.048),.017,.017,dark,9);
          const dial=(x,y)=>hand(-.033+x,y,-.049);
          g.tri(dial(-.002,0),dial(.002,0),dial(.005,.012),white);
          g.tri(dial(0,.002),dial(0,-.002),dial(-.008,-.006),trim);
          strap(lerp(elbow,wrist,.916),lerp(elbow,wrist,.936),.039,.039,trim,9,false);
        }
      }else if(hero){
        strap(lerp(elbow,wrist,.834),lerp(elbow,wrist,.892),.039,.039,'#59332a',9);
        strap(lerp(elbow,wrist,.856),lerp(elbow,wrist,.872),.04,.04,trim,9,false);
      }
    }else strap(wrist,hand(.147,0,.032*curl),.038,.026,skin,5);
    if(rig)region('hand',s);
  }
  if(helm&&!aviator)(g.parts??=[]).push([armsBegin,g.n/9,20,-.536,1.171,-.13]);
  else if(seated&&!passenger)(g.parts??=[]).push([armsBegin,g.n/9,9,-.401,coupe?.824:.827,-.22]);

  const headStart=g.n;
  if(helm)g.helmTorso=headStart;
  if(near){
    g.headStart=g.n;
    g.headPivot=[neck[0]*sx,neck[1]*sy,neck[2]];
  }
  const beard=hero?'#4b2d28':skin;
  // The jaw has a broad angle below the ear and a separate chin pad. Bring
  // the upper lip out beyond the chin and recess the eyes under the brow.
  const faceRows=hero?[
    [1.569,.032,.033,-.072],[1.575,.044,.047,-.066,beard],
    [1.587,.054,.061,-.059,beard],[1.601,.062,.073,-.046,'#56332b'],
    [1.607,.064,.078,-.041,'#714030'],[1.614,.067,.084,-.038,skin],
    [1.621,.071,.089,-.036,skin],[1.638,.076,.095,-.031,skin],
    [1.651,.079,.098,-.026,skin],[1.663,.082,.101,-.024,skin],
    [1.676,.084,.099,-.022,skin],[1.695,.082,.096,-.02,skin],
    [1.715,.084,.102,-.02,skin],[1.727,.085,.104,-.019,skin],
    [1.758,.082,.103,-.015,skin],[1.782,.073,.092,-.012,hair],
    [1.799,.056,.066,-.009,hair]
  ]:near?[
    [1.567,.027,.036,-.071],[1.58,.047,.058,-.056,beard],
    [1.599,.066,.081,-.039,beard],[1.624,.077,.094,-.03,skin],
    [1.663,.085,.1,-.025,skin],[1.679,.086,.095,-.021,skin],
    [1.701,.085,.096,-.021,skin],[1.716,.085,.102,-.022,skin],
    [1.762,.083,.106,-.016,skin],[1.802,.059,.079,-.015,hair],
    [1.813,.031,.041,-.015,hair]
  ]:[
    [1.573,.044,.048,-.058],[1.618,.078,.088,-.035,skin],
    [1.692,.086,.105,-.021,skin],[1.776,.085,.111,-.012,skin]
  ];
  if(broad)for(const row of faceRows)row[1]+=.014*clamp(1-abs(row[0]-1.615)/.064);
  function jaw(x,y,z){
    if(hero){
      // Carry the beard line up to the temples on the same skin surface.
      const cheek=ease((abs(x)-.026)/.057);
      const jawline=clamp(1-abs(y-1.605)/.075);
      y+=jawline*(.026*cheek+.031*clamp((z+.073)/.109));
      x*=1+(.105*jawline+.03*clamp(1-abs(y-1.667)/.016));
      z-=.005*cheek*clamp(1-abs(y-1.664)/.019);
    }
    return head(x,y,z);
  }
  profile(jaw,faceRows,hero?18:near?12:7);
  if(hero){
    profile(head,[
      [1.639,.005,.005,-.123],[1.644,.014,.012,-.124,'#a3553a'],
      [1.65,.019,.015,-.125,'#bb6f4a'],[1.654,.017,.02,-.128,skin],
      [1.66,.013,.019,-.128,skin],[1.676,.011,.016,-.122,skin],
      [1.705,.012,.01,-.116,skin],[1.722,.014,.009,-.11,skin]
    ],10);
    profile(head,[[1.59,.045,.048,-.019],[1.611,.061,.061,-.004,skin],[1.638,.075,.072,.001,skin],[1.67,.081,.081,-.003,skin]],12);
  }
  const face=(color,a,b,c,d)=>{
    if(d)g.quad(head(...a),head(...b),head(...c),head(...d),color);
    else g.tri(head(...a),head(...b),head(...c),color);
  };
  for(const s of [-1,1]){
    if(near){
      const ear=head(s*.083,1.672,-.003);
      g.ball(...ear,.014,.032,.019,skin,hero?9:7,hero?6:4);
      g.ball(...head(s*.094,1.675,-.007),.004,.016,.009,hero?'#9e553a':'#915845',6,3);
      if(slim||hero&&s<0)g.ball(...head(s*.092,1.649,-.007),.005,.006,.005,trim,6,3);
      if(hero){
        face('#d39668',[s*.094,1.697,-.008],[s*.098,1.684,-.013],[s*.097,1.67,-.014],[s*.094,1.677,-.01]);
        face('#743d32',[s*.095,1.683,-.006],[s*.1,1.67,-.008],[s*.096,1.661,-.003]);
        // Nose wings, nostrils, philtrum, moustache and a relaxed half smile.
        face('#693930',[s*.005,1.646,-.138],[s*.014,1.648,-.135],[s*.013,1.645,-.132],[s*.005,1.644,-.134]);
        face('#ad5d42',[0,1.643,-.128],[s*.005,1.644,-.127],[s*.006,1.631,-.13],[0,1.63,-.13]);
        face(beard,[0,1.635,-.13],[s*.017,1.635,-.126],[s*.023,1.626,-.123],[0,1.628,-.133]);
        face(beard,[s*.017,1.635,-.126],[s*.028,1.627,-.119],[s*.033,1.61,-.113],[s*.019,1.625,-.125]);
        face('#8c4236',[0,1.627,-.131],[s*.01,1.629,-.131],[s*.028,1.623+s*.001,-.119],[0,1.621,-.134]);
        face('#572c2b',[0,1.622,-.135],[s*.028,1.624+s*.001,-.12],[s*.026,1.621+s*.001,-.12],[0,1.619,-.135]);
        face('#b05b4b',[0,1.619,-.135],[s*.025,1.622+s*.001,-.12],[s*.016,1.614,-.121],[0,1.612,-.129]);
        face('#ab583c',[0,1.612,-.129],[s*.016,1.614,-.121],[s*.01,1.606,-.118],[0,1.605,-.118]);
        face(beard,[0,1.61,-.125],[s*.009,1.61,-.123],[s*.007,1.604,-.121],[0,1.603,-.121]);
        face(hair,[s*.084,1.716,-.044],[s*.087,1.726,-.019],[s*.088,1.671,-.022],[s*.086,1.676,-.043]);
        face('#442c28',[s*.088,1.671,-.022],[s*.079,1.643,-.026],[s*.074,1.629,-.041],[s*.086,1.676,-.043]);
        face(hair,[s*.012,1.718,-.126],[s*.042,1.723,-.116],[s*.049,1.718,-.114],[s*.016,1.712,-.126]);
        face(hair,[s*.042,1.723,-.116],[s*.064,1.715,-.093],[s*.063,1.713,-.093],[s*.049,1.718,-.114]);
      }else{
        face(skin,[0,1.715,-.123],[s*.012,1.678,-.119],[s*.014,1.65,-.135],[0,1.655,-.154]);
        face(skin,[s*.012,1.678,-.119],[s*.017,1.649,-.125],[s*.014,1.65,-.135]);
        face('#975040',[0,1.655,-.154],[s*.014,1.65,-.135],[0,1.643,-.13]);
        face(slim?'#9b4d4d':'#743d32',[0,1.627,-.129],[s*.025,1.624,-.121],[0,1.62,-.132]);
        face(slim?'#c96659':'#b8624b',[0,1.62,-.132],[s*.024,1.623,-.121],[0,1.613,-.127]);
      }
    }
    if(shades){
      if(club){
        const eye=(w,h,z)=>loop(12,(x,y)=>head(s*(.041+w*x),1.691+h*y,z+.011*x));
        const ring=eye(.037,.025,-.128);
        band(eye(.041,.029,-.107),ring,'#0d2f3f');
        band(ring,eye(.033,.023,-.132),'#46d9e7');
        cap(eye(.034,.023,-.133),'$#256682');
        strap(head(s*.077,1.696,-.111),head(s*.098,1.689,-.008),.006,.005,seam,5);
        strap(head(s*.098,1.689,-.008),head(s*.063,1.691,.079),.006,.005,seam,5);
        strap(head(s*.063,1.691,.079),head(0,1.692,.097),.006,.005,seam,5);
      }else if(hero){
        const rim='#342326',gold='#e9af62';
        const lens=(x,y,d=0)=>head(s*x,1.691+y,-.14+.414*x+.086*y+d);
        const frame=[[.006,.017],[.024,.022],[.075,.022],[.082,.018],[.079,-.004],
          [.074,-.014],[.064,-.021],[.04,-.024],[.025,-.022],[.015,-.015],[.008,-.004]];
        const front=frame.map(([x,y])=>lens(x,y)),back=frame.map(([x,y])=>lens(x,y,.009));
        const glass=frame.map(([x,y])=>lens(.042+(x-.042)*.873,y*.778,-.0008));
        band(front,back,rim);band(front,glass,rim);cap(glass,'+#192932');
        g.quad(lens(.014,.014,-.002),lens(.075,.017,-.002),lens(.074,.011,-.002),lens(.015,.002,-.002),'#486672');
        g.quad(lens(.041,.016,-.0022),lens(.049,.016,-.0022),lens(.038,.004,-.0022),lens(.032,.004,-.0022),'#688a8f');
        g.quad(lens(.072,.014,-.0022),lens(.081,.014,-.0022),lens(.08,.01,-.0022),lens(.072,.01,-.0022),gold);
        const hinge=head(s*.089,1.699,-.088),ear=head(s*.09,1.688,.006);
        strap(lens(.075,.015,.003),hinge,.005,.005,gold,5);
        strap(hinge,ear,.005,.004,rim,5);
        strap(lens(.009,.01),head(s*.006,1.693,-.12),.004,.005,gold,5);
      }else{
        face(dark,[s*.004,1.715,-.135],[s*.085,1.714,-.103],[s*.072,1.676,-.109],[s*.014,1.672,-.139]);
        if(near){
          face('+#192932',[s*.008,1.71,-.14],[s*.08,1.711,-.108],[s*.068,1.679,-.114],[s*.016,1.676,-.144]);
          face('#597580',[s*.008,1.71,-.141],[s*.08,1.711,-.109],[s*.077,1.701,-.111],[s*.012,1.692,-.144]);
          face(dark,[s*.083,1.71,-.102],[s*.091,1.696,-.003],[s*.091,1.688,-.003],[s*.081,1.702,-.101]);
        }
      }
    }else if(near){
      const eye=idle?.007*peak(.334,.414,.495):0;
      face(white,[s*.016,1.691,-.124],[s*.034,1.699-eye,-.118],[s*.054,1.692,-.106],[s*.035,1.684+eye*.83,-.118]);
      face(dark,[s*.029,1.698-eye,-.122],[s*.042,1.698-eye,-.117],[s*.041,1.684+eye*.83,-.117],[s*.028,1.684+eye*.83,-.122]);
      face(hair,[s*.012,1.711,-.124],[s*.047,1.718,-.111],[s*.063,1.71,-.095],[s*.011,1.705,-.124]);
    }else face(dark,[s*.021,1.696,-.127],[s*.055,1.697,-.099],[s*.049,1.688,-.104],[s*.021,1.688,-.127]);
  }
  if(hero){
    strap(head(-.012,1.702,-.135),head(.012,1.702,-.135),.0047,.0047,trim,6);
    strap(head(-.014,1.71,-.132),head(.014,1.71,-.132),.002,.002,dark,5);
  }else if(shades)face(dark,[-.011,1.705,-.139],[.011,1.705,-.139],[.01,1.697,-.14],[-.01,1.697,-.14]);
  if(hero){
    // Taper the cut into the nape and temples, with a swept wave above the
    // part. Each row follows the skull, including at the exposed hairline.
    const crown=[
      loop(20,(x,z)=>head(.084*x,1.704-.05*z-.018*max(0,z),(.101-.021*max(0,z))*z-.015)),
      loop(20,(x,z)=>head(.086*x,1.71-.046*z-.018*max(0,z),(.106-.011*max(0,z))*z-.015)),
      loop(20,(x,z)=>head(.087*x,1.719-.04*z-.014*max(0,z),(.108-.008*max(0,z))*z-.015)),
      loop(20,(x,z)=>head(.088*x,1.736-.028*z-.01*max(0,z),(.111-.004*max(0,z))*z-.015)),
      loop(20,(x,z)=>head(.09*x+.002,1.755-.022*z,.116*z-.017)),
      loop(20,(x,z)=>head(.088*x+.004,1.769-.019*z+.005*x,.115*z-.02)),
      loop(20,(x,z)=>head(.079*x+.011,1.786-.016*z+.005*x,.108*z-.019)),
      loop(20,(x,z)=>head(.061*x+.016,1.8-.011*z+.005*x,.089*z-.021)),
      loop(20,(x,z)=>head(.037*x+.021,1.811-.006*z,.06*z-.026)),
      loop(20,(x,z)=>head(.016*x+.022,1.815-.002*z,.03*z-.032))
    ];
    loft(crown,['#92593c','#704033','#4b2d29','#362729',hair,hair,hair,hair,hair],true);
    // Slim ribbons of highlights follow the comb direction, anchored to
    // the scalp for every head pose.
    function strand(i,u,d){
      const a=floor(u),row=crown[i],p=lerp(row[a%20],row[(a+1)%20],u-a);
      return lerp(head(0,1.721,-.019),p,1+d);
    }
    for(let j=0;j<18;j++){
      const u=6+.361*j+.085*sin(3*j),v=.31+.1*sin(j);
      const rows=[3,4,5,6,7,8,9].map((k,i)=>{
        const h=sin(PI*i/6),a=u-h*.65-i*.202;
        return [strand(k,a,.014),strand(k,a+.5*v,.009+h*(.026+.009*sin(j*7))),strand(k,a+v,.009)];
      });
      for(let i=1;i<rows.length;i++){
        const [a,b,c]=rows[i-1],[d,e,f]=rows[i];
        g.quad(a,b,e,d,j%3?'#34272a':'#412d30');
        g.quad(b,c,f,e,hair);
      }
    }
  }else{
    const scalp=near?12:7;
    const crown=[
      loop(scalp,(x,z)=>head(.087*x,1.717-.045*z-.025*max(0,z),(.107-.008*max(0,z))*z-.015)),
      loop(scalp,(x,z)=>head(.091*x,1.762-.018*z,.115*z-.016)),
      loop(scalp,(x,z)=>head(.076*x+.003,1.799-.011*z,.098*z-.018)),
      loop(scalp,(x,z)=>head(.041*x+.009,1.82-.009*z,.051*z-.027))
    ];
    loft(crown,[hair,hair,hair],true);
  }
  if(style===1||style===5){
    const tie=head(0,1.724,.092-.018*flat);
    g.ball(...tie,.054,.055,.064,hair,near?8:5,near?4:3);
    const flick=.036*step+.066*recoil;
    limb(tie,head(flick,1.587,.159-.047*flat),spine(flick*2,1.426,.185+abs(step)*.049-.112*flat),
      [[-.04,.049,.046],[.303,.038,.032,trim],[.61,.066,.068,hair],[1.36,.06,.051,hair],[2,.042,.033,hair]],near?8:5);
  }else if(style===2||style===4){
    profile(head,[[1.741,.101,.13,-.016],[1.801,.098,.12,-.016,trim],[1.843,.056,.075,-.016,trim]],near?10:6);
    for(const s of [-1,1]){
      face(trim,[0,1.756,-.101],[s*.089,1.746,-.092],[s*.075,1.736,-.204],[0,1.748,-.226]);
      if(near)face(dark,[0,1.752,-.101],[s*.089,1.742,-.092],[s*.075,1.732,-.204],[0,1.744,-.226]);
    }
    if(near)face(officer?',#dabb64':shirt,[-.017,1.802,-.137],[.017,1.802,-.137],[.013,1.771,-.144],[-.013,1.771,-.144]);
  }else if(!hero&&near){
    for(let i=0;i<8;i++){
      const a=i*TAU/8;
      g.ball(...head(.056*cos(a),1.786+.013*cos(i*3),.074*sin(a)-.025),.046,.049,.053,hair,6,4);
    }
  }

  if(near)g.headEnd=g.n;
  if(rig)region('head');
  const dive=paddle?1.512:swim?(pace?1.327:.247):0,roll=swim&&pace?(paddle?.062:.271)*cos(phase):0;
  const cp=cos(dive),sp=sin(dive),cr=cos(roll),sr=sin(roll);
  // A crawl rotates the whole body about the shoulder line, with the
  // neck stabilising the head independently for the breath.
  const neckDepth=neck[1]*sy-1.472;
  const raw=g.raw;
  for(let i=start;i<g.n;i+=9){
    const x=raw[i]*sx,y=raw[i+1]*sy,z=raw[i+2];
    raw[i]=x;raw[i+1]=y;
    if(helm){
      // Boat coordinates use +Z as the bow, with a higher driving position.
      raw[i]=(aviator?.368:-.536)-x;raw[i+1]=y+(aviator?.651:.062);raw[i+2]=(aviator?-.119:-.559)-z;
      if(raw[i+7]>8){raw[i+7]=20-raw[i+7];raw[i+8]-=6*Math.sign(raw[i+8])}
    }else if(dine){
      raw[i+1]=.55+(y-.941*sy);raw[i+2]-=.017;
    }else if(rest){
      const v=(y-.947)*.72;
      raw[i+1]=.364+v;raw[i+2]+=max(0,v)*.74-.102;
    }else if(seated){
      raw[i]+=passenger?.401:-.401;raw[i+1]=y/sy-(coupe?.520:.499);raw[i+2]+=coupe?.203:.226;
    }else if(swim){
      const a=y-1.472,f=i<headStart?1:0;
      raw[i]=x*cr-z*sr;
      raw[i+1]=1.461+(f?a*cp+(z*cr+x*sr)*sp:a+neckDepth*(cp-1)+neck[2]*sp);
      raw[i+2]=f?(z*cr+x*sr)*cp-a*sp:z+neck[2]*(cp-1)-neckDepth*sp;
      if(paddle){raw[i+1]-=1.205;raw[i+2]-=.514}
      if(f&&raw[i+7]>8){
        const nx=raw[i+7]-10,ny=raw[i+8]-3*Math.sign(raw[i+8]);
        const nz=Math.sign(raw[i+8])*sqrt(max(0,1-nx*nx-ny*ny));
        const w=(nz*cr+nx*sr)*cp-ny*sp;
        raw[i+7]=10+nx*cr-nz*sr;raw[i+8]=ny*cp+(nz*cr+nx*sr)*sp+(w<0?-3:3);
      }
    }
  }
}
