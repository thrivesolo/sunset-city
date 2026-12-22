'use strict';
// Merchants share the street grid, structural bays and door clearances.
// Facing the street from inside, the recessed display glass is at +Z.
const starling={x:-65,z:65,door:80.104};
const shopPalette={
  // Front type, wall, trim, spandrel, light, window, edge colour, badge.
  DINER:['streamline',',#adbdc9','#f7ebd3','#172e3b','#ff554e','#0c3549','#00ede1',''],
  PIZZA:['oven','m#b16b4f','#ffe9bb','#61322b','#f65634','#482233','#279377','slice'],
  TACOS:['market','s#d8903b','#faefbd','#106453','#f49935','#285864','#cd423f','taqueria'],
  DELI:['tiles','s#fbd59d','#fffcdf','#176447','#fcca46','#215463','#227758','grove'],
  CAFE:['coffee','m#935242','#ffeabc','#234540','#fd9461','#24454a','#2e7565','espresso'],
  BAKERY:['tiles','s#edc6ab','#fff8dc','#442e40','#ffc860','#60484d','#e98a63','espresso'],
  GELATO:['scoop','s#a4ddd1','#f6edcd','#8f435d','#fff490','#284d5d','#ef7091','scoop'],
  'SURF CO':['sails','w#9c6442','#faf0d4','#113e53','#73f5ec','#236088','#d46341','breakwater'],
  SCUBA:['sails','s#80bfc9','#f8eed8','#173350','#90ffef','#204772','#fab83c','breakwater'],
  JUICE:['market','s#f59268','#feedcf','#166456','#fde32b','#386343','#eb592e','grove'],
  FLAMINGO:['scoop','s#ffb69f','#feebcd','#522d58','#fff7ac','#65324f','#f35373','scoop']
};

function shopWindow(g,front,x,w,base,d,room,i,side,n){
  const {slab,panel,p}=front,palette=shopPalette[g.front.name];
  const [type,,ivory,ink,neon,window]=palette;
  const steel=',#878c92',top=base-.416,sill=type==='streamline'?.596:.414;
  const center=(top+sill)/2,bay=top-sill,F=d/2;
  const out=-.184,back=-2.266;
  // Face windows use a physical bay in front of the parallax room. This
  // puts tables, stock, lighting and customers behind the reflective pane.
  if(!g.room){
    panel(x,center,back,w,bay,'}'+window);
    const group=2*(64+room+(i%2)*16);
    for(let k=g.n-54;k<g.n;k+=9)g.raw[k+7]+=group;
  }
  if(g.room){
    slab(x,sill/2,-.126,w+.068,sill,.384,ink);
    slab(x,sill-.047,-.136,w+.072,.108,.466,ivory);
  }else{
    slab(x,sill/2,-1.091,w+.068,sill,2.292,ink);
    slab(x,sill-.047,-1.096,w+.072,.108,2.53,ivory);
  }
  slab(x,sill+.051,-.104,w+.034,.096,.285,steel);
  slab(x,sill*.461,.054,w-.111,.077,.054,type==='streamline'?steel:ivory);
  slab(x,(top+base)/2,-1.11,w+.15,base-top,2.355,ink);
  for(let s of [-1,1]){
    slab(x+s*w*.5,center,-1.17,.237,bay,2.367,ink);
    slab(x+s*(w*.5-.08),center,.024,.084,bay,.102,steel);
    slab(x+s*(w*.5-.219),center,-1.08,.099,bay,2.15,ivory);
  }
  slab(x,top-.143,out,w,.066,.105,steel);
  const mullions=type==='streamline'?3:2;
  for(let j=1;j<mullions;j++)slab(x+w*(j/mullions-.5),center,out,.058,bay,.109,steel);
  const glazing=(g.glazing??=new Geometry());
  glazing.quad(p(x-w*.5,sill,out),p(x+w*.5,sill,out),p(x+w*.5,top,out),p(x-w*.5,top,out),'h#2c7178');
  const offset=abs(i-(n-1)*.5),lit=offset===1;
  if(lit){
    slab(x,top-.252,out+.029,w*.811,.035,.038,'*'+neon);
    const tag=g.front.name==='DINER'?'OPEN  24 H':'OPEN';
    if(side>0&&g.front.name==='DINER'){
      slab(x+w*.297,top-.677,out+.017,1.498,.632,.102,ink);
      g.label('COFFEE',x+w*.297,top-.677,F+out+.074,1.416,.544,0,'#77f9ef',ink);
    }else if(side<0){
      const X=x-side*w*.226,Y=top-.681;
      slab(X,Y,out+.014,1.417,.583,.074,ink);
      for(let s of [-1,1])slab(X+s*.555,top-.274,out+.024,.021,.518,.024,steel);
      g.label(tag,X,Y,F+out+.063,1.292,.462,0,neon,'#112435');
    }
  }
  (g.windows??=[]).push({x,z:F-1.26,y:sill+.014,lit,side,w,top});
}

