'use strict';

// All dimensions are in shop coordinates. The same locations drive the
// shelves, clerk, prompts, checkout drawer and the cash bag handoff.
const marketSites=[
  {id:'grove',title:'Grove Deli',x:-161,z:223,pin:[-161,208.497],seed:17,
    ink:'#154a3e',trim:'#efa237',wall:'#ffdf9f',neon:'#97ffbc',stock:'Produce',
    food:'Mango cooler',price:6,healing:27,range:[128,272],slogan:'THE GROVE',line:'MARKET & DELI'},
  {id:'berry',title:'Berry Gelato',x:-127,z:-127,pin:[-127,-112.062],seed:11,
    ink:'#74354c',trim:'#e9758d',wall:'#ffdbcb',neon:'#ffb7ba',stock:'Gelato',
    food:'Berry float',price:5,healing:20,range:[96,206],slogan:'BERRY',line:'GELATO & FLOATS'},
  {id:'slice',title:'Port Slice',x:-607,z:65,pin:[-607,80.507],seed:18,
    ink:'#6f271f',trim:'#e05c37',wall:'#edc493',neon:'#ffb581',stock:'Pizza',
    food:'Ginger fizz',price:4,healing:18,range:[113,253],slogan:'PORT SLICE',line:'HAND TOSSED'},
  {id:'palma',title:'Palma Juice',x:-65,z:319,pin:[-65,304.557],seed:14,
    ink:'#155448',trim:'#ed7341',wall:'#fee7b3',neon:'#eafa76',stock:'Juice',
    food:'Tropical juice',price:7,healing:31,range:[124,232],slogan:'PALMA',line:'PRESSED DAILY'}
];
const counterMenus={
  MOKA:['Iced mocha',5,22],SUNDAE:['Pineapple float',6,24],
  MAMBO:['Vanilla cola',3,12],TIDELINE:['Lime cooler',4,15]
};
const groceries=[
  {name:'Iced tea',price:3,health:12,tint:'#de6d31'},
  {name:'Mineral water',price:2,health:9,tint:'#4194a3'},
  {name:'Mango soda',price:4,health:15,tint:'#efab37'},
  {name:'Berry juice',price:5,health:19,tint:'#b5496e'}
];

