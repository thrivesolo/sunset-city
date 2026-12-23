'use strict';

// The frontage between 1st and 2nd on Ocean Drive. Keep the street dressing
// in its own pass so it never advances the city's procedural layout seed.
function oceanDrive(objects,place,geo,furniture,guests){
  const cream='#fff0ce',brass=',#cb9752',bronze=',#674235',dark='#122e38';
  const mint='#57c4b1',tangerine='#e46748',bulb='*#ffda8f',jade='*#79ffdf';
  const sides=[-1,1],rand=rng(1938);
  function post(g,x,y,z,height,r,col,n=8){
    g.rod([x,y,z],[x,y+height,z],r,r,col,n);
  }
  function disc(g,x,y,z,r,col,n=16){
    // Flush inlays, including the little centre labels on the vinyl.
    const p=a=>[x+r*cos(a),y+r*sin(a),z];
    for(let i=0;i<n;i++)g.tri([x,y,z],p(i*TAU/n),p((i+1)*TAU/n),col);
  }
  function block(x,z,w,d,h){
    furniture.push({x,z,w:w*.5,d:d*.5,h});
  }

  // Raised channel letters. The shallow returns catch daylight even when
  // the tubes are off. Bevel each join along the two strokes' bisector.
  function lettering(g){
    const strokes={
      O:[[[.19,0],[.065,.066],[0,.21],[0,.79],[.065,.934],[.19,1],[.46,1],[.585,.934],[.65,.79],[.65,.21],[.585,.066],[.46,0],[.19,0]]],
      C:[[[.65,.82],[.59,.94],[.46,1],[.19,1],[.065,.934],[0,.79],[0,.21],[.065,.066],[.19,0],[.46,0],[.59,.06],[.65,.18]]],
      E:[[[.62,1],[0,1],[0,0],[.62,0]],[[.065,.5],[.532,.5]]],
      A:[[[0,0],[.292,1],[.36,1],[.65,0]],[[.153,.351],[.499,.351]]],
      N:[[[0,0],[0,1],[.65,0],[.65,1]]],
      D:[[[0,0],[0,1],[.35,1],[.54,.935],[.65,.743],[.65,.257],[.54,.065],[.35,0],[0,0]]],
      R:[[[0,0],[0,1],[.431,1],[.57,.936],[.635,.819],[.635,.681],[.57,.57],[.431,.5],[.061,.5]],[[.32,.5],[.65,0]]],
      I:[[[.325,0],[.325,1]]],
      V:[[[0,1],[.294,0],[.356,0],[.65,1]]]
    };
    let x=-3.843;
    for(const letter of 'OCEAN DRIVE'){
      if(letter===' '){x+=.34;continue}
      for(const path of strokes[letter]){
        const end=path.length-1;
        const closed=path[0][0]===path[end][0]&&path[0][1]===path[end][1];
        function normal(i){
          const [a,b]=sub(path[i+1],path[i]);
          return norm([-b,a,0]);
        }
        let prev;
        for(let i=0;i<=end;i++){
          const a=normal(i?i-1:closed?end-1:0),b=normal(i<end?i:closed?0:end-1);
          const bend=.061/(1+dot(a,b)),u=bend*(a[0]+b[0]),v=bend*(a[1]+b[1]);
          const vertex=(s,z)=>[x+.85*(path[i][0]+u*s),4.543+.864*(path[i][1]+v*s),z];
          const p=[vertex(1,.512),vertex(1,.658),vertex(-1,.658),vertex(-1,.512)];
          if(prev){
            for(let k=0;k<3;k++)g.quad(prev[k],prev[k+1],p[k+1],p[k],k===1?'!#fff6ca':brass);
          }
          if(!closed&&(i===0||i===end))g.quad(...p,brass);
          prev=p;
        }
      }
      x+=letter==='I'?.482:.791;
      if(letter==='R')x-=.158;
      if(letter==='I')x+=.158;
    }
  }

  function gateway(g){
    const teal='#166c71',peach='#ffb899',rose='*#ff6d67';
    for(const s of sides){
      const x=s*4.48;
      g.box(x,.16,0,1.466,.34,1.55,'&#dca784');
      g.box(x,.543,0,1.287,.432,1.38,teal);
      g.box(x,.806,0,1.342,.112,1.43,cream);
      g.box(x,2.69,0,1.036,3.714,1.024,cream);
      // Corner flutes and the three graduated fins above each pylon.
      for(let j=0;j<3;j++){
        const h=6.36-j*.462,u=x+s*(j*.337-.162);
        g.box(u,(.86+h)/2,0,.332,h-.86,1.237-j*.087,j===1?peach:cream);
        for(const f of sides)g.box(u,(h+1.29)/2,f*(.622-j*.0435),.061,h-1.15,.057,j===1?jade:rose);
      }
      for(let j=0;j<4;j++){
        g.box(x+.063*s,3.72+.131*j,0,1.176+j*.098,.095,1.361+j*.063,j%2?teal:cream);
      }
      for(const f of sides){
        g.box(x-s*.23,2.33,.643*f,.257,1.739,.071,bronze);
        g.box(x-s*.23,2.33,.708*f,.172,1.53,.096,bulb);
        for(let j of sides)g.box(x-s*.23,2.33+.757*j,.708*f,.287,.068,.198,brass);
      }
      block(15.27+x,32.46,1.419,1.49,5.9);
    }
    // Continuous clear span over the promenade and cycle lane.
    g.box(0,4.96,0,8.662,1.292,1.046,dark);
    g.box(0,4.244,0,10.802,.163,1.79,cream);
    g.box(0,4.129,0,8.171,.086,1.184,teal);
    g.box(0,5.713,0,8.849,.223,1.488,cream);
    g.box(0,5.872,0,6.83,.116,1.151,teal);
    g.box(0,5.957,0,5.639,.062,1.058,peach);
    for(let i=-5;i<=5;i++)post(g,i*.68,4.046,0,.061,.086,bulb);
    for(const f of sides){
      g.pose(0,0,0,f>0?0:PI);
      lettering(g);
      g.box(0,4.247,.916,10.67,.052,.061,rose);
      g.box(0,5.691,.759,8.724,.061,.061,jade);
      // A fan of brass sunbeams rises from the ocean horizon.
      for(let j=-7;j<=7;j++){
        const a=j*.1965,r=2.17-.042*abs(j);
        const pt=(t,h,z)=>[h*sin(t),5.767+h*cos(t),z];
        g.quad(pt(a-.026,1.03,.053),pt(a+.026,1.03,.053),pt(a+.018,r,.053),pt(a-.018,r,.053),brass);
        g.rod(pt(a,1.05,.075),pt(a,r,.075),.025,.023,bulb,5);
      }
      for(let i=0;i<10;i++){
        const lo=(i+.092)/10,hi=(i+.965)/10,r=1.384;
        const edge=(h,s)=>[s*r*sqrt(1-h*h),5.919+h*r,.113];
        const hue=['*#fe536c','*#fa6461','*#fc7b5d','*#fe8d58','*#ffa359','*#ffc069','*#ffcf78','*#ffdd86','*#ffe49c','*#ffe6ac'][i];
        g.quad(edge(lo,-1),edge(lo,1),edge(hi,1),edge(hi,-1),hue);
      }
      g.pose();
    }
    g.glow=[11,71,136,117];
  }
  place(geo(gateway),15.27,32.46,0,.08,9.4,211);
  place(geo(promenadeGarden,1),18.8,45.65,0,.078,3.7,94);

  const shops=[
    {hotel:'OCEANA',side:1,brand:'SUNDAE',trade:'GELATO',ink:'#89324d',color:'#ee7381',light:'*#ffbac2',wall:'#ffcc96',stock:gelateria,staff:8},
    {hotel:'OCEANA',side:-1,brand:'MAMBO',trade:'VINYL & TAPES',ink:'#142e4d',color:'#ce523c',light:'*#f98555',wall:'#a06145',stock:records,staff:12},
    {hotel:'MIRAGE',side:1,brand:'MOKA',trade:'ESPRESSO',ink:'#124846',color:'#269981',light:jade,wall:'#c7946b',stock:coffee,staff:4},
    {hotel:'MIRAGE',side:-1,brand:'TIDELINE',trade:'SURF CLUB',ink:'#153450',color:'#2e8bb4',light:'*#82e8f4',wall:'#9ed5c1',stock:longboards,staff:7}
  ];

  // Shallow, open-front rooms between the recessed hotel facade and the
  // existing planting beds. Coordinates are relative to the shop's back wall.
  function shopfront(g,{ink,color,light,wall,side,brand,trade}){
    const width=7.32;
    g.box(0,1.76,.062,width,3.49,.097,wall);
    g.box(0,.038,.714,width,.055,1.421,'&#bc7754');
    g.box(0,3.243,.751,width,.19,1.513,'w#b67c4d');
    for(const s of sides){
      g.box(s*3.594,1.628,.718,.124,3.24,1.431,ink);
      g.box(s*3.57,1.631,1.467,.162,3.27,.141,brass);
      g.box(s*3.57,1.759,1.548,.064,2.32,.034,light);
      g.box(s*3.427,1.615,.175,.119,3.03,.117,brass);
      g.box(s*3.427,1.835,.235,.075,2.31,.053,bulb);
    }
    // Fluted bar, contrasting stone countertop and inset metal kick rail.
    g.box(0,.496,1.244,7.129,.926,.358,ink);
    g.box(0,.55,1.426,7.025,.632,.034,color);
    for(let j=-22;j<=22;j++)g.box(j*.153,.564,1.452,.036,.617,.036,ink);
    g.box(0,.188,1.454,7.072,.063,.083,brass);
    g.box(0,.917,1.452,7.04,.046,.049,bulb);
    g.box(0,.999,1.249,7.152,.091,.533,'&#ffebcc');
    g.box(0,1.018,1.516,7.117,.018,.024,brass);
    g.box(0,.616,1.491,2.038,.489,.063,ink);
    g.label(trade,0,.615,1.534,1.94,.413,0,cream,ink);

    // Striped retractable canopy with a scalloped, stitched valance.
    for(let j=0;j<21;j++){
      const l=width*(j/21-.5),r=l+width/21,mid=.5*(l+r);
      const cloth=j%2?cream:color;
      g.quad([l,3.36,1.357],[r,3.36,1.357],[r,2.848,3.133],[l,2.848,3.133],cloth);
      g.quad([l,2.848,3.133],[r,2.848,3.133],[r,2.697,3.133],[l,2.697,3.133],cloth);
      g.quad([l,2.697,3.133],[mid-.068,2.636,3.133],[mid+.068,2.636,3.133],[r,2.697,3.133],cloth);
    }
    for(const s of sides){
      const x=s*3.602;
      g.rod([x,2.429,1.417],[x,2.809,3.098],.032,.027,brass,6);
      g.rod([x,3.258,1.421],[x,2.809,3.098],.031,.025,brass,6);
    }
    g.box(0,2.779,3.067,width,.063,.072,bulb);
    g.box(0,3.79,.67,width,.893,1.377,ink);
    g.box(0,4.249,.677,width+.101,.109,1.541,cream);
    for(let j=0;j<3;j++){
      const span=1.267-j*.235;
      for(const s of sides)g.box(s*(3.596-span/2),3.934-j*.132,1.373,span,.053,.047,j===1?light:brass);
    }
    g.label(brand,0,3.807,1.377,4.43,.801,0,cream,ink);
    // Two-sided projecting sign so it reads from either traffic direction.
    const blade=-side*2.914;
    g.box(blade,4.143,2.613,.092,.116,2.713,bronze);
    g.box(blade,3.732,3.053,.207,.866,2.971,brass);
    g.box(blade,3.732,3.053,.244,.799,2.91,ink);
    g.box(blade,3.732,4.556,.134,.816,.041,light);
    for(const s of sides)g.label(brand,blade+s*.131,3.739,3.055,2.813,.731,s*PI/2,cream,ink);
    g.pools=[[-2,1.19,5,94,59,29],[2,1.19,5,94,59,29],[0,3.216,6,57,38,19]];
  }

  function pendants(g,{ink}){
    for(let j=-2;j<=2;j++){
      const x=1.391*j,y=2.544+.132*(j%2),z=1.06;
      post(g,x,y+.136,z,2.992-y,.012,bronze,5);
      post(g,x,y+.123,z,.092,.064,brass);
      g.ball(x,y,z,.158,.171,.158,bulb,8,5);
      g.rod([x,y+.036,z],[x,y+.18,z],.228,.053,ink,9);
    }
    for(let j=0;j<3;j++)g.box(0,2.798+j*.079,.132,6.52,.027,.031,j===1?bulb:brass);
  }
  const palette=['#df493f','#ffb35e','#fceaab','#3fa89b','#1c5674','#c25867'];
  function records(g){
    // Record sleeves on floating rails. Each copy has its own cover art.
    for(const s of sides)for(let row=0;row<2;row++){
      const y=1.544+row*.722;
      g.box(s*1.98,y-.321,.226,2.649,.083,.224,bronze);
      g.box(s*1.98,y-.274,.339,2.621,.017,.033,bulb);
      for(let j=0;j<4;j++){
        const x=s*(1.03+.642*j),i=j+row*2+(s+1);
        g.box(x,y,.183,.573,.571,.071,palette[i%6]);
        if(i%2){
          disc(g,x,y,.223,.232,'#141324');
          disc(g,x,y,.227,.089,palette[(i+2)%6],10);
          disc(g,x,y,.231,.019,cream,6);
        }else{
          disc(g,x,y+.038,.224,.141,palette[(i+2)%6]);
          for(let k=0;k<3;k++)g.box(x,y-.1-k*.053,.237,.537,.029,.016,cream);
        }
      }
    }
    // Speaker cabinets and twin decks facing the shopkeeper.
    for(const s of sides){
      g.box(s*2.924,1.397,1.247,.492,.689,.405,'w#673926');
      for(const [y,r] of [[1.269,.177],[1.603,.089]]){
        disc(g,s*2.924,y,1.457,r,'#171822');
        disc(g,s*2.924,y,1.463,r*.57,'#374154');
        disc(g,s*2.924,y,1.468,r*.23,brass,9);
      }
      const x=s*1.161;
      g.box(x,1.096,1.244,.858,.101,.509,dark);
      post(g,x,1.146,1.244,.028,.217,',#b4c3be',16);
      post(g,x,1.176,1.244,.006,.201,'#191c28',16);
      post(g,x,1.184,1.244,.007,.074,tangerine);
      g.rod([x+.293,1.201,1.128],[x+.099,1.211,1.336],.014,.014,brass,5);
      for(let j=0;j<4;j++)g.box(x-.31+j*.058,1.098,1.508,.031,.019,.027,j%2?jade:bulb);
    }
  }
  function gelateria(g){
    // Staggered tubs of gelato and a brass-framed sneeze guard.
    const sorbets=['#efb986','#ff7c91','#97d993','#f2d654','#865146','#fff0bb'];
    g.box(-1.396,1.111,1.242,2.796,.129,.501,',#ded5bf');
    for(let j=0;j<6;j++){
      const x=-2.509+j*.449;
      g.box(x,1.177,1.241,.414,.036,.428,'#754f48');
      for(const s of sides)g.ball(x+.074*s,1.186,1.23+.069*s,.127,.104+.039*rand(),.131,sorbets[j],7,4);
    }
    // Leave the serving hatch open so the contents remain visible in
    // the opaque fallback renderer too.
    for(let j=0;j<=3;j++)post(g,-2.79+.926*j,1.172,1.488,.336,.019,brass,6);
    g.box(-1.394,1.51,1.37,2.828,.037,.337,cream);
    g.box(-1.394,1.482,1.237,2.812,.023,.056,bulb);
    for(let j=0;j<5;j++){
      const x=1.413+.36*j;
      g.rod([x,1.048,1.209],[x,1.343,1.209],.023,.099,'#c87b34',8);
      for(let k=0;k<3;k++)post(g,x,1.297+k*.046,1.209,.023,.104,'#e89a55');
      g.ball(x,1.467,1.209,.131,.123,.131,sorbets[(j+2)%6],8,5);
    }
    // Big cone motif framed by ivory and brass fans on the back bar.
    for(const s of sides){
      const x=s*1.926;
      for(let i=-4;i<=4;i++){
        const a=i*.321;
        g.rod([x,1.43,.143],[x+1.162*sin(a),1.43+1.162*cos(a),.143],.021,.014,brass,5);
      }
      g.tri([x-.299,1.831,.189],[x+.299,1.831,.189],[x,1.071,.189],bulb);
      disc(g,x,1.956,.193,.319,s<0?'*#ff91aa':jade);
      disc(g,x,2.298,.198,.205,cream);
      disc(g,x+.064,2.536,.202,.068,tangerine,8);
    }
  }
  function coffee(g){
    // Espresso machine, boiler bands, stacked crockery and grinders.
    const steel=',#ced6c7';
    g.box(-1.893,1.324,1.243,1.221,.548,.47,'#a43d23');
    g.box(-1.893,1.303,1.476,1.072,.314,.062,steel);
    g.box(-1.893,1.597,1.239,1.283,.068,.487,brass);
    for(let i=0;i<4;i++){
      const x=-2.331+.278*i;
      post(g,x,1.635,1.21,.075,.084,cream);
      post(g,x,1.721,1.21,.075,.084,cream);
      disc(g,x,1.335,1.519,.062,dark,10);
      disc(g,x,1.335,1.524,.047,bulb,10);
    }
    for(const x of [-2.941,-.849]){
      post(g,x,1.054,1.239,.353,.126,steel);
      g.rod([x,1.395,1.239],[x,1.676,1.239],.068,.171,'#5c3929',9);
      post(g,x,1.679,1.239,.027,.173,bronze);
    }
    g.box(-1.831,1.982,.136,2.721,1.317,.045,'#243839');
    for(let i=0;i<6;i++){
      const y=2.42-i*.179;
      g.box(-2.656+.31*rand(),y,.172,.653+.257*rand(),.049,.016,i?cream:bulb);
      g.box(-.821,y,.172,.271,.046,.016,cream);
    }
    for(const y of [1.169,1.818]){
      g.box(1.987,y,.293,2.738,.077,.35,'w#602f1f');
      g.box(1.987,y-.043,.361,2.611,.027,.071,bulb);
      for(let j=0;j<8;j++){
        const x=.892+.312*j,h=.419+.117*rand();
        g.box(x,y+h/2+.041,.282,.266,h,.209,j%2?'#a96737':'#ce9259');
        g.box(x,y+h+.048,.281,.272,.043,.086,bronze);
        g.box(x,y+.31,.39,.166,.176,.017,palette[(j+2)%6]);
      }
    }
    for(let j=0;j<3;j++){
      const x=1.414+j*.631,h=1.083+.104*(j%2);
      post(g,x,1.048,1.243,h-1.048,.041,brass);
      post(g,x,h,1.243,.029,.238,cream,12);
      for(let k=0;k<3;k++){
        const a=TAU*k/3;
        g.ball(x+.113*cos(a),h+.078,1.243+.113*sin(a),.104,.071,.092,'#c87934',6,4);
      }
    }
  }
  function longboards(g){
    // Paired elliptical halves, tapered rails, stringers and racing bands.
    for(const s of sides){
      for(const y of [.877,2.031])g.box(1.974*s,y,.268,2.631,.168,.238,bronze);
      for(let j=0;j<3;j++){
        const x=s*(1.011+j*.906),h=1.091+.142*(j%2),tilt=s*.106;
        const p=(a,f,z)=>[x+tilt*sin(a)+f*.335*cos(a),1.427+h*sin(a),z];
        for(let i=0;i<14;i++){
          const a=PI*(i/14-.5),b=a+PI/14;
          const tint=i===9||i===11?cream:palette[(j+2+s)%6];
          if(i===0)g.tri(p(a,0,.47),p(b,1,.47),p(b,-1,.47),tint);
          else if(i===13)g.tri(p(a,-1,.47),p(a,1,.47),p(b,0,.47),tint);
          else g.quad(p(a,-1,.47),p(a,1,.47),p(b,1,.47),p(b,-1,.47),tint);
          for(const f of sides)g.quad(p(a,f,.47),p(b,f,.47),p(b,f,.394),p(a,f,.394),cream);
        }
        g.rod(p(-1.538,0,.476),p(1.538,0,.476),.012,.012,brass,5);
        disc(g,x+tilt*.615,1.427+h*.615,.497,.087,dark,9);
      }
      for(let i=0;i<4;i++)g.box(s*2.793,1.083+i*.081,1.237,.672,.079,.389,palette[(i+1+s)%6]);
    }
  }
  for(const hotel of objects.filter(o=>o.g.front?.style==='hotel')){
    const {name,d}=hotel.g.front,c=cos(hotel.a),s=sin(hotel.a);
    for(const shop of shops){
      if(shop.hotel!==name)continue;
      const loc=(u,v)=>{
        const x=shop.side*9.397+u,z=d/2+v;
        return {x:hotel.x+c*x+s*z,z:hotel.z+c*z-s*x};
      };
      const {x,z}=loc(0,0);
      place(geo(shopfront,shop),x,z,hotel.a,hotel.y,6.95,146);
      const stock=geo(pendants,shop);
      shop.stock(stock);
      place(stock,x,z,hotel.a,hotel.y,4.92,64);
      const front=loc(0,.738);
      block(front.x,front.z,abs(c)*7.26+abs(s)*1.456,abs(s)*7.26+abs(c)*1.456,1.15);
      const stand={title:shop.brand,a:hotel.a,till:{...loc(-.473,1.234),y:hotel.y+1.047},
        front:{...loc(0,1.549),y:hotel.y},bag:{...loc(.374,2.066),y:hotel.y}};
      guests.push({...loc(.221,.741),y:hotel.y+.067,yaw:PI-hotel.a,pose:'idle',seed:shop.staff,
        merchant:shop.brand,stand});
    }
  }

  function terrace(g,{color,ink,light},occupied){
    g.dining='terrace';
    // Two bentwood chairs, with splayed legs and curved woven backs. Both
    // hip centres are 365 mm behind the lip of the table in the dine pose.
    const cane='w#b27236',linen='#fff4ca';
    for(const s of sides){
      const z=.825*s;
      post(g,0,.39,z,.052,.245,cane,12);
      post(g,0,.441,z,.026,.231,color,12);
      for(const j of sides)for(const k of sides){
        const a=[j*.186,0,z+k*.183],b=[j*.143,.411,z+k*.131];
        g.rod(a,b,.019,.025,cane,5);
      }
      const curve=(i,h)=>[.256*sin(.259*i),h,z+s*((.208+.08*(h-.4))*cos(.259*i))];
      for(let i=-4;i<=4;i++){
        g.rod(curve(i,.39),curve(i,.919),.016,.019,cane,5);
        if(i===4)break;
        g.rod(curve(i,.919),curve(i+1,.919),.023,.023,cane,5);
        for(let j=0;j<4;j++){
          const y=.716+.045*j;
          g.quad(curve(i,y),curve(i+1,y),curve(i+1,y+.04),curve(i,y+.04),(i+j)%2?color:linen);
        }
      }
      if(occupied){
        const x=s*.232;
        post(g,x,.768,s*.113,.023,.097,linen);
        g.rod([x,.789,s*.113],[x,.946,s*.113],.046,.068,s<0?'#e96946':'#e9ac37',8);
        post(g,x,.937,s*.113,.012,.07,cream);
        g.rod([x,.945,s*.113],[x+.053,1.045,s*.113],.006,.006,linen,5);
        g.ball(x-.056,.953,s*.113,.042,.039,.013,'#b4bf3f',6,3);
      }
    }
    post(g,0,.012,0,.049,.221,ink,12);
    post(g,0,.046,0,.685,.064,bronze);
    post(g,0,.699,0,.042,.464,brass,16);
    post(g,0,.737,0,.028,.46,'&#fae5c5',16);
    post(g,0,.768,0,.153,.058,brass);
    g.ball(0,.947,0,.067,.084,.067,bulb,7,4);

    // Cantilevered parasol, curbside rail and planters. Leave the pavement
    // behind the chairs open for the two-way walking route.
    g.box(.833,.179,0,.093,.246,3.63,'w#75432e');
    for(const s of sides){
      post(g,.833,0,s*1.769,.871,.036,bronze);
      g.ball(.833,.878,s*1.769,.061,.061,.061,brass,6,4);
      g.box(.828,.561,.876*s,.058,.518,1.709,ink);
      g.box(.866,.572,.876*s,.018,.383,1.637,color);
      g.box(.876,.726,.876*s,.019,.031,1.622,light);
      g.rod([-.06,0,1.619*s],[-.06,.449,1.619*s],.169,.235,'#b25236',10);
      post(g,-.06,.406,s*1.619,.085,.252,'#d46f4b',10);
      post(g,-.06,.49,s*1.619,.012,.215,'#332829',10);
      agave(g,-.06,.494,1.619*s,.458,rand,s>0?1:0);
    }
    g.box(.833,.834,0,.082,.066,3.596,brass);
    post(g,.833,.012,0,2.849,.053,cane);
    g.box(.417,2.799,0,.927,.092,.096,cane);
    g.rod([.833,2.15,0],[0,2.793,0],.031,.031,brass,6);
    post(g,0,2.703,0,.321,.055,brass);
    for(let i=0;i<12;i++){
      const a=i*TAU/12,b=a+TAU/12;
      const edge=(u,y,r=1)=>[cos(u)*1.259*r,y,sin(u)*1.546*r];
      const cloth=i%2===0?color:linen;
      g.quad(edge(a,2.864,.227),edge(b,2.864,.227),edge(b,2.414),edge(a,2.414),cloth);
      g.quad(edge(a,2.414),edge(b,2.414),edge(b,2.287),edge(a,2.287),cloth);
      g.tri([0,2.985,0],edge(a,2.892,.301),edge(b,2.892,.301),color);
      g.rod([0,2.764,0],edge(a,2.379),.016,.012,brass,5);
      g.ball(...edge(a,2.306,.978),.034,.049,.034,bulb,5,3);
    }
    g.glow=[6.54,107,68,38];
  }
  const curb=-10.437;
  for(const [z,shop,diners] of [[21.46,0,[3,10]],[34.34,1,null],[53.42,2,[5,9]],[77.92,3,null]]){
    place(geo(terrace,shops[shop],!!diners),curb,z,0,.15,3.26,73);
    block(curb+.148,z,1.404,3.703,1.182);
    block(curb+.833,z,.118,.118,2.854);
    if(diners)diners.forEach((seed,i)=>{
      guests.push({x:curb,z:z+.825*sides[i],y:.15,yaw:i?0:PI,pose:'dine',seed});
    });
  }
}