function retail(g,site,{w,d,h,name,seed,variant,base,wall,trim,ink,faces,course}){
  const [type,,,,neon,,edge,badge]=shopPalette[name];
  const art=site.x===starling.x&&site.z===starling.z;
  const deco=type==='streamline',pier=type==='sails',ice=type==='scoop',market=type==='market';
  const front=faces[0],{slab,panel}=front,F=d/2,u=w*.5;
  const steel=',#a5b1bb',light='*'+neon,lit='*#ffe1a3',bronze=',#bd8654';
  const cap=deco?steel:trim;
  const signY=base+min(1.181,(h-base)*.514);
  const signW=min(w*.484,max(6.088,name.length*1.564));
  const glow=(...args)=>(g.bulbs??=[]).push(args);
  const solid=(x,z,b,l,low,t)=>(g.roofs??=[]).push({x,z,w:b,d:l,low,h:t});
  g.front.design=type;
  const signs=g.shopSigns=[];
  const reading=deco?'DINER':name;
  course((h+base)/2,h-base-.051,0,wall);
  course(h,.211,.224,cap);course(h-.23,.174,.168,ink);
  course(base+.031,.091,.273,ink);
  course(base-.146,.063,.264,light);
  if(h-base>2.613){
    const H=h-base-2.086,cy=h-H/2-.49;
    for(const {L,panel,slab} of faces){
      const N=round(L/3.421),pitch=(L-1.47)/N;
      for(let j=0;j<N;j++){
        const x=(j-(N-1)*.5)*pitch;
        panel(x,cy,.019,pitch-.336,H,ink);
        panel(x,cy,.029,pitch-.466,H-.129,'$'+shopPalette[name][5]);
        slab(x,cy,.062,.067,H-.154,.071,cap);
        if(j%3===1)panel(x,cy+.214*H,.034,pitch-.463,.042,light);
      }
      slab(0,cy-H/2-.071,.068,L-1.022,.18,.347,cap);
    }
  }
  function tent(face,n,c0,c1,depth=1.538,high=.182,drop=.512){
    const {L,p,panel}=face,pitch=(L-.84)/n;
    for(let j=0;j<n;j++){
      const x=-L/2+.42+j*pitch,b=x+pitch,up=base+high,v=up-drop,paint=j%2?c0:c1;
      g.quad(p(x,up,.049),p(b,up,.049),p(b,v,depth),p(x,v,depth),paint);
      panel((x+b)/2,v-.119,depth,pitch,.249,paint);
      g.tri(p(x,v-.238,depth),p(b,v-.238,depth),p(x+pitch*.5,v-.331,depth),paint);
    }
    for(let x of [-L/2+.42,L/2-.42])
      g.tri(p(x,base+high,.048),p(x,base+high-drop,depth),p(x,base+high-drop,.048),ink);
  }

  if(deco){
    // A rolled metal canopy wraps all four corners. Each polished line is
    // slightly proud of the one below it to catch low sun across the ribs.
    const roll=(amount,y,H,c)=>{
      const profile=radiusPlan(w+amount*2,d+amount*2,amount+1.43,6);
      plate(g,profile,y,H,c,c,c);
    };
    roll(1.111,base-.365,.292,ink);
    roll(1.224,base-.291,.146,steel);
    roll(1.267,base-.268,.047,'*#50efda');
    roll(1.29,base-.119,.159,steel);
    roll(1.313,base-.039,.045,light);
    roll(.545,h-.32,.118,steel);
    roll(.531,h-.214,.114,'*#51fff0');
    roll(.367,h-.11,.216,ink);
    for(const f of faces){
      const y=base+(h-base)*.5;
      for(let k=0;k<7;k++)f.slab(0,base+.213+k*(h-base-.569)/7,.089,f.L-.39,.066,.089,k%2?steel:ink);
      for(let j of [-1,1]){
        f.slab(j*(f.L/2-.73),y,.144,.54,h-base-.33,.308,steel);
        f.slab(j*(f.L/2-.73),y,.307,.159,h-base-.39,.061,edge);
        if(!g.room||f!==front)
          for(let k=0;k<4;k++)f.slab(0,.071+k*.121,.157,f.L-.488,.057,.105,steel);
      }
    }
    const marquee=10.847;
    slab(0,base-.509,1.316,marquee,.427,3.052,ink);
    for(let j of [-1,1]){
      const x=j*(marquee*.5-.639);
      g.rod([x,.013,F+2.166],[x,base-.673,F+2.166],.138,.112,steel,10);
      g.rod([x,.544,F+2.166],[x,base-.853,F+2.166],.14,.143,'*#f9653c',10);
      solid(x,F+2.166,.296,.298,0,base);
    }
    for(let j=-7;j<=7;j++){
      slab(j*.682,base-.561,2.866,.183,.212,.106,j%2?light:lit);
      slab(j*.682,base-.716,1.146,.082,.061,2.148,lit);
    }
    solid(0,F+1.337,marquee,3.035,base-.754,base);
    if(art){
      signs.push({model:'starling',x:0,z:F-.235,y:h+2.292,far:312});
      glow(-1,h+2.216,F+.281,8.876,1,.26,.185,.721);
      solid(0,F-.262,11.67,.77,h,h+3.941);
      // A lacquered roof fin frames the lettering from either side.
      for(let j of [-1,1]){
        for(let k=0;k<3;k++){
          const x=j*(u-.92)-j*.222*k,y=h+1.339-k*.228;
          const pt=(z,v)=>[x,v,F-z];
          g.quad(pt(.051,h),pt(.051,y+.532),pt(4.692,y-.772),pt(4.692,h),k%2?ink:steel);
          g.rod(pt(.051,y+.537),pt(4.692,y-.767),.063,.066,k%2?light:'*#60e3de',6);
        }
        solid(j*(u-1.141),F-2.391,.776,4.744,h,h+2.01);
      }
    }
  }else if(ice){
    const tray=(y,height,over,c)=>plate(g,radiusPlan(w+over*2,d+over*2,2.01+over,5),y,height,c);
    tray(base-.349,.287,1.161,ink);
    tray(base-.286,.147,1.203,trim);
    tray(base-.247,.055,1.232,light);
    tray(h-.182,.259,.637,trim);
    for(let j=0;j<6;j++)slab(0,base+.291+j*.139,.076,w-1.2,.073,.144,j===3?light:edge);
    for(let j of [-1,1]){
      slab(j*w*.363,base-.374,.926,6.894,.132,1.584,edge);
      const x=j*w*.426;
      for(let k=-1;k<=1;k++)slab(x+k*.371,(h+1.164)/2,.136,.236,h+1.128-abs(k)*.38,.387,k?trim:edge);
      solid(x,F+.126,1.113,.366,0,h+1.193);
    }
  }else if(pier){
    // Exposed rafters, a fretted front beam and a half-gable at the door.
    slab(0,base-.202,1.167,w+.577,.277,.222,'w#704024');
    for(let j=-12;j<=12;j++){
      const x=(w-.67)*j/24;
      slab(x,base-.303,.949,.192,.187,2.241,'w#b3824b');
      if(j%2===0)slab(x,base-.371,1.507,.119,.153,.17,lit);
    }
    for(let side of [-1,1]){
      const x=side*(u+.519),y=base+.227;
      const pt=(k,t)=>[side*k,t,F+.72];
      g.tri(pt(0,y),pt(6.47,y),pt(0,y+2.422),ink);
      for(let k=0;k<5;k++){
        const y=base+.565+k*.317;
        slab(side*2.302*(1-k/6),y,.744,4.44*(1-k/6),.088,.084,'w#c28554');
      }
      const a=6.831*side;
      g.rod([0,y+2.558,F+.778],[a,base+.15,F+.778],.169,.167,trim,6);
      g.rod([0,y+2.453,F+.946],[a,base+.056,F+.946],.049,.049,light,5);
      for(let f of [1,3]){
        const lane=faces[f];
        for(let i=0;i<4;i++)lane.slab(x*.487,base+.295+.251*i,.154,d*.375,.095,.197,trim);
      }
    }
    slab(0,base+.019,.813,w+.463,.313,1.693,edge);
    solid(0,F+.491,12.983,1.179,base,h>7?h:base+2.881);
  }else if(market){
    tent(front,2*round(w/2)+1,trim,edge,1.957,.128,.463);
    for(let j=1;j<=3;j++)tent(faces[j],2*round(faces[j].L/2.35)+1,trim,ink,1.177,.146,.428);
    for(let j=-8;j<=8;j++){
      const x=(w-1.1)*j/17;
      slab(x,base+.431,.123,.264,.817,.306,ink);
      const a=base+.757;
      g.tri([x-.367,a,F+.309],[x+.367,a,F+.309],[x,a-.39,F+.309],j%2?light:trim);
    }
  }else{
    const check=type==='oven',ribs=type==='tiles';
    tent(front,2*round(w/2.31)+1,trim,edge,1.64,0,.498);
    if(variant%2||ribs)tent(faces[1],2*round(d/2.259)+1,trim,edge,1.311);
    for(const f of faces){
      f.slab(0,h-.357,.139,f.L+.236,.184,.324,ink);
      f.slab(0,h-.486,.097,f.L+.053,.072,.191,trim);
      f.slab(0,h-.166,.163,f.L+.323,.071,.411,edge);
      if(ribs){
        for(let k=-8;k<=8;k++){
          const x=(f.L-1.77)*k/16;
          f.slab(x,h-.661,.118,.288,.428,.347,trim);
        }
      }else if(check){
        for(let k=-21;k<=21;k++){
          const x=(f.L-.179)*k/43;
          f.panel(x,base+.139,.063,(f.L-.189)/43,.259,k%2?trim:edge);
        }
      }
    }
    if(ribs){
      for(let j=-3;j<=3;j++){
        const x=j*w*.141,a=j?2.034:2.261,rise=j?.627:1.079;
        for(let i=0;i<12;i++){
          const p=k=>[x+a*cos(PI*k/12),base+.21+rise*sin(PI*k/12),F+.136];
          g.rod(p(i),p(i+1),.113,.11,trim,5);
        }
      }
    }
  }

  const boardHeight=min(1.641,max(1.156,h-base-.201));
  // Panels on each jamb carry a small menu and a street number.
  const specialties={
    DINER:'COFFEE   /   PIE',TACOS:'TORTILLAS',PIZZA:'BY THE SLICE',DELI:'SANDWICHES',
    BAKERY:'BAKED DAILY',GELATO:'SMALL BATCH',CAFE:'ESPRESSO',SCUBA:'DIVE TRIPS',
    'SURF CO':'BOARD RENTAL',JUICE:'COLD PRESSED',FLAMINGO:'ICE CREAM'
  };
  const brass=',#c7a765';
  const address=String(100+abs(17*site.x+31*site.z)%870);
  g.label(address,0,2.799,F-.18,.843,.279,0,'#deb878',ink);
  for(let k of [-1,1]){
    const x=1.639*k;
    slab(x,1.616,-.244,.733,1.514,.177,trim);
    slab(x,1.616,-.135,.677,1.447,.087,ink);
    slab(x,2.346,-.093,.766,.067,.12,brass);
    slab(x,2.282,-.097,.736,.044,.107,lit);
    if(k===1){
      g.label('MENU',x,2.093,F-.071,.547,.158,0,'#fff2be',ink);
      for(let j=0;j<6;j++){
        const y=1.911-.14*j;
        slab(x-.081,y,-.069,.287+.108*cos(j*2.47),.019,.019,trim);
        slab(x+.187,y,-.07,.069,.019,.019,trim);
      }
    }else{
      for(let j=0;j<9;j++){
        const v=j/10,r=.226*sqrt(1-v*v);
        slab(x,1.584+v*.276,-.054,r*2,.021,.047,j<4?edge:light);
      }
      for(let j=0;j<3;j++)slab(x,1.53-j*.077,-.054,.511-j*.077,.032,.041,trim);
    }
  }
  const tag=specialties[name];
  const over=pier?1.198:deco?1.731:.522;
  const header=deco?signY+.03:pier?signY-.112:signY+.14;
  const wide=deco?signW+3.81:signW+.912;
  slab(0,header,over*.521,wide,boardHeight+.226,over+.021,ink);
  for(let j of [-1,1]){
    slab(0,header+j*boardHeight*.496,over+.073,wide,.087,.153,j===1?cap:bronze);
    if(deco)for(let k=-1;k<=1;k++)
      slab(j*(signW*.5+.958),header+k*.272,over+.078,1.644-abs(k)*.361,.099,.117,k?light:'*#66ffec');
    for(let i=1;i<=4;i++){
      const x=(wide*.5-.19)*j,y=header+(i-2.5)*.284;
      slab(x,y,over+.122,.089,.084,.093,lit);
    }
  }
  channelName(g,reading,0,header,F+over+.077,signW-.264,boardHeight*.672,
    deco?light:ice?'*#ff7cac':'*'+trim,ink);
  glow(0,header,F+over+.159,6.14,...colorInfo(neon).slice(0,3),.568);
  solid(0,F+over/2,wide,over+.353,header-.979,max(h,header+.983));
  for(let i of [1,3]){
    const side=faces[i],x=(i===1?-1:1)*(side.L*.5-signW*.477-1.317);
    side.slab(x,signY,.239,signW*.901,boardHeight,.581,ink);
    side.sign(x,signY,.548,signW*.861,boardHeight*.887,trim,ink);
    for(let k of [-1,1])side.slab(x,signY+k*boardHeight*.5,.531,signW*.941,.048,.091,k>0?light:bronze);
    const fan=side.L*.14;
    for(let u=0;u<2;u++){
      side.slab(fan+u*1.139,2.186,.089,.976,1.047,.347,steel);
      for(let k=0;k<6;k++)side.panel(fan+u*1.139,1.767+k*.139,.271,.893,.074,ink);
    }
  }
  if(badge){
    const pos=(seed%2===0?1:-1)*(u-1.993),center=max(base+.974,4.517),v=F+1.348;
    for(let side of [-1,1]){
      signs.push({model:badge,x:pos+side*.107,z:v,y:center,a:side*PI/2,far:106});
      slab(pos,center+.749*side,.793,.157,.161,1.622,bronze);
      slab(pos+side*.074,center+.963,1.334,.022,.056,.284,lit);
    }
    solid(pos,v,.572,2.031,center-1.01,center+1.06);
    glow(pos,center,v,3.449,...colorInfo(neon).slice(0,3),.613);
  }
  if(!pier)g.label(tag,0,base-.254,F+.12,2.353,.293,0,'#ffdda3',ink);
  slab(0,.033,.514,2.937,.066,1.644,ink);
  for(let j=0;j<3;j++)slab(0,.076,.973+.104*j,2.758,.018,.041,trim);
  // An overhead grille on the service elevation. Conduits end above the
  // walking surface so the narrow service lane stays passable.
  const rear=faces[2];
  for(const j of [-1,1]){
    const x=j*w*.344;
    rear.slab(x,h*.536,.172,.117,h*.872,.12,steel);
    for(let m=1;m<5;m++)rear.slab(x,m*h*.193,.133,.26,.068,.207,ink);
    rear.slab(x*.574,2.668,.111,2.228,1.194,.316,ink);
    for(let i=0;i<7;i++)rear.slab(x*.574,2.183+.148*i,.286,2.067,.067,.137,steel);
  }
  rear.slab(0,1.557,.132,5.529,3.23,.337,ink);
  for(let k=0;k<16;k++)rear.slab(0,.117+k*.187,.307,5.227,.166,.069,k===1?edge:'#909390');
  rear.sign(0,2.349,.369,2.033,.469,'#faf0d8',ink);

  if(variant===0){
    const x=-w*.14,z=-d*.19;
    g.box(x,h+.831,z,w*.29,1.45,d*.22,wall);
    g.box(x,h+1.604,z,w*.31,.171,d*.24,trim);
    g.box(w*.19,h+.538,-d*.141,2.504,.85,2.05,'#6b8994');
    g.box(w*.19,h+.959,-d*.141,2.671,.127,2.212,'#a1b8be');
    solid(x,z,w*.31,d*.24,h,h+1.692);
    solid(w*.19,-d*.141,2.671,2.212,h,h+1.023);
  }
}

