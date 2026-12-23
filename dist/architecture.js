/* Facades are in metres, in a building-local frame. The entrance faces +Z. */
function building(g, style, w, d, h, seed = 0, name = 'BAY', site = {}) {
  if(style==='hangar'||style==='depot')return depot(g,style,w,d,h,seed,name);
  let state = Math.imul(Math.trunc(seed * 1009) ^ 0x685c335d, 0x4b33d3d);
  const random = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
  const pick = values => values[Math.floor(random() * values.length)];
  const hotel = style === 'hotel', shop = style === 'shop';
  const variant = Math.floor(random() * 4);
  // Stucco, trim, dark enamel, neon, curtain glass, sunlit reflections.
  let [wall,trim,ink,neon,glassTint] = pick(hotel || shop ? [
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
  if(hotel){
    const palette=hotelSchemes[name]||hotelSchemes.SAVOY;
    wall='s'+palette[1];trim=palette[2];ink=palette[3];neon='!'+palette[4];glassTint='+'+palette[6];
  }
  if(shop){
    const finish=shopPalette[name];
    wall=finish[1];trim=finish[2];ink=finish[3];neon='!'+finish[4];glassTint='+'+finish[5];
  }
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
  g.room=walkInSite(site,w,d,base);
  if(g.room||shop){
    const cut=g.room?g.room.depth-inset:1.832;
    box(0,base/2,-cut/2,w-inset*2,base,d-inset*2-cut,'#1d394b');
  }
  else course(base/2,base,-inset,'#1d394b');
  if(!g.room)course(.19,.38,-.39,ink);
  course(base-.20,.40,-.25,ink);
  faces.forEach(({L,slab,panel},i) => {
    const n = 2*Math.floor(L/(shop?9.8:11.6))+1;
    const pitch = (L-2*inset)/n, H = base-.87;
    for (let j=0;j<n;j++) {
      const x = (j-(n-1)*.5)*pitch, y=.38+H/2, b=pitch-.20;
      const door = i===0 && j===Math.floor(n/2);
      if(g.room&&door){
        random(); // Preserve the remaining window pattern for this site.
        openEntrance(g,front,pitch,base,ink,trim);continue;
      }
      if(g.room?.kind==='lobby'&&i===0&&!door){
        random();random();
        lobbyWindow(g.room,front,x,pitch,base);continue;
      }
      if(shop&&i===0&&!door){
        shopWindow(g,front,x,b,base,d,roomFor(i,j,n),j,j<n/2?-1:1,n);
        continue;
      }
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

  if(shop)return retail(g,site,{w,d,h,name,seed,variant,base,wall,trim,ink,faces,course});
  if(hotel)return hotelDesign(g,site,seed,w,d,h,base,faces);
  highRise(g,{w,d,h,seed,form:site.form||'rib',base,faces,front,course});
}
