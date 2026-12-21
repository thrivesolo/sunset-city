/* Facades are in metres, in a building-local frame. The entrance faces +Z. */
function building(g, style, w, d, h, seed = 0, name = 'BAY') {
  if(style==='hangar'||style==='depot')return depot(g,style,w,d,h,seed,name);
  let state = Math.imul(Math.trunc(seed * 1009) ^ 0x685c335d, 0x4b33d3d);
  const random = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
  const pick = values => values[Math.floor(random() * values.length)];
  const hotel = style === 'hotel', shop = style === 'shop';
  const variant = Math.floor(random() * 4);
  // Stucco, trim, dark enamel, neon, curtain glass, sunlit reflections.
  const [wall,trim,ink,neon,glassTint,sky] = pick(hotel || shop ? [
    ['#ffab90','#fff2d9','#833c4e','!#ffec97','+#167d91','#71d3d7'],
    ['#91e4d0','#fff5dd','#106875','!#ff6b86','+#2a6682','#77c9d3'],
    ['#fbe7bb','#fff9ec','#bc4568','!#ff649d','+#19758b','#73c6cf'],
    ['#f9b7cd','#fff5dc','#88335d','!#83fff8','+#305e81','#81bbd2'],
    ['#c6b9ee','#fff2e0','#594979','!#ffe680','+#3c6194','#a2c5dc'],
    ['#f7f3dc','#80ddd4','#1e6071','!#ff6d82','+#264d74','#5faebd'],
    ['#ffd684','#fff4db','#b04a42','!#86fff7','+#176e82','#76c1c1'],
    ['#8dd4ee','#fff3dd','#365886','!#ffa890','+#195776','#67b0bc']
  ] : [
    ['#81bcca','#e4f6f4','#20415c','!#85fdff','+#246787','#508da6'],
    ['#a6cad4','#fff2e6','#2a475c','!#ffa892','+#325d80','#547a98'],
    ['#7ac4c0','#d8f7e9','#124358','!#8cfdf9','+#15758a','#46a1a8'],
    ['#dbb4ad','#fff2dc','#504069','!#ffc092','+#575579','#987a94'],
    ['#9cbbdf','#eff4ff','#344674','!#ffc8fa','+#3f678e','#6f91bf']
  ]);
  const glass = '$'+glassTint.slice(1);
  g.front={w,d,h,name,style,tint:colorInfo(neon).slice(0,3)};
  const box = (...a) => g.box(...a);
  const course = (y,t,over,color) => box(0,y,0,w+2*over,t,d+2*over,color);
  function face(i) {
    const c = [1,0,-1,0][i], s = [0,1,0,-1][i], yaw = i*Math.PI/2;
    const L = i%2 ? d : w, depth = (i%2 ? w : d)/2;
    function p(x,y,z) { return [c*x+s*(depth+z), y,c*(depth+z)-s*x]; }
    function slab(x,y,z,b,t,r,color) {
      const [X,Y,Z] = p(x,y,z);
      box(X,Y,Z,i%2?r:b,t,i%2?b:r,color);
    }
    function panel(x,y,z,b,t,color) {
      const l=x-b/2, r=x+b/2, u=y+t/2, v=y-t/2;
      g.quad(p(l,v,z),p(r,v,z),p(r,u,z),p(l,u,z),color);
    }
    function sign(x,y,z,b,t,fg,bg) {
      g.label(name,...p(x,y,z),b,t,yaw,fg,bg);
    }
    return {p,L,slab,panel,sign};
  }
  const faces = [0,1,2,3].map(face);
  const front = faces[0], base = shop?Math.min(3.72,h*.674):hotel?4.26:5.15;
  const inset = .49;
  // Keep the central windows consistent with the entrance. Side windows
  // may include a second store, a bar or an office next to the lobby.
  function roomFor(side,index,count){
    const key=Math.abs(seed+side*13+index*7);
    const shopRooms={
      'SURF CO':[2,6,3,6],SCUBA:[6,2,7,2],RECORDS:[8,8,15,3],
      FLAMINGO:[9,3,9,15],CAFE:[0,4,1,4],COFFEE:[4,1,0,4],BAKERY:[4,0,4,7],
      CITRUS:[9,0,4,9],JUICE:[0,9,5,4],TACOS:[5,0,1,4],PIZZA:[4,1,5,0],
      DELI:[1,0,5,4],GELATO:[4,9,0,1],DINER:[1,4,0,5]
    };
    if(shop)return (shopRooms[name]||[8,15,9,3])[key%4];
    const proximity=Math.abs(index-(count-1)*.5);
    if(!side&&proximity<=1)return proximity===0?10+seed%2:12+key%3;
    if(side===2)return [3,12,13,7,15,14][key%6];
    const displays=hotel?[0,8,9,13,3,14,1,12,2,7,10,5]:[12,15,8,12,9,4,13,15,3];
    return displays[key%displays.length];
  }
  // Recessed storefronts and shadowed foundation.
  course(base/2,base,-inset,'#1d394b');
  course(.19,.38,-.39,ink);
  course(base-.20,.40,-.25,ink);
  faces.forEach(({L,slab,panel},i) => {
    const n = 2*Math.floor(L/(shop?9.8:11.6))+1;
    const pitch = (L-2*inset)/n, H = base-.87;
    for (let j=0;j<n;j++) {
      const x = (j-(n-1)*.5)*pitch, y=.38+H/2, b=pitch-.20;
      const door = i===0 && j===Math.floor(n/2);
      panel(x,y,-.475,b,H,door?'#10304a':random()<.35?'}#344c55':'}'+glassTint.slice(1));
      // Store an integer room key in the unused margin between texture
      // coordinates. All six vertices of a pane agree, including the edges.
      if(!door){
        const room=2*(64+roomFor(i,j,n)+(j%2)*16+(i%2)*32);
        for(let k=g.n-54;k<g.n;k+=9)g.raw[k+7]+=room;
      }
      panel(x,base-.84,-.456,b,.18,random()<.2?'*#ffe7b9':ink);
      if (!door) {
        // Recessed jambs, kick plate and a full-height display mullion.
        slab(x-b*.5,y,-.409,.09,H,.135,',#41474b');
        slab(x,y,-.412,.041,H,.062,',#5e6064');
        slab(x,.272,-.396,b,.175,.154,ink);
        if(i===0)slab(x,base-.553,-.27,b-.173,.029,.086,'*#ffdf9b');
        panel(x,.506,-.45,b,.257,'#20404c');
        if (i!==2) panel(x,y,-.44,.07,H,'#dbebe7');
      } else {
        for (const side of [-1,1]) {
          panel(side*.58,1.26,-.425,1.11,2.49,'#bfd9d8');
          panel(side*.58,1.26,-.407,1.0,2.37,'}#14344b');
          const group=2*(64+roomFor(i,j,n));
          // Both sides of the door look into the same interior.
          for(let k=g.n-54;k<g.n;k+=9)
            g.raw[k+7]=group+.5+(side<0?-.246:.004)+g.raw[k+7]*.242;
          slab(side*.15,1.17,-.308,.036,.59,.037,',#ffd495');
          for(let h of [.921,1.415])slab(side*.15,h,-.35,.039,.039,.116,',#d39d52');
          panel(side*.58,1.48,-.391,.998,.029,'#f8e8c3');
        }
        slab(0,.074,-.12,2.78,.145,.84,trim);
        slab(0,2.548,-.317,2.562,.105,.297,',#bba171');
        for(let s of [-1,1])slab(s*1.185,1.29,-.358,.098,2.481,.246,',#94785b');
      }
    }
    for (let j=1;j<n;j++) {
      if(i===0 && (shop || hotel)) slab((j-n/2)*pitch,base*.5,-.27,.24,base,.54,trim);
      else if (shop) panel((j-n/2)*pitch,base*.5,-.385,.22,base,trim);
    }
  });
  for (const x of [-1,1]) for (const z of [-1,1]) {
    box(x*(w/2-.38),base/2,z*(d/2-.38),.77,base,.77,wall);
  }
  course(base-.075,.22,.23,trim);

  function rooftop(y) {
    // Set-back lift room and louvred condenser on the roof.
    box(-w*.14,y+.73,-d*.19,w*.29,1.45,d*.22,wall);
    box(-w*.14,y+1.5,-d*.19,w*.31,.16,d*.24,trim);
    box(w*.19,y+.43,-d*.14,2.5,.85,2.05,'#6b8994');
    box(w*.19,y+.86,-d*.14,2.67,.12,2.2,'#a1b8be');
  }

  if (shop) {
    const fascia = Math.min(1.55,h-base-.16);
    course((h+base)/2,h-base,0,wall);
    course(h,.20,.22,trim);
    course(h-.21,.11,.12,ink);
    const accent = pick(['#e55351','#ed7a42','#038580','#e24d7a','#356c9c']);
    // Alternating fabric panels, with a vertical valance and end caps.
    function shade(face, n) {
      const {L,p,panel}=face;
      const pitch = (L-1.08)/n;
      for(let j=0;j<n;j++){
        const a=-L/2+.54+j*pitch,b=a+pitch,c=j%2?trim:accent;
        g.quad(p(a,base-.02,.05),p(a,base-.55,1.15),p(b,base-.55,1.15),p(b,base-.02,.05),c);
        panel((a+b)/2,base-.648,1.15,pitch,.21,c);
      }
      for (const x of [-L/2+.54,L/2-.54]) g.tri(p(x,base-.02,.05),p(x,base-.55,1.15),p(x,base-.55,.05),accent);
    }
    if (variant===0 || variant===2) {
      shade(front,2*Math.round(w/2.1)+1);
      if (variant===2) shade(faces[1],2*Math.round(d/2.35)+1);
    } else {
      front.slab(0,base-.04,.52,w-.65,.19,1.15,ink);
      front.panel(0,base-.04,1.103,w-.75,.07,neon);
    }
    const signW = Math.min(w*.79,Math.max(5.1,name.length*1.22));
    const signY = base+fascia*.56;
    const fg = variant%2?'#fff7d6':ink, bg = variant%2?ink:'#fff7e5';
    front.slab(0,signY,.14,signW+.42,fascia+.12,.35,accent);
    front.sign(0,signY,.327,signW,fascia,fg,bg);
    if(h>base+2.7) {
      // Clerestory under the trim.
      const high = h-base-fascia-.74;
      for(const {L,panel} of faces){
        panel(0,h-.45-high*.5,.03,L-1.8,high,glass);
        for(let j=1;j<5;j++) panel((L-1.8)*(j/5-.5),h-.45-high*.5,.05,.18,high,trim);
      }
    }
    const side = faces[variant%2?3:1];
    side.sign(-side.L*.11,signY,.028,Math.min(signW,side.L*.68),fascia,fg,bg);
    for(let i of [1,3])for(let j of [-1,1]){
      const x=(faces[i].L*.5-2.308)*j;
      faces[i].slab(x,2.723,.042,.976,1.194,.343,',#737877');
      for(let k=0;k<7;k++)faces[i].panel(x,2.24+k*.142,.22,.862,.042,'#25323c');
    }
    front.slab(0,h-.118,.237,w-.127,.121,.214,neon);
    front.slab(0,.026,.617,2.916,.047,2.038,ink);
    if(variant===0) rooftop(h+.1);
    return;
  }
  if(hotel) {
    const floors = Math.max(2,Math.round((h-base)/3.28));
    const rise = (h-base)/floors;
    const cut = variant===0 ? 1.8 : variant===2 ? 2.45 : 0;
    // Chamfered corners for streamline moderne facades.
    function deck(y,t,e,color) {
      if (!cut) return course(y,t,e,color);
      const X=w/2+e,Z=d/2+e,k=cut;
      const ring=[[X-k,Z],[-X+k,Z],[-X,Z-k],[-X,-Z+k],[-X+k,-Z],[X-k,-Z],[X,-Z+k],[X,Z-k]];
      const vertex=(i,s)=>[ring[i][0],y+s*t/2,ring[i][1]];
      for(let i=0;i<8;i++){
        const j=(i+1)%8;
        g.quad(vertex(i,1),vertex(j,1),vertex(j,-1),vertex(i,-1),color);
        g.tri([0,y+t/2,0],vertex(j,1),vertex(i,1),color);
        g.tri([0,y-t/2,0],vertex(i,-1),vertex(j,-1),color);
      }
    }
    deck((base+h)/2,h-base,0,wall);
    deck(h,.36,.37,trim);
    deck(h-.42,.13,.13,ink);
    deck(base+.16,.25,.25,trim);
    const ribbon = variant===0 || variant===1;
    for (let f=0;f<floors;f++) {
      const y = base+(f+.51)*rise;
      if (f>0 && (variant===0 || variant===3 || f%2===0))
        deck(base+f*rise,.15,.31,trim);
      faces.forEach(({L,panel},i) => {
        const len = L-2*cut-1.30;
        const n = Math.max(3,Math.floor(len/(ribbon?4.3:4.7)));
        const a = len/n;
        const H = rise*(ribbon ? .54 : .61);
        if(ribbon) {
          panel(0,y,.019,len,H,glass);
          panel(0,y+.27*H,.034,len,.35*H,sky);
          for(let j=1;j<n;j++) panel(len*(j/n-.5),y,.047,.24,H+.06,trim);
        } else {
          for(let j=0;j<n;j++) {
            const x=(j-(n-1)/2)*a;
            panel(x,y,.021,a-.75,H,random()<.13?'#fce0af':glass);
            if(i===0 || f%2===0) panel(x,y+.26*H,.042,a-.75,.25*H,sky);
          }
        }
      });
      if(cut && ribbon) {
        for(const side of [-1,1]) for(const end of [-1,1]) {
          const x=side*(w/2+.024),z=end*(d/2+.024),b=y-rise*.27,t=y+rise*.27;
          g.quad([x,b,z-end*cut],[x,t,z-end*cut],[x-side*cut,t,z],[x-side*cut,b,z],glass);
        }
      }
    }
    const shift = variant===1?-.23*w : variant===2 ? .18*w : 0;
    const blade = variant===3 ? 2 : Math.min(4,w*.16);
    const crown = variant===0 ? 3.7 : variant===1 ? 2.9 : 2.3;
    // Stepped vertical tower with inset luminous fluting.
    front.slab(shift,(h+base+crown*.34)/2,-.44,blade+1.33,h-base+crown*.34,1.56,trim);
    front.slab(shift,(h+base+crown*.67)/2,-.38,blade,h-base+crown*.67,1.73,wall);
    const top = h+crown;
    front.slab(shift,(top+base)/2,-.12,blade*.50,top-base,1.51,ink);
    for(const r of [-1,0,1]){
      const height = top-base-Math.abs(r)*.48-.31;
      front.panel(shift+r*blade*.14,base+height/2,.647,.091,height,neon);
    }
    const tw = Math.min(w*.56,w-2*Math.abs(shift)-.56,Math.max(6,name.length*1.38));
    const sy=h-rise*.5;
    front.slab(shift,sy,.69,tw+.37,2.12,.35,trim);
    front.sign(shift,sy,.88,tw,1.84,'#fff6cf',ink);
    // Side marquees stay visible when travelling along the street.
    for(const i of [1,3]){
      const side=faces[i], span=Math.min(d*.62,tw);
      const x = (i===1?-1:1)*(side.L/2-span/2-cut-.54);
      side.slab(x,sy,.13,span+.29,2.14,.37,trim);
      side.sign(x,sy,.33,span,1.84,'#fff6cf',ink);
    }
    const aw=Math.min(w*.68,11);
    front.slab(0,base-.53,.23,aw,.39,1.83,ink);
    front.slab(0,base-.30,.27,aw+.35,.16,1.8,trim);
    front.panel(0,base-.53,1.16,aw-.1,.088,neon);
    for (const r of [-1,1]) front.slab(r*(aw/2-.3),(base-.65)/2,.85,.19,base-.65,.19,ink);
    // A cantilevered blade can be read along the street. Use a separate
    // lettering layout from the horizontal parapet signs.
    const coral=['#ff8461','#57ebe2','#ff79a1','#ffd370'][seed%4];
    const glow='*'+coral;
    const bladeX=(w*.366-cut)*(seed%2?1:-1);
    const bladeH=Math.min(8.19,h-base-.36);
    const bladeY=base+.61+bladeH/2;
    if(variant!==2||name==='OCEANA'||name==='MIRAGE'){
      for(let y of [bladeY-bladeH*.404,bladeY+bladeH*.404])
        front.slab(bladeX,y,.73,.158,.13,1.35,',#445359');
      front.slab(bladeX,bladeY,1.622,.47,bladeH+.127,1.678,'#252e39');
      for(let side of [-1,1]){
        g.label(name,bladeX+side*.239,bladeY,d/2+1.62,1.56,bladeH,side*PI/2,coral,'#1b2533','blade');
        front.slab(bladeX+side*.164,bladeY,2.487,.064,bladeH,.059,glow);
      }
      front.slab(bladeX,bladeY+bladeH/2+.115,1.625,.503,.081,1.711,glow);
    }
    // Balconies, railings and sunshades occupy different depths to break up
    // reflections and cast narrow bands of shade on the floors below.
    const bevel=w/2-cut;
    for(let f=0;f<floors;f++){
      const z=d/2,y=base+f*rise+.157;
      if(variant!==3){
        for(let s of [-1,1]){
          const x=s*(bevel*.645),span=bevel*.544;
          const protrude=variant===0?1.426:1.067;
          front.slab(x,y,protrude*.46,span+.21,.183,protrude+.23,trim);
          front.slab(x,y+.927,protrude,span+.123,.063,.067,',#778d90');
          front.slab(x,y+.233,protrude,span+.123,.054,.059,ink);
          for(let j=0;j<7;j++)front.slab(x+span*(j/6-.5),y+.512,protrude,.049,.809,.047,ink);
          for(let k of [-1,1])front.slab(x+k*span/2,y+.917,protrude/2,.051,.079,protrude,',#657e82');
          if((seed+f+2*s)%3===1){
            front.slab(x+span*.32,y+.279,.46,.47,.376,.47,'#a96143');
            g.ball(x+span*.32,y+.747,z+.46,.484,.467,.456,';#3c7142',7,4);
          }
          if(f%3===0)front.slab(x,y-.082,protrude+.123,span,.041,.028,glow);
        }
      }else{
        front.slab(0,y+.16,.387,w-.08,.227,.854,trim);
        front.panel(0,y+.116,.828,w-.18,.067,glow);
      }
      for(let s of [1,3]){
        const wing=faces[s];
        if(f%2===0)wing.slab(0,y+.092,.236,wing.L-2*cut,.176,.499,trim);
        if(f%2===0&&variant!==1)wing.panel(0,y+.085,.494,wing.L-2*cut,.058,glow);
      }
    }
    for(let j=0;j<3;j++){
      const y=h+.21+j*.169,span=w-2*cut;
      front.slab(0,y,.045,span+.57-j*.171,.079,.66, j===1?ink:glow);
      if(j===0)for(let i of [1,3])faces[i].slab(0,y,.164,d-2*cut,.078,.551,glow);
    }
    // A deep porte-cochère with downlights, a nameplate, and double brass rails.
    const entrance=Math.min(9.6,aw-.517);
    front.slab(0,base-.663,1.331,entrance,.27,2.917,ink);
    front.slab(0,base-.778,1.334,entrance+.066,.084,2.997,glow);
    front.slab(0,base-.428,1.302,entrance+.162,.238,3.128,trim);
    front.panel(0,base-.458,2.883,entrance+.017,.056,glow);
    front.slab(0,base-.477,2.894,4.91,.851,.085,'#172333');
    front.sign(0,base-.478,2.941,4.782,.778,'#fff4d8','#172333');
    for(let j=-4;j<=4;j++)front.slab(j*1.079,base-.845,2.472,.107,.051,.129,'*#ffdda4');
    for(let s of [-1,1]){
      const x=s*(entrance*.5-.331);
      g.rod([x,.12,d/2+2.167],[x,base-.72,d/2+2.167],.113,.09,',#998459',8);
      g.rod([x,.02,d/2+2.167],[x,.413,d/2+2.167],.185,.17,',#7b664b',8);
      front.slab(s*1.562,1.91,-.161,.133,1.42,.25,'*#ffdaa6');
      front.slab(s*1.562,1.91,-.204,.263,1.64,.14,ink);
    }
    front.slab(0,.029,.817,2.871,.051,2.288,ink);
    if(variant===2||variant===1)for(let j=-4;j<=4;j++){
      const v=j*1.295;
      front.slab(v,h+1.039,-4.73,.283,2.245,.265,trim);
      front.slab(v,h+2.236,-3.48,.281,.184,4.39,trim);
    }

    rooftop(h+.19);
    return;
  }

  // Glass towers use continuous spandrels to remain legible at skyline scale.
  const ledge = base+Math.min(5,h*.13);
  course((base+ledge)/2,ledge-base,0,wall);
  course(ledge,.42,.42,trim);
  course(ledge-.48,.20,.1,ink);
  front.slab(0,base-.12,.35,10,.27,1.59,ink);
  front.panel(0,base-.12,1.158,9.9,.10,neon);
  front.sign(0,(base+ledge)/2,.045,Math.min(w*.7,Math.max(7,name.length*1.45)),1.94,'#fff3de',ink);
  // Canopy, pilasters and illuminated reveal on the office podiums.
  for(let s of [-1,1]){
    for(let j=0;j<4;j++)front.slab(s*(w*.294+j*.83),ledge*.5,.136,.212,ledge,.423,',#526373');
    front.slab(s*5.62,base*.5,.883,.19,base,1.921,trim);
    front.slab(s*5.62,base*.5,1.864,.054,base-.294,.035,'*#f9d687');
  }
  front.slab(0,base-.218,.931,11.68,.281,2.282,trim);
  front.slab(0,base-.226,2.088,11.576,.083,.058,neon);
  let lower=ledge;
  const tiers=variant===0?3:variant===3?2:1;
  for(let t=0;t<tiers;t++){
    const upper = t===tiers-1 ? h : ledge+(h-ledge)*(t===0 ? .58 : .84);
    const set= .7 + t*1.67;
    const W=w-2*set,D=d-2*set;
    const floors = Math.max(1,Math.round((upper-lower)/4.05));
    const pitch=(upper-lower)/floors;
    const mid=(upper+lower)/2;
    box(0,mid,0,W,upper-lower,D,glass);
    for (let f=0;f<floors;f++){
      let y=lower+(f+.52)*pitch;
      const cantilever = variant===2 || (variant===0 && f%3===0);
      if(cantilever) box(0,y-pitch*.4,0,W+.70,.39,D+.70,trim);
      for(const {L,panel} of faces) {
        const len=L-2*set-.45;
        if(!cantilever) panel(0,y-pitch*.4,-set+.04,len,.24,ink);
        panel(0,y+pitch*.234,-set+.015,len,pitch*.275,sky);
        if (random()<(tiers===1 ? .33 : .19)) panel(pick([-.32,-.16,0,.16,.32])*len,y,-set+.035,len*.125,pitch*.40,random()<.3?'#ffd597':ink);
      }
    }
    for (const {L,slab,panel} of faces) {
      const len=L-2*set;
      for (const side of [-1,1]) {
        if(t===0 && tiers===1) slab(side*(len/2-.35),mid,-set+.14,.63,upper-lower,.54,variant===1?trim:wall);
        else panel(side*(len/2-.35),mid,-set+.06,.63,upper-lower,wall);
        if(variant===1 || variant===3) panel(side*len*.25,mid,-set+.10,.25,upper-lower,trim);
        else panel(side*len*.25,mid,-set+.07,.12,upper-lower,ink);
      }
    }
    if(variant!==0){
      for(const {L,panel} of faces)for(let k=-4;k<=4;k++){
        if(k===0||k===-2||k===2)continue;
        panel(k*(L-2*set)/9.5,mid,-set+.071,.117,upper-lower,variant===1?trim:ink);
      }
    }
    box(0,upper,0,W+.67,.58,D+.67,trim);
    box(0,upper-.55,0,W+.25,.16,D+.25,neon);
    lower=upper;
  }
  if(variant===1 || variant===3) {
    box(0,h+1.75,0,w*.57,3.5,d*.53,ink);
    box(0,h+3.5,0,w*.59,.32,d*.55,trim);
    box(0,h+4.1,0,w*.47,.98,d*.38,glass);
    g.rod([0,h+4,0],[0,h+10,0],.19,.06,trim,5);
    box(0,h+10,0,.19,.33,.19,'!#ff7569');
  } else rooftop(h+.31);
}
