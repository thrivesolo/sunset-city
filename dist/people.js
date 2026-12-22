'use strict';
// The local front is -Z. A full gait cycle begins at the left heel strike.
// One-shot actions use the same phase range but sample the endpoint as well.
function person(g,seed,phase=0,pace=0,action='walk',detail=false){
  const hero=seed===0,near=hero||detail;
  const idle=action==='idle',wave=action==='wave',crouch=action==='crouch';
  const jump=action==='jump',land=action==='land',swim=action==='swim',seat=action==='seat';
  const impact=action==='impact',stumble=action==='stumble',dodge=action==='dodge';
  const rest=action==='rest',passenger=action==='passenger'||rest,seated=action==='drive'||passenger;
  const random=rng(seed+127);
  const pick=list=>list[(floor(random()*1048576)%list.length)];
  const style=hero?0:pick([1,2,3,4,5,6]),slim=style%2===1;
  const hair=hero?'#251e23':pick(['#503026','#382a23','#241e22','#c98c4a','#8e4932','#493830','#a29083']);
  const shirt=hero?'#0c8785':pick(['#3079a0','#e85442','#ffba36','#f6dfbb','#258c92','#de7a89','#7663b7','#f6f3e4','#244866','#88ab71','#af3647']);
  const pants=hero?'#303952':pick(['#242c46','#455779','#b07d59','#27557a','#39334b','#d9ba89']);
  const trim=hero?'#ffc172':pick(['#fdba3c','#e6563e','#36334c','#15838c','#f8e2d7']);
  const skin=hero?'#c77e54':pick(['#854e38','#c28054','#d9976c','#663d32','#efb78e','#995f45','#e5a675']);
  const shorts=!hero&&pick([true,true,false]),shades=hero||style===2||style===3||style===6;
  const sy=hero?1:pick([.89,.94,.98,1.02,1.04]),sx=hero?1:slim?.88:pick([.93,1,1.05,1.14]);
  const broad=!slim&&!hero&&seed%3===1;
  const vest=style===1||style===4,jersey=style===6;
  const white='#f7f2e5',sole='#d6d6c8',dark='#171f30',seam=hero?'#085859':trim;
  const start=g.n,t=clamp(phase/TAU);
  function ease(u){u=clamp(u);return u*u*(3-2*u)}
  const ramp=(a,b)=>ease((t-a)/(b-a));
  const peak=(a,b,c)=>ramp(a,b)*(1-ramp(b,c));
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
  const bob=idle||crouch&&!walk?cos(phase*2+seed):0;
  const shift=idle?.024*sin(phase+seed):0;
  const sprintLift=run*sin(phase*2-.355);
  const hips=[shift-.036*step*(1-.6*run)+.043*rise+.066*duck+.055*pace*reach,
    .941+.004*bob-walk*(.043-.043*step*step)-run*(.035+.067*sprintLift)
      -.773*down-.058*recoil*(1-flat)-.086*catchStep-.204*duck-.233*brace-.037*leap-(crouch?.307:0)
      +.029*(impact?peak(.25,.293,.374):0),
    .017+.072*brace+.036*recoil+.117*rise+.045*duck+(crouch?.106:0)];
  const lean=.034+.061*walk+.21*run+(crouch?.516:0)+.427*duck+.498*brace+.199*leap
    -.193*recoil*(1-flat)+.308*catchStep-1.565*flat+.7*rise+.618*reach-(seated?.112:0);
  const turn=-swing*(.147+.096*run)+.084*sin(phase+seed)*idle+.144*rise+.23*duck+.266*pace*reach;
  const bank=-.045*step+.032*sin(phase+seed)*idle-.061*flat+.144*rise-.18*duck+.094*catchStep;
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
  const neck=spine(0,1.548,-.024);
  const glance=swim&&pace?.914*peak(.213,.439,.621):idle?.37*sin(phase+seed+.48):wave?.17*sin(phase):.5*duck+.24*rise-.137*swing;
  const nod=.046+.037*bob+.054*run+.062*leap+.09*brace+.08*duck+.13*rise;
  const headPitch=-1.386*flat+.224*lean+(swim&&pace?.373:0)+nod+.117*reach;
  function head(x,y,z){
    const h=y-1.572,k=z+.024,a=turn*.28+glance,dx=x*cos(a)-k*sin(a),dz=k*cos(a)+x*sin(a);
    return [neck[0]+dx-h*bank*.55,neck[1]+h*cos(headPitch)+dz*sin(headPitch)+dx*bank*.55,
      neck[2]+dz*cos(headPitch)-h*sin(headPitch)];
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
    const rows=sections.map(([q,w,d])=>section(q<1?lerp(a,b,q):lerp(b,c,q-1),
      lerp(u,v,ease((q-.78)/.44)),w,d,n));
    loft(rows,sections.slice(1).map(row=>row[3]),true);
  }
  function strap(a,b,r,s,color,n=6,closed=true){
    const axis=sub(b,a),A=section(a,axis,r,r,n),B=section(b,axis,s,s,n);
    band(A,B,color);if(closed){cap(A,color);cap(B,color)}
  }

  // 1.52 m walk, 3.12 m sprint, 1.02 m crouch. During stance the sole
  // travels backwards exactly as fast as the root advances. The trailing
  // heel rolls over the toe before the knee folds for the return swing.
  for(const s of [-1,1]){
    const u=(t+(s>0?.5:0))%1;
    const stance=crouch?.606:mix(.54,.28,run);
    const stride=crouch?1.02:mix(1.52,3.12,run);
    const lead=crouch?.263:mix(.382,.341,run);
    const q=clamp((u-stance)/(1-stance)),mid=sin(PI*q);
    const strike=crouch?.038:.162;
    const heel=strike*(1-ease(u/.094)),toe=(.435+.533*run)*ease((u-stance+.114)/.114);
    let tilt=walk*(q?toe*(1-ease(q/.771))+.273*mid-strike*ease((q-.7)/.3):toe-heel);
    let z=walk*(stride*min(stance,u)-lead-stride*stance*ease((q-.087)/.795)+.064*sin(TAU*q))+(1-walk)*s*.051;
    let y=walk*(.094+.249*run)*mid**2;
    let x=s*(.124-walk*.045+.015*step);
    const hip=[hips[0]+s*.093,hips[1]+.011*s*step,hips[2]+s*swing*.042];
    if(jump){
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
    }else if(seat){
      const outer=s===pace,leg=1-ramp(outer?.199:.368,outer?.755:.921);
      y+=leg*.631;z=mix(z,-.571,leg);x+=pace*(outer?.179:.089)*reach;
      tilt=.243*leg;
    }else if(swim){
      z=.182*s*sin(phase*3)+.031;y=.032+.022*s*cos(phase*3);tilt=1.021;
    }
    const ankle=[x,y+.099*cos(tilt)+max(.201*sin(tilt),-.075*sin(tilt)),z];
    const dy=ankle[1]-hip[1],dz=ankle[2]-hip[2],d=hypot(dy,dz)||1;
    const bend=sqrt(max(0,.425**2-.25*d*d))/d;
    let knee=[mix(hip[0],x,.45)+s*(.011+.041*rise),hip[1]+dy*.5-dz*bend,hip[2]+dz*.5+dy*bend];
    if(seated){
      knee=[s*.132,rest?.976:1.04,rest?-.442:-.362];
      ankle.splice(0,3,s*.127,rest?.914:.813,rest?-.835:-.69);
      strap(hip,knee,.101,.076,pants);strap(knee,ankle,.077,.049,shorts?skin:pants);
      if(rest)g.ball(ankle[0],ankle[1]+.048,ankle[2]-.024,.071,.133,.063,white,7,4);
      continue;
    }
    const low=shorts?skin:pants,cuff=hero?'#404b62':shorts?white:pants;
    limb(hip,knee,ankle,near?[
      [-.03,.079,.082],[.18,.09,.102,pants],[.49,.087,.104,pants],[.717,.081,.09,pants],
      [.756,.083,.091,hero?'#353e55':pants],[.801,.071,.077,low],[.955,.067,.079,low],
      [1.061,.063,.07,low],[1.286,.074,.084,low],[1.491,.065,.069,low],
      [1.756,.051,.055,low],[1.824,.055,.059,cuff],[1.914,.054,.054,cuff],[2.04,.043,.046,shorts?white:dark]
    ]:[
      [-.046,.088,.094],[.74,.079,.089,pants],[1,.068,.073,low],[1.38,.074,.08,low],[2.04,.041,.047,low]
    ],hero?10:near?8:5);
    function shoe(a,b,c){
      const toeOut=.116*s;
      return [x+a*cos(toeOut)-c*sin(toeOut),ankle[1]+b*cos(tilt)+c*sin(tilt),
        z+c*cos(tilt)+a*sin(toeOut)-b*sin(tilt)];
    }
    const sneaker=near?[[0,.075],[.043,.061],[.057,.019],[.059,-.051],[.067,-.112],
      [.06,-.162],[.037,-.194],[0,-.201],[-.049,-.183],[-.065,-.123],[-.053,-.057],[-.049,.044]]:
      [[-.054,.075],[.054,.075],[.064,-.186],[-.064,-.186]];
    const layer=(h,w,l,r)=>sneaker.map(([a,c])=>shoe(a*w,h+max(0,-c-.102)*r,c*l));
    const bottom=layer(-.099,1,1,.027),rubber=layer(-.068,1.012,1,.061),top=layer(.026,.798,.39,.024);
    cap(bottom,dark);band(bottom,rubber,sole);
    if(near){
      const toeBox=layer(-.027,.929,.933,.056);
      band(rubber,toeBox,white);band(toeBox,top,white);
      const heel=layer(-.012,.955,.966,0);
      for(let j of [0,1,sneaker.length-1]){
        const k=(j+1)%sneaker.length;
        g.quad(rubber[j],rubber[k],heel[k],heel[j],seam);
      }
      if(hero)for(let i=0;i<4;i++){
        const c=-.12+.048*i;
        g.quad(shoe(-.046,-.0989,c),shoe(.047,-.0989,c+.012),shoe(.046,-.0989,c+.022),shoe(-.046,-.0989,c+.01),'#505668');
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
      }
      g.quad(tongue(-.018,.9,.006),tongue(.018,.9,.006),tongue(.018,1,.006),tongue(-.018,1,.006),shirt);
      for(const k of [-1,1]){
        g.quad(shoe(.067*k,-.064,-.061),shoe(.067*k,-.064,-.096),shoe(.059*k,-.011,-.039),shoe(.058*k,-.011,-.006),shirt);
      }
    }else band(rubber,top,white);
    cap(top,white);
  }
  // The split shirt is made of shaped panels. Artwork follows the actual
  // mesh, including under a shoulder twist and while folding at the waist.
  profile(spine,[[.845,.124,.082,.014],[.878,.158,.11,.019,pants],[.934,.178,.116,.013,pants],[1.019,.154,.105,0,pants]]);
  const waist=slim?.144:broad?.191:.17;
  const chest=hero?.217:slim?.191:broad?.226:.209;
  const shirtRows=near?[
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
  const cloth=profile(spine,shirtRows,near?12:6);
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
  if(hero){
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
      patch(1,'#0a7877',[0,1.39],[s*.15,1.423],[s*.148,1.432],[0,1.396]);
      for(const [y,w] of [[1,.159],[1.038,.144],[1.105,.127]]){
        patch(1,'#087e7d',[s*w,y],[s*(w-.079),y+.022],[s*(w-.026),y+.016],null,.005);
      }
      const inset=[[.934,.026],[.953,.027],[1.019,.031],[1.126,.035],[1.21,.039],[1.316,.044],[1.389,.053],[1.442,.061],[1.49,.055]];
      for(let j=1;j<inset.length;j++){
        const [y,w]=inset[j-1],[h,r]=inset[j];
        patch(-1,j<7?'#ede3ca':j===7?white:skin,[0,y],[s*w,y],[s*r,h],[0,h],.004);
        patch(-1,seam,[s*w,y],[s*(w+.007),y],[s*(r+.007),h],[s*r,h],.005);
      }
      patch(-1,skin,[0,1.421],[s*.06,1.442],[0,1.444],null,.006);
      patch(-1,'#31a19b',[s*.046,1.343],[s*.113,1.447],[s*.063,1.495],[s*.065,1.443],.012);
      patch(-1,seam,[s*.061,1.49],[s*.123,1.449],[s*.083,1.452],null,.013);
      patch(-1,trim,[0,1.425],[s*.048,1.468],[s*.047,1.472],[0,1.43],.009);
      for(let i=0;i<3;i++){
        const h=.987+i*.048,d=s*(.138-i*.008);
        patch(-1,'#17928c',[d,h],[s*.042,h+.036],[d,h+.014]);
      }
    }
    for(let i=0;i<5;i++){
      const y=.992+i*.078,x=.044+i*.004;
      patch(-1,trim,[x,y],[x+.009,y+.002],[x+.008,y+.011],[x-.001,y+.008],.006);
    }
    patch(-1,'#107475',[-.062,1.386],[-.124,1.391],[-.116,1.301],[-.062,1.294],.006);
    patch(-1,'#45aca7',[-.062,1.385],[-.124,1.39],[-.12,1.379],[-.062,1.374],.009);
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
  if(near)profile(spine,[[1.474,.121,.086,-.008],[1.504,.087,.078,-.01,seam],
    [1.515,.076,.068,-.01,hero?'#1b9791':shirt]],10);

  const armsBegin=g.n/9;
  for(const s of [-1,1]){
    const shoulder=spine(s*(chest-.02),1.406,.003);
    const pump=s*walk*cos(phase-.144);
    let upper=.166-pump*(.436+.292*run)+.166*run;
    let lower=upper-.34-.233*walk-1.034*run;
    const backswing=run*max(0,-pump);
    let spread=.172+.023*walk+.081*run+.164*backswing,inward=-.054-.216*run+.161*backswing;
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
    const elbow=along(shoulder,upper,spread,.306),wrist=along(elbow,lower,inward,.26);
    if(impact){elbow[1]=max(.072,elbow[1]);wrist[1]=max(.079,wrist[1])}
    const sleeve=vest?.258:slim?.452:.649;
    limb(shoulder,elbow,wrist,near?[
      [-.233,.021,.034],[-.172,.06,.074,shirt],[-.011,.082,.1,shirt],
      [.166,.082,.087,shirt],[sleeve-.062,.081,.077,shirt],[sleeve,.081,.079,seam],
      [sleeve+.008,.056,.061,skin],[.849,.052,.052,skin],[1,.046,.05,skin],
      [1.201,.052,.058,skin],[1.426,.046,.049,skin],[1.853,.031,.036,skin],[2.039,.028,.032,skin]
    ]:[
      [-.13,.065,.082],[.17,.081,.086,shirt],[sleeve,.071,.076,shirt],
      [sleeve+.011,.051,.056,skin],[1,.047,.048,skin],[1.34,.052,.052,skin],[2.05,.028,.031,skin]
    ],hero?10:near?7:5);
    // Rotate the thumb and fingertips with the forearm. Fingers close into a
    // loose fist with effort, then open for a fall or a catch.
    const curl=clamp(.303+.587*run+.271*leap+.521*seated-.255*(duck+recoil+down+wave));
    const fingers=norm(sub(wrist,elbow));
    const across=norm([0,-fingers[2],fingers[1]]);
    const palm=norm(cross(fingers,across));
    function hand(a,b,c){
      const p=wrist.map((v,j)=>v+fingers[j]*a+across[j]*b-palm[j]*c*s);
      if(impact)p[1]=max(hero?.016:.043,p[1]);
      return p;
    }
    if(near){
      const palmRows=[[0,.028,.031],[.048,.027,.043],[.086,.022,.041],[.098,.019,.038]];
      loft(palmRows.map(([a,w,d])=>loop(8,(x,z)=>hand(a,z*d,w*x))),[skin,skin,skin],true);
      if(hero)for(let j=0;j<4;j++){
        const b=(j-1.5)*.019,l=.083-abs(j-1.85)*.011;
        const mid=hand(.087+l*.52,b*(1.12-curl*.131),.018*curl);
        const tip=hand(.09+l*(1-.548*curl),b*(1.266-.29*curl),.067*curl);
        strap(hand(.087,b,0),mid,.011,.01,skin,5,false);
        strap(mid,tip,.01,.0074,skin,5);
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
        if(hero)strap(b,hand(-.033,0,-.048),.017,.017,dark,9);
      }
    }else strap(wrist,hand(.147,0,.032*curl),.038,.026,skin,5);
  }
  if(seated&&!passenger)(g.parts??=[]).push([armsBegin,g.n/9,9,-.401,.827,-.22]);

  const headStart=g.n;
  if(near){
    g.headStart=g.n;
    g.headPivot=[neck[0]*sx,neck[1]*sy,neck[2]];
  }
  const beard=hero?'#693e2f':skin;
  const faceRows=near?[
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
      const cheek=clamp((abs(x)-.021)/.046);
      y+=.028*cheek*clamp(1-abs(y-1.599)/.071);
    }
    return head(x,y,z);
  }
  profile(jaw,faceRows,hero?16:near?12:7);
  const face=(color,a,b,c,d)=>{
    if(d)g.quad(head(...a),head(...b),head(...c),head(...d),color);
    else g.tri(head(...a),head(...b),head(...c),color);
  };
  for(const s of [-1,1]){
    if(near){
      const ear=head(s*.083,1.672,-.003);
      g.ball(...ear,.014,.032,.019,skin,7,4);
      g.ball(...head(s*.094,1.675,-.007),.004,.016,.009,hero?'#9e553a':'#915845',6,3);
      if(slim||hero&&s<0)g.ball(...head(s*.092,1.649,-.007),.005,.006,.005,trim,6,3);
      // Cheek, bridge, nostril and the edge of the lower lip.
      face(skin,[0,1.715,-.123],[s*.012,1.678,-.119],[s*.014,1.65,-.135],[0,1.655,-.154]);
      face(skin,[s*.012,1.678,-.119],[s*.017,1.649,-.125],[s*.014,1.65,-.135]);
      face(hero?'#8b4532':'#975040',[0,1.655,-.154],[s*.014,1.65,-.135],[0,1.643,-.13]);
      face(slim?'#9b4d4d':'#743d32',[0,1.627,-.129],[s*.025,1.624,-.121],[0,1.62,-.132]);
      face(slim?'#c96659':'#b8624b',[0,1.62,-.132],[s*.024,1.623,-.121],[0,1.613,-.127]);
      if(hero){
        face(beard,[s*.003,1.636,-.13],[s*.018,1.633,-.126],[s*.03,1.62,-.119],[s*.003,1.627,-.132]);
        face(hair,[s*.086,1.714,-.043],[s*.089,1.729,-.023],[s*.087,1.674,-.028],[s*.085,1.682,-.04]);
      }
    }
    if(shades){
      if(hero){
        const rim='#342326',gold='#e9af62';
        const lens=(x,y,d=0)=>head(s*x,1.69+y,-.136+.414*x+.097*y+d);
        const frame=[[.005,.021],[.077,.023],[.083,.018],[.078,-.009],
          [.067,-.019],[.032,-.022],[.014,-.017],[.006,-.004]];
        const front=frame.map(([x,y])=>lens(x,y)),back=frame.map(([x,y])=>lens(x,y,.009));
        const glass=frame.map(([x,y])=>lens(.042+(x-.042)*.873,y*.778,-.0008));
        band(front,back,rim);band(front,glass,rim);cap(glass,'+#192932');
        g.quad(lens(.011,.016,-.002),lens(.077,.017,-.002),lens(.076,.011,-.002),lens(.014,.002,-.002),'#557685');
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
  const scalp=hero?16:near?12:7;
  const crown=[
    loop(scalp,(x,z)=>head(.087*x,1.717-.045*z-.025*max(0,z),(.107-.008*max(0,z))*z-.015)),
    loop(scalp,(x,z)=>head(.091*x,1.762-.018*z,.115*z-.016)),
    loop(scalp,(x,z)=>head(.076*x+.003,1.799-.011*z,.098*z-.018)),
    loop(scalp,(x,z)=>head(.041*x+.009,1.82-.009*z,.051*z-.027))
  ];
  loft(crown,[hero?'#36262a':hair,hair,hair],true);
  if(hero){
    // A short tapered cut with a swept part and overlapping locks.
    for(let j=0;j<8;j++){
      const u=j/7,x=(u-.5)*.131,h=.016*sin(u*PI)+.002*cos(j*2.1)-.009*u;
      const lock=([dx,y,z])=>head(x+dx,y+h,z+x*x*8.16);
      const rows=[
        [0,1.768,-.113,.007,.006],[-.009,1.778,-.126,.014,.012],
        [.002,1.8,-.109,.018,.018],[.01,1.808,-.074,.016,.017],
        [.008,1.797,-.029,.011,.009]
      ].map(([dx,y,z,w,d])=>loop(5,(a,b)=>lock([dx+w*a,y+d*b,z])));
      const color=j%3?'#302426':'#382629';
      loft(rows,[hair,color,color,hair],true);
    }
  }else if(style===1||style===5){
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
    if(near)face(shirt,[-.017,1.802,-.137],[.017,1.802,-.137],[.013,1.771,-.144],[-.013,1.771,-.144]);
  }else if(near){
    for(let i=0;i<8;i++){
      const a=i*TAU/8;
      g.ball(...head(.056*cos(a),1.786+.013*cos(i*3),.074*sin(a)-.025),.046,.049,.053,hair,6,4);
    }
  }

  if(near)g.headEnd=g.n;
  const dive=swim?(pace?1.327:.247):0,roll=swim&&pace?.271*cos(phase):0;
  const cp=cos(dive),sp=sin(dive),cr=cos(roll),sr=sin(roll);
  // A crawl rotates the whole body about the shoulder line, with the
  // neck stabilising the head independently for the breath.
  const neckDepth=neck[1]*sy-1.472;
  const raw=g.raw;
  for(let i=start;i<g.n;i+=9){
    const x=raw[i]*sx,y=raw[i+1]*sy,z=raw[i+2];
    raw[i]=x;raw[i+1]=y;
    if(rest){
      const v=(y-.947)*.72;
      raw[i+1]=.364+v;raw[i+2]+=max(0,v)*.74-.102;
    }else if(seated){
      raw[i]+=passenger?.401:-.401;raw[i+1]=y/sy-.499;raw[i+2]+=.226;
    }else if(swim){
      const a=y-1.472,f=i<headStart?1:0;
      raw[i]=x*cr-z*sr;
      raw[i+1]=1.461+(f?a*cp+(z*cr+x*sr)*sp:a+neckDepth*(cp-1)+neck[2]*sp);
      raw[i+2]=f?(z*cr+x*sr)*cp-a*sp:z+neck[2]*(cp-1)-neckDepth*sp;
      if(f&&raw[i+7]>8){
        const nx=raw[i+7]-10,ny=raw[i+8]-3*Math.sign(raw[i+8]);
        const nz=Math.sign(raw[i+8])*sqrt(max(0,1-nx*nx-ny*ny));
        const w=(nz*cr+nx*sr)*cp-ny*sp;
        raw[i+7]=10+nx*cr-nz*sr;raw[i+8]=ny*cp+(nz*cr+nx*sr)*sp+(w<0?-3:3);
      }
    }
  }
}
