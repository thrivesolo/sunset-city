'use strict';
// Upper stories and roof equipment are built in metres in the same frame
// as the lobby below them. A facade can be rectangular, bowed or stepped.
// Store whole window bays in UV space so interior floors line up with the
// physical slab edges, including around corners and on a sloping curtain.
const marinaSite={x:-4,z:-405,entrance:-393.45,mast:-9.977,roof:83.24,tip:112.021};
const towerProfiles=['reef','monolith','terrace','split','rib','setback','arc','bays','prism','lantern'];
function planSkyline(){
  // Reserve the views from Gannet Point and the ends of the long avenues.
  // Favour massing types which have not appeared in the surrounding block.
  const anchors=[[-31,-353,'reef'],[-31,-319,'terrace'],[-97,-405,'lantern'],
    [-190,-405,'prism'],[-35,-405,'split'],[marinaSite.x,marinaSite.z,'spinnaker']];
  const used=anchors.slice();
  return (x,z,seed)=>{
    const fixed=anchors.find(([X,Z])=>x===X&&z===Z);
    if(fixed)return fixed[2];
    const random=rng(Math.imul(seed,81311)^Math.imul(z*13+x,127383));
    let score=-1,form;
    for(const candidate of towerProfiles){
      let distance=246;
      for(const [X,Z,v] of used){
        if(v===candidate)distance=min(distance,hypot(X-x,Z-z));
      }
      const value=min(155,distance)+random()*24;
      if(value>score){score=value;form=candidate}
    }
    used.push([x,z,form]);
    return form;
  };
}
const skylineFinishes={
  // Plinth, concrete, spandrel panels, crown lighting, transmission, metal.
  reef:['#a5c9c1','#fff1d8','#246274','!#62f3d5','n#13708a',',#bdbabb'],
  arc:['#d5ae8d','#ffffed','#984d32','!#ff926d','n#467481',',#b47949'],
  monolith:['#9aacae','#f3e9ca','#1d344a','!#9efffd','n#174368',',#6c8397'],
  terrace:['#e4b680','#f4ebd2','#223948','!#ffb36c','n#205660',',#c89461'],
  split:['#775b59','#fff4db','#2c2335','!#ffc282','n#573d58',',#c78560'],
  rib:['#b7cbce','#ede0bb','#242e46','!#ff947e','n#21556f',',#777a7b'],
  setback:['#c3987e','#f8dbb6','#55424e','!#ffda85','n#42597a',',#967443'],
  bays:['#e8d4aa','#fcf5de','#204960','!#ff7b9a','n#246482',',#ab9d97'],
  prism:['#968ac9','#cdd8e3','#161e39','!#8cdcff','n#353d65',',#7798ae'],
  lantern:['#b6dac6','#fff2ca','#215859','!#ffdc82','n#1f6276',',#af804b'],
  spinnaker:['#46b4bf','#eff7ed','#0d5065','!#60ffe4','n#0c6083',',#b9904b']
};
function glassBays(g,a,b,c,d,tint='n#28556d',u=0,n=1,v=0,floors=1){
  g.quad(a,b,c,d,tint);
  for(let k=g.n-54;k<g.n;k+=9){
    g.raw[k+7]=32+u+g.raw[k+7]*n;
    g.raw[k+8]=v+g.raw[k+8]*floors;
  }
}
function balconyPlan(w,d,cut=0,x=0,z=0){
  const a=w*.5,b=d*.5,t=min(a,b,cut);
  if(t===0)return [[x-a,z+b],[x+a,z+b],[x+a,z-b],[x-a,z-b]];
  return [[x-a+t,z+b],[x+a-t,z+b],[x+a,z+b-t],[x+a,z-b+t],
    [x+a-t,z-b],[x-a+t,z-b],[x-a,z-b+t],[x-a,z+b-t]];
}
function lensPlan(w,d,bend=0,x=0,z=0,n=18){
  const ring=[];
  for(let i=0;i<n;i++){
    const a=PI-TAU*i/n,u=cos(a),v=sin(a);
    ring.push([x+w*.5*u*(1.25-.25*u*u),z+d*.5*v*(1.17-.17*v*v)+bend*(u*u-.5)]);
  }
  return ring;
}
// All floor plans supplied here are convex. Triangulate with an interior
// origin, so roof decks and the undersides of real balconies cast shadows.
function edgeStrip(g,ring,y1,top,y2,tint,bays=0,v=0){
  const glazed=tint.startsWith('n#');
  let u=0;
  for(let i=0;i<ring.length;i++){
    const j=(i+1)%ring.length;
    const [x,z]=ring[i],[x1,z1]=ring[j],[x2,z2]=top[j],[x3,z3]=top[i];
    const a=[x,y1,z],b=[x1,y1,z1],c=[x2,y2,z2],d=[x3,y2,z3];
    if(!glazed)g.quad(a,b,c,d,tint);
    else{
      const panes=max(1,round(hypot(x-x1,z-z1)/2.283));
      glassBays(g,a,b,c,d,tint,u,panes,v,max(1,bays));u+=panes;
    }
  }
}
function plate(g,ring,y,h,paint,base=paint,top=paint){
  edgeStrip(g,ring,y,ring,y+h,paint);
  const p=(i,Y)=>[ring[i][0],Y,ring[i][1]];
  for(let i=2;i<ring.length;i++){
    if(base)g.tri(p(0,y),p(i,y),p(i-1,y),base);
    if(top)g.tri(p(0,y+h),p(i-1,y+h),p(i,y+h),top);
  }
}
function highRise(g,{w,d,h,seed,form,base,faces,front,course}){
  const [baseWall,baseTrim,ink,neon,baseGlass,metal]=skylineFinishes[form];
  const variation=(seed*31+floor(h)*29)%8,feature=form==='spinnaker'||form==='prism';
  const trim=feature||variation<4?baseTrim:['#efc9a1','#ddeade','#f5dedd','#c1cfcd'][variation-4];
  const wall=feature||variation<5?baseWall:['#d5a075','#a59ca6','#6d9f9a'][variation-5];
  const glass=feature||variation<4?baseGlass:['n#1b5a71','n#2f6768','n#5e4958','n#204363'][variation-4];
  const black='#121f31';
  const ledge=base+min(5,h*.13);
  const box=(...a)=>g.box(...a);
  const record=(x,z,b,l,y,t)=>{(g.roofs??=[]).push({x,z,w:b,d:l,low:y,h:t})};
  const glow=(...a)=>(g.bulbs??=[]).push(a);
  g.front.form=form;
  const tint=colorInfo(neon);
  g.front.tint=tint.slice(0,3);
  // Create depth at the second storey. The darker soffit is visible around
  // the recessed glazing from a car and through the openings in the screen.
  course((base+ledge)/2,ledge-base,-.483,ink);
  const art=form==='lantern'||form==='setback',air=form==='terrace'||form==='spinnaker';
  const blackGlass=form==='split'||form==='monolith'||form==='prism';
  for(let i=0;i<4;i++){
    const {p,L,slab,panel}=faces[i],b=L/2-.533,mid=(base+ledge)*.5,H=ledge-base;
    glassBays(g,p(-b,base+.121,-.446),p(b,base+.121,-.446),
      p(b,ledge-.196,-.446),p(-b,ledge-.196,-.446),glass,15*i,round(2*b/2.457),-1);
    slab(0,base+.24,-.104,L-.056,.29,.699,ink);
    slab(0,ledge-.458,-.116,L-.164,.387,.69,art?trim:ink);
    const count=air?32:art?10:16;
    for(let j=0;j<=count;j++){
      const x=(j/count-.5)*(L-.57);
      if(!i&&abs(x)<5.526)continue;
      const panelWidth=art?.664:air?.131:.232,depth=art?.917:air?.818:.493;
      if(air)box(...p(x,mid,-.03),panelWidth,H-.39,depth,metal,i*PI/2+.39);
      else slab(x,mid,-.113,panelWidth,H-.39,depth,art?trim:metal);
      if(art||j%4===0)slab(x,mid,-.113+depth*.5,panelWidth*.35,H-.574,.083,art?metal:trim);
    }
    if(art)for(let j=-1;j<2;j++)slab(0,ledge-.681+j*.194,.31,L-.122,.088,.293,j?wall:metal);
    if(i!==2){
      const count=2*floor(L/11.6)+1;
      for(let k=1;k<count;k++){
        const u=(k/count-.5)*(L-.98);
        if(i===0&&abs(u)<4)continue;
        slab(u,base*.5,-.203,.497,base,.713,blackGlass?metal:trim);
        slab(u,.52,-.123,.574,1.017,.679,ink);
        slab(u,base-.5,-.133,.564,.991,.633,wall);
        slab(u,2.737,.161,.112,2.968,.049,'*#ffd493');
      }
    }
  }
  course(ledge,.425,.414,trim);
  course(ledge-.288,.142,.249,blackGlass?neon:ink);
  const width=min(w*.61,max(7.48,g.front.name.length*1.51));
  front.slab(0,(base+ledge)/2,-.121,width+.547,2.277,.712,metal);
  front.sign(0,(base+ledge)/2,.246,width,2.031,'#ffefce',ink);
  front.slab(0,.033,.785,4.214,.062,2.33,ink);
  for(const s of [-1,1]){
    front.slab(1.43*s,.064,1.076,.033,.018,1.762,metal);
    for(let j=0;j<3;j++)front.slab(s*(4.7+j*.403),base*.5,.38,.238,base,1.644,j===0?trim:metal);
    front.slab(s*4.702,base*.5,1.22,.114,base-.384,.053,'*#f8dfab');
    for(let j of [1.28,1.902,2.492,3.062]){
      front.slab(s*1.821,j,-.071,.332,.482,.134,j===1.902?'*#fff2c0':metal);
    }
  }
  front.slab(0,base-.27,1.031,12.114,.318,2.879,trim);
  front.slab(0,base-.464,1.047,11.53,.107,2.748,ink);
  front.panel(0,base-.284,2.478,11.854,.124,neon);
  for(let i=-4;i<5;i++)front.slab(i*1.247,base-.531,2.049,.241,.047,.251,'*#fff2bc');
  for(let j of [-1,1])glow(j*2.493,base-.57,d/2+2.322,2.211,1,.693,.337,.44);
  if(form==='spinnaker'){
    const start=g.n;
    sculpture(g,marinaMeshes.residences);
    // The sculpt has 28 glass facets per storey. Give each one a room
    // coordinate in the same order as the lofted perimeter in Blender.
    const a=g.raw;
    for(let i=start;i<g.n;i+=27){
      if(a[i+6]!==-2)continue;
      for(let j=i;j<i+27;j+=9){
        const level=round((a[j+1]-10.32)/3.646),t=level/20;
        const left=-9.1+1.799*t-.752*sin(PI*t),right=10.361-.633*t-6.268*t**3.5;
        const x=(2*a[j]-right-left)/(right-left),z=a[j+2]/(7.916-.913*t-.327*t*t);
        const angle=atan2(z/(1-.103*x),x);
        a[j+6]=-33;a[j+7]=32+round((PI-angle)*28/TAU);a[j+8]=level;
      }
      if(max(a[i+7],a[i+16],a[i+25])-min(a[i+7],a[i+16],a[i+25])>14){
        for(let j=i;j<i+27;j+=9)if(a[j+7]<46)a[j+7]+=28;
      }
    }
    sculpture(g,marinaMeshes.spar);
    record(-4.246,0,9.836,11.44,83,87.716);
    record(marinaSite.mast,0,1.636,6.134,83,102.24);
    record(marinaSite.mast,0,.74,1.878,102,marinaSite.tip);
    // Follow the two inclined arches rather than raising a wall of invisible
    // collision all the way to the top of the mast.
    for(let i=0;i<8;i++){
      const f=i/8,x=u=>mix(marinaSite.mast,4.161,u**1.531),z=u=>1.322+3.437*u;
      for(let s of [-1,1])record((x(f)+x(f+.125))*.5,s*z(f+.0625),
        x(f+.125)-x(f)+.72,1.392,83,mix(102.334,83.24,f));
    }
    glow(marinaSite.mast,111.747,0,9.3,1,.094,.032,1);
    glow(-.17,85.5,0,11.42,1,.695,.18,.89);
    return;
  }
  const W=w-3.64,D=d-3.68,total=h-ledge;
  const floors=max(4,round(total/(art?3.811:form==='monolith'?4.314:3.408))),pitch=total/floors;
  const rim=(ring,y,height,color,base,cap)=>plate(g,ring,y,height,color,base,cap);
  const rect=(x,z,u=0,v=0)=>balconyPlan(x,z,0,u,v);
  const beam=(a,b,width,col)=>g.rod(a,b,width,width,col,5);
  const pane=(ring,y,t,col=glass,v=0)=>edgeStrip(g,ring,y,ring,t,col,max(1,round((t-y)/pitch)),v);
  const slab=(rw,rd,y,t,paint,dx=0,dz=0)=>box(dx,y+t/2,dz,rw,t,rd,paint);
  let roofW=W,roofD=D,roofX=0,roofZ=0;
  if(form==='reef'||form==='arc'){
    // Soft white decks bow towards the water. Recessed glass is continuous,
    // but each balustrade and an occasional solid refuge floor casts a shadow.
    const reef=form==='reef',bias=reef?1.4:2.733;
    const plan=u=>lensPlan(W+2*u,D+2*u-.61,bias,0,0,reef?16:14);
    pane(plan(0),ledge,h);
    for(let f=0;f<floors;f++){
      const y=ledge+f*pitch,refuge=f%6===0;
      const over=.951+.38*sin(.72*f+seed);
      const shape=plan(over);
      rim(shape,y,.265,trim,wall,wall);
      edgeStrip(g,plan(over-.134),y+.268,plan(over-.134),y+(refuge?.918:.56),refuge?ink:trim);
      if(!refuge)edgeStrip(g,plan(over-.147),y+1.047,plan(over-.147),y+1.14,trim);
      if(refuge)edgeStrip(g,plan(over+.021),y+.117,plan(over+.021),y+.202,neon);
    }
    for(let side of [-1,1]){
      const c=side*(W*.467);
      box(c,ledge+total/2,.56,1.441,total,D*.586,reef?wall:ink);
      box(c+side*.695,ledge+total/2,.734,.223,total,D*.44,trim);
      box(c+side*.823,ledge+total/2,.731,.046,total-.49,.145,neon);
      for(let j of [-1,1]){
        const x=side*W*.152;
        const z=D*.462*j-bias*.447;
        box(x,ledge+total/2,z,.271,total,1.69,trim);
      }
    }
    rim(plan(1.174),h-.072,.467,trim);
    const penthouse=lensPlan(W*.748,D*.727,1.83,0,0,12);
    pane(penthouse,h+.289,h+3.04,glass,floors);
    rim(lensPlan(W*.82,D*.814,1.83,0,0,12),h+3.042,.289,trim);
    record(0,0,W*.81,D*.81,h,h+3.31);
    roofW*=.74;roofD*=.741;
    h+=3.334;
  }else if(form==='monolith'||form==='rib'){
    // Staggered paired cores and a recessed slot for the service lifts.
    const spine=form==='monolith',span=W*(spine?.411:.301);
    pane(rect(W,D*.799),ledge,h-.35);
    for(let j of [-1,1]){
      const x=j*(W-span)*.5;
      const extra=j<0?.121:spine?5.21:2.038;
      const length=D+(j<0?0:1.67),height=total+extra;
      const column=rect(span,length,x);
      pane(column,ledge,h+extra);
      for(let sign of [-1,1]){
        const z=sign*(length/2+.119);
        const n=spine?3:7;
        for(let i=0;i<=n;i++){
          let offset=x+(i/n-.5)*span;
          box(offset,ledge+height*.5,z,i===0||i===n?.25:.148,height,.621,
            spine?metal:trim);
          if(i===0||i===n)box(offset,ledge+height*.5,z+sign*.317,.079,height,.027,neon);
        }
        for(let f=3;f<floors;f+=spine?4:7){
          box(x,ledge+f*pitch,sign*(length*.5+.068),span-.123,.483,.163,ink);
        }
        box(x,h+extra-.919,sign*(length*.5+.01),span,1.876,.231,ink);
      }
      for(let i=0;i<(spine?2:7);i++){
        const z=spine?.42*D*(i?1:-1):.86*D*(i/6-.5);
        box(j*(W*.5+.167),ledge+.5*height,z,.512,height,.406,spine?ink:trim);
      }
      slab(span+.642,length+.624,h+extra-.08,.482,metal,x);
      slab(span+.691,length+.69,h+extra+.164,.067,neon,x);
      if(extra>.4)record(x,0,span+.66,length+.68,h,h+extra+.4);
      if(spine)for(let f=2;f<floors;f+=3){
        const y=ledge+f*pitch;
        box(j*(W/2+.075),y,0,.327,.921,D,ink);
        box(j*(W/2+.211),y+.499,0,.112,.087,D,trim);
      }
    }
    slab(W,D*.793,h-.354,.432,ink);
    roofD=D*.794;
  }else if(form==='terrace'||form==='setback'||form==='lantern'){
    const decks=form==='terrace',classic=form==='lantern';
    // Progressively withdraw the upper levels, leaving occupied terraces.
    const tiers=decks?max(2,min(5,floor(floors/3))):3;
    let first=0,below=W,depth=D;
    const direction=seed%2?1:-1;
    for(let i=0;i<tiers;i++){
      const f=round(floors*(decks?(i+1)/tiers:i===0?.544:i===1?.832:1));
      const y=ledge+first*pitch,top=ledge+f*pitch;
      const x=decks?i*1.297*direction:0,z=decks?-i*.741:0;
      const w=W+1.154-i*(decks?2.738:classic?4.71:3.281);
      const d=D+1.326-i*(decks?1.547:4.491);
      const cut=decks?.133:classic?1.72:1.061;
      const shape=balconyPlan(w,d,cut,x,z);
      pane(shape,y,top,glass,first);
      rim(balconyPlan(w+.761,d+.761,cut,x,z),top-.287,.471,trim);
      for(let sign of [-1,1]){
        for(let j=0;j<(decks?4:6);j++){
          const count=decks?3:5;
          const u=(j/count-.5)*(w-2*cut-.3),v=(j/count-.5)*(d-2*cut-.3);
          const a=(top+y)/2,L=top-y;
          const cw=classic?.661:decks?.221:.495;
          box(x+u,a,z+sign*(d/2+.173),cw,L,.674,decks?metal:trim);
          box(x+sign*(w/2+.156),a,z+v,.588,L,cw,decks?metal:trim);
          if(j%2===1&&!decks&&i!==1){
            box(x+u,a,z+sign*(d*.5+.521),.122,L-.465,.051,neon);
            box(x+sign*(w*.5+.475),a,z+v,.054,L-.465,.129,neon);
          }
        }
        for(let l=first+1;l<f;l++){
          const height=ledge+l*pitch;
          box(x,height,z+sign*(d*.5+.041),w-2*cut,decks?.348:.611,.113,decks?trim:wall);
          box(x+sign*(w*.5+.04),height,z,.163,decks?.348:.611,d-2*cut,decks?trim:wall);
        }
      }
      if(i>0){
        const left=x-(w/2+1.216)*direction;
        const z0=z+d*.5+(decks?1.233:1.201);
        slab(w*.812,.878,y+.146,.492,metal,x,z0);
        slab(w*.789,.818,y+.601,.437,';#426b43',x,z0);
        if(decks){
          slab(1.11,d-.367,y+.122,.498,trim,left,z);
          for(let j=-3;j<=3;j++){
            g.ball(left,y+.992,z+j*d/8,.744,.846+.277*cos(seed+j),d*.086,
              j%3===0?';#4f7c45':';#266248',6,4);
          }
          for(let j=-2;j<=2;j++)g.ball(x+w*j*.153,y+1.237+.43*sin(j*3.617),z0,1.222,.656,1.016,';#528348',6,4);
        }
      }
      if(classic||!decks){
        const strength=classic?.281:.183;
        for(let sign of [-1,1]){
          box(x,top-.154,z+sign*(d/2+.553),w-2*cut,strength,.185,neon);
          box(x+sign*(w/2+.498),top-.154,z,.188,strength,d-2*cut,neon);
        }
        if(classic)for(let j=0;j<3;j++)rim(balconyPlan(w+.952-j*.241,d+.952-j*.241,cut,x,z),
          top-.993+j*.221,.146,j%2?metal:trim,null,null);
      }
      first=f;below=w;depth=d;
      roofX=x;roofZ=z;
    }
    roofW=below;roofD=depth;
    if(classic){
      const w=roofW*.691,d=roofD*.703;
      slab(w,d,h,.861,ink);
      rim(balconyPlan(w,d,1.211),h+.833,4.887,'*#ffc36a');
      for(let i of [-1,1])for(let j of [-1,1]){
        box(i*(w/2-.342),h+3.087,j*(d/2-.355),1.127,5.862,1.11,metal);
        box(i*(w/2-.186),h+3.054,j*(d/2-.189),.737,6.094,.736,trim);
      }
      for(let t=0;t<4;t++)rim(balconyPlan(w+1.179-t*1.356,d+1.301-t*1.424,.99),
        h+5.658+t*.633,.676,t%2?trim:metal);
      g.rod([0,h+8,0],[0,h+15.98,0],.431,.127,metal,8);
      g.ball(0,h+16.056,0,.258,.435,.258,'!#ff651c',6,4);
      glow(0,h+16.036,0,8.11,1,.152,.061,.72);
      record(0,0,w+1.253,d+1.436,h,h+8.311);
      record(0,0,.691,.691,h+8,h+16.468);
      return;
    }
  }else if(form==='prism'){
    // The long diagonal diamonds carry over the chamfered winter gardens.
    const cut=min(W,D)*.187;
    const plan=u=>balconyPlan(W+2*u,D+2*u,cut);
    const shape=plan(0);
    pane(shape,ledge,h);
    rim(plan(.428),h-.223,.548,ink);
    for(let s of [-1,1])for(let t of [-1,1])
      beam([s*(W/2-cut*.5+.163),ledge,t*(D/2-cut*.5+.163)],
        [s*(W/2-cut*.5+.163),h+.319,t*(D/2-cut*.5+.163)],.424,metal);
    const n=max(2,round(total/17.835));
    for(let i=0;i<n;i++){
      const y=ledge+i*total/n,mid=y+total/(2*n),top=y+total/n;
      rim(plan(.219),y,.238,ink,null,null);
      rim(plan(.267),y+.234,.093,i%2===0?neon:trim,null,null);
      for(let sign of [-1,1])for(let j of [-1,1]){
        const a=W*.5-cut,b=D*.5-cut;
        const z=(D*.5+.159)*sign,x=(W*.5+.159)*sign;
        const col=i%2===0?metal:trim;
        beam([0,y,z],[a*j,mid,z],.193,col);beam([a*j,mid,z],[0,top,z],.193,col);
        beam([x,y,0],[x,mid,b*j],.193,col);beam([x,mid,b*j],[x,top,0],.193,col);
      }
    }
    // Sloping crown. One corner rises above the rest.
    const cap=plan(-.186),end=cap.map(([x,z])=>[x,h+6.477+.467*x,z]);
    for(let j=0;j<8;j++){
      const i=(j+1)%8,pt=k=>[cap[k][0],h,cap[k][1]];
      g.quad(pt(j),pt(i),end[i],end[j],j%2?metal:ink);
      beam(end[i],end[j],.172,neon);
      if(j>0&&j<7)g.tri(end[0],end[j],end[i],metal);
    }
    for(let i=-1;i<=1;i++)record(i*W/3,0,W/3,D,h,h+6.477+.467*(i+.5)*W/3);
    return;
  }else if(form==='split'){
    const gap=3.079,b=(W-gap)*.5;
    for(let s of [-1,1]){
      const x=(W-b)*.5*s,z=s*1.256,height=h-(s<0?pitch:0);
      const outline=balconyPlan(b,D,1.342,x,z);
      pane(outline,ledge,height);
      for(let j of [-1,1]){
        box(x,ledge+(height-ledge)/2,z+j*(D/2+.153),1.217,height-ledge,.587,ink);
        box(x,ledge+(height-ledge)/2,z+j*(D/2+.456),.135,height-ledge,.061,neon);
        box(x+j*b/2,ledge+(height-ledge)/2,z,.573,height-ledge,D*.172,metal);
      }
      for(let i=1;i<floors-(s<0?1:0);i++){
        const y=ledge+i*pitch;
        if(i%4===0)rim(balconyPlan(b+.951,D+.657,1.34,x,z),y,.402,metal);
        else rim(balconyPlan(b+.141,D+.144,1.34,x,z),y,.301,ink,null,null);
      }
      rim(balconyPlan(b+.671,D+.61,1.34,x,z),height-.52,.53,metal);
      slab(b*.67,D*.49,height,2.68,ink,x,z);
      slab(b*.68,D*.51,height+2.629,.281,neon,x,z);
      record(x,z,b*.67,D*.51,height,height+2.909);
    }
    for(let f of new Set([1,round(floors*.48),floors-2])){
      const y=ledge+f*pitch;
      slab(gap+.671,D*.465,y,.337,trim);
      slab(gap+.671,D*.397,y+.326,pitch,glass.replace('n','$'));
      slab(gap+.671,D*.456,y+pitch,.185,metal);
    }
    return;
  }else{
    pane(rect(W,D),ledge,h);
    // Alternating corner stacks of projecting balconies, paired apartments
    // and sculpted concrete piers. Keep the centre window bays clear.
    for(let i of [-1,1])for(let j of [-1,1]){
      box(i*W*.42,(ledge+h)*.5,j*D*.272,W*.18,total,.626,trim);
      box(i*W*.295,(ledge+h)*.5,j*(D*.5+.121),1.551,total,.662,trim);
      box(i*W*.295,(ledge+h)*.5,j*(D*.5+.458),.142,total-.123,.039,neon);
    }
    for(let f=0;f<floors;f++){
      const y=ledge+pitch*f;
      for(let sign of [-1,1]){
        const span=W*(f%2?.509:.342),x=(f%2?1:-1)*W*.186*sign;
        const a=sign*(D*.5+.564),b=sign*(D*.5+1.249);
        box(x,y,a,span,.241,1.606,trim);
        box(x,y+.51,b,span,.649,.148,wall);
        box(x,y+1.073,b,span,.106,.132,metal);
        for(let j of [-1,1])box(x+j*span*.491,y+.627,a,.178,.987,1.342,trim);
        box(sign*(W*.5+.187),y,0,.516,.313,D-.11,trim);
      }
    }
    slab(W+1.517,D+2.531,h-.474,.546,trim);
    slab(W+.831,D+1.845,h,.421,ink);
  }
  // Lift penthouse, return ductwork, parapets and a maintenance landing.
  const rw=roofW*.366,rd=roofD*.317,off=roofX-rw*.262,z=roofZ-rd*.256;
  slab(rw,rd,h+.071,2.144,ink,off,z);
  slab(rw+.52,rd+.463,h+2.217,.257,trim,off,z);
  record(off,z,rw+.537,rd+.499,h-.041,h+2.49);
  for(let i=0;i<4;i++)box(off,h+.492+i*.309,z+rd*.5,rw-.363,.133,.316,metal);
  for(let j of [-1,1]){
    const a=roofX+roofW*.31,b=roofZ+roofD*j*.182;
    box(a,h+.763,b,2.17,1.34,2.63,metal);
    g.rod([a,h+1.418,b],[a,h+1.529,b],.78,.813,black,10);
    box(a,h+1.526,b,.167,.059,1.63,trim,seed+j*.42);
    box(a,h+1.525,b,.139,.062,1.647,trim,seed+j*.42+PI/2);
    box(a-1.43,h+.483,b,1.353,.568,.744,metal);
  }
  if(seed%3===0){
    const peak=h+6.451+seed%5;
    g.rod([off,h+2.368,z],[off,peak,z],.131,.067,metal,6);
    box(off,peak,z,.157,.37,.144,'!#fa4421');
    glow(off,peak,z,6.7,1,.23,.023,.636);
    record(off,z,.316,.316,h+2.365,peak+.219);
  }
}

function accountForRoofs(objects,props){
  for(const o of objects){
    if(!o.g.roofs)continue;
    const c=cos(o.a),s=sin(o.a);
    for(const r of o.g.roofs){
      const x=o.x+r.x*c+r.z*s,z=o.z+r.z*c-r.x*s;
      props.push(orientBounds({x,z,h:r.h+o.y,low:r.low+o.y},o.a,r.w,r.d));
    }
  }
}
