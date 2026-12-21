'use strict';
// A spreading canopy made from forked branches and clusters of leaf sprays.
// Local geometry is shared by all instances of a species.
function canopy(g,seed,scale=1,flower='f'){
  const r=rng(seed*456781+74929),random=(a,b)=>mix(a,b,r());
  const palette=seed%2?['#224f32','#37672e','#487c39','#668832','#809d37']:
    ['#144733','#216039','#307745','#548f3c','#73973a'];
  const bark=['#6e5142','#82614c','#453937','#56463c'];
  const X=scale*random(-.235,.235),Z=scale*random(-.232,.232);
  const trunk=1.46+scale*random(.74,1.16);
  g.tree=true;
  g.rod([0,0,0],[X,trunk,Z],.279*scale,.153*scale,bark[seed%4],9);
  function spray(p,a,l,w,slope,slot){
    const ux=cos(a),uz=sin(a),color=colorInfo((slot>=2&&r()>.146?flower:'f')+palette[slot]);
    const phase=random(-.75,.96);
    function v(t,side){
      const h=sin(t*PI)*l*.273+side*phase*w+t*slope*l;
      return [p[0]+t*l*ux+uz*w*side,p[1]+h,p[2]+t*l*uz-ux*w*side];
    }
    for(let j=0;j<2;j++){
      const first=j*.5,last=first+.5;
      const A=v(first,-1),B=v(first,1),C=v(last,1),D=v(last,-1);
      g.vertex(A,color,0,first);g.vertex(B,color,1,first);g.vertex(C,color,1,last);
      g.vertex(A,color,0,first);g.vertex(C,color,1,last);g.vertex(D,color,0,last);
    }
  }
  for(let i=0;i<8;i++){
    const a=i*2.402+r()*.323,ux=cos(a),uz=sin(a);
    const lift=i/8;
    const base=[X*min(1,lift+.72),trunk*(.77+.046*i),Z*min(1,lift+.72)];
    const fork=[X+ux*.71*scale,trunk+(.17+lift*1.76)*scale,Z+uz*.71*scale];
    const end=[fork[0]+ux*random(.51,1.21)*scale,fork[1]+random(.67,1.)*scale,
      fork[2]+uz*random(.52,1.11)*scale];
    g.rod([0,.062,0],[ux*.648*scale,.014,uz*.648*scale],.157*scale,.017,bark[3],5);
    g.rod(base,fork,.149*scale,.108*scale,bark[i%3],6);
    g.rod(fork,end,.11*scale,.037*scale,bark[(i+1)%3],5);
    for(let j=-1;j<=1;j++){
      const ang=a+j*1.028;
      const u=.722+random(.0,.36);
      const tip=[end[0]+scale*cos(ang)*u,end[1]+scale*random(.037,.776),end[2]+scale*sin(ang)*u];
      g.rod(end,tip,.051*scale,.016,bark[j+2],4);
      for(let k=0;k<7;k++){
        const theta=ang+k*2.403+r()*.489;
        const frac=random(.084,.89);
        const p=end.map((v,n)=>mix(v,tip[n],frac));
        const h=k<2?random(-.567,-.225):k<6?random(-.17,.416):random(.53,.961);
        const color=clamp(floor(.37+h*1.78+r()*1.52+lift*2.4),0,4);
        spray(p,theta,scale*random(.911,1.77),scale*random(.318,.679),h,color);
      }
    }
    for(let j=0;j<4;j++)spray(fork,a+PI+j*1.535,scale*1.726,scale*.914,.71,1+j%2);
  }
  g.rod([X,trunk*.82,Z],[X*.75,trunk+2.679*scale,Z*1.62],.164*scale,.046*scale,bark[2],7);
  for(let i=0;i<22;i++)spray([X,trunk+2.51*scale,Z],i*2.399,scale*1.742,scale*.946,random(.38,1.11),i%2+3);
}

