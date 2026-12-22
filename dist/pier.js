'use strict';
// Sundial Pier. Each tensile panel is tensioned at two high and two low
// corners, with a catenary cut on all four free edges.
function pierShelter(g,warm){
  const cloth=warm?['#f3a050','#f8cf92']:['#0c96a2','#75cdbb'],edge='#fff4dc';
  const steel=',#c3c5ba',blue='#145167';
  const corner=(u,v)=>[4.51*u*(.89+.11*v*v),3.397+.861*u*v+.126*(u*u+v*v),2.322*v*(.86+.14*u*u)];
  for(let j=-4;j<4;j++)for(let i=-8;i<8;i++){
    const a=corner(i/8,j/4),b=corner((i+1)/8,j/4),c=corner((i+1)/8,(j+1)/4),d=corner(i/8,(j+1)/4);
    g.quad(a,b,c,d,cloth[(i+8)>>2&1]);
    if(i%4===0||i===7)g.rod(i===7?b:a,i===7?c:d,.027,.026,edge,5);
    if(j===-4||j===3)g.rod(j===-4?a:d,j===-4?b:c,.041,.041,edge,6);
  }
  for(let s of [-1,1])for(let k of [-1,1]){
    const p=corner(s,k),x=4.57*s,z=2.356*k,y=p[1]+.211;
    g.rod([x,0,z],[x,y,z],.092,.077,steel,9);
    g.rod([x,.024,z],[x,.416,z],.144,.121,blue);
    g.rod([x,y-.225,z],[x,y-.186,z],.133,.12,steel);
    g.rod([x,y-.18,z],[x,y-.062,z],.102,.11,'*#ffcd71');
    g.rod(p,[x,y-.065,z],.03,.031,blue);
    g.rod([x,y-.7,z],[x*.936,y-.27,z*.947],.039,.034,steel);
  }
  g.glow=[8,62,72,69];
}
function baitLocker(g){
  const teal='#117f7d',edge='#fff0bc',navy='#18354c',rod=',#a8a6a4';
  g.box(0,.443,0,2.138,.865,.913,teal);
  g.box(0,.893,0,2.299,.106,1.058,edge);
  g.box(0,.115,0,2.201,.124,.969,navy);
  for(const s of [-1,1]){
    g.box(.918*s,1.454,-.415,.127,2.793,.133,navy);
    g.box(.52*s,.512,.466,.96,.588,.017,navy);
    g.box(.52*s,.512,.478,.913,.536,.016,teal);
    g.box(.146*s,.68,.521,.113,.036,.077,rod);
  }
  for(let i=-2;i<=2;i++){
    const x=.323*i,y=2.338+sin(i*2.435)*.22;
    g.rod([x,.96,.023],[x-.077,y,-.2],.027,.009,navy);
    g.rod([x,.96,.023],[x-.013,1.271,-.023],.036,.034,i&1?edge:'#d74f3c');
    g.rod([x-.072,1.289,0],[x+.021,1.289,0],.065,.066,rod,10);
    g.rod([x-.081,1.289,0],[x-.075,1.289,0],.032,.032,navy,8);
    g.rod([x-.076,y-.191,-.167],[x-.076,y-.121,-.18],.02,.016,'#ffa94c');
    g.rod([x,.941,.023],[x,1.123,.023],.059,.061,rod);
  }
  g.box(0,2.75,-.37,2.392,.643,.156,navy);
  g.label('RODS  &  BAIT',0,2.75,-.28,2.288,.548,0,'#ffea99',navy);
  g.box(0,2.78,-.471,2.435,.701,.074,edge);
  g.box(0,2.391,-.17,2.284,.034,.048,'*#ffd974');
  g.glow=[5,62,44,23];
}
function castStation(g,side){
  const frame='#30536b',trim='#fff7d9',cool=side===1?'#e65432':'#06878c',rod=',#aec0c1';
  const x=.922*side;
  g.box(x,.223,.171,.762,.417,.49,cool);
  g.box(x,.45,.171,.807,.076,.516,trim);
  g.box(x,.35,.437,.151,.079,.027,frame);
  g.box(x,.233,.419,.57,.094,.013,trim);
  for(let j of [-1,1])g.box(x+.395*j,.372,.171,.026,.078,.278,rod);
  g.box(.035,1.149,-.799,2.36,.094,.347,'w#c79256');
  for(let i=0;i<=50;i++)g.box((i-25)*.04,1.199,-.908,.009,.006,i%5?.044:.092,frame);
  g.box(.052,.846,-.656,1.672,.442,.052,trim);
  g.label('CATCH & RELEASE',.052,.857,-.621,1.618,.364,0,trim,frame);
  g.rod([x,.587,-.656],[x,1.353,-.8],.069,.074,rod);
  g.rod([x,1.29,-.761],[x+side*.437,3.265,-1.262],.032,.009,frame);
  g.rod([x,1.29,-.761],[x+side*.063,1.567,-.831],.041,.038,cool);
  g.rod([x+.055*side,1.583,-.798],[x+.154*side,1.583,-.798],.091,.091,rod,10);
  g.rod([x+.437*side,3.265,-1.262],[x+.097*side,1.67,-.777],.005,.005,'#fff4ce',4);
  g.ball(x+.253*side,2.38,-.99,.051,.105,.053,'#f74725',7,4);
}
function ticketGate(g){
  const edge='#fff4ca',blue='#10415b',teal='#008c91',sun='*#ffd589',red='#cc4542';
  for(const s of [-1,1]){
    g.box(3.194*s,1.83,0,.177,3.63,.205,blue);
    g.box(3.194*s,.378,0,.312,.753,.383,teal);
    g.box(3.194*s,1.932,0,.184,2.368,.213,edge);
    g.box(3.194*s,1.991,.122,.07,2.373,.039,sun);
    g.rod([3.194*s,3.44,0],[1.946*s,3.052,0],.074,.071,teal);
    g.box(2.171*s,3.521,0,2.375,.631,.201,teal);
    g.label(s===1?'FISHING   ›':'‹   FISHING',2.31*s,3.524,.113,1.956,.446,0,'#ffeeb0',teal);
    g.box(s*1.388,.532,0,.362,1.075,.373,red);
    g.box(s*1.388,1.087,0,.391,.123,.39,edge);
    g.box(s*1.388,1.153,.073,.224,.016,.12,'!#32fccd');
    for(let z of [-.48,.48])g.rod([s*1.388,.967,0],[s*.707,.841,z],.033,.033,',#b3b8bd',8);
  }
  g.box(0,3.518,0,2.824,.914,.283,edge);
  g.box(0,3.518,0,2.736,.83,.294,blue);
  g.label('BOARD HERE',0,3.522,.157,2.644,.674,0,'#ffedbe',blue);
  g.label('SUNDIAL',0,3.522,-.157,2.644,.674,PI,'#ffedbe',blue);
  for(let i=-8;i<=8;i++)g.ball(i*.391,3.011,0,.044,.051,.044,sun,6,4);
  g.glow=[6,83,47,24];
}
function sundial(stand,geo,props,guests){
  const bench=geo(roadsideBench),gate=geo(ticketGate);
  delete bench.fixture;
  stand(gate,67.946,-76,-PI/2,.14,5,122);
  for(const s of [-1,1]){
    props.push({x:67.946,z:-76+s*1.388,w:.234,d:.24,h:1.3},
      {x:67.946,z:-76+s*3.194,w:.188,d:.156,h:3.658});
    const z=-76+14.056*s;
    stand(geo(pierShelter,s>0),81.28,z,0,.122,7,209);
    for(const u of [-1,1])for(const v of [-1,1])
      props.push({x:81.28+u*4.57,z:z+v*2.356,w:.111,d:.111,h:4.57});
    for(const u of [-1,1])stand(bench,81.28+2.341*u,z-.66*s,s>0?0:PI,.122,2,127,2.04,.58,1.13);
    // The front of the locker faces the lane from the ticket gates.
    stand(geo(baitLocker),93.11,-76+s*12.89,-PI/2,.124,4,131,2.15,.954,2.984);
    stand(geo(castStation,s),101.27,-76+s*3.16,-PI/2,.14,4,122);
    props.push({x:101.099,z:-76+s*4.082,w:.26,d:.391,h:.659});
    guests.push({x:64.411,z:-76+s*9.081,yaw:s>0?PI:0,pose:'idle',seed:s>0?35:39,y:.119},
      {x:78.643,z:z-.604*s,yaw:s>0?PI:0,pose:'observe',seed:s>0?42:29,y:.176},
      {x:95.196,z:-76+s*16.358,yaw:s>0?2.584:.744,pose:'idle',seed:s>0?18:20,y:.119});
  }
}

