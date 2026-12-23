'use strict';
const N=96,roadsX=[-768,-672,-576,-384,-288,-192,-96,0],bridges=[-192,0,192];
// Sunset Causeway has a crest and two eased approaches. All road heights,
// expansion joints, lamp positions and vehicles use this profile in metres.
const spanHalf=84,spanToe=18,spanCrown=36,spanRise=7.65;
const spanGrade=spanRise/(spanHalf-(spanToe+spanCrown)*.5);
const spanJoints=[-71,-41,-14,14,41,71];
function deckLift(local){
  const u=abs(local),d=spanHalf-u;
  if(d<=0)return 0;
  if(d<spanToe)return spanGrade*d*d/(2*spanToe);
  if(u<spanCrown)return spanRise-spanGrade*u*u/(2*spanCrown);
  return spanGrade*(d-spanToe*.5);
}
function deckGrade(local){
  return -Math.sign(local)*spanGrade*clamp(min((spanHalf-abs(local))/spanToe,abs(local)/spanCrown));
}
const onSpan=(x,z)=>abs(x+480)<spanHalf&&abs(z)<=9.83;
const inChannel=(x,z)=>abs(x+480)<16.65&&abs(z)<10.1||!!keyPassage(x,z);
const underSpan=p=>(p.swim||p.kind==='boat'&&!p.airborne&&!p.flight?.paved)&&inChannel(p.x,p.z);
const poi=[
 {x:48,z:58,name:'Boat launch',symbol:'anchor',color:'#61deff'},
 {x:35,z:-76,name:'Sundial Pier',symbol:'wheel',color:'#ff6593'},
 {x:-143,z:142,name:'Lagoon Park',symbol:'palm',color:'#65efc8'},
 {x:-337,z:-150,name:'The Arcade',symbol:'star',color:'#ffd363'},
 {x:-719,z:-50,name:'Port Azure',symbol:'anchor',color:'#5fe0ff'},
 {x:-52,z:240,name:'Drift Plaza',symbol:'car',color:'#ff9779'},
 {x:-624,z:145,name:'Airfield',symbol:'plane',color:'#ffdc70'},
 {x:-97,z:-336,name:'Skyline',symbol:'city',color:'#d49dfc'}
];
// Tern sightseeing route. The walk-up pin is beside the skid, so walking
// directions never end in the middle of a parked machine.
const helipads=[
  {name:'Coral South',x:39,z:190,y:.019,yaw:0},
  {name:'Skyline Beach',x:39,z:-190,y:.019,yaw:PI},
  {name:'Pelican Air',x:-255.6,z:495,y:.929,yaw:PI/2},
  {name:'Azure East',x:-606,z:240,y:.178,yaw:PI/2}
];
const heliStops=helipads.map((q,i)=>({x:q.x-(i<2?3.35:0),z:q.z+(i<2?0:-3.35),
  name:q.name,symbol:'heli',color:'#ffce5c',helipad:i}));