function marketCounter(g){
  // Backlit customer display, keypad, slip printer and scanner.
  const steel=',#94a1a1',dark='#17232e';
  g.box(0,.082,0,.64,.164,.46,dark);
  g.box(0,.119,.236,.604,.073,.019,steel);
  g.box(0,.209,-.121,.528,.104,.224,'#303f48');
  for(let i=0;i<7;i++)for(let j=0;j<3;j++)
    g.box(.058*(i-3),.264,-.185+.06*j,.046,.025,.045,i===6?j===2?'#5cb4a4':'#cb583d':'#ccd3cb');
  g.box(.053,.327,.057,.081,.347,.063,steel);
  g.box(0,.493,.069,.565,.315,.058,dark);
  g.box(0,.493,.104,.527,.277,.018,'#143f3c');
  g.label('CORAL PAY',0,.542,.115,.467,.091,0,'#9bf6c5','#143f3c','road');
  for(let i=0;i<3;i++){
    g.box(-.084,.462-i*.034,.119,.283-i*.033,.008,.007,'*#75ddc4');
    g.box(.162,.462-i*.034,.119,.089,.008,.007,'*#ebcc86');
  }
  g.box(-.433,.128,-.032,.172,.252,.281,'#494b4b');
  g.box(-.433,.258,-.043,.135,.012,.03,dark);
  g.box(-.433,.304,-.039,.124,.098,.006,'#fff5d8');
  g.box(.411,.047,.102,.137,.091,.234,dark);
  g.box(.411,.096,.095,.123,.009,.152,'*#41bcb3');
  g.box(.411,.097,.19,.063,.009,.026,'*#a8e36b');
}
function marketDrawer(g,empty=false){
  g.box(0,.069,.116,.572,.068,.267,'#1c262b');
  for(let i=-2;i<=2;i++){
    const x=i*.103;
    if(!empty)g.box(x,.116,.138,.082,.034,.172,i%2?'#8bba95':'#dddaad');
    g.box(x,.14,.147,.071,.017,.022,',#c2ccc2');
  }
  g.box(0,.079,.249,.627,.137,.032,'#344350');
  g.box(0,.083,.271,.224,.027,.038,',#a99772');
  g.rod([.22,.072,.258],[.22,.072,.273],.021,.021,',#ddc58a',7);
}
function marketRack(g,kind){
  // Shelves share one baked display per product family. Endcaps have
  // smaller viewing distances to keep product detail out of road views.
  const cream='#ffeec9',metal=',#9fa39c',teal='#215351';
  const tin=groceries[kind],colors=['#59ac8c','#efaa39','#cc5857','#287f9d','#9b4058'];
  const rod=(x,y,z,r,h,c,n=7)=>g.rod([x,y,z],[x,y+h,z],r,r,c,n);
  const bottle=(x,y,z,c,k)=>{
    const height=.176+.013*(k%3);
    rod(x,y,z,.072,height,c);
    g.rod([x,y+height,z],[x,y+height+.044,z],.072,.039,c,7);
    rod(x,y+height+.042,z,.036,.044,cream);
    rod(x,y+height+.082,z,.042,.035,k%2?teal:'#c84334');
    g.box(x,y+.103,z+.066,.114,.076,.009,cream);
    g.box(x,y+.108,z+.074,.081,.034,.006,c);
  };
  g.box(0,.136,0,2.85,.272,.911,teal);
  g.box(0,.846,0,2.69,1.39,.114,'#56736e');
  for(const k of [-1,1]){
    g.box(k*1.379,.803,0,.085,1.536,.92,'w#ba7644');
    g.box(k*1.374,1.59,0,.103,.033,.945,cream);
  }
  for(let i=0;i<4;i++){
    const y=.25+i*.419;
    g.box(0,y,0,2.776,.059,.88,cream);
    for(const side of [-1,1]){
      g.pose(0,0,0,side===1?0:PI);
      g.box(0,y,.445,2.71,.063,.024,metal);
      for(let j=0;j<10;j++){
        const x=(j-4.5)*.263,z=.277+.026*cos((j+kind)*15+i*.315);
        const tint=(j+kind+i)%3<2?tin.tint:colors[(i+kind+j)%5];
        if(i===3&&side===1&&j===5)continue;
        if(i===3){
          bottle(x,y+.031,z,tint,j);
        }else if(i===1){
          rod(x,y+.029,z,.094,.268,tint,8);
          rod(x,y+.293,z,.097,.019,metal,8);
          g.box(x,y+.186,z+.09,.148,.062,.008,cream);
        }else{
          const h=.231+.017*((j+3*i)%5);
          g.box(x,y+.032+h*.5,z,.201,h,.234,tint);
          g.box(x,y+.03+h,z,.193,.02,.242,cream);
          g.box(x,y+.159,z+.119,.158,.104,.016,cream);
          g.box(x,y+.168,z+.131,.111,.057,.01,tint);
          g.box(x,y+.071,z+.119,.198,.019,.014,teal);
        }
        if(j%3===0){
          g.box(x,y,.466,.147,.068,.008,'#ffda59');
          g.box(x,y,.472,.088,.021,.005,'#975430');
        }
      }
      g.pose();
    }
  }
}
function marketSample(g,tint){
  const rod=(y,r,h,c)=>g.rod([0,y,0],[0,y+h,0],r,r,c,9);
  rod(0,.073,.193,tint);g.rod([0,.193,0],[0,.238,0],.073,.037,tint,9);
  rod(.235,.037,.04,'#fff3d9');rod(.273,.043,.029,'#c44e3e');
  rod(.033,.075,.104,'#fff3d9');rod(.061,.076,.055,tint);
  g.rod([0,.091,.074],[0,.091,.079],.026,.026,'#ffdb77',8);
}