function shopBooth(g,type){
  const diner=type==='streamline';
  const red=diner?'#b13a3f':type==='coffee'?'#4f745d':'#d5683b';
  const leather=diner?'#751c2a':'#723833';
  const metal=',#aab4b4',wood='w#9e6047',white='#f2e8d0';
  for(let s of [-1,1]){
    const x=s*.977;
    g.box(x,.251,0,.629,.479,1.474,leather);
    g.box(x,.474,0,.668,.117,1.452,red);
    g.box(x+s*.317,.681,0,.243,.923,1.482,red);
    g.box(x+s*.312,1.132,0,.248,.069,1.497,white);
    g.box(x,.089,.727,.623,.097,.058,metal);
    for(let i=-3;i<=3;i++)g.box(x+s*.191,.879,.174*i,.032,.448,.017,leather);
    g.rod([.236*s,0,0],[.236*s,.754,0],.057,.054,metal,6);
    g.rod([.309*s,.822,.197],[.309*s,.851,.197],.239,.233,white,10);
    g.rod([.309*s,.851,.197],[.309*s,.881,.197],.144,.108,'#d38b3f',8);
    const z=-.121;
    g.rod([.44*s,.824,z],[.44*s,1.013,z],.062,.077,diner?'#ddedf3':'#ffa63f',7);
    g.rod([.44*s,1.013,z],[.44*s+.031,1.128,z],.009,.009,'#e45153',4);
  }
  g.box(0,.769,0,1.089,.093,1.197,diner?metal:wood);
  g.box(0,.814,0,1.064,.032,1.16,diner?white:'#dfb17f');
  for(let j of [-1,1]){
    const x=j*.073;
    g.rod([x,.828,.454],[x,1.033,.454],.046,.057,j===1?'#b6271e':'#de982c',6);
    g.rod([x,1.021,.454],[x,1.126,.454],.05,.024,white,6);
  }
  g.box(.011,.931,-.379,.244,.241,.047,leather);
  for(let i=0;i<4;i++)g.box(.014,.888+i*.037,-.353,.194,.012,.024,white);
}