// Strollers turn in two loops. At the turnaround, speed sets both the
// distance covered and the gait phase, including on the curved segments.
function pierVisitors(p,time,human,rain){
  if(p.x< -41||p.x>147||abs(p.z+76)>69)return;
  const r=2.726,span=38.67,turn=PI*r,half=span+turn;
  for(let i=0;i<(rain?4:9);i++){
    const pace=1.161+(i%3)*.118,distance=pace*time+(i*half*2/9);
    const sign=distance%(2*half)<half?1:-1,t=distance%half;
    const a=max(0,t-span)/r;
    const x=sign===1?25.681+min(span,t)+r*sin(a):25.681+span-min(span,t)-r*sin(a);
    let z=-76-sign*r*cos(a),yaw=(sign===1?PI/2:-PI/2)+a;
    // Steer a step aside for a visitor or vehicle on the boardwalk.
    const dx=x-p.x,dz=z-p.z,side=p.kind?2.03:1.013;
    if(abs(dx)<3.61&&abs(dz)<side){
      const avoid=(Math.sign(dz)||1)*(side-abs(dz));
      const f=ease01((3.61-abs(dx))/2.783);
      z+=avoid*f;yaw-=sin(yaw)*avoid*dx*f*.438;
    }
    const loc={x,z};
    if(range2D(loc,p)<64)human(loc,12+i,yaw,(distance*TAU/strideLength(0))%TAU,1,.142);
  }
}