function coldCase(g){
  const steel=',#9aa8ab',ink='#192e38',lit='*#ccffff';
  g.box(0,1.314,0,3.37,2.537,.747,ink);
  g.box(0,.209,.041,3.489,.292,.886,steel);
  g.box(0,.242,.469,3.358,.207,.038,ink);
  for(let i=0;i<59;i++)g.box((i-29)*.055,.23,.491,.021,.167,.015,steel);
  g.box(0,2.509,.032,3.511,.346,.951,'#246378');
  g.label('COLD DRINKS',0,2.497,.514,2.171,.253,0,'#d6ffff','#246378','road');
  const colors=['#66b5ad','#b64137','#2476b7','#fac356','#d85d45','#dd9a4d'];
  for(let j=0;j<5;j++){
    const y=.352+j*.39;
    g.box(0,y,.326,3.331,.044,.311,steel);
    g.box(0,y+.028,.484,3.264,.026,.028,lit);
    for(let i=0;i<15;i++){
      const x=(i-7)*.214,h=.229+.022*(i%4);
      g.box(x,y+.023+h*.5,.385,.156,h,.113,colors[(j+floor(i/3))%6]);
      g.box(x,y+.107,.447,.139,.071,.017,'#efe7cb');
      g.box(x,y+.053+h,.381,.091,.044,.088,'#d6c09a');
    }
  }
  for(let i=0;i<4;i++){
    const x=(i-1.5)*1.116;
    g.box(x,1.341,.495,.069,2.039,.081,steel);
    g.box(x+.033,1.341,.524,.013,1.94,.025,lit);
    if(i!==3)g.box(x+.899,1.396,.541,.038,.511,.077,ink);
  }
}
function sideDisplay(g,shop){
  const wood='w#b97943',steel=',#a79d89',lip='#e9d2a7',berry=shop.id==='berry';
  const round=(x,y,z,r,h,c,n=10)=>g.rod([x,y,z],[x,y+h,z],r,r,c,n);
  g.box(0,.416,0,4.3,.794,1.139,wood);
  g.box(0,.833,0,4.481,.066,1.219,steel);
  g.box(0,.126,0,4.365,.16,1.183,shop.ink);
  for(let j=-10;j<=10;j++)g.box(j*.198,.468,.571,.12,.459,.036,'w#d79252');
  if(shop.id==='slice'){
    for(let i=-1;i<=1;i++){
      const x=i*1.33;
      round(x,.871,0,.536,.04,steel,18);
      round(x,.914,0,.497,.083,'#ca8437',22);
      round(x,.993,0,.447,.022,'#ffcf75',22);
      for(let j=0;j<13;j++){
        const a=j*2.39,r=.105+.023*j;
        round(x+r*cos(a),1.014,r*sin(a),.058,.018,j%3===0?'#588e39':'#be4630',7);
      }
    }
  }else{
    const shades=berry?['#f6a9b3','#743d2c','#acf4c9','#ffe9af','#ae7fa0','#ddb875']:
      ['#8aac37','#ec9d23','#c34b37','#ee7442','#dbc538','#709f48'];
    for(let i=0;i<6;i++){
      const x=(i-2.5)*.684;
      g.box(x,.93,0,.627,.188,1,berry?steel:lip);
      for(let j=0;j<12;j++){
        const y=1.041+.047*sin(i*6+j*4),z=(floor(j/3)-1.5)*.218;
        g.ball(x+(j%3-1)*.184,y,z,.103,.112,.11,shades[i],6,4);
      }
      g.box(x,1.021,.49,.289,.115,.031,shop.ink);
      g.box(x,1.031,.512,.188,.022,.013,lip);
    }
  }
  for(const s of [-1,1]){
    g.box(s*2.147,1.184,-.369,.046,.654,.053,steel);
    g.box(s*2.147,1.482,0,.052,.049,1.038,steel);
  }
  g.box(0,1.496,0,4.419,.044,1.146,shop.ink);
  g.box(0,1.468,.536,4.401,.035,.032,'*#ffdb9a');
  g.label(shop.stock.toUpperCase(),0,.547,.609,1.84,.377,0,'#ffedc9',shop.ink);
}