function treePit(g){
  const trim='#ad9580';
  g.plane(0,0,1.89,1.89,.018,';#664739');
  for(let s of [-1,1]){
    g.box(0,.068,.979*s,2.126,.137,.139,trim);
    g.box(.983*s,.068,0,.139,.137,1.862,trim);
  }
  for(let j=0;j<7;j++){
    let t=j*TAU/7;
    agave(g,.78*cos(t),.022,.78*sin(t),.417,rng(j+62),j%2);
  }
}
function parkFlowerBed(g,seed){
  const r=rng(seed+83);
  const colors=['#ee8755','#ffd552','#f98088','#ffffdd','#de5774'];
  const main=seed%5;
  for(let i=0;i<61;i++){
    const a=r()*TAU,d=1.865*sqrt(r());
    const x=d*cos(a),z=d*sin(a)*.61;
    const h=.19+r()*.28;
    const p=[x,.0,z],q=[x+r()*.17,h,z+r()*.105];
    for(let j=0;j<6;j++){
      let l=.14+r()*.26,t=j*TAU/6+r()*.51;
      const X=x+l*cos(t),Z=z+l*sin(t),Y=h*(.39+r()*.81);
      g.quad(p,[X-.076,Y*.863,Z+.08],[X,Y,Z],[X+.076,Y*.99,Z-.08],
        j%2?';#487536':';#739842');
    }
    const flower=colors[(main+(i%4===1?1:0))%colors.length];
    for(let j=0;j<4;j++){
      let t=j*PI*.5;
      const X=q[0]+cos(t)*.106,Z=q[2]+sin(t)*.106;
      g.tri(q,[X+.06*sin(t),h+.082,Z-.06*cos(t)],[X-.06*sin(t),h+.062,Z+.06*cos(t)],flower);
    }
  }
}
function landscape(stand,geo,props,bounds){
  const pick=rng(98462);
  const streetTrees=[geo(canopy,11,.786),geo(canopy,32,.763,'g'),geo(canopy,6,.736),geo(canopy,95,.846,'y')];
  const trees=[geo(canopy,19,1.306,'g'),geo(canopy,7,1.55),geo(canopy,99,1.321,'y'),geo(canopy,8,1.259)];
  const beds=[geo(parkFlowerBed,0),geo(parkFlowerBed,2),geo(parkFlowerBed,1)];
  const pit=geo(treePit);
  function free(x,z,r){
    return land(x,z,1.61)&&!bounds.some(b=>abs(x-b.x)<b.w+r&&abs(z-b.z)<b.d+r)
      &&!props.some(b=>abs(x-b.x)<b.w+r&&abs(z-b.z)<b.d+r);
  }
  function streetTree(x,z){
    if(!free(x,z,1.227))return;
    stand(streetTrees[floor(pick()*4)],x,z,pick()*TAU,.14,5.2,182,.461,.461,7.6);
    if(ground(x,z)>.1)stand(pit,x,z,0,.157,1.74,74);
  }
  for(let x of [-336,-240,-144,-48,-624,-720]){
    for(let z=x<-500?-240:-336;z<=(x<-500?240:336);z+=96){
      for(let s of [-1,1]){
        if(pick()<.757)streetTree(x+10.76*s,z+37.118*s);
        if(x===-48&&s===1)continue;
        if(pick()<.847)streetTree(x+37.1*s,z-6.81*s);
      }
    }
  }
  for(let z of [-314,-228,-136,-74,42.18,141.3,225,328])streetTree(-10.991,z);
  for(let [x,z] of [[-144,144],[-240,-48],[-720,-48]]){
    for(let i=0;i<12;i++){
      const a=TAU*(i+.5)/12;
      let X=x+27.25*sin(a),Z=z+27.25*cos(a);
      if(free(X,Z,1.654))stand(trees[i%4],X,Z,1.76*i,.154,8,225,.697,.697,9);
      X=x+15.83*sin(a);Z=z+15.83*cos(a);
      if(free(X,Z,.973))stand(beds[i%3],X,Z,a,.153,2.6,74);
    }
  }
}

