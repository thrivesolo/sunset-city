'use strict';
// Cross seas. The same spectrum drives visible waves, boats, waders and
// drifting debris. Components are amplitude, wave vector, frequency and phase.
const seaBands=[
  [.179,.162,.051,1.292,.34],
  [.123,.208,-.105,1.518,2.93],
  [.079,.083,.279,1.69,1.48],
  [.052,.442,.12,2.11,5.69],
  [.028,.394,-.355,2.28,3.27]
];
const seaBandShader=seaBands.map(([a,x,z,w,p])=>
  'field+=component(q,'+a+',vec2('+x+','+z+'),'+w+'*time+'+p+');').join('\n    ');
function seaDistance(x,z){
  // The two large islands. Avoid corner discontinuities in the diagonal surf.
  const a=max(0,abs(x+179)-228),b=max(0,abs(z)-419);
  const c=max(0,abs(x+672)-129),d=max(0,abs(z)-321);
  return sqrt(min(a*a+b*b,c*c+d*d));
}
function swell(x,z,t,rain=0){
  const shelter=ease01((154-abs(x+479))/84)*ease01((411-abs(z))/99);
  const offshore=ease01(seaDistance(x,z)/38);
  const beach=ease01((x-49)/6)*ease01((103-x)/42)*ease01((433-abs(z))/26);
  const run=x*.538+t*1.89+.936*sin(z*.087+.326*t)+.394*sin(z*.212-t*.163);
  const breaker=(.136+.031*sin(x*.212+z*.401+t*.113))*(sin(run)-.247*cos(2*run))+
    .048*sin(x*.876+z*.179+2.36*t);
  let h=0;
  for(let i=0;i<seaBands.length;i++){
    const row=seaBands[i];h+=row[0]*sin(x*row[1]+z*row[2]+t*row[3]+row[4]);
  }
  const k=(.183+.817*offshore)*(1-.61*shelter);
  return k*(h+.48*h*h-.018)*(1+rain*1.393)+beach*breaker*(1+rain*.513);
}
// Share two regular patches. Keeping the z spacing identical on both sides
// avoids a crack between the denser beach and the offshore tiles.
function openSea(g){
  const col=colorInfo('~#28abbc');
  for(const p of [[-2900,0],[2300,0],[2300,1],[-2900,0],[2300,1],[-2900,1]])
    g.vertex([p[0],-.42,p[1]?2600:-2600],col,-2,0);
}
function waterPatch(g,dense){
  g.shore=true;
  const w=dense?.75:2.4;
  for(let i=-36;i<35.99;i+=w)for(let j=-36;j<36;j+=2)
    g.plane(i+w*.5,j+1,w,2,0,'~#28abbc');
}
function waterTiles(place,geo){
  const close=geo(waterPatch,true),far=geo(waterPatch,false);
  for(let j=-10;j<10;j++)for(let i=-16;i<6;i++){
    const x=85+i*72,z=36+j*72;
    if((abs(x+179)<=192&&abs(z)<=383)||(abs(x+672)<=93&&abs(z)<=285))continue;
    const mesh=i===0&&abs(z)<467?close:far;
    place(mesh,x,z,0,-.42,51,361).flat=true;
  }
}
const waveVertexGL=`
vec3 component(vec2 p,float a,vec2 k,float phase){
  float angle=dot(p,k)+phase;
  return a*vec3(-k.x*cos(angle),sin(angle),-k.y*cos(angle));
}
float seaDistance(vec2 q){
  vec2 a=max(abs(q+vec2(179.,0.))-vec2(228.,419.),vec2(0.));
  vec2 b=max(abs(q+vec2(672.,0.))-vec2(129.,321.),vec2(0.));
  return sqrt(min(dot(a,a),dot(b,b)));
}
vec3 wave(vec2 q){
  float shelter=smoothstep(0.,84.,154.-abs(q.x+479.))*smoothstep(0.,99.,411.-abs(q.y));
  float offshore=smoothstep(0.,38.,seaDistance(q));
  float beach=smoothstep(49.,55.,q.x)*(1.-smoothstep(61.,103.,q.x))*(1.-smoothstep(407.,433.,abs(q.y)));
  float m=q.y*.087+.326*time,n=q.y*.212-time*.163;
  float a=.136+.031*sin(dot(q,vec2(.212,.401))+time*.113);
  float run=q.x*.538+time*1.89+.936*sin(m)+.394*sin(n);
  float crest=sin(run)-.247*cos(2.*run),slope=cos(run)+.494*sin(2.*run);
  vec3 breaker=a*vec3(-.538*slope,crest,-(.0814*cos(m)+.0835*cos(n))*slope);
  breaker+=component(q,.048,vec2(.876,.179),2.36*time);
  vec3 field=vec3(0.);
  ${seaBandShader}
  field.xz*=1.+.96*field.y;
  field.y+=.48*field.y*field.y-.018;
  return field*(.183+.817*offshore)*(1.-.61*shelter)*(1.+rain*1.393)+beach*breaker*(1.+rain*.513);
}
`;
