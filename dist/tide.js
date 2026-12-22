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
// Distance along the local normal to the elliptic shoreline. Scaling
// by the gradient keeps the width of the wet strip even around the tips.
function keyShore(x,z){
  const a=(x-pelicanKey.x)*.5,b=z-pelicanKey.z,r=sqrt(a*a+b*b);
  return (r-pelicanKey.rz)*r/max(.01,sqrt(a*a*.25+b*b));
}
function seaDistance(x,z){
  // The two large islands. Avoid corner discontinuities in the diagonal surf.
  const a=max(0,abs(x+179)-228),b=max(0,abs(z)-419);
  const c=max(0,abs(x+672)-129),d=max(0,abs(z)-321);
  const dist=sqrt(min(a*a+b*b,c*c+d*d));
  return z>412&&x<0&&x> -512?min(dist,max(0,keyShore(x,z))):dist;
}
function swell(x,z,t,rain=0){
  const shelter=ease01((154-abs(x+479))/84)*ease01((411-abs(z))/99);
  const offshore=ease01(seaDistance(x,z)/38);
  const beach=ease01((x-49)/6)*ease01((103-x)/42)*ease01((433-abs(z))/26);
  // A wave train bunches up over the longshore bars. Let individual
  // crests overtake the envelope to avoid a repeating line of breakers.
  let surf=0;
  if(beach){
    const run=x*.538+t*1.89+.936*sin(z*.087+.326*t)+.394*sin(z*.212-t*.163)
      +1.474*sin(z*.061+x*.043+t*.216)-.71*sin(z*.168-x*.032+t*.081);
    const group=.614+.257*sin(x*.121+z*.143-t*.489)+.164*cos(x*.247-z*.114+t*.681);
    surf=beach*((.061+.146*group)*(sin(run)-.247*cos(2*run))+.048*sin(x*.876+z*.179+2.36*t));
  }else if(z>420&&x< -110&&x> -356){
    const d=keyShore(x,z),scale=ease01(d/4)*ease01((21-d)/15);
    surf=.089*scale*sin(.707*d+1.86*t+.671*sin(x*.24+z*.31+t*.492));
  }
  let h=0;
  for(let i=0;i<seaBands.length;i++){
    const row=seaBands[i];h+=row[0]*sin(x*row[1]+z*row[2]+t*row[3]+row[4]);
  }
  const k=(.183+.817*offshore)*(1-.61*shelter);
  return k*(h+.48*h*h-.018)*(1+rain*1.393)+surf*(1+rain*.513);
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
const shoreGL=`
uniform vec4 breaker;
float breakAt(vec2 q){
  float a=q.y-breaker.y;
  return q.x-breaker.x+a*breaker.z+.00104*a*a;
}
float crestPower(vec2 q){
  return breaker.w*(1.-smoothstep(47.,68.,abs(q.y-breaker.y)))*smoothstep(49.,55.,q.x);
}
vec3 surfWave(vec2 q){
  float u=breakAt(q);
  float k=u<0.?.205:.064,den=1.+k*u*u;
  float h=crestPower(q)/den,slope=h*2.*k*u/den;
  return vec3(slope,h,slope*(breaker.z+.00208*(q.y-breaker.y)));
}
float keyShore(vec2 q){
  vec2 a=(q-vec2(-234.,477.))*vec2(.5,1.);
  float r=length(a);
  return (r-37.)*r/max(.01,length(a*vec2(.5,1.)));
}
vec2 waveTrain(vec2 q){
  float run=q.x*.538+time*1.89+.936*sin(q.y*.087+time*.326)+.394*sin(q.y*.212-time*.163)
    +1.474*sin(q.y*.061+q.x*.043+time*.216)-.71*sin(q.y*.168-q.x*.032+time*.081);
  float group=.614+.257*sin(dot(q,vec2(.121,.143))-time*.489)+.164*cos(dot(q,vec2(.247,-.114))+time*.681);
  return vec2(run,group);
}
`;
const waveVertexGL=`
${shoreGL}
vec3 component(vec2 p,float a,vec2 k,float phase){
  float angle=dot(p,k)+phase;
  return a*vec3(-k.x*cos(angle),sin(angle),-k.y*cos(angle));
}
float seaDistance(vec2 q){
  vec2 a=max(abs(q+vec2(179.,0.))-vec2(228.,419.),vec2(0.));
  vec2 b=max(abs(q+vec2(672.,0.))-vec2(129.,321.),vec2(0.));
  float d=sqrt(min(dot(a,a),dot(b,b)));
  if(q.y>412.&&q.x<0.&&q.x> -512.)d=min(d,max(0.,keyShore(q)));
  return d;
}
vec3 wave(vec2 q){
  float shelter=smoothstep(0.,84.,154.-abs(q.x+479.))*smoothstep(0.,99.,411.-abs(q.y));
  float offshore=smoothstep(0.,38.,seaDistance(q));
  float beach=smoothstep(49.,55.,q.x)*(1.-smoothstep(61.,103.,q.x))*(1.-smoothstep(407.,433.,abs(q.y)));
  vec3 shoalWave=vec3(0.);
  if(beach>0.){
    vec2 w=waveTrain(q);
    float a=.061+.146*w.y;
    vec2 slope=vec2(.538,.0814*cos(q.y*.087+time*.326)+.0835*cos(q.y*.212-time*.163))
      +vec2(.0634,.0899)*cos(q.y*.061+q.x*.043+time*.216)
      +vec2(.0227,-.1193)*cos(q.y*.168-q.x*.032+time*.081);
    slope*=-a*(cos(w.x)+.494*sin(2.*w.x));
    shoalWave=vec3(slope.x,a*(sin(w.x)-.247*cos(2.*w.x)),slope.y);
    shoalWave=beach*(shoalWave+component(q,.048,vec2(.876,.179),2.36*time));
  }else if(q.y>420.&&q.x< -110.&&q.x> -356.){
    float d=keyShore(q),scale=smoothstep(0.,4.,d)*(1.-smoothstep(6.,21.,d));
    float a=.707*d+1.86*time+.671*sin(dot(q,vec2(.24,.31))+time*.492);
    vec2 side=(q-vec2(-234.,477.))*vec2(.25,1.);
    side*=-.707*cos(a)/max(length(side),.01);
    shoalWave=.089*scale*vec3(side.x,sin(a),side.y);
  }
  vec3 field=vec3(0.);
  ${seaBandShader}
  field.xz*=1.+.96*field.y;
  field.y+=.48*field.y*field.y-.018;
  return field*(.183+.817*offshore)*(1.-.61*shelter)*(1.+rain*1.393)+shoalWave*(1.+rain*.513);
}
`;