const suds={x:-78.076,z:240,y:.171};
const sudsStop={name:'Suds',x:suds.x,z:suds.z,symbol:'wash',color:'#65eaff'};
// Destinations on the visitor map can have their own walk-up entrances.
const sights=poi.map((site,i)=>i===3?{...site,x:-319,z:-111.19}:site).concat([
 {x:gannet.door,z:gannet.z,name:gannet.title,symbol:'light',color:'#ffae71'},
 {x:100.58,z:-79.09,name:'Fishing rail',symbol:'fish',color:'#68e6d0'},
 {x:mirageSite.door,z:mirageSite.z,name:'Mirage pool',symbol:'pool',color:'#8cf3ed'},
 {x:-234,z:468.21,name:'Pelican Key',symbol:'palm',color:'#8aebac',parkway:true},
 {x:-65,z:80.104,name:'Starling diner',symbol:'diner',color:'#ffb8a5'},
 {x:-785.699,z:93,name:'Runway 36',symbol:'plane',color:'#fbb36d'},
 {x:-400.628,z:137.43,name:'Baywalk',symbol:'palm',color:'#36cda1'},
 {x:48,z:112,name:'Seaplane beach',symbol:'plane',color:'#f49f64'},
 {x:26.018,z:78,name:'Board rentals',symbol:'surf',color:'#ffc475'},
 ...marketSites.map(({title,pin:[x,z]})=>({x,z,name:title,symbol:'shop',color:'#a4e299'})),
 ...heliStops,sudsStop
]);
function zone(x,z){
 if(onKey(x,z))return 'Pelican Key';
 if(onParkway(x,z))return 'Pelican Parkway';
 if(headland(x,z))return gannet.title;
 if(!land(x,z))return x>-400?'Coral Sea':'Azure Bay';
 if(abs(x+48)<39&&abs(z-240)<39)return 'Drift Plaza';
 if(baywalkAt(x,z))return 'Baywalk';
 if(x<-541)return z>60?'Azure Airfield':'Port Azure';
 if(x<-412)return 'Bay Crossing';
 if(x>22)return abs(z+76)<22?'Sundial Pier':'Coral Beach';
 if(x>-50&&z>-294)return 'Ocean Drive';
 if(z<-216)return 'Skyline Heights';
 if(x<-240&&z<0)return 'Midtown';
 if(z>182)return 'South Palms';
 if(x<-221)return 'West Marina';
 return 'Lagoon Park'
}
function bayStairs(x,z){
 if(x> -406.84||x< -409.72||abs(z)>384)return false;
 const t=abs(z-(floor(z/96)+.5)*96);
 return t<1.19||abs(t-16.819)<1.19;
}
const baywalkAt=(x,z)=>x>=-407&&x< -393&&abs(z)<384&&abs(z-round(z/96)*96)>12;
function street(x,z){
 if(baywalkAt(x,z))return 'Baywalk';
 if(x< -778&&x>=-800&&z>68&&z<303)return 'Runway 36';
 if(onParkway(x,z)||onKey(x,z))return 'Pelican Parkway';
 if(abs(x+48)<39&&abs(z-240)<39)return 'South Palms';
 if(headland(x,z))return 'Light Station';
 if(!land(x,z))return x>10?'East Coast':'Open Water';
 const i=roadsX.reduce((a,b)=>abs(b-x)<abs(a-x)?b:a);
 if(pierDeck(x,z))return 'Sundial Pier';
 if(x>22)return 'Beachfront';
 if(abs(i-x)<abs(z-N*round(z/N))||x>0)return ['Harbor Highway','Pilot Way','Azure Avenue','Bayshore Drive','8th Avenue','Orchid Avenue','Palm Boulevard','Ocean Drive'][roadsX.indexOf(i)];
 return ['Skyway','Bay Street','Neon Boulevard','Market Street','Sunset Causeway','Lagoon Street','Citrus Way','Surf Street','Beach Road'][clamp(round(z/N)+4,0,8)]
}
const baseObject=(g,x=0,z=0,a=0,y=0,r=4,far=485)=>({g,x,z,a,y,r,far});
function worldData(){
 const objects=[],boats=[],bounds=[],ramps=[],mapFootprints=[],random=rng(1955);
 const chooseTower=planSkyline();
 let seed=0;
 const geo=(cb,...args)=>{let g=new Geometry();cb(g,...args);return g};
 function place(g,x,z,a=0,y=0,r=5,far=485){let o=baseObject(g,x,z,a,y,r,far);objects.push(o);return o}
 function obstacle(x,z,w,d,h=4){bounds.push({x,z,w:w/2,d:d/2,h})}
 const palms=Array.from({length:13},(_,i)=>geo(palm,i+5,8+(i%6)*1.14));
 const umbrellas=Array.from({length:6},(_,i)=>geo(umbrella,i)),lamp=geo(streetlight),light=geo(signal);
 function tree(x,z,y=.12,n=floor(random()*palms.length),turn=0){place(palms[n],x,z,random()*TAU+turn,y,5,225);obstacle(x,z,.5,.5,8)}
 const floorG=new Geometry();
 openSea(floorG);
 floorG.plane(-197,0,420,838,-.034,'@#48494e'); // mainland
 floorG.plane(-672,0,258,642,-.034,'@#48494e');
 // Share the seam with the sloping beach. A one metre overlap here
 // left a straight, floating lip above the receding tide.
 floorG.plane(31,0,36,838,-.068,'^#f7d69d');
 floorG.quad([49,-.068,-419],[54,-.96,-419],[54,-.96,419],[49,-.068,419],'^#f7d69d');
 floorG.plane(14.8,0,11.6,838,.07,'&#e9c5ab');
 floorG.plane(21.8,0,3,838,.074,'#e59881');
 floorG.plane(23.5,0,.17,838,.078,'#fff2c3');
 floorG.plane(16,0,2.3,838,.079,'#f1dda9');
 for(let z of bridges)if(z)floorG.plane(-478,z,150,19.6,-.034,'@#454a5a');
 place(floorG,0,0,0,0,2800).flat=true;
 let names=['OASIS','SUN CLUB','RIVIERA','PALMS','SAVOY','AZUL','TROPIC','EL SOL','LUNA','BREEZE','ARCADIA','MIRAGE','SOLAR','ISLA','MOON BAY'];
 let shops=['SURF CO','JUICE','TACOS','FLAMINGO','DELI','BAKERY','GELATO','DINER','SCUBA','PIZZA','CAFE','RECORDS','COFFEE','CITRUS'];
 let towers=['MARINA','SOLIS','AZURE','WAVE','LUMEN','APEX','NORTHERN','SAPPHIRE','TIDE','PORT','TEMPO','ATLAS'];
 function lot(x,z,a,style,w,d,h,title,variant){
   let s=variant??++seed, name=title||(style==='hotel'?names:style==='shop'?shops:towers)[s%11];
   if(style==='shop'&&x<-576&&z<-100){
     style='depot';name=['BAY CARGO','TRANSIT','COLD STORAGE','BONDED','FREIGHT'][s%5];
   }
   if(style==='hotel')name=seasideName(x,z,name);
   const form=style==='tower'?chooseTower(x,z,s):null;
   let g=geo(building,style,w,d,h,s,name,{x,z,a,form});
   place(g,x,z,a,.14,hypot(w,d)*.5+2,style==='tower'?480:310);
   let W=abs(sin(a))>.5?d:w,D=W===w?d:w;
   obstacle(x,z,W+.34,D+.34,h);mapFootprints.push([x,z,W,D])
 }
 function block(x,z){
   const g=new Geometry(),island=x<-500,park=(x===-144&&z===144)||(x===-240&&z===-48)||(x===-720&&z===-48);
   const plaza=(x===-48&&z===240)||(x===-624&&z===144);
   const apron=island&&z>96;
   cityBlockPaving(g,park,plaza||apron);
   if(park){
     g.plane(0,0,68,68,.147,';#628449');g.plane(0,0,4,69,.156,'&#f2deaa');g.plane(0,0,69,4,.156,'&#f2deaa');
     g.rod([0,.145,0],[0,.52,0],11,11,'#fbe1bd',28);g.rod([0,.52,0],[0,.54,0],10.5,10.5,'~#44bcc6',28);
     for(let j=0;j<16;j++){
       // Keep the two crossing paths and the kiosk steps clear.
       const lane=t=>abs(t)<3.354?(t<0?-3.354:3.354):t;
       let dx=lane(sin(j*2.4)*(18+random()*15)),dz=lane(cos(j*2.4)*(18+random()*15));
       if(abs(abs(dx)-24)<4&&abs(abs(dz)-25)<4&&dx*dz>0)dz+=5;
       tree(x+dx,z+dz);
     }
     for(let i of [-1,1])place(geo(kiosk,seed+i),x+24*i,z+i*25,PI*(i+1)/2,.14);
   }else if(plaza||apron){
     g.plane(0,0,73,73,.15,'@#686472');
     for(let i of [-1,1])for(let j=0;j<6;j++)g.plane(i*30,j*10-25,.18,5,.162,'#fff2c9');
     if(plaza){launchRamp(g,0,10);ramps.push({x,z:z+10});launchRamp(g,-18,-14);ramps.push({x:x-18,z:z-14})}
     if(plaza&&!apron)driftPad(g);
     if(apron&&x===-720)for(let j of [-1,1])lot(x+8,z+j*18,PI/2,'hangar',29,36,9,
       z===144?(j===1?'TOWER':'AIR TAXI'):(j===1?'HANGAR 04':'HANGAR 03'));
     if(apron&&x===-624){
       apronPaint(g,z===240);
       // Parked prop plane
       if(z===144){
         const plane=geo(airTaxi);
         place(plane,x+18,z-.4,0,.17,8);obstacle(x+18,z,12,6)
       }
     }
   }else{
    for(let i of [-1,1])for(let j of [-1,1]){
     let coast=x===-48&&i===1,center=z<=-240||(x<-192&&x>-384&&z<48);
     let style=coast&&z>-260?'hotel':center&&random()>.16?'tower':island?'shop':random()<.53?'shop':'hotel';
     let h=style==='tower'?30+random()*69:style==='hotel'?11+random()*15:5+random()*4;
     let a=coast?PI/2:random()>.6?i*PI/2:j===1?0:PI;
     let title,variant;
     if(coast&&z===48){title=j===1?'MIRAGE':'OCEANA';h=j===1?15:21;variant=j===1?10:18}
     if(coast&&z===-48){title=j===1?'SOLAR':'PALMS';h=j===1?12:26}
     if(x===-336&&z===-144&&j===1&&i===1){title='ARCADE';style='hotel';h=18}
     lot(x+i*17,z+j*17,a,style,27+random()*4,26+random()*4,h,title,variant)
    }
   }
   place(g,x,z,0,0,57,380);
   for(let i of [-1,1])for(let j of [-1,1]){
     tree(x+36*i,z+22*j);
     if(x===-48&&i===1)tree(x+37*i,z+10*j,.13,j<0?5:3);
   }
   if(x===-48)place(lamp,x+38,z,PI/2,.15,5,180);
   else if(random()<.64)place(lamp,x,z+38,0,.15,5,180);
 }
 for(let x of [-336,-240,-144,-48,-624,-720]){
   let m=x<-500?240:336;
   for(let z=-m;z<=m;z+=96)block(x,z)
 }
 // Skyline beyond the end of the promenade
 for(let i=0;i<13;i++)lot(-4-31*i,-405,0,'tower',25,21,32+random()*79,towers[i%10]);
 for(let i=0;i<8;i++)lot(-28-46*i,405,PI,'hotel',28,19,14+random()*19);
 const ends=streetEnds(makeRoadNetwork());
 function stripes(x,z,yaw,len){
   let g=new Geometry(),y=-.012;
   const raised=x===-480&&z===0;
   // Stop the lane paint before the zebra. Crop the last dash rather
   // than painting a solid line through a crossing.
   const half=len*.5-4.54,wide=len*.5-3.47;
   for(let s of [-1,1]){
     const cuts=raised?87:1;
     for(let k=0;k<cuts;k++){
       const t=(k+.5)/cuts*2-1;
       g.plane(s*.155,t*half,.129,2*half/cuts,y,':#ffc342');
       g.plane(s*8.15,t*wide,.129,2*wide/cuts,y,':#e2e0d6');
     }
     const dashes=8*floor((half-1.84)/8);
     for(let t=-dashes;t<=dashes;t+=8)g.plane(s*4.15,t,.145,3.68,y,':#edece2');
     const before=(len/2-1.94)*s;
     for(let k=0;k<16;k++)g.plane(k-7.5,before,.515,2.71,y+.001,':#e6e5dc');
     g.plane(s*4.109,s*(-len/2+4.241),8.1,.368,y+.002,':#e6e5dc');
     for(let lip of [-1,1])g.plane(0,before+lip*1.382,17.64,.085,y+.002,':#dddcd5');
   }
   if(len===78){
     const far=g.proxy=new Geometry(g.n/9);
     far.raw.set(g.data);far.n=g.n;
     const exits={};
     for(const k of [-1,1]){
       const dx=yaw?-k:0,dz=yaw?0:-k;
       exits[k]=ends.find(e=>e.x===x+dx*48&&e.z===z+dz*48&&e.dx===dx&&e.dz===dz)?.sides;
     }
     streetMarkings(g,abs(x*13+z*9+round(yaw*66))%337,exits);
   }
   if(raised)for(let i=0;i<g.n;i+=9)g.raw[i+1]+=deckLift(g.raw[i+2]);
   place(g,x,z,yaw,0,len*.5+5,438).flat=true;
 }
 for(let x of roadsX){
   let m=x<-500?288:384;
   for(let z=-m;z<m;z+=96){
    stripes(x,z+48,0,78);
    if(signalAt(x,z)){
     place(light,x-9.45,z+9.75,PI/2,.1,8,145).signal={x,z,axis:'z'};
     place(light,x+9.45,z-9.75,-PI/2,.1,8,145).signal={x,z,axis:'z'}
    }
   }
   if(x!==0&&x!==-576)for(let z=-m;z<=m;z+=96)stripes(x+48,z,PI/2,78)
 }
 for(let z of bridges){
   stripes(-480,z,PI/2,174);
   place(geo(bayBridge,z),-480,z,0,0,85);
 }
 const runabouts=[{}, {'%#0f6170':'%#22385c','%#ff7b43':'%#ebbd69','#c67145':'#bc9d70'},
   {'%#0f6170':'%#a53532','%#ff7b43':'%#ecce9c','#c67145':'#792c33'}].map(paint=>geo(kestrel,paint));
 function berth(...args){let hull=place(...args);boats.push(hull);return hull}
 for(let k=0;k<16;k++)berth(k%3===1?runabouts[k%4%3]:geo(yacht,k),-420-random()*98,-296+k*39+(k%2)*12+(k===7?-22:k===8?15:0),random()*TAU,-.43,9,260);
 for(let z=-370;z<384;z+=12){
   if(abs(z+76)<10)continue;
   let r=random(),x=10.64+r*.89;
   // Keep the gateway visible from the parked car. The two palms that
   // line up in that view still occupy the same slots in the scene.
   if(z===38)tree(10.59,z,.08,round(r*11),PI);
   else if(z===50)tree(18.8,45.65,.08,round(r*11));
   else tree(x,z,.08,round(r*11));
   if(z%24===-10||z%24===14)tree(20,z===38?54:z+3,.09,4);
   if((z+370)%48===0)place(lamp,9.52,z+6,-PI/2,.09,6,180)
 }
 for(let z=-390;z<402;z+=19){
   if(abs(z+76)<17)continue;
   if(z%5===0){place(geo(lifeguard,z),31,z,PI/2,-.066,7,240);obstacle(31,z,5.5,5.5)}
   else{place(umbrellas[abs(z)%6],31+random()*7,z,PI*.6,-.065,4,165);place(umbrellas[abs(z+3)%6],42,z+5,PI*.57,-.064,4,165)}
   if(random()<.3)berth((z+390)%38===0?runabouts[abs(z)%3]:geo(yacht,z),79+random()*120,z,random()*TAU,-.43,9,365);
 }
 for(let z of [-245,8,168,278]){
  place(geo(kiosk,z),20,z,-PI/2,.09);obstacle(20,z,4,5);
 }
 let pier=new Geometry();
 pier.box(0,-.11,0,79,.46,15,'w#c18a65');pier.box(17,-.1,0,38,.42,39,'w#aa7858');
 for(let i=-39;i<=39;i+=2)pier.box(i,.126,0,.033,.01,15,'#97615c');
 for(let i=-36;i<38;i+=6)for(let s of [-1,1])pier.box(i,-1.98,s*7.4,.32,4.1,.32,'#58404f');
 place(pier,63,-76,0,0,46);
 const wheel=place(geo(ferris),82,-76,-.43,.16,31);
 obstacle(82,-76,27,15,42);
 const platform=bounds[bounds.length-1];
 berth(geo(yacht,44),59,58,2.77,-.43,9,315);
 berth(runabouts[0],56,-48,PI/2,-.43,5,315);
 // Only this stable prefix supports placement edits from the city file.
 const editableObjects=objects.length,editableBounds=bounds.length;
 for(let [id,transform] of Object.entries(globalThis.SC_PLACEMENTS||{})){
   let o=objects[id]; if(!o)continue;
   const {x,y,z,a,bound,footprint}=transform;
   let dx=x-o.x,dz=z-o.z,swap=abs(sin(a-o.a))>.5;
   if(bounds[bound]){
     let b=bounds[bound];b.x+=dx;b.z+=dz;
     if(swap)[b.w,b.d]=[b.d,b.w]
   }
   if(mapFootprints[footprint]){
     let b=mapFootprints[footprint];b[0]+=dx;b[1]+=dz;
     if(swap)[b[2],b[3]]=[b[3],b[2]]
   }
   Object.assign(o,{x,y,z,a})
 }
 orientBounds(platform,wheel.a,23.14,12).h=4.37;
 // Suspended cabins rise away from the loading platform. Keep the path
 // under the rim open, while flying and the follow camera see the wheel.
 for(const [width,low,h] of [[39.41,12.62,33.1],[34.24,5.71,38.41],[24.94,3.96,42.39]])
   bounds.push(orientBounds({x:wheel.x,z:wheel.z,h,low},wheel.a,width,4.09));
 for(const side of [-1,1])bounds.push(orientBounds({
   x:wheel.x+6.72*side*sin(wheel.a),z:wheel.z+6.72*side*cos(wheel.a),h:1.359
 },wheel.a,5.88,1.51));
 const {furniture,guests}=dressCity(objects,place,geo,bounds);
 oceanDrive(objects,place,geo,furniture,guests);
 lightStation(objects,place,geo,furniture,guests);
 tradingDistrict(objects,place,geo,guests);
 const rooms=openRooms(objects,place,geo,guests,bounds);
 const rooftop=roofDistrict(objects,place,geo,furniture,guests);
 buildParkway(objects,place,geo,furniture,guests);
 buildBaywalk(objects,place,geo,furniture,guests,palms);
 azureAirfield(objects,place,geo,furniture);
 heliports(place,geo,furniture);
 soapShop(place,geo,furniture);
 boxingCorner(place,geo,furniture);
 streetEndSigns(ends,place,geo);
 const seats=citySeats(objects,furniture,guests);
 accountForRoofs(objects,furniture);
 finishScenery(objects);
 return {objects,bounds,editableObjects,editableBounds,ramps,mapFootprints,boats,furniture,guests,rooftop,seats,rooms}
}
function pierDeck(x,z,r=0){
 const lateral=abs(z+76);
 return x>22&&x<102.5-r&&lateral<7.5-r||x>61+r&&x<99-r&&lateral<19.5-r;
}
function land(x,z,r=0){
 if(x>=-407+r&&x<=49-r&&abs(z)<419-r)return true;
 if(x>=-801+r&&x<=-543-r&&abs(z)<321-r)return true;
 if(x>=-546&&x<=-403&&bridges.some(k=>abs(z-k)<=9.1-r))return true;
 return !!onParkway(x,z,r)||onKey(x,z,r)||pierDeck(x,z,r)||headland(x,z,r)
}
// In local block coordinates the curb lip is at 39.10 m. Keep the last
// 2.60 m of each corner flush with the zebra crossing. Two triangles per
// facet use the same rise as the tyre, pedestrian and camera queries.
function sidewalkHeight(u,v){
  const outer=max(u,v),inner=min(u,v);
  if(outer<36.5||inner<34.7)return .15;
  return .15-.18*clamp((outer-36.5)/2.6)*clamp((inner-34.7)/1.31);
}
function ground(x,z){
 if(z>297){
   const road=onParkway(x,z);
   if(road)return keySurface(road);
   if(onKey(x,z))return keyCoast(keyRadius(x,z));
 }
 if(x>=-799.2&&x<=-778.8&&z>69&&z<301)return -.006;
 if(baywalkAt(x,z))return bayStairs(x,z)?min(.123,(x+407)*.72):.123;
 if(onSpan(x,z))return deckLift(x+480)-.031;
 if(headland(x,z))return gannetHeight(x);
 if(pierDeck(x,z))return abs(z+76)<7.5?.14:.116;
 if(x>23.5)return -.06;if(x>9)return .08;
 let onRoad=roadsX.some(X=>abs(X-x)<=8.9)||abs(z-round(z/96)*96)<=8.9||x<-398&&x>-550;
 let outer=(x<-546&&(abs(z)>=288||x>=-576||x<=-768))||(x>=-407&&(x<=-384||abs(z)>=384));
 if(onRoad||outer)return -.031;
 return sidewalkHeight(abs(x-(floor(x/96)+.5)*96),abs(z-(floor(z/96)+.5)*96));
}