function marketInterior(g,r,solid,windows,place,geo,stocks){
  const {shop,F,rear,u,ceiling:H,depth}=r;
  const {ink,trim,wall,neon}=shop;
  const cream='#fff3ce',metal=',#baa17b',wood='w#b97942',lamp='*#ffe7bb';
  const mid=F-depth*.5,z=F-8.87,b=(...args)=>g.box(...args);
  const stock=(key,builder,x,v,yaw,far,...args)=>{
    if(!stocks.has(key))stocks.set(key,geo(builder,...args));
    const pt=r.point(x,v,.035);
    place(stocks.get(key),pt.x,pt.z,r.a+yaw,pt.y,4.12,far);
  };
  // The aisle leads all the way from the pavement to the cashier.
  // Fixtures the player can reach use the same faces for physics and art.
  for(const w of windows)solid(w.x,w.z,w.w+.224,2.243,1.535);
  g.plane(0,mid,u*2,depth,.021,'#775032');
  const dx=(u*2-.334)/38,dz=(depth-.284)/17;
  for(let i=0;i<38;i++)for(let j=0;j<17;j++){
    const edge=i===1||i===36||j===1||j===15,x=(i-18.5)*dx,v=mid+(j-8)*dz;
    const c=edge||j===6&&abs(x)<3.74?ink:(i+j)%2?'#f1dcc0':'#e3c9a3';
    g.plane(x,v,dx-.008,dz-.008,.027,c);
  }
  b(0,H-.034,mid,2*u,.066,depth,'#f0d9b8');
  b(0,H*.5,rear+.116,u*2,H,.217,ink);
  b(0,.563,rear+.23,u*2,1.12,.163,wood);
  b(0,1.145,rear+.287,u*2,.072,.128,trim);
  b(0,H-.21,rear+.268,u*2,.164,.196,trim);
  b(0,H-.291,rear+.352,u*2,.033,.026,'*'+neon);
  for(const k of [-1,1]){
    b(u*k,H*.5,mid,.244,H,depth,wall);
    b((u-.15)*k,.51,mid,.126,.99,depth,ink);
    for(const y of [.136,1.017,H-.11])b((u-.196)*k,y,mid,.117,.062,depth,trim);
    // Ad panels on the side walls face into the shop.
    for(let i=0;i<3;i++){
      const v=mid+3*(i-1);
      g.pose(k*(u-.174),1.991,v,-k*PI/2);
      b(0,0,0,1.78,1.364,.091,wood);
      b(0,0,.045,1.704,1.294,.032,ink);
      const shade=[trim,cream,neon][i];
      g.rod([0,.102,.059],[0,.102,.067],.395,.395,shade,26);
      for(const s of [-1,1]){
        g.rod([0,.352,.067],[s*.213,.525,.077],.071,.106,'#4da879',7);
        b(.557*s,0,.069,.206,.021,.017,shade);
      }
      b(0,-.493,.069,1.168,.032,.016,shade);g.pose();
    }
  }
  for(let i=-3;i<=3;i++)for(let j=-1;j<=1;j++){
    const x=4.136*i,v=mid+j*3.774;
    b(x,H-.107,v,2.986,.101,.466,ink);
    b(x,H-.16,v,2.85,.029,.345,lamp);
    b(x,H-.184,v,2.896,.029,.027,metal);
  }
  const mat=(x,v,w,d)=>{
    g.plane(x,v,w,d,.029,ink);
    for(const k of [-1,1])g.plane(x,v+k*(d*.5-.102),w-.233,.024,.031,trim);
  };
  mat(0,z+1.397,3.953,1.469);mat(0,F-1.551,2.984,1.381);
  b(0,.469,z,5.612,.891,1.067,ink);
  for(let j=-17;j<=17;j++)b(j*.154,.506,z+.536,.119,.631,.047,wood);
  b(0,.142,z+.554,5.592,.065,.051,metal);
  b(0,.849,z+.549,5.651,.062,.064,'*'+neon);
  b(0,.927,z,5.732,.101,1.17,'&#f4e2b6');
  b(0,.953,z+.586,5.663,.021,.016,trim);
  b(0,.512,z+.583,2.018,.515,.052,ink);
  g.label('CHECKOUT',0,.519,z+.614,1.773,.354,0,cream,ink,'road');
  solid(0,z,5.732,1.17,1.01);
  // The staff lane is closed behind the desk. There is no invisible
  // collision in the public aisle, including on both sides of a shelf.
  for(const k of [-1,1]){
    b(k*2.551,.51,z-1.964,.541,.972,3.061,wood);
    b(k*2.551,1.019,z-1.951,.644,.057,3.137,cream);
    solid(k*2.551,z-1.964,.644,3.137,1.052);
    const pane=k*2.768;
    b(pane,2.073,rear+.294,1.947,1.39,.093,wood);
    b(pane,2.073,rear+.354,1.884,1.316,.043,'#152f2d');
    g.label(k<0?'TODAY':'SPECIALS',pane,2.478,rear+.38,1.562,.303,0,'#fce299','#152f2d','road');
    const menu=k<0?[shop.food.toUpperCase()+'   $'+shop.price,'ICED TEA   $3','MINERAL WATER   $2']:
      [shop.stock.toUpperCase(),'MANGO SODA   $4','BERRY JUICE   $5'];
    for(let j=0;j<3;j++){
      const Y=2.196-.265*j;
      g.label(menu[j],pane,Y,rear+.381,1.643,.186,0,j?'#ffedc4':'#9ff7d2','#152f2d','road');
    }
    // Stacked takeaway cups and wrapped snacks beside the register.
    for(let i=0;i<3;i++){
      const x=k*(1.671+.341*i),v=z-.116,h=.231+.091*i;
      g.rod([x,.981,v],[x,.981+h,v],.116,.133,k===1?trim:cream,9);
      for(let j=0;j<4;j++){
        const y=.96+h-j*.029;
        g.rod([x,y,v],[x,y+.01,v],.14,.14,cream,9);
      }
      b(x,1.061,v+.223,.258,.165,.045,ink);
      b(x,1.073,v+.25,.156,.032,.014,neon);
    }
    const X=k*1.577;
    g.rod([X,H-.084,z],[X,2.559,z],.019,.019,metal,6);
    g.rod([X,2.324,z],[X,2.603,z],.32,.091,ink,14);
    g.rod([X,2.301,z],[X,2.336,z],.331,.331,trim,14);
    g.ball(X,2.296,z,.139,.078,.139,lamp,9,4);
  }
  g.label(shop.slogan,0,2.334,rear+.236,3.513,.64,0,neon,ink);
  g.label(shop.line,0,1.795,rear+.236,2.7,.282,0,cream,ink,'road');
  b(0,1.441,rear+.238,2.42,.024,.022,trim);
  r.products=[];
  // A removable bottle sits between the rest of the stock on the top
  // shelf. Its position rotates with the display and with the building.
  for(const k of [-1,1]){
    const turn=-k*PI/2,x=k*4.425,v=F-5.296;
    const kind=(marketSites.indexOf(shop)+(k>0?2:0))%4;
    stock('groceries'+kind,marketRack,x,v,turn,47,kind);
    solid(x,v,.938,2.874,1.865);
    const item=groceries[kind],bottle=r.point(x-k*.277,v+k*.1315,1.573);
    r.products.push({item,bottle,spot:r.point(x-k*.548,v+k*.1315),yaw:r.a+turn,side:k});
    const side=k*8.743;
    stock(shop.id,sideDisplay,side,mid,turn,54,shop);
    solid(side,mid,1.25,4.486,1.567);
    for(const offset of [5.547,9.432,12.99]){
      if(offset+1.76>u)continue;
      stock('drinks',coldCase,k*offset,rear+.751,0,56);
      solid(k*offset,rear+.751,3.518,1.151,2.722);
    }
    // Low island of seasonal goods at either end of the room.
    if(u>13.1){
      const edge=k*(u-2.005);
      stock('groceries'+((kind+1)%4),marketRack,edge,mid+.217,turn,39,(kind+1)%4);
      solid(edge,mid+.217,.938,2.874,1.865);
    }
  }
  r.stand={title:shop.title,a:r.a,till:r.point(-.489,z-.016,.978),
    front:r.point(0,z+.626),bag:r.point(.363,z+1.127),clerk:r.point(.227,z-.908,.03)};
}

