'use strict';
// Hotel exteriors. The side facing the street is +Z, the seaward
// promenade is +X in city space. Keep all dimensions in metres.
const mirageSite={x:-31,z:65,door:-14.69,deck:15.14};
const hotelSchemes={
  // Profile, stucco, limestone, enamel, strip lighting, secondary lighting, glass.
  OCEANA:['liner','#ffc0a2','#fff5dc','#17375b','#75fff1','#ff7477','#24657b'],
  MIRAGE:['terrace','#73d1c1','#fff4d8','#54284e','#ff6398','#89fff1','#18526d'],
  PALMS:['liner','#ede6bb','#ffffed','#134f4d','#f3ff9a','#6dffdb','#186175'],
  SOLAR:['sun','#fac55a','#fff5d9','#652744','#ff677f','#ffdf63','#364363'],
  'SUN CLUB':['lanai','#ffd9bc','#ffefde','#923b30','#ff8458','#ffe282','#246075'],
  LUNA:['port','#aaacdf','#fff1d7','#493164','#76fff4','#ff8aac','#263978'],
  OASIS:['terrace','#b3e4a8','#fef4dc','#1e5967','#ffa358','#a6ffbd','#216778'],
  RIVIERA:['port','#ffd0b2','#fff9e0','#6b2e3d','#ffe777','#ff8062','#285375'],
  SAVOY:['crown','#f6dfaf','#fff6da','#264568','#ffe881','#7dd9ff','#1e4d69'],
  AZUL:['lanai','#83cfe4','#fff5e3','#184374','#ff7291','#67e6ff','#34517b'],
  TROPIC:['sun','#ffd485','#fef0d5','#175957','#68ffda','#ff7f63','#276577'],
  'EL SOL':['sun','#ffa382','#ffefdf','#8e3353','#ffda6c','#ee777b','#2d4b61'],
  ARCADIA:['port','#b8deb9','#f7f5d9','#387257','#ff758e','#a5ffe6','#0e6b76'],
  ARCADE:['crown','#96364e','#ffc797','#372446','#ff6493','#80f2ef','#304560']
};
// Names along Ocean Drive read as a sequence, including two original
// buildings with duplicate names at the southern end of the road.
function seasideName(x,z,name){
  if(x!==-31)return name;
  return ({161:'TROPIC',319:'RIVIERA'})[z]||name;
}
function radiusPlan(w,d,r,n=4){
  if(r<=.001)return balconyPlan(w,d);
  const ring=[];
  for(let k=0;k<4;k++){
    const x=(k<2?1:-1)*(w/2-r),z=(k===0||k===3?1:-1)*(d/2-r);
    for(let i=0;i<=n;i++){
      const a=(1+k+i/n)*PI*.5;
      ring.push([x-r*cos(a),z+r*sin(a)]);
    }
  }
  return ring;
}
// Metal channel letters can be read from either end of the avenue. Draw
// front caps separately so the polished returns still shade in daylight.
const channelForms={
  A:'09 30 50 89|16 76',
  B:'09 00 60 81 83 64 04|64 86 88 69 09',
  C:'81 70 20 02 07 29 69 88',
  D:'09 00 50 81 87 59 09',
  E:'80 00 09 89|04 64',
  F:'09 00 80|04 64',
  H:'00 09|80 89|04 84',
  J:'30 80 87 69 29 07',
  K:'00 09|80 04 89',
  G:'81 70 20 02 07 29 69 88 85 55',
  I:'10 70|40 49|19 79',
  L:'00 09 89',
  M:'09 00 45 80 89',
  N:'09 00 89 80',
  O:'20 60 82 87 69 29 07 02 20',
  P:'09 00 60 81 84 65 05',
  R:'09 00 60 81 84 65 05|45 89',
  S:'81 70 20 02 03 24 65 86 87 69 29 08',
  T:'00 80|40 49',
  U:'00 07 29 69 87 80',
  V:'00 49 80',
  W:'00 09 45 89 80',
  X:'00 89|80 09',
  Z:'00 80 09 89',
  Y:'00 45 80|45 49'
};
function channelName(g,name,x,y,z,w,h,face,side){
  const pitch=w/(name.length*1.322-.322),scale=min(.089,h*.076,pitch*.091);
  for(let i=0;i<name.length;i++){
    const paths=channelForms[name[i]];
    if(!paths)continue;
    for(let path of paths.split('|')){
      const points=path.split(' ').map(k=>[x-w*.5+pitch*(i*1.322+Number(k[0])/8),y+h*(.5-Number(k[1])/9)]);
      for(let j=1;j<points.length;j++){
        const [l,a]=points[j-1],[r,b]=points[j],d=hypot(r-l,b-a);
        if(d<.001)continue;
        const u=(b-a)*scale/d,v=(l-r)*scale/d;
        const vector=(X,Y,t,s)=>[X+u*t-v*s,Y+v*t+u*s];
        const q=[vector(l,a,1,-.61),vector(r,b,1,.61),vector(r,b,-1,.61),vector(l,a,-1,-.61)];
        g.quad(...q.map(p=>[...p,z+.116]),face);
        for(let k of [0,2]){
          const p=q[k],l=q[k+1];
          g.quad([...p,z],[...l,z],[...l,z+.116],[...p,z+.116],side);
        }
      }
    }
  }
}