function pastryStand(g,type){
  const white='#fff5df',wood='w#a87552',dark='#3b2934',edge=',#cf9253';
  const pastry=['#eba349','#e5a26f','#a4673d','#e9b263','#e6a96e','#ca9b42'];
  g.box(0,.211,0,3.008,.43,.948,wood);
  g.box(0,.473,0,3.123,.115,1.021,white);
  for(let x of [-1.447,1.447])g.box(x,.869,-.299,.077,.863,.124,edge);
  for(let z of [-1,1]){
    const y=z<0?.57:.968;
    g.box(0,y,-.054,2.961,.064,.785,dark);
    g.box(0,y+.021,.336,2.982,.066,.047,edge);
    for(let j=0;j<7;j++){
      const x=(j-3)*.399;
      g.rod([x,y+.034,.049],[x,y+.069,.049],.178,.151,white,7);
      if(type==='scoop'){
        g.rod([x,y+.065,.052],[x,y+.162,.052],.117,.17,'#52776a',8);
        g.ball(x,y+.191,.049,.151,.088,.151,['#edc5d1','#fee9b1','#65ae7e','#852e23','#dfa127','#794e5a','#fff5e6'][j],7,4);
      }else{
        const c=pastry[(j*5+(z+1)*2)%6];
        g.ball(x,y+.131,.057,.164,.076,.11,c,6,4);
        g.ball(x,y+.18,.051,.124,.043,.083,j%4===0?'#ffdcc9':'#f6d19a',5,3);
        for(let k=-1;k<=1;k++)g.box(x+.053*k,y+.218,.054,.013,.018,.104,dark,.279);
      }
    }
  }
  g.box(0,1.306,-.024,3.126,.113,.846,wood);
  g.box(0,1.254,.214,3.081,.081,.115,'*#ffcc76');
}