function marketSystem(s,city,physics,witnesses,sound,notify,random){
  const shops=[];
  function add(stand,clerk,drink,room){
    const {a,front}=stand,cs=cos(a),sn=sin(a);
    const uniform=room?marketSites.indexOf(room.shop):4+Object.keys(counterMenus).indexOf(clerk.merchant);
    Object.assign(clerk,{staff:true,seed:100+uniform,pose:null,homeYaw:PI-a,
      yaw:PI-a,homeY:clerk.y,gait:0,motion:0,pace:1.25,look:0});
    s.staff.push(clerk);
    const goods=(room?.products||[]).map(p=>({...p,until:0}));
    const stock=room?.shop;
    const shop={...stand,room,clerk,drink,goods,cs,sn,range:stock?.range||[55,147],
      until:0,drawer:0,closing:0,upset:0,receipt:0,ring:false,
      side:p=>(p.x-front.x)*sn+(p.z-front.z)*cs};
    // One fixed point on the actual counter for the handoff, the
    // interactive bag and its marker, independent of the viewing angle.
    const edge=room?.246:.273;
    shop.transfer={x:front.x+.384*cs-sn*edge,z:front.z-.384*sn-cs*edge,
      a,y:stand.till.y+.006,counter:true};
    shops.push(shop);
  }
  for(const room of city.rooms){
    if(!room.shop)continue;
    const {shop,stand}=room;
    add(stand,{...stand.clerk,seed:shop.seed,indoor:true},
      {name:shop.food,price:shop.price,health:shop.healing,tint:shop.trim},room);
  }
  // Replace the four shopkeepers from the street scenery, keeping their
  // clothes, counter positions and orientation. A new session owns its
  // own till, stock, conversation, injuries and eyewitness state.
  for(let i=s.guests.length-1;i>=0;i--){
    const guest=s.guests[i];
    if(!guest.merchant)continue;
    s.guests.splice(i,1);
    const [name,price,health]=counterMenus[guest.merchant];
    add(guest.stand,guest,{name,price,health,tint:'#f8bb5c'},null);
  }
  function eligible(shop,p){
    return s.inside?.shop?shop.room===s.inside:!shop.room&&!s.inside&&abs(p.y-shop.front.y)<.87;
  }
  function accessible(shop,p,spot,limit){
    return eligible(shop,p)&&range2D(spot,p)<=limit&&streetSight(physics,s,p,spot);
  }
  function offer(p,view){
    if(!p||p!==s.ped||p.consume)return;
    for(const shop of shops){
      if(abs(p.x-shop.front.x)>8.2||abs(p.z-shop.front.z)>8.2||!eligible(shop,p))continue;
      const {clerk,front,goods,drink}=shop;
      function looking(at){
        const angle=headingTo(p,at);
        return abs(nearAngle(angle,view))<1.27||abs(nearAngle(angle,p.yaw))<1.05;
      }
      for(const product of goods){
        const {item,spot}=product;
        if(product.until||!looking(spot)||!accessible(shop,p,spot,1.72))continue;
        return {kind:'shelf',target:product,shop,spot,item,range:1.912,hold:.69,
          label:'Steal '+item.name.toLowerCase(),deal:'Buy '+item.name.toLowerCase()+' · $'+item.price};
      }
      if(shop.side(p)<.044||!looking(clerk)||!accessible(shop,p,front,2.262)||
        clerk.reaction||clerk.calling||shop.upset>0||shop.receipt>0)continue;
      return {kind:'till',target:clerk,shop,spot:front,item:drink,range:2.534,
        hold:shop.until?0:shop.room?3.11:2.73,label:'Rob register',
        deal:drink.name+' · $'+drink.price};
    }
  }
  function consumeItem(a,p,consume,paid){
    const {item,shop}=a,healed=min(100-s.health,item.health);
    if(a.kind==='shelf')a.target.until=s.elapsed+56+random()*43;
    else shop.receipt=1.586;
    if(paid)changeCash(s,-item.price);
    else witnesses.record('shoplift',p);
    p.yaw=headingTo(p,a.spot);
    consume(p,item,healed);
    s.profile.snacks++;s.skill.dirty=true;
    notify((paid?'':'Took ')+item.name+(healed?'  ·  +'+healed+' health':''));
  }
  function buy(q,p,consume){
    if(!q.deal||!accessible(q.shop,p,q.spot,q.range))return false;
    if(q.kind==='shelf'&&q.target.until||
        q.kind==='till'&&(q.shop.receipt>0||q.target.calling||q.target.threat))return false;
    if(s.profile.cash<q.item.price){
      notify('Need $'+(q.item.price-s.profile.cash)+' more');return true;
    }
    sound.checkout?.(true);consumeItem(q,p,consume,true);return true;
  }
  function start(a,p){
    if(a.kind!=='till')return;
    const {clerk}=a.shop;
    clerk.threat=a;a.shop.ring=false;
    witnesses.record('till',p,clerk);
  }
  function abort(a){
    if(a.kind==='till')a.shop.upset=12;
  }
  function finish(a,p,drop,consume){
    if(a.kind==='shelf'){
      if(!a.target.until)consumeItem(a,p,consume,false);
      return;
    }
    const {shop}=a;
    if(shop.until)return;
    shop.until=s.elapsed+156+119*random();
    shop.upset=32;shop.closing=2.144;
    const [lo,hi]=shop.range;
    drop(shop.transfer,lo+floor(random()*(hi-lo+1)),true);
    sound.drink?.('glass');
    s.profile.stores++;s.skill.dirty=true;
    notify('Cash on the counter  ·  Pick up the bag');
  }
  function step(p,dt){
    for(const shop of shops){
      const {clerk:w,front}=shop;
      const dx=p.x-front.x,dz=p.z-front.z,d2=dx*dx+dz*dz;
      if(d2>29*29){
        if(shop.until&&shop.until<s.elapsed)shop.until=0;
        for(const q of shop.goods)if(q.until&&q.until<s.elapsed)q.until=0;
      }
      if(d2>43*43&&!shop.closing&&!shop.upset&&!w.reaction&&!shop.receipt&&!shop.drawer)continue;
      if(w.reaction){
        // A counter is fitted furniture. Recoil in place, never push the
        // cashier over it or through the wall behind the outdoor kiosks.
        const r=w.reaction;
        r.progress=clamp((r.t+=dt)/r.duration);w.y=w.homeY;
        if(r.progress>=1){w.reaction=null;shop.upset=8}
      }
      const guest=shop.customer;
      const serving=guest?.errand&&!shop.upset&&!guest.reaction&&!guest.flee&&
        !guest.calling&&range2D(guest,front)<2.416;
      const watch=w.threat||p===s.ped&&d2<4.7**2&&shop.side(p)>0&&eligible(shop,p);
      const person=watch?p:serving?guest:null;
      const target=person?w.homeYaw+clamp(nearAngle(w.homeYaw,headingTo(w,person)),-.89,.89):w.homeYaw;
      w.yaw=smoothTurn(w.yaw,target,5,dt);
      w.look=person?0:.274*sin(s.elapsed*.66+w.seed);
      if(!watch&&serving&&guest.activity&&!w.calling&&!w.reaction){
        const a=guest.activity;
        const sale=a.kind==='refresh';
        if(sale&&!a.rung){
          a.rung=true;
          if(d2<9**2)sound.checkout?.(true);
        }
        w.activity={kind:sale?'reach':a.kind==='talk'?'listen':'talk',elapsed:a.elapsed,duration:a.duration};
      }else w.activity=null;
      shop.receipt=max(0,shop.receipt-dt);shop.upset=max(0,shop.upset-dt);
      const pulling=w.threat&&w.threat.progress>.402;
      if(pulling&&!shop.ring){shop.ring=true;sound.checkout?.(false)}
      shop.closing=max(0,shop.closing-dt);
      shop.drawer=approach(shop.drawer,pulling||shop.closing>0?1:0,7.28,dt);
      if(shop.drawer<.0001)shop.drawer=0;
    }
  }
  function draw(out,p,getG,walker){
    for(const shop of shops){
      const {till,clerk,goods}=shop;
      const d=range2D(p,till);if(d>68)continue;
      walker(clerk,clerk.seed);
      if(d>43)continue;
      const parts=(g,v,advance=0,yaw=shop.a)=>{
        out.push(baseObject(g,v.x+shop.sn*advance,v.z+shop.cs*advance,yaw,v.y,1.33,50));
      };
      parts(getG('card reader',marketCounter),till);
      parts(getG(shop.until?'till open':'till cash',g=>marketDrawer(g,!!shop.until)),
        till,.213*ease01(shop.drawer));
      for(const q of goods){
        if(q.until)continue;
        parts(getG('drink '+q.item.tint,g=>marketSample(g,q.item.tint)),q.bottle,0,q.yaw);
      }
    }
  }
  return {shops,step,offer,buy,start,abort,finish,draw};
}