function parkFountain(g,color){
  const stone='&#dbc5a5',brass=',#b79456',teal='#177f86',spill='j#c6eceb';
  g.glow=[17,59,124,165];
  const p=(a,y,r)=>[sin(a)*r,y,cos(a)*r];
  for(const [r,t,y,Y,c] of [
    [2.75,2.591,.53,.772,stone],[2.41,1.964,.77,.918,teal],[2.09,2.023,.902,1.029,color],
    [1.793,.783,1.013,1.62,stone],[.846,.696,1.628,2.31,teal],
    [.79,2.113,2.226,2.535,brass],[2.113,2.222,2.534,2.638,color],
    [1.913,1.897,2.638,2.691,spill],[.675,.483,2.678,3.549,teal],
    [.48,1.131,3.429,3.776,brass],[1.121,1.196,3.777,3.862,color],
    [.386,.207,3.829,4.289,teal],[.205,.181,4.275,4.377,color]
  ])g.rod([0,y,0],[0,Y,0],r,t,c,32);
  // A parabolic stream widens and breaks up at the receiving pool.
  function stream(a,from,to,y,height,end,thick){
    const sample=t=>p(a,mix(y,end,t)+4*t*(1-t)*height,mix(from,to,t));
    g.animate(8,[a,from,to],()=>{
      for(let j=0;j<19;j++){
        const t=j/19,u=(j+1)/19;
        const A=sample(t),B=sample(u),w=thick*(1.-.39*sin(t*PI));
        const edge=(P,s)=>[P[0]+s*cos(a)*w,P[1],P[2]-s*sin(a)*w];
        const top=(P,s)=>[P[0],P[1]+s*w,P[2]];
        g.quad(edge(A,-1),edge(B,-1),edge(B,1),edge(A,1),spill);
        g.quad(top(A,-1),top(B,-1),top(B,1),top(A,1),spill);
      }
    });
    const [x,Y,z]=sample(1);
    g.ball(x,Y+.028,z,thick*2.672,thick*.83,thick*2.67,spill,8,4);
  }
  for(let i=0;i<20;i++){
    const a=i*TAU/20;
    g.rod(p(a,.46,8.613),p(a,.72,8.613),.193,.171,brass,8);
    g.rod(p(a,.709,8.613),p(a,.751,8.613),.141,.079,color,8);
    stream(a,8.613,i%2?5.419:3.467,.721,i%2?1.133:2.212,.543,.058);
    if(i%2===0){
      stream(a,2.153,2.891,2.641,.23,.541,.087);
      stream(a,.182,1.656,4.369,1.659,2.674,.068);
    }
  }
  for(let i=0;i<64;i++){
    const a=i*TAU/64,b=(i+1)*TAU/64;
    g.quad(p(a,.53,10.51),p(a,.63,10.81),p(b,.63,10.81),p(b,.53,10.51),stone);
    g.quad(p(a,.63,10.81),p(a,.63,11.09),p(b,.63,11.09),p(b,.63,10.81),i%4?stone:teal);
    g.quad(p(a,.623,11.09),p(a,.481,11.09),p(b,.481,11.09),p(b,.623,11.09),stone);
    g.quad(p(a,.479,11.05),p(a,.428,11.05),p(b,.428,11.05),p(b,.479,11.05),color);
  }
}
function parkDetails(stand,geo,props,bench,metal){
  let k=0;
  for(let [x,z] of [[-144,144],[-240,-48],[-720,-48]]){
    stand(geo(parkFountain,['*#88edff','*#ffc26a','*#96f2d7'][k++]),x,z,0,0,12,152);
    // Circumscribe the existing pool without blocking the park's paths.
    for(let i=-5;i<=5;i++){
      const radius=sqrt(11.09**2-max(0,abs(i*2)-.85)**2);
      props.push({x,z:z+i*2,w:radius,d:1.019,h:.68});
    }
    for(let s of [-1,1]){
      props.push({x:x+24*s,z:z+s*25,w:2.271,d:1.972,h:3.87});
      for(let t of [-1,1]){
        stand(bench,x+12.34*s,z+3.32*t,-s*PI/2,.152,2.06,104,2.103,.561,1.075);
        stand(bench,x+3.32*s,z+12.34*t,t>0?PI:0,.152,2.106,104,2.103,.561,1.075);
        stand(metal,x+9.5*s,z+9.5*t,0,.156,4.89,147,.32,.32,4.33);
      }
    }
  }
}