function produce(g){
  const fruit=['#e05b26','#83ab24','#f4ac1f','#d64c44','#d0c12d','#5a9d3c'];
  const wood='w#a66032';
  for(let j=-1;j<=1;j++){
    for(let i of [-1,1]){
      const x=j*1.032,z=i*.31,h=i===-1?.714:.362;
      g.box(x,h*.5,z,.966,h,.531,wood);
      g.box(x,h-.086,z,.992,.116,.568,'#d2a45f');
      for(let r=0;r<2;r++)for(let k=0;k<5;k++){
        const X=x+.173*(k-2),Y=h+.062+.022*sin(7.14*k+r+.39),Z=z+r*.167-.103;
        const c=fruit[j+1+(i+1)*1.5];
        g.ball(X,Y,Z,.112,.131,.11,c,5,3);
        if(r===1&&k!==4)g.ball(X+.09,Y+.129,Z-.103,.099,.108,.099,c,5,3);
      }
    }
    const x=j*1.032;
    g.box(x,.371,.621,.402,.169,.052,'#faf7df');
    for(let k=-2;k<=2;k++)g.box(x+.059*k,.366,.652,.018,.087,.013,'#226437');
  }
}

function boardWindow(g,scuba){
  const colors=scuba?['#2b4860','#ffbd49','#2c737c']:['#d9612c','#26526a','#cbb552'];
  g.box(0,.122,-.11,3.347,.247,.702,'w#583320');
  g.box(0,.219,.21,3.393,.072,.106,'#dfb271');
  if(!scuba){
    for(let j=-1;j<=1;j++){
      g.pose(j*.806,0,-.219,.481+j*.27);board(g,0,0,.054,colors[j+1]);g.pose();
    }
  }else{
    for(let i=0;i<5;i++){
      const x=.481*(i-2),paint=colors[i%3];
      g.rod([x,.251,0],[x,1.227,0],.157,.158,paint,9);
      g.rod([x,1.227,0],[x,1.324,0],.16,.061,paint,9);
      g.rod([x,1.294,0],[x,1.463,0],.043,.045,',#97999f',6);
      g.box(x+.039,1.404,0,.224,.062,.078,'#152435');
      for(let y of [.311,.967])g.rod([x,y,0],[x,y+.104,0],.171,.171,'#263342',9);
    }
  }
}
function tradingDistrict(objects,place,geo,guests){
  const shared=new Map();
  function cached(key,fn,...args){
    if(!shared.has(key))shared.set(key,geo(fn,...args));
    return shared.get(key);
  }
  let n=0;
  for(const o of objects.slice()){
    const b=o.g;
    if(!b.shopSigns)continue;
    const {name,design}=b.front,c=cos(o.a),s=sin(o.a);
    const point=(x,y,z)=>({x:o.x+c*x+s*z,y:o.y+y,z:o.z+c*z-s*x});
    const panes=place(b.glazing,o.x,o.z,o.a,o.y,23,122);
    panes.decal=panes.transparent=true;
    const display=panes.display=b.room?null:{sn:s,cs:c};
    for(const sign of b.shopSigns){
      const g=cached(sign.model,sculpture,shopSigns[sign.model]);
      const pos=point(sign.x,sign.y,sign.z);
      place(g,pos.x,pos.z,o.a+(sign.a||0),pos.y,sign.model==='starling'?7:2,sign.far);
    }
    for(const win of b.windows){
      const {x,z,y,side,lit,w,top}=win;
      const coffee=design==='coffee'||name==='DELI';
      const diner=design==='streamline'||design==='oven';
      const seating=diner||coffee&&lit;
      const model=seating?cached('booth'+design,shopBooth,design):
        design==='sails'?cached('boards'+name,boardWindow,name==='SCUBA'):
        design==='market'||name==='DELI'?cached('market',produce):
        cached('counter'+design,pastryStand,design);
      const pos=point(x,y-(seating?.382:0),z);
      place(model,pos.x,pos.z,o.a,pos.y,3.912,73).display=display;
      if(seating&&n++%4===0){
        for(let k of [-1,1]){
          const pt=point(x+.946*k,y-.298,z);
          guests.push({...pt,yaw:-o.a-k*PI/2,pose:'dine',perch:true,indoor:true,seed:1+(n*(k>0?5:3)+(k>0?4:1))%14});
        }
      }
      const steel=',#785d47',edge=diner?'#c03542':'#24525b';
      for(let j of [-1,1]){
        const X=x+j*w*.32;
        b.rod([X,top-.456,z],[X,top+.077,z],.019,.019,steel,4);
        b.rod([X,top-.438,z],[X,top-.281,z],.176,.058,edge,7);
        b.ball(X,top-.453,z,.092,.077,.092,'*#ffdf9b',6,3);
      }
    }
  }
}