function hotelDesign(g,site,seed,w,d,h,base,faces){
  const {name}=g.front;
  const scheme=hotelSchemes[name]||hotelSchemes.SAVOY;
  let [type,color,trim,ink,line,shine,glass]=scheme;
  const coast=site.x===-31,mirage=name==='MIRAGE',oceana=name==='OCEANA',palms=coast&&name==='PALMS';
  const signature=mirage||oceana||palms;
  if(!coast&&name!=='ARCADE'){
    const types=['liner','lanai','crown','terrace','sun','port'];
    type=types[abs(seed+round(site.z*.3)+round(site.x*.41))%6];
  }
  const wall='s'+color,enamel='s'+trim,light='*'+line,bulb='*'+shine;
  const brass=',#c2954f',steel=',#9babb3',clay='#af5b3b',white='*#fff2c5';
  const front=faces[0],F=d/2,u=w*.5;
  const box=(...a)=>g.box(...a);
  const glow=(...arr)=>(g.bulbs??=[]).push(arr);
  const bound=(x,z,b,l,y,t)=>(g.roofs??=[]).push({x,z,w:b,d:l,low:y,h:t});
  const floors=max(2,round((h-base)/(type==='lanai'?3.692:3.179))),rise=(h-base)/floors;
  const ribbon=type==='liner'||type==='port';
  const corner=type==='liner'?(oceana?3.418:palms?2.965:2.234):type==='port'?1.919:type==='sun'?1.064:0;
  const outline=a=>radiusPlan(w+a*2,d+a*2,corner?corner+a:0,coast?4:3);
  const ledge=(y,t,a,c)=>plate(g,outline(a),y,t,c,trim,trim);
  const trimBand=(y,t,a,c)=>{const p=outline(a);edgeStrip(g,p,y,p,y+t,c)};
  const pane=(side,x,y,z,width,height,bays,v,paint='n'+glass)=>{
    const p=faces[side].p;
    glassBays(g,p(x-width/2,y,z),p(x+width/2,y,z),p(x+width/2,y+height,z),p(x-width/2,y+height,z),
      paint,side*18+round(x*.61)+10,bays,v,1);
  };
  g.front.design=type;g.front.tint=colorInfo(line).slice(0,3);
  // Sun-shading eyebrows, inset glazing and the solid internal piers all
  // use the same measured floor heights.
  if(ribbon){
    const sill=type==='port'?.94:.616,head=min(rise-.348,rise*.848);
    for(let f=0;f<floors;f++){
      const y=base+f*rise;
      ledge(y,sill,.018,wall);
      const inset=outline(-.31);
      edgeStrip(g,inset,y+sill,inset,y+head,'n'+glass,1,f+1);
      ledge(y+head,rise-head,.034,wall);
      ledge(y+head-.015,.167,.742,enamel);
      trimBand(y+head+.007,.071,.754,f%2===0?light:ink);
      trimBand(y+sill-.173,.086,.053,ink);
      for(let [a,{L,slab,panel}] of faces.entries()){
        const span=L-2*corner,panes=max(4,round(span/2.341));
        for(let j=0;j<=panes;j++){
          const x=(j/panes-.5)*span;
          if(j%3===0||j===panes)slab(x,y+(sill+head)*.5,-.061,.266,head-sill,.565,enamel);
          else if(a!==2)panel(x,y+(sill+head)*.5,-.255,.056,head-sill,trim);
        }
      }
    }
  }else{
    plate(g,outline(-.216),base,h-base,wall);
    if(type==='terrace'||type==='crown'){
      for(let i of [0,2]){
        for(let side of [-1,1]){
          const a=(u-.614)*side;
          faces[i].slab(a,(base+h)/2,.025,1.276,h-base,.899,enamel);
          for(let j of [-1,1])faces[i].panel(a+j*.246,(base+h)/2,.484,.093,h-base-.361,j===1?light:ink);
        }
      }
    }
    for(let i=0;i<4;i++){
      const {L,slab,panel}=faces[i];
      const primary=i===0,open=type==='lanai'&&i!==2;
      const n=primary?6:max(3,round((L-1.76)/4.28));
      const pitch=(L-1.916-corner*2)/n;
      for(let f=0;f<floors;f++){
        const y=base+f*rise;
        const sill=type==='lanai'?.326:type==='terrace'?.578:.74;
        const H=rise-sill-.563;
        for(let j=0;j<n;j++){
          const x=(j-(n-1)*.5)*pitch;
          const B=pitch-(open?.421:type==='crown'?1.257:.91);
          if(primary&&abs(x)<2.56&&type!=='terrace'&&type!=='lanai')continue;
          pane(i,x,y+sill,-.163,B,H,2,f+1);
          if(primary||coast&&i!==2){
            slab(x,y+sill-.013,-.042,B+.349,.146,.519,trim);
            slab(x,y+sill+H-.021,-.039,B+.367,.203,.477,enamel);
            for(let sign of [-1,1]){
              panel(x+sign*(B*.5+.034),y+sill+H*.5,-.101,.171,H,trim);
              if(primary&&coast)slab(x+sign*(B*.5+.087),y+sill+H*.5,-.071,.11,H,.293,enamel);
            }
            panel(x,y+sill+H*.72,-.134,B,.073,trim);
          }else panel(x,y+sill+H+.015,-.119,B+.266,.147,trim);
        }
        if(open||type==='terrace'&&primary){
          const width=L-1.82;
          const depth=open?1.276:1.446;
          slab(0,y+.067,depth*.39,width,.223,depth+.713,trim);
          slab(0,y+.916,depth-.11,width-.12,.087,.148,ink);
          slab(0,y+.382,depth-.113,width-.099,.28,.117,wall);
          panel(0,y+.365,depth-.046,width-.163,.062,bulb);
          for(let j=0;j<=n;j++){
            const x=(j/n-.5)*(width-.416);
            if(j%2===0)slab(x,y+rise/2,depth*.521,.23,rise,depth+.097,enamel);
            if(primary||j%2===0)slab(x,y+.645,depth-.117,.089,.596,.129,ink);
          }
        }else if(i!==2){
          const shadow=type==='sun'?.991:.539;
          slab(0,y+rise-.391,.066,L-corner*2-.091,.271,shadow+1.02,trim);
          panel(0,y+rise-.382,.582+shadow*.5,L-2*corner-.115,.064,f%2===0?bulb:ink);
        }
      }
    }
  }
  ledge(base+.094,.292,.571,enamel);
  trimBand(base+.123,.077,.583,light);
  // A roof, a continuous parapet and three courses facing the avenue.
  ledge(h-.297,.298,.423,enamel);
  trimBand(h-.28,.142,.442,ink);
  trimBand(h-.111,.067,.435,light);
  if(!mirage){
    trimBand(h,.61,-.013,wall);trimBand(h+.591,.137,.063,enamel);
    trimBand(h+.322,.071,.003,bulb);
  }

  const portHole=(x,y,z,r,outer=trim)=>{
    // Three stepped surrounds. The deepest panel is blue-black glass.
    const coin=(at,radius,tint,reach,n=18)=>g.rod([x,y,F+at],[x,y,F+at+reach],radius,radius,tint,n);
    coin(z,r,outer,.177);coin(z+.167,r*.811,brass,.067);coin(z+.226,r*.714,'$'+glass,.016);
    front.slab(x,y,z+.255,r*1.382,.057,.061,trim);
    front.slab(x,y,z+.257,.048,r*1.396,.058,trim);
  };
  const royal=type==='crown'||type==='sun'||oceana;
  const blade=type==='terrace'?u*.538:type==='port'?-u*.541:0;
  const height=h+(signature?3.837:royal?2.906:1.97);
  const flutes=mirage?2:3;
  const spire=signature?4.801:royal?3.811:3.044;
  const tint=oceana?'#e0645b':palms?'#59ac92':ink;
  if(type!=='lanai'){
    for(let k=0;k<flutes;k++){
      const b=spire+2.97-k*1.156,top=height-(flutes-1-k)*.706;
      front.slab(blade,(base+top)/2,-.246+k*.197,b,top-base,1.42,k%2?wall:enamel);
      for(let sign of [-1,1]){
        const x=blade+sign*(b*.5-.138),z=.476+k*.197;
        front.slab(x,(top+base)*.5,z,.102,top-base-.071,.066,k%2?light:ink);
        front.slab(x-sign*.131,(top+base)*.5,z,.027,top-base-.098,.068,brass);
      }
    }
    front.slab(blade,(base+height)/2,.742,spire-.209,height-base,.447,tint);
    if(royal||type==='port'){
      for(let f=0;f<floors-1;f++){
        const y=base+(f+.5)*rise;
        if(type==='sun'||type==='port'||oceana)portHole(blade,y,.952,min(.808,rise*.291),trim);
        else{
          front.slab(blade,y,.962,1.916,rise-.517,.162,brass);
          pane(0,blade,y-rise*.36,1.056,1.743,rise*.721,2,f);
          front.slab(blade,y,1.061,.062,rise*.737,.047,trim);
        }
        for(let j of [-1,1])front.slab(blade+j*(spire*.5-.438),y,.987,.084,rise-.336,.162,bulb);
      }
    }else{
      for(let k=-2;k<=2;k++){
        const y=height-4.77-abs(k)*.454;
        front.slab(blade+k*.392,(base+y)*.5,.993,.146,y-base,.119,abs(k)===1?bulb:light);
      }
    }
    bound(blade,F-.397,spire+2.41,2.688,h,height);
    if(signature){
      g.pose(blade,h+1.967,F+1.068);
      sculpture(g,boulevardMeshes[mirage?'bird':palms?'garden':'ocean']);
      g.pose();
      if(mirage){
        // The street marquee has a second face above the rooftop terrace.
        g.pose(blade,h,F-.976,PI);
        g.box(0,1.58,.021,7.282,2.769,.077,'s#232846');
        for(let j of [-1,1]){
          g.box(3.57*j,1.56,.078,.034,2.741,.043,bulb);
          g.box(0,1.57+1.328*j,.08,7.154,.042,.043,brass);
        }
        channelName(g,'SWIM CLUB',0,2.157,.064,6.362,.892,light,brass);
        for(let i=0;i<6;i++){
          const r=.83*sqrt(1-(i/6)**2);
          g.box(0,1.006+.087*i,.089,2*r,.067,.042,i<3?'*#ff6952':'*#ffcf68');
        }
        for(let j=0;j<3;j++){
          const p=k=>[-3.43+k*6.86/54,.554+j*.164+.057*cos(j*.616+TAU*k/9),.126];
          for(let i=0;i<54;i++)g.rod(p(i),p(i+1),.023,.023,j===0?brass:bulb,4);
        }
        g.pose();
        glow(blade,h+2.157,F-1.18,3.24,.781,.166,.447,.43);
      }
      glow(blade,h+1.58,F+1.427,7.113,mirage?1:.34,mirage?.146:.83,mirage?.346:1,.559);
    }else if(type==='sun'){
      // Sunburst in low relief, with enamel rays separated by brass strips.
      const y=h+.581;
      g.rod([0,y,F+.984],[0,y,F+1.161],.616,.586,light,16);
      for(let k=0;k<11;k++){
        const a=PI*k/10;
        g.rod([.723*cos(a),y+.723*sin(a),F+1.047],[1.679*cos(a),y+1.679*sin(a),F+1.047],.061,.108,
          k%2?brass:bulb,5);
      }
    }else if(type==='port')portHole(blade,h+.94,.964,.879);
    else for(let k=-2;k<=2;k++)front.slab(blade+k*.437,h+.344,1.01,.158,2.813-.61*abs(k),.186,k?bulb:light);
  }else{
    // Post-war butterfly roof, with an open pergola on the tall side.
    const pole=(x,y,z,t)=>box(x,y+t/2,z,.176,t,.176,trim);
    for(let sign of [-1,1]){
      for(let i=0;i<5;i++){
        const edge=u*.861*i/4;
        const y=h+.938+edge*.163;
        const high=[sign*edge,y,F-.938],back=[sign*edge,y,F-5.483];
        g.rod(high,back,.154,.154,trim,5);
        if(i%2===0)pole(sign*edge,h,F-4.841,y-h);
        if(!i)continue;
        const v=edge-u*.861/4;
        g.quad([sign*v,h+.938+v*.163,F-.938],high,back,[sign*v,h+.938+v*.163,F-5.483],i%2?wall:trim);
      }
      const x=sign*u*.861;
      g.rod([0,h+.938,F-.938],[x,h+.938+abs(x)*.163,F-.938],.233,.233,trim,6);
      g.rod([0,h+.938,F-.721],[x,h+.938+abs(x)*.163,F-.721],.079,.079,light,6);
    }
    bound(0,F-3.146,w*.899,4.871,h,h+3.443);
  }
  // Framed, raised lettering on the coastal strip. The apartment names
  // are shorter in the background streets, where an atlas label is enough.
  const size=min(mirage?9.841:12.924,max(6.776,name.length*(coast?1.651:1.312)));
  const cx=clamp(blade,-u+size*.5+.367,u-size*.5-.367),sy=h-(mirage?1.193:1.454);
  const isRoof=type==='lanai';
  const thickness=isRoof?1.794:1.193;
  front.slab(cx,sy,thickness-.313,size+.716,2.272,.919,trim);
  front.slab(cx,sy,thickness+.143,size+.436,2.035,.231,brass);
  front.slab(cx,sy,thickness+.279,size+.31,1.879,.133,ink);
  if(coast){
    channelName(g,name,cx,sy,F+thickness+.36,size-.741,1.259,signature?'!'+line:'!#ffedc7',brass);
    for(let k of [-1,1])front.slab(cx,sy+k*.876,thickness+.36,size+.137,.052,.056,k===1?light:bulb);
  }else front.sign(cx,sy,thickness+.351,size,1.73,'#fff1c7',ink);
  if(coast)for(let i of [1,3]){
    const wing=faces[i],u=(i===1?-1:1)*(wing.L*.5-corner-size*.472-1.046);
    wing.slab(u,sy,.22,size*.912,1.871,1.123,enamel);
    wing.sign(u,sy,.794,size*.878,1.674,'#fff3cb',ink);
  }
  if((coast&&name!=='SOLAR')||name==='ARCADE'||(!coast&&seed%3===0)){
    // Two-sided blade with chrome ends. Readable even from an oblique
    // perspective at street level. Keep the sidewalk below it open.
    const x=blade>0?-u+corner+1.019:u-corner-1.163;
    const t=min(10.451,h-base-.846),y=base+.682+t*.5,offset=2.036;
    for(let j of [-1,1]){
      front.slab(x,y+t*.371*j,.923,.182,.204,2.479,steel);
      front.slab(x,y+j*(t/2+.154),offset,.866,.308,2.498,trim);
      front.slab(x,y+j*(t/2+.227),offset,.929,.094,2.58,light);
      for(let k of [-1,1])front.slab(x+k*.226,y,offset+j*1.212,.096,t,.081,bulb);
    }
    front.slab(x,y,offset,.766,t+.012,2.41,ink);
    for(let j of [-1,1]){
      g.label(name,x+j*.39,y,F+offset,2.294,t-.036,j*PI/2,line,'#131a2d','blade');
      front.slab(x+j*.286,y,offset+1.214,.077,t,.132,light);
    }
    front.slab(x,y,offset+1.222,.057,t,.108,bulb);
    glow(x,y,F+offset+1.236,4.674,...colorInfo(line).slice(0,3),.415);
    bound(x,F+offset,.956,2.491,y-t*.5-.347,y+t*.5+.347);
  }
  // Projecting vestibule in terrazzo and brass. The doorway is kept
  // centred for rendezvous, with a free path between the two columns.
  const aw=mirage?7.494:oceana?8.564:9.057,depth=coast?3.199:2.422;
  const recess=coast?base-.674:base-.553;
  front.slab(0,recess+.109,depth*.441,aw,.546,depth+.526,ink);
  front.slab(0,recess+.437,depth*.446,aw+.279,.178,depth+.563,trim);
  front.slab(0,recess-.155,depth*.45,aw+.181,.127,depth+.532,bulb);
  front.slab(0,recess-.221,depth*.464,aw-.321,.081,depth+.343,ink);
  const lip=depth*.941+.297;
  front.slab(0,recess+.052,lip,aw-.07,.093,.24,light);
  front.slab(0,recess+.038,lip+.133,5.643,.929,.118,brass);
  front.sign(0,recess+.038,lip+.197,5.456,.818,'#fff2bd',ink);
  for(let j=-3;j<=3;j++){
    front.slab(j*.961,recess-.271,depth-.282,.168,.053,.186,white);
    if(coast)front.slab(j*.96,recess-.271,.917,.167,.047,.216,white);
  }
  for(let sign of [-1,1]){
    const x=sign*(aw/2-.464),z=F+depth-.51;
    g.rod([x,.012,z],[x,recess-.241,z],.153,.111,type==='sun'?ink:brass,8);
    g.rod([x,.021,z],[x,.492,z],.246,.186,ink,8);
    g.rod([x,.492,z],[x,.564,z],.207,.226,brass,8);
    g.rod([x,recess-.444,z],[x,recess-.239,z],.144,.282,trim,8);
    bound(x,z,.356,.356,-.166,recess-.2);
    const u=1.573*sign;
    front.slab(u,1.611,-.247,.252,1.413,.265,brass);
    front.slab(u,1.616,-.113,.144,1.198,.14,white);
    if(coast)glow(u,1.917,F+.097,1.94,1,.611,.267,.682);
    for(let j=0;j<2;j++)front.slab(sign*(1.262+j*.164),.036,1.655,.047,.016,3.179,trim);
  }
  front.slab(0,.016,1.448,3.419,.031,3.74,ink);
  for(let j=0;j<3;j++)front.slab(0,.035,2.933+j*.124,2.531,.014,.037,enamel);
  if(!mirage){
    const u=-w*.147,v=-d*.214;
    box(u,h+1.247,v,w*.262,2.461,d*.197,wall);
    box(u,h+2.531,v,w*.283,.193,d*.237,trim);
    for(let k of [-1,1]){
      box(u+k*1.316,h+1.295,v+d*.099,2.494,1.718,.112,ink);
      for(let j=0;j<6;j++)box(u+k*1.316,h+.596+.226*j,v+d*.099+.074,2.313,.079,.189,steel);
    }
    bound(u,v,w*.283,d*.237,h,h+2.613);
  }
}
