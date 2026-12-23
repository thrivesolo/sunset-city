'use strict';
// Color is stored with a little highlight headroom. The fourth channel carries
// emission for the bloom pass and never controls the opacity of the main image.
const screenVertex=`#version 300 es
out vec2 uv;
void main(){
  uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
  gl_Position=vec4(uv*2.-1.,1.,1.);
}`;

const atmosphereGL=`
uniform float time, day, dusk, rain, wet, immersion;
uniform vec3 sun, light, eye, subject;
uniform mat3 basis;
uniform vec2 lens;
uniform sampler2D surface;
const vec3 Y=vec3(0,1,0);
float sat(float x){return clamp(x,0.,1.);}
float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){return textureLod(surface,p*.25,0.).r;}
float sq(float n){return n*n;}
float twilight(){return (1.-rain*.92)*(day*(1.-day)*4.);}
vec3 horizon(vec3 d){
  float facing=sat(dot(d,sun)*.55+.45);
  vec3 late=mix(vec3(.803,.596,.636),vec3(1.075,.759,.48),facing*facing);
  vec3 duskCol=mix(vec3(.761,.865,.913),late,dusk);
  vec3 rgb=mix(vec3(.061,.118,.177),duskCol,day);
  rgb+=twilight()*mix(vec3(-.035,.025,.176),vec3(.361,.082,.097),pow(facing,4.));
  return mix(rgb,mix(vec3(.069,.085,.118),vec3(.559,.63,.69),day),rain*.84);
}
// Sky, underside of the wave mesh and the seabed must agree on the
// colour of a long water column, even when the camera grazes the waves.
vec3 seaFog(vec3 d){
  float up=smoothstep(-.338,.68,d.y);
  float edge=smoothstep(-.12,.34,d.y);
  float facing=sat(dot(d,normalize(sun+vec3(.001,.68,.001))));
  vec3 base=mix(vec3(.014,.158,.276),vec3(.12,.634,.673),up);
  base+=vec3(.029,.087,.071)*edge*pow(facing,4.);
  return base*(.227+.773*day)*(.6+.4*exp(-immersion*.058))*(1.-.126*rain);
}
vec3 skyTint(vec3 d){
  float h=max(d.y,.0), disk=distance(d,sun);
  float west=pow(max(0.,dot(d,sun)),4.);
  vec3 zenith=mix(vec3(.056,.281,.552),vec3(.066,.169,.342),dusk);
  vec3 middle=mix(vec3(.261,.659,.883),mix(vec3(.262,.446,.681),vec3(.546,.48,.586),west),dusk);
  vec3 top=mix(vec3(.014,.029,.069),mix(middle,zenith,smoothstep(.172,.81,h)),day);
  top+=twilight()*vec3(-.023,.028,.151);
  vec3 rgb=mix(horizon(d),top,smoothstep(-.035,.241+.123*dusk,h));
  float a=exp(-disk*2.35);
  vec3 glare=mix(vec3(.52,.42,.28),vec3(.98,.46,.117),dusk);
  rgb+=day*glare*(a*(.21+.25*dusk)+.45*exp(-disk*9.4)+.66*exp(-disk*19.));
  rgb+=(1.-day)*vec3(.087,.141,.218)*exp(-disk*6.31);
  vec3 overcast=mix(vec3(.037,.052,.083),mix(vec3(.62,.69,.73),vec3(.167,.217,.315),smoothstep(.02,.6,h)),day);
  return mix(rgb,overcast,rain*.82);
}
vec3 cloudLayer(vec3 sky,vec3 d){
  float h=max(.0,d.y);
  // Perspective projection onto two wind layers, with a curved horizon.
  // Rotate the second octave to break up the repeating rows near the sea.
  vec2 p=d.xz/(h+sqrt(.0094+h*h)*.46)*vec2(.217,.291)+time*vec2(.00151,.00029);
  mat2 twist=mat2(.8,.6,-.6,.8);
  vec4 lo=textureLod(surface,p,0.);
  vec2 q=twist*(p*1.852)+.074*lo.rg;
  vec4 hi=textureLod(surface,q,0.);
  vec2 gust=twist*q*2.846+time*vec2(.00217,.0013);
  float fleck=textureLod(surface,gust,0.).r;
  float puff=lo.r*.526+lo.g*.066+hi.r*.226+hi.g*.044+fleck*.138;
  float density=smoothstep(.459-rain*.225,.671-rain*.142,puff);
  float skirting=textureLod(surface,q+sun.xz*.037,0.).r;
  float rim=sat((skirting-hi.r)*1.91+.44*(1.-density)+.06);
  float scatter=pow(max(0.,dot(sun,d)),6.);
  vec3 silver=mix(vec3(.989,.993,1.04),vec3(1.15,.773,.532),dusk);
  vec3 shade=mix(vec3(.546,.68,.794),vec3(.431,.389,.483),dusk);
  vec3 rgb=mix(shade,silver,sat(1.33+rim*.74-puff*1.36));
  rgb+=scatter*(.4+.64*rim)*mix(vec3(.57,.64,.69),vec3(.99,.465,.08),dusk);
  rgb=mix(rgb,vec3(.179,.246,.323)+rim*.42,rain*.9);
  vec3 nocturne=vec3(.042,.078,.132)*(1.19-.57*puff+rim*.37)+scatter*vec3(.092,.13,.174);
  rgb=mix(nocturne,rgb,day);
  rgb+=twilight()*(vec3(.096,.013,.157)+.31*scatter*vec3(.75,.22,.082));
  vec2 cirrus=twist*(p*vec2(.38,1.216))+lo.gb*.024;
  float wisps=textureLod(surface,cirrus,0.).g;
  sky=mix(sky,mix(vec3(.102,.13,.203),silver,day),.171*smoothstep(.56,.83,wisps)*smoothstep(.11,.41,h));
  return mix(sky,rgb,density*smoothstep(.018,.129,h)*.93);
}
 ${gannetGL}
vec3 aerial(vec3 rgb,vec3 dir,float dist){
  float mist=1.-exp(-dist*mix(.00307,.00204,day)*(1.+rain*1.44));
  vec3 haze=horizon(dir);
  float l=pow(max(0.,dot(dir,sun)),15.)*day*(1.-rain);
  haze+=l*vec3(.195,.086,.016);
  vec3 c=mix(rgb,haze,mist)+vec3(.112,.046,.009)*l*smoothstep(4.,79.,dist);
  if(dist>363.)c=mix(c,skyTint(dir),smoothstep(363.,511.,dist)*.93);
  return c+beacon(dir,dist);
}
`;

const skyFragment=`#version 300 es
precision highp float;
in vec2 uv;
out vec4 frag;
`+atmosphereGL+`
void main(){
  vec3 d=normalize(basis*vec3((uv*2.-1.)*lens,1.));
  if(immersion>.0){
    frag=vec4(seaFog(d)*.69,0.);return;
  }
  float l=distance(sun,d);
  vec3 rgb=cloudLayer(skyTint(d),d);
  float r=mix(.016,.022,day*dusk);
  float disc=(1.-smoothstep(r-.0014,r+.0014,l))*(1.-.92*rain);
  vec3 tile=floor(d*609.);
  float star=hash(tile.xy+tile.z*vec2(.173,1.718));
  rgb+=smoothstep(.99891,1.,star)*smoothstep(.06,.36,d.y)*sq(1.-day)*.831*(1.-rain);
  float crater=textureLod(surface,(d.xy-sun.xy)*13.,0.).g;
  vec3 moon=vec3(.9,.963,1.071)*(.839+.28*crater);
  rgb=mix(rgb,mix(moon,vec3(1.65,1.52,1.18),day),disc*smoothstep(0.,.024,sun.y));
  rgb+=(hash(gl_FragCoord.xy)-.5)*.006;
  frag=vec4((rgb+beacon(d,820.))*.69,disc);
}`;

const meshVertex=`#version 300 es
invariant gl_Position;
layout(location=0) in vec3 pos;
layout(location=1) in vec4 color;
layout(location=2) in vec2 uv;
layout(location=3) in vec4 extra;
uniform mat4 vp;
uniform vec4 pose;          // x, z, cos, sin
uniform vec4 vehicle;
uniform vec4 wheelAngles;
uniform vec2 steerAngles;
uniform vec4 travel;       // wheel extension FL FR RL RR
uniform vec4 motion;        // wheel angle, steering, pitch, roll
uniform vec4 panels[4];     // four crush samples per side, in body space
uniform vec3 crushFrame;    // origin of cabin mesh, damage active
uniform vec4 lampPower;     // left and right at front, then rear
uniform float base,time,rain;
${waveVertexGL}
out vec4 tint;
out vec4 wear;
out vec3 world;
out vec3 normalHint;
out vec2 tex;
mat2 rotate(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float dent(vec4 depths,float t){
  vec3 f=clamp(t+vec3(1.5,.5,-.5),0.,1.);
  return depths.x+dot(depths.yzw-depths.xyz,f);
}
void main(){
  vec3 v=pos;
  wear=vec4(0.);
  if(color.a==-41.)wear.xyz=pos;
  tint=color;
  if(crushFrame.z>.5&&extra.w!=1.&&extra.w!=13.){
    // All trim, plates and lights use the same field as the panels. Leave
    // hubs round and isolate the viewing cabin from deformation at the sill.
    vec3 p=v+vec3(crushFrame.xy,0.);
    float z=abs(p.z),x=abs(p.x);
    float endDepth=dent(p.z<0.?panels[0]:panels[1],p.x/.58);
    float flank=dent(p.x<0.?panels[2]:panels[3],p.z/1.17);
    float endWeight=smoothstep(1.16,2.32,z);
    float sideWeight=smoothstep(.47,.93,x)*(1.-smoothstep(1.06,1.64,p.y));
    if(crushFrame.y>0.)sideWeight=0.;
    float side=flank*sideWeight;
    float push=endWeight*endDepth;
    float arch=smoothstep(.92,1.32,z)*(1.-smoothstep(1.54,1.96,z));
    float fold=smoothstep(1.07,1.59,z)*(1.-smoothstep(1.66,2.2,z));
    float crease=sin(p.x*11.+p.y*5.+p.z*3.1);
    v.z-=sign(p.z)*push*(.389+.04*crease);
    v.x-=sign(p.x)*side*(.212+.024*crease)*(1.-.76*arch);
    // A hard blow shortens the nose and buckles the centre of the hood
    // upward. Fenders deform less, keeping the tyre clear of the arch.
    float lift=fold*smoothstep(.39,.74,p.y)*(1.-.79*smoothstep(.36,.91,x));
    v.y+=lift*endDepth*endDepth*(p.z<0.?.342:.19)*(.89+.14*crease);
    v.y+=push*(.061*crease-.037)+side*.043*crease;
    wear=vec4(p,max(side,push+lift*.69*endDepth));
    if(color.a==-7.||color.a==-8.||color.a==-24.||color.a==-25.){
      vec2 pair=p.z<0.?lampPower.xy:lampPower.zw;
      float power=p.x<0.?pair.x:pair.y;
      tint.rgb*=.059+.941*power;
      wear.w=1.-power;
    }
  }
  normalHint=vec3(0.);
  if(extra.w==1.||extra.w==13.){ // wheel or fixed caliper
    v-=extra.xyz;
    int hub=(extra.z<0.?0:2)+(extra.x<0.?0:1);
    if(extra.w==1.)v.yz=rotate(wheelAngles[hub])*v.yz;
    if(extra.z<0.)v.xz=rotate(steerAngles[hub])*v.xz;
    v+=extra.xyz;
    v.y+=travel[hub];
    v.y-=.48;
    v.yz=rotate(motion.z)*v.yz;
    v.xy=rotate(motion.w)*v.xy;
    v.y+=.48;
  }else if(extra.w==5.||extra.w==6.){ // steering column and hands
    float hand=extra.w==6.?smoothstep(.151,.322,-v.z)*.71:1.;
    v.xy=rotate(-motion.y*hand)*(v.xy-extra.xy)+extra.xy;
  }else if(extra.w==7.){ // glazing is inclined about 39 degrees
    float a=.016+motion.x*.693*(1.-cos(time*5.09));
    vec2 q=rotate(a)*(v.xy-extra.xy);
    v=extra.xyz+vec3(q.x,.78*q.y,.625*q.y+(v.z-extra.z));
  }else if(extra.w==11.){
    v.xz=rotate(time*1.93)*(v.xz-extra.xz)+extra.xz;
  }else if(extra.w==9.){
    float reach=smoothstep(.03,.226,-v.z);
    v.xy=rotate(-motion.y*reach)*(v.xy-extra.xy)+extra.xy;
    v.y-=.48;
    v.yz=rotate(motion.z)*v.yz;
    v.xy=rotate(motion.w)*v.xy;
    v.y+=.48;
  }else if(extra.w==8.){ // periodic pump pressure along a stream
    float t=clamp((length(v.xz)-extra.y)/(extra.z-extra.y),0.,1.);
    float pulse=sin(time*2.69+extra.x*3.-t*3.1);
    v.y+=t*(1.-t)*(pulse*.941+.07*sin(23.*t-time*5.91));
    v.x+=.11*t*(1.-t)*sin(time+extra.x*8.);
  }else if(extra.w==2.){ // boardwalk wheel
    v.xy=rotate(time*.081)*(v.xy-extra.xy)+extra.xy;
  }else if(extra.w==3.){ // cabin pivot
    v.xy+=rotate(time*.081)*extra.xy-extra.xy;
  }else{
    vec3 n=extra.xyz;
    bool curved=extra.w==4.;
    if(extra.w==12.){
      float hinge=extra.x*vehicle.w>0.?-sign(extra.x)*vehicle.z*1.041:0.;
      v.xz=rotate(hinge)*(v.xz-extra.xz)+extra.xz;
      if(extra.y>0.){ // Unpack the octahedral normal from motionData.
        float code=extra.y-1.;
        vec2 p=vec2(mod(code,4096.),floor(code/4096.))/2047.-1.;
        n=vec3(p,1.-abs(p.x)-abs(p.y));
        n.xy-=sign(p)*max(0.,-n.z);
        n=normalize(n);
        n.xz=rotate(hinge)*n.xz;
        curved=true;
      }
    }
    if(extra.w>=47.&&extra.w<=50.){
      bool nose=extra.w==48.||extra.w==50.;
      vec2 pivot=nose?vec2(.201,2.678):vec2(.169,-.592);
      if(extra.w<=48.)v.yz=rotate(motion.x*(nose?1./.19:1./.321))*(v.yz-extra.yz)+extra.yz;
      float swing=(1.-motion.y)*(nose?-1.608:1.88);
      v.yz=rotate(swing)*(v.yz-pivot)+pivot;
    }
    if(extra.w>=40.&&extra.w<=46.){
      if(extra.w<=42.){
        if(extra.w<42.){
          int wheel=extra.w==40.?0:2;
          v.yz=rotate(wheelAngles[wheel])*(v.yz-extra.yz)+extra.yz;
          v.y+=travel[wheel];
        }
        if(extra.w!=41.){
          // Steer about the raked head, shared by front tyre and fork.
          float hinge=-.509+.422*(v.y-.864);
          v.xz=rotate(motion.y)*(v.xz-vec2(0.,hinge))+vec2(0.,hinge);
        }
      }else if(extra.w==45.){
        v+=extra.xyz*vehicle.w;
      }else{
        float hand=extra.w==44.?smoothstep(.10,.348,-v.z):0.;
        if(extra.w==46.){
          v.yz=rotate(-clamp(motion.z,-.31,.84)*.756)*(v.yz-extra.yz)+extra.yz;
          v.xy=rotate(-motion.w*.43)*(v.xy-extra.xy)+extra.xy;
        }
        float reach=smoothstep(.94,1.5,v.y)*(1.-hand);
        v.z-=vehicle.z*reach*.126;
        v.y-=vehicle.z*reach*.088;
        float hinge=-.509+.422*(v.y-.864);
        v.xz=rotate(motion.y*hand)*(v.xz-vec2(0.,hinge))+vec2(0.,hinge);
      }
    }
    if(extra.w==51.){
      v.xz=rotate(motion.x)*(v.xz-extra.xz)+extra.xz;
      if(vehicle.w>.5&&length(v.xz)>.564)v.xz=normalize(v.xz)*.564;
    }
    if(extra.w==52.){
      v.yz=rotate(motion.y)*(v.yz-extra.yz)+extra.yz;
      if(vehicle.w>.5&&length(v.yz-extra.yz)>.16)v.yz=extra.yz+normalize(v.yz-extra.yz)*.16;
    }
    if(extra.w==24.){
      if(vehicle.w>.5)v=extra.xyz;
      else v.xy=rotate(motion.x)*(v.xy-extra.xy)+extra.xy;
    }
    if(extra.w>=29.&&extra.w<=34.){
      float value=extra.w==29.?vehicle.x:extra.w==30.?vehicle.y:extra.w==31.?vehicle.z:
        extra.w==32.?vehicle.w:extra.w==33.?(.5+motion.w*.374):.5-motion.z*.61;
      v.xy=rotate(4.38*(value-.5))*(v.xy-extra.xy)+extra.xy;
    }
    if(extra.w==25.||extra.w==26.||extra.w==28.){
      float angle=extra.w==25.?sign(v.x)*vehicle.z:extra.w==26.?-vehicle.x:vehicle.y;
      v.yz=rotate(angle)*(v.yz-extra.yz)+extra.yz;
    }
    if(extra.w==27.)v.xz=rotate(motion.y*.389)*(v.xz-extra.xz)+extra.xz;
    if(extra.w==21.){
      float a=smoothstep(-.124,.209,v.z);
      v.x+=a*.056*sin(motion.x-16.*v.z);
      v*=motion.y;
    }else if(extra.w==22.){
      float a=smoothstep(-.29,1.42,v.z);
      v.y+=a*.287*sin(motion.x-v.z*2.51);
      v.yz=rotate(-.14*a*cos(motion.x-2.9))*(v.yz-vec2(-.047,1.12))+vec2(-.047,1.12);
    }else if(extra.w==23.){
      vec2 pivot=vec2(sign(v.x)*.221,extra.y);
      float beat=.164+.679*sin(motion.x)+.116*sin(2.*motion.x);
      v.xy=rotate(beat*sign(v.x))*(v.xy-pivot)+pivot;
      v.z+=.107*cos(motion.x)*smoothstep(.23,.83,abs(v.x));
    }
    if(extra.w>=14.&&extra.w<=20.){
      // Runabout steering leg, propeller, inclined rim, gauges and hands.
      vec3 d=v-extra.xyz;
      if(extra.w<=15.){
        if(extra.w==15.)v.xy=rotate(time*29.)*d.xy+extra.xy;
        v.xz=rotate(motion.y)*(v.xz-vec2(0.,-3.42))+vec2(0.,-3.42);
      }else if(extra.w==16.||extra.w==20.){
        float reach=extra.w==20.?smoothstep(-.464,-.187,v.z):1.;
        d.yz=rotate(-.387)*d.yz;
        d.xy=rotate(1.14*motion.y*reach)*d.xy;
        d.yz=rotate(.387)*d.yz;
        v=d+extra.xyz;
      }else{
        float level=extra.w==17.?motion.x:extra.w==18.?min(1.,.115+.899*motion.x):.38-motion.z*2.3;
        v.xy=rotate(level*4.49)*d.xy+extra.xy;
      }
    }
    if(extra.w==10.)v.xy=rotate(time*38.)*(v.xy-extra.xy)+extra.xy;
    v.y-=.48;
    v.yz=rotate(motion.z)*v.yz;
    v.xy=rotate(motion.w)*v.xy;
    v.y+=.48;
    if(curved){
      n.yz=rotate(motion.z)*n.yz;
      n.xy=rotate(motion.w)*n.xy;
      normalHint=vec3(dot(n.xz,pose.zw),n.y,dot(n.zx,vec2(pose.z,-pose.w)));
    }
  }
  // Smooth figure and Blender normals are packed in otherwise unused UVs. Recover the
  // third component after blending between two sampled walking poses.
  if(uv.x>8.&&uv.x<=11.01&&abs(uv.y)>=1.99&&color.a<10.){
    vec2 n=vec2(uv.x-10.,uv.y-3.*sign(uv.y));
    vec3 h=vec3(n,sqrt(max(0.,1.-dot(n,n)))*sign(uv.y));
    if(extra.w>=47.&&extra.w<=50.){
      bool nose=extra.w==48.||extra.w==50.;
      float angle=(1.-motion.y)*(nose?-1.608:1.88);
      if(extra.w<=48.)angle+=motion.x*(nose?1./.19:1./.321);
      h.yz=rotate(angle)*h.yz;
    }
    if(extra.w==40.||extra.w==41.)h.yz=rotate(extra.w==40.?wheelAngles.x:wheelAngles.z)*h.yz;
    if(extra.w==40.||extra.w==42.)h.xz=rotate(motion.y)*h.xz;
    if(extra.w==46.){
      h.yz=rotate(-clamp(motion.z,-.31,.84)*.756)*h.yz;
      h.xy=rotate(-motion.w*.43)*h.xy;
    }
    if(extra.w==51.)h.xz=rotate(motion.x)*h.xz;
    if(extra.w==52.)h.yz=rotate(motion.y)*h.yz;
    if(extra.w==24.)h.xy=rotate(motion.x)*h.xy;
    if(extra.w==25.||extra.w==26.||extra.w==28.)h.yz=rotate(extra.w==25.?sign(pos.x)*vehicle.z:extra.w==26.?-vehicle.x:vehicle.y)*h.yz;
    if(extra.w==27.)h.xz=rotate(motion.y*.389)*h.xz;
    if(extra.w==14.||extra.w==15.)h.xz=rotate(motion.y)*h.xz;
    if(extra.w==23.)h.xy=rotate((.164+.679*sin(motion.x)+.116*sin(2.*motion.x))*sign(pos.x))*h.xy;
    if(extra.w==21.)h.xz=rotate(.519*cos(motion.x-16.*pos.z)*smoothstep(-.124,.209,pos.z))*h.xz;
    h.yz=rotate(motion.z)*h.yz;
    h.xy=rotate(motion.w)*h.xy;
    normalHint=vec3(dot(h.xz,pose.zw),h.y,dot(h.zx,vec2(pose.z,-pose.w)));
  }
  world=vec3(dot(v.xz,pose.zw)+pose.x,v.y+base,dot(v.zx,vec2(pose.z,-pose.w))+pose.y);
  if(color.a==4.&&world.y<-.2){
    if(uv.x< -1.)world.y=-2.27;
    else{
      vec3 waves=wave(world.xz);
      if(breaker.w>.001)waves+=surfWave(world.xz);
      world.y+=waves.y;
      normalHint=vec3(waves.x,1.,waves.z);
      wear=vec4(waves,seaDistance(world.xz));
    }
  }
  if(color.a==-32.){
    float cloth=clamp((pos.x-.046)/2.718,0.,1.);
    float fold=sin(time*(3.68+rain*2.046)-pos.x*4.965+pos.y*.467);
    world.z+=cloth*(.41*fold+.259*sin(time*2.491+pose.y-pos.x*2.757));
    world.y-=cloth*(.21+.13*fold+.051*sin(time*4.861+pos.x*8.68));
  }
  if(color.a==-28.){
    world.x+=max(0.,pos.y)*.183*sin(1.823*time+1.379*world.z+.532*world.x);
    world.z+=max(0.,pos.y)*.113*cos(2.127*time+.484*world.z);
  }
  if(color.a==-3.||color.a==-4.){
    world.x+=smoothstep(1.,11.,v.y)*.128*sin(time*1.42+pose.x*.32+pose.y*.13);
    if(color.a==-3.) world.y+=.072*sin(time*2.4+world.x*.84+world.z*.57)*smoothstep(.8,3.7,length(pos.xz));
  }
  if(color.a<=-19.&&color.a>=-21.){
    float breeze=sin(time*1.56+pose.x*.47+pose.y*.666)+.35*sin(time*2.77+world.x*.88+world.z);
    world.x+=.064*breeze*uv.y;
    world.y+=.052*sin(world.z*2.6+time*1.74)*uv.y;
  }
  tex=uv;gl_Position=vp*vec4(world,1.);
  // Keep thin paint two depth levels ahead of the road in long views.
  if(color.a==-5.)gl_Position.z-=gl_Position.w*0.00000031;
}`;

const leafMaskGL=`
in vec2 tex;
in vec4 tint;
uniform sampler2D leaves;
bool foliage(float mode){return mode<=-19.&&mode>=-21.;}
vec3 leafColor(){
  vec4 leaf=texture(leaves,tex);
  if(leaf.a<.364)discard;
  vec3 col=tint.rgb;
  if(tint.a< -19.5){
    vec3 blossom=tint.a< -20.5?vec3(1.,.744,.087):vec3(.958,.216,.079);
    col=mix(col,blossom,smoothstep(.32,.72,leaf.g));
  }
  return col*(.61+.64*min(1.,leaf.r/max(.42,leaf.a)));
}
`;
const shadowFragment=`#version 300 es
precision highp float;
`+leafMaskGL+`
void main(){
  if(foliage(tint.a)&&texture(leaves,tex).a<.41)discard;
}`;

const meshInputs=leafMaskGL+`
in vec3 world,normalHint;
uniform sampler2D atlas,irradiance;
uniform vec4 dinerRoom,gameRoom,shopRoom,lobbyRoom;
uniform vec4 vehicle;       // brake, active lights, siren, directional signal phase
uniform float signalPhase;
out vec4 frag;
vec3 signColor(float mode){
  float i=mode-10.;
  vec2 t=(vec2(mod(i,8.),floor(i/8.))+tex*vec2(.992,.97)+vec2(.004,.015))/vec2(8.,64.);
  return texture(atlas,t).rgb;
}
vec4 pools(vec3 p){
  vec2 coord=(p.xz+vec2(864,512))/1024.;
  return texture(irradiance,coord)*float(abs(coord.x-.5)<.5&&abs(coord.y-.5)<.5);
}
vec3 safeNormal(){
  vec3 v=cross(dFdx(world),dFdy(world));
  return v*inversesqrt(max(dot(v,v),1.e-20));
}
float nightfall(){return max(1.-day,.31*rain);}
`;

// Probes use inexpensive opaque lighting. They never read from their own
// render target or recursively draw reflections.
const reflectedFragment=`#version 300 es
precision highp float;
`+atmosphereGL+meshInputs+`
uniform float cut;
uniform vec4 pose;
void main(){
  float mode=floor(tint.a+.5);
  if(world.y<cut||mode==4.||mode==6.)discard;
  vec3 n=safeNormal();
  vec3 dir=world-eye;
  float l=length(dir);dir/=max(.001,l);
  float facing=max(0.,dot(n,light));
  vec3 col=tint.rgb;
  if(foliage(mode))col=leafColor();
  if(mode>=10.)col=signColor(mode);
  vec3 lit=mix(vec3(.166,.223,.319),vec3(.66,.719,.81),day)+facing*mix(vec3(.13),vec3(.67,.48,.27),day);
  float glow=0.;
  if(mode==1.||mode==8.||mode==-7.||mode==-8.||mode>=10.){
    col*=mode==8.?.65+.94*nightfall():1.18;
    glow=.76;
  }else{
    col*=lit;
    if(mode==-2.||mode==-12.||mode==-33.){
      vec2 w=mode==-33.?tex:vec2((world.x+world.z)*.45,world.y*.32);
      float win=step(.67,hash(floor(w)+pose.xy));
      col+=vec3(1.,.67,.328)*win*nightfall()*.78;
      col+=skyTint(reflect(dir,n))*.18;
    }
    if(world.y<6.)col+=pools(world).rgb*nightfall()*.37;
  }
  frag=vec4(aerial(col,dir,l)*.69,glow);
}`;

// Spokes and short nested fractures in pane space, shared by the outside
// glass and the view from the seat. Distances and line widths are in metres.
const windshieldGL=`
uniform vec4 fracture;
float crazing(vec2 p,float pixelWidth){
  vec2 q=p-fracture.xy;
  float r=length(q),reach=.115+.326*fracture.z;
  if(r>reach)return 0.;
  float sector=atan(q.y,q.x+.00001)*1.909859+.56;
  float id=floor(sector);
  float seed=hash(vec2(id,21.17));
  float kink=abs(fract(r*(9.+6.*seed))-.5);
  float lane=fract(sector)-.5+(seed-.5)*.5+.18*kink;
  float width=.00086+pixelWidth;
  float ray=1.-smoothstep(.00022,width,abs(lane)*r*.5236);
  ray*=1.-smoothstep(.31+.57*seed,.45+.55*seed,r/reach);
  float bands=r*(1.-lane*lane*.133)*19.+.11*seed;
  float web=1.-smoothstep(.00018,.91*width,abs(fract(bands)-.5)/19.);
  web*=(1.-smoothstep(.176,.49,r/reach))*step(.21,seed);
  float chip=1.-smoothstep(.002,.011,r);
  return max(chip,max(ray,.81*web))*sqrt(fracture.z)*min(1.,.0019/width);
}
`;

const cityFragment=`#version 300 es
precision highp float;
precision highp sampler2DShadow;
`+atmosphereGL+meshInputs+windshieldGL+`
in vec4 wear;
uniform sampler2DShadow nearMap,farMap;
uniform mat4 sm,fm,mirrorVP;
uniform samplerCube probe;
uniform sampler2D mirrorTex,interiors,rearView,display;
uniform vec4 pose;
uniform vec4 headlamp;
uniform vec4 playerLights;
uniform vec4 tailLight; // height, spacing, brake and reverse
uniform vec4 bowTrail[13];
uniform vec4 wash[2];    // active hydrant pools, x z radius strength
uniform float wakeKind;
uniform int hullCount;
uniform vec4 hulls[16];
uniform float patrol,mirrorPlane,mirrorEnabled;
uniform vec3 probePos;
uniform vec4 pointLight[6]; // closest traffic headlights and flashing light bars
uniform vec3 pointColor[6];
uniform float decalFade;
uniform float washPass;
uniform vec4 valet; // grit, foam, rinse and road height
uniform vec3 trim; // colour-shift finish, reverse and turn signal

float sunVisibility(vec3 n,float dist){
  vec3 a=(sm*vec4(world+n*.047,1.)).xyz*.5+.5;
  float border=max(abs(a.x-.5),abs(a.y-.5));
  float nearShade=1.;
  if(border<.496){
    a.z-=.00014;
    nearShade=.25*(textureOffset(nearMap,a,ivec2(-1,-1))+textureOffset(nearMap,a,ivec2(-1,1))+
                   textureOffset(nearMap,a,ivec2(1,-1))+textureOffset(nearMap,a,ivec2(1,1)));
    if(border<.42)return nearShade;
  }
  vec3 b=(fm*vec4(world+n*.155,1.)).xyz*.5+.5;
  float e=max(abs(b.x-.5),abs(b.y-.5));
  b.z-=.00037;
  float farShade=e>.499?1.:mix(texture(farMap,b),1.,smoothstep(.40,.493,e));
  return mix(nearShade,farShade,smoothstep(.42,.495,border));
}

vec3 mirror(vec3 ref,vec2 warp,float level){
  vec4 p=mirrorVP*vec4(world.x,mirrorPlane,world.z,1.);
  vec2 coord=(p.xy/max(.001,p.w))*.5+.5+warp;
  float edge=max(abs(coord.x-.5),abs(coord.y-.5));
  vec3 fallback=skyTint(ref);
  if(edge>.5||mirrorEnabled<.5)return fallback;
  vec3 rgb=textureLod(mirrorTex,coord,level).rgb/.69;
  return mix(rgb,fallback,smoothstep(.46,.5,edge));
}

${shoreGL}
// Signed distance to the froth band. The same wave crosses the wet
// sand and the shallows, keeping their shared edge free of a painted seam.
float tide(vec2 q){
  if(q.x<0.)return keyShore(q)-.912+.731*sin(dot(q,vec2(.394,.16))+time*1.86)
    +.462*sin(.14*q.x+.681*q.y-time*1.35)+.119*sin(2.214*q.x+3.16*q.y+time);
  float bend=1.187*sin(q.y*.0457)+.521*sin(q.y*.127)+.315*sin(q.y*.277);
  float edge=48.513+bend+1.173*sin(time*1.89+q.y*.097+sin(q.y*.137-time*.462))
    +.491*sin(q.y*.387+time*.931);
  return q.x-min(edge,50.424)+.211*sin(q.y*2.14+time*.797)+.144*sin(q.y*1.226-time*1.937);
}
// A short impulse followed by two concentric ripples. Each square has
// a separate launch time, centre and lifetime. Fade before pixel aliasing.
vec2 dropRing(vec2 q,float speed){
  vec2 cell=floor(q);
  float salt=hash(cell),u=fract(time*speed+salt);
  vec2 d=fract(q)-.5-vec2(fract(salt*7.674)-.5,fract(salt*17.31)-.5)*.36;
  float l=length(d),r=l-u*.39;
  float peak=sin(r*101.)*(1.-smoothstep(.007,.077,abs(r)));
  return d/max(.029,l)*(1.-u)*peak;
}
float turbulence(vec2 q,vec2 grain,inout vec2 slope){
  float best=1e6,along=0.,lengthSoFar=0.,speed=0.,age=1.;
  for(int i=1;i<13;i++){
    vec4 start=bowTrail[i-1], end=bowTrail[i];
    vec2 d=end.xy-start.xy,p=q-start.xy;
    float d2=dot(d,d);
    float t=sat(dot(p,d)/max(.00001,d2));
    vec2 offset=p-t*d;
    float r=dot(offset,offset);
    float len=sqrt(d2);
    if(r<best){
      best=r;along=lengthSoFar+len*t;
      age=mix(start.w,end.w,t);speed=mix(start.z,end.z,t);
    }
    lengthSoFar+=len;
  }
  float lateral=sqrt(best),foam=0.;
  float froth=textureLod(surface,q*.141+time*vec2(.018,-.054),0.).g;
  float churn=.76*grain.x+.45*grain.y+froth-.6;
  if(wakeKind>1.5&&wakeKind<2.5){
    float r=length(q-bowTrail[0].xy);
    vec2 radial=(q-bowTrail[0].xy)/max(.01,r);
    float wave=r*14.-time*5.8-grain.y;
    float rings=sin(wave)*exp(-r*1.19);
    slope+=radial*rings*(.88+speed);
    foam=.18*max(0.,rings)*(.58+speed);
    foam+=sat(1.21-abs(lateral-.34-along*.19)*3.7)*speed*(1.-age)*churn;
  }else{
    float scale=wakeKind>2.5?.568:1.;
    float span=scale*(.57+min(1.74,along*.39/scale))+.203*max(0.,along-5.*scale);
    float width=mix(.46,1.86,sat(along*.032))*(.72+.28*scale);
    float breakLine=lateral-span+width*.723*(churn-.342);
    float rim=1.-smoothstep(.081,width,abs(breakLine));
    float churned=1.-smoothstep(.49,1.66,abs(breakLine+width*1.36)/width);
    float wash=1.-smoothstep(.21,1.,lateral/(1.91*scale+along*.077));
    float stern=smoothstep(10.5*scale,12.7*scale,along);
    float push=smoothstep(.15,3.83*scale,along)*(1.-smoothstep(.51,1.,age));
    float drive=push*sqrt(speed);
    float fleck=textureLod(surface,q*vec2(.718,.564)-time*.051,0.).g;
    float bubbles=.31+smoothstep(.131,.767,fleck*.62+.38*grain.y);
    foam=bubbles*drive*(rim*(.456+churn)+churned*churn*.49+stern*wash*(.247+churn));
    float ripples=sin(breakLine*6.-time*3.77+grain.y*2.);
    slope+=vec2(ripples,grain.x-.5)*exp(-abs(breakLine)*.56)*drive;
  }
  return sat(foam)*smoothstep(.02,.28,churn+.076);
}

// Small rings at idle, spreading wake for other boats. Bend the foam
// through a turn with the estimated local curvature of their track.
float hullWash(vec2 q,float grain,inout vec2 slope){
  float froth=0.;
  for(int i=0;i<8;i++){
    if(i>=hullCount)break;
    vec4 h=hulls[2*i],v=hulls[2*i+1];
    vec2 delta=q-h.xy;
    if(dot(delta,delta)>2280.)continue;
    float x=dot(delta,vec2(h.w,-h.z));
    float z=dot(delta,h.zw);
    float d=length(vec2(x/v.x,z/v.y))-1.;
    float phase=d*11.-time*4.21+grain*3.;
    float ripple=sin(phase)*exp(-abs(d)*2.18);
    slope+=ripple*(vec2(x,z)/max(.01,length(delta)))*.44;
    float line=.335*max(0.,ripple)*smoothstep(.31,.656,grain);
    froth=max(froth,line);
    if(v.z<.024||z>v.y||z< -43.)continue;
    float a=v.y-z;
    float beam=abs(x+min(1.,abs(v.w)*6.97)*a*a*.0085);
    float wave=v.x*min(1.,a*.426)+.143*a;
    float edge=abs(beam-wave+.481*(grain-.5));
    float foam=1.-smoothstep(.03,.48+.036*a,edge);
    foam+=.64*smoothstep(1.68,2.,a/v.y)*(1.-smoothstep(.0,v.x+.06*a,beam));
    froth=max(froth,foam*(.33+grain)*smoothstep(.02,.25,v.z)*(1.-smoothstep(11.,41.,a)));
  }
  return froth;
}
vec3 sea(vec3 dir,float dist,float shade){
  vec2 q=world.xz;
  float phase=time*.041;
  vec4 t=texture(surface,q*vec2(.019,.034)+vec2(phase*.32,phase*.47));
  vec4 b=texture(surface,q.yx*vec2(.056,.019)-vec2(phase*.51,phase*.34));
  float nearWater=1.-smoothstep(10.,110.,dist);
  vec2 slope=t.gb-.5+vec2(.61,.73)*(b.rg-.5);
  slope.y+=.44*(t.r-.5);
  float wake=dist<159.?hullWash(q,t.g,slope):0.;
  if(wakeKind>.5&&distance(q,bowTrail[0].xy)<(wakeKind>1.5&&wakeKind<2.5?14.:94.))
    wake+=turbulence(q,vec2(t.g,b.r),slope);
  bool pond=world.y>.2&&normalHint.y<.5;
  float beach=smoothstep(49.,55.,q.x)*(1.-smoothstep(61.,103.,q.x))*(1.-smoothstep(407.,433.,abs(q.y)));
  bool isKey=q.y>425.&&q.x< -122.&&q.x> -346.&&q.y<538.;
  float margin=isKey?keyShore(q):q.x-49.;
  bool beachZone=isKey||q.x>43.&&abs(q.y)<421.;
  // Long waves come from the same four-corner samples as the boats. Short
  // capillary waves scatter the sun and break up reflected windows and piles.
  vec2 chop=slope*(.223+.123*nearWater+.097*rain);
  vec2 curl=texture(surface,q*vec2(.134,.073)+vec2(.026,-.021)*time).rg-.5;
  chop+=curl*(.067+.118*rain)*nearWater;
  if(rain>.05&&dist<21.){
    vec2 pulse=dropRing(q*1.94,1.83)+dropRing(q.yx*2.71+.117,2.24).yx;
    chop+=rain*.273*pulse*(1.-smoothstep(5.,21.,dist));
  }
  vec3 n=normalize(vec3(chop.x,pond?2.:1.,chop.y)+vec3(normalHint.x,0.,normalHint.z));
  vec3 ref=reflect(dir,n);
  float glint=max(0.,dot(ref,sun));
  float salt=t.b*.29+b.b*.25+b.g*.46;
  float grazing=pow(1.-sat(-dot(n,dir)),4.);
  float bed=wear.w;
  if(pond)bed=4.;
  else if(tex.x< -1.)bed=160.;
  else if(beachZone)bed=max(.0,margin);
  // Shallow sand, turquoise grass beds and the dark blue outer channel.
  vec3 bank=texture(surface,q*vec2(.00323,.00264)).rgb;
  float bottom=bed+11.6*(salt-.5)+26.*(bank.g-.5);
  if(isKey)bottom-=8.4;
  float channel=smoothstep(6.,146.,bottom);
  float reef=texture(surface,q*.004671).g;
  float shoal=smoothstep(.447,.765,reef+.061*sin(q.y*.39+q.x*.17))*
    (1.-smoothstep(45.,89.,bed))*smoothstep(2.,12.,bed);
  float dune=smoothstep(0.,14.,bed+3.7*salt-1.85);
  vec3 pool=mix(vec3(.109,.643,.618),vec3(.034,.541,.584),dune);
  pool+=vec3(.194,.128,.059)*(1.-dune)*max(.0,1.-smoothstep(0.,6.9,bed));
  pool=mix(pool,vec3(.011,.368,.348),shoal*.821);
  if(beachZone&&margin<8.){
    // Refracted rippled bottom shows through a thin green film, then
    // gives way to turquoise as the sand drops below the lip of the bar.
    vec2 floorUV=q+(.076+.31*sat(margin/3.))*slope;
    float grain=texture(surface,floorUV*.298).b;
    float ripple=.046*sin(dot(floorUV,vec2(12.47,3.84))+b.r*6.1+8.7*grain);
    float reach=margin+.881*(b.g-.5)+.423*(t.r-.5);
    vec3 sandy=mix(vec3(.815,.663,.41),vec3(.374,.736,.607),smoothstep(-1.1,2.3,reach));
    pool=mix(sandy*(.78+.392*grain+ripple),pool,smoothstep(-.1,6.1,reach));
  }
  vec3 col=mix(pool,vec3(.013,.173,.262),channel)*(.878+.238*t.r+.177*b.g);
  col*=mix(vec3(.111,.226,.311),vec3(.794,.954,.937),day);
  col*=mix(vec3(1.),vec3(.67,.74,.783),rain)*(.58+.42*shade);
  if(bed<26.&&nearWater>.0){
    vec2 plane=q+normalHint.xz*2.+.6*vec2(salt,-salt);
    vec3 a=texture(surface,plane*.197+vec2(.046,-.027)*time).rgb;
    vec3 b0=texture(surface,plane.yx*.143+vec2(-.018,.059)*time).rgb;
    float caustic=smoothstep(.015,.072,abs(.65*a.g+.35*b0.r-.497));
    col+=vec3(.306,.338,.226)*(1.-caustic)*smoothstep(.27,.71,b0.g)*
      (1.-smoothstep(2.,26.,bed))*nearWater*day*shade*(1.-rain);
  }
  vec3 reflected=mirror(ref,n.xz*vec2(.103,.216),.54+rain*.75);
  col=mix(col,reflected,.137+.714*grazing);
  col+=vec3(1.32,1.06,.691)*(.28*pow(glint,47.)+2.79*pow(glint,1160.))*(.38+.62*day)*shade*(1.-.86*rain);
  if(pond){
    float r=length(q-pose.xy);
    col+=nightfall()*vec3(.025,.216,.241)*(.75+.58*b.g);
    col+=vec3(.137,.151,.162)*sat(1.-abs(r-4.45)*.47)*sat(1.6*(b.g+t.b-.83));
    return col;
  }
  // The tops of storm waves and boat wash fall away into feathered bubbles.
  float foam=smoothstep(.314,.611,wear.y)*smoothstep(.418,.677,salt)*(.246+.704*rain);
  float lip=0.;
  if(beachZone&&margin> -4.31&&margin<51.){
    float shore=tide(q)+(t.g-.5)*.873;
    vec2 uv=q+time*(isKey?vec2(.173,.48):vec2(.79,.0));
    vec3 lace=texture(surface,(uv+.31*slope)*vec2(.47,.337)).rgb;
    float net=texture(surface,q*.231-.016*time+.116*curl).g;
    float frost=.482*lace.g+.235*b.r+.283*net;
    float inlet=shore+.61*(lace.r-.5)+.416*(net-.5);
    float lipLine=1.-smoothstep(.077,.393,abs(inlet));
    float fan=smoothstep(-.436,.216,inlet)*(1.-smoothstep(.313,2.71,inlet+.783*(b.g-.5)));
    foam+=lipLine*(.37+.63*lace.g)+fan*smoothstep(.393,.642,frost);
    if(isKey){
      float run=.707*margin+1.86*time+.671*sin(dot(q,vec2(.24,.31))+time*.492);
      float crest=smoothstep(.641,1.24,sin(run)+.671*(t.b-.47));
      float power=smoothstep(.343,.714,bank.g+.47*net-.216);
      foam+=.81*crest*power*smoothstep(.214,.714,frost)*(1.-smoothstep(3.,11.,margin));
    }else{
      vec2 w=waveTrain(q);
      lip=sin(w.x)-.247*cos(2.*w.x)+.218*sin(q.x*.876+q.y*.179+time*2.36);
      float bar=7.62+2.11*sin(.131*q.y)+2.97*sin(.0537*q.y)+4.11*(bank.b-.5);
      float trough=1.-smoothstep(2.4,10.24,abs(margin-bar)+.86*(b.b-.5));
      float collapse=smoothstep(.32,.913,w.y+(net-.54)*.791+.183*rain);
      float bore=beach*trough*collapse*smoothstep(.457,1.135,lip+.7*(frost-.419));
      float crest=beach*smoothstep(.69,1.08,w.y+.117*rain+.469*(b.g-.5))*
        smoothstep(.871,1.532,lip+.436*(lace.b-.4));
      foam+=bore*smoothstep(.24,.653,frost)*1.15+.532*crest;
      foam+=.385*beach*trough*smoothstep(.49,.641,frost)*smoothstep(.179,.91,lip)*collapse;
      foam*=1.-smoothstep(411.,419.,abs(q.y));
      col+=beach*vec3(.006,.117,.081)*day*sat(lip)*(.21+.79*collapse);
    }
  }
  if(breaker.w>.001){
    float u=breakAt(q),scale=crestPower(q);
    float line=u+1.6*(t.g-.5)+.268*sin(q.y*1.54+time);
    vec2 washUV=vec2(line,q.y)-vec2(time*.587,.31*sin(time+q.x));
    vec3 lace=texture(surface,washUV*vec2(.34,.296)).rgb;
    float fleck=lace.g*.396+salt*.43+t.b*.174;
    float rim=1.-smoothstep(.0,1.59,abs(line+.57+.47*(lace.r-.5)));
    float backwash=smoothstep(-.81,.24,line)*(1.-smoothstep(.247,3.37,line));
    float face=(1.-smoothstep(.0,3.8,abs(u+1.34)))*sat(scale*.56);
    col+=vec3(.008,.197,.117)*face*(.197+.863*day);
    foam+=(rim*smoothstep(.222,.574,fleck)+backwash*smoothstep(.464,.628,fleck))*sat(scale*.63);
  }
  vec2 shoreDelta=max(abs(q-vec2(75.75,-320.5))-vec2(15.75,13.84),vec2(0.));
  if(dot(shoreDelta,shoreDelta)<39.){
    float bank=length(shoreDelta);
    float edge=bank-.513*lip-.441*salt;
    float roll=.7+.3*sin(time*1.79+q.x*.51+q.y*.7);
    foam+=(1.-smoothstep(.6,3.91,edge))*smoothstep(.21,.67,t.g*roll+.37*b.g)*1.216;
    col*=.74+.26*smoothstep(.62,4.,bank);
  }
  vec3 spray=vec3(.84,.955,.966)*(.25+day*.78)*(.75+.25*shade)*(1.-rain*.21);
  return mix(col,spray,sat(foam*.95+wake));
}

float washAt(vec2 q,vec2 noise){
  float strength=0.;
  for(int i=0;i<2;i++){
    if(wash[i].w<=.001)continue;
    float d=distance(q,wash[i].xy)+dot(vec2(1.19,.381),noise-.5);
    float local=wash[i].w*(1.-smoothstep(wash[i].z-.66,wash[i].z,d));
    strength=max(strength,local);
  }
  return strength;
}
vec3 asphalt(vec3 albedo,vec3 dir,vec3 n,float dist,float mode,float shadow,vec3 lit){
  vec2 q=world.xz;
  vec4 t=texture(surface,q/12.74);
  vec4 grain=texture(surface,q/3.381+vec2(.16,.42));
  vec4 wide=texture(surface,q/39.98);
  // Two wheel tracks per lane. Fade wear as the lanes meet in a junction.
  vec2 axial=abs(fract(q/96.+.5)-.5)*96.;
  float lane=min(axial.x,axial.y),run=max(axial.x,axial.y);
  if(mode==-37.){lane=abs(tex.x-.5)*24.;run=35.;}
  float traffic=smoothstep(7.,16.,run)*(1.-smoothstep(7.55,9.,lane));
  float lateral=abs(fract((lane+.12)/4.07)-.5)*4.07;
  float track=(1.-smoothstep(.22,.8,abs(lateral-.82)+.22*(wide.g-.5)))*traffic;
  if(mode==-37.){
    lateral=abs(lane-2.468);
    track=(1.-smoothstep(.21,.86,abs(lateral-.811)+.17*(wide.g-.5)));
  }
  float rubber=0.,spill=0.,gutter=0.;
  if(mode!=-37.&&world.y<.09&&world.x<9.1&&run<23.){
    // Curved tyre paths meet the two straight approaches. Offset only the
    // rubber, never the lane boundaries or the collision grid.
    float turn=length(vec2(13.1)-axial)+.118*(wide.g-.5);
    float trace=abs(abs(turn-10.72)-.795);
    float bend=1.-smoothstep(10.1,14.7,run);
    float tracking=1.-smoothstep(.19,.53,abs(lateral-.78)+.21*(wide.g-.5));
    rubber=(1.-smoothstep(.091,.526,trace))*bend*(.49+.57*t.r);
    rubber+=.41*tracking*(1.-smoothstep(6.2,8.06,lane))*(1.-traffic);
    // Slow, oily queue marks, most visible behind the stop line.
    float stop=1.-smoothstep(1.56,6.81,abs(run-16.96));
    spill=stop*(1.-smoothstep(.186,1.041,lateral))*(.37+smoothstep(.38,.86,grain.r+.151*t.b));
  }
  if(mode!=-37.&&world.y<.09)gutter=smoothstep(7.81,8.94,lane)*traffic;
  float seam=(1.-smoothstep(.021,.079,abs(lateral-1.982+.047*t.g)))*traffic;
  float close=1.-smoothstep(30.,89.,dist);
  float aggregate=(grain.b-.5)*.59+(t.b-.5)*.38;
  float stain=(t.r-.5)*.226+(wide.r-.5)*.224+(t.g-.5)*.081;
  float weathered=aggregate+stain;
  float blacktop=1.075+weathered-.115*track-.34*close*seam-.177*rubber-.223*spill;
  vec3 baseColor=albedo*blacktop*mix(.504,1.,t.a);
  baseColor=mix(baseColor,vec3(.218,.191,.186)*(1.04+weathered),gutter*.52);
  if(mode==-5.){
    float grit=t.b*.41+grain.b*.47+t.r*.12;
    float chips=close*(.083*track+.073*rubber+.068*spill);
    float chipped=smoothstep(.119+chips,.311+chips,grit);
    vec3 paint=albedo*(.958+weathered*.411-.139*rubber-.079*track);
    baseColor=mix(vec3(.278,.271,.29)*blacktop,paint,.968*chipped*t.a);
  }
  float wetness=sat(wet*(.54+1.29*wide.r-.46*t.g+.47*gutter+.087*track)+.105*(1.-day));
  wetness=max(wetness,washAt(q,vec2(wide.r,grain.g)));
  float moisture=smoothstep(.34,.71,wetness);
  vec3 normal=normalize(vec3((t.gb-.5)*(.17-.12*moisture),1.).xzy);
  if(mode==-37.)normal=normalize(normal+vec3(n.x,0.,n.z)*sign(n.y));
  vec3 ref=reflect(dir,normal);
  float angle=pow(1.-sat(-dot(normal,dir)),3.);
  vec3 specLight=mix(vec3(.82,.872,.952),vec3(1.25,.781,.393),dusk);
  float facing=sat(dot(ref,sun)), gloss=pow(facing,17.+wetness*72.);
  vec3 col=baseColor*lit*(1.-wetness*.35);
  float spec=(.18+.38*wetness)*gloss+.24*pow(facing,137.);
  col+=specLight*spec*shadow*day*(1.-rain*.84)*(.71+aggregate+stain);
  if(wetness>.025){
    vec2 delta=vec2(normal.x*.06,normal.z*.32)+vec2(0,(grain.g-.5)*.021)*wet;
    vec3 image=mirror(ref,delta,mix(2.62,.79,moisture));
    col=mix(col,image,wetness*(.148+.476*angle));
  }
  // Reflect the active car's tail lamps about the road plane. Spread each
  // reflection along the projected eye ray and break it up on rough asphalt.
  // The lamps are hidden from the cube map with the rest of the player car.
  if(tailLight.y>.0&&dist<24.&&wet>.012){
    float h=tailLight.x-world.y,viewer=max(.10,eye.y-world.y);
    vec2 behind=headlamp.xy-2.389*headlamp.zw;
    vec2 v=eye.xz-behind;
    float back=smoothstep(.0,.92,-dot(v,headlamp.zw));
    float edge=clamp(h/max(.16,h+viewer),0.,.92);
    vec2 unit=vec2(-headlamp.w,headlamp.z);
    vec2 center=mix(behind,eye.xz,edge);
    vec2 sep=tailLight.y*unit*(1.-edge);
    vec2 view=v/max(.01,length(v));
    vec2 delta=q-center+vec2(grain.g-.5,grain.b-.5)*.18+t.gb*.108-.054;
    float intensity=.0;
    for(int i=-1;i<=1;i+=2){
      vec2 offset=delta+float(i)*sep;
      float side=dot(offset,vec2(view.y,-view.x)),along=dot(offset,view);
      float shape=sq(side/(.124+.137*wetness))+sq(along/(.39+.58*wetness));
      intensity+=(exp(-shape*1.78)+.22*exp(-shape*.246))*(i<0?playerLights.w:playerLights.z);
    }
    vec3 light=vec3(1.,.027,.01)*(.034+.498*nightfall()+tailLight.z*.93)+vec3(.58,.68,.774)*tailLight.w;
    col+=light*intensity*wetness*back*(.787+1.83*aggregate+stain)*(.81+.19*moisture);
  }
  col+=skyTint(ref)*.057*angle;
  return col;
}

// Give each bay a fixed box of interior space. Intersect an eye ray with
// the floor, ceiling, back and side planes behind the glass. The outer pane
// stays fixed as the furniture and internal partitions shift in parallax.
vec3 roomGlass(vec3 tint,vec3 dir,vec3 n,float dist,vec2 panes,float shadow){
  vec2 cell=floor(panes),b=fract(panes);
  vec2 footprint=min(vec2(.49),max(vec2(.0011),fwidth(panes)*.55));
  vec2 building=floor(pose.xy)*vec2(.73,1.321);
  vec2 apartment=vec2(floor(cell.x*.5),cell.y)+building;
  float unit=hash(apartment);
  float seed=hash(cell+building.yx+2.518);
  float floorSeed=hash(vec2(cell.y,building.x+building.y));
  float density=.644-.168*floorSeed+.078*smoothstep(29.,78.,world.y);
  float lamp=smoothstep(density-.014,density+.026,unit);
  float cosine=sat(dot(-dir,n)),fresnel=pow(1.-cosine,4.);
  vec2 glassUV=b;
  // One apartment can span two exterior lights. Its furniture continues
  // across the mullion instead of restarting with each individual pane.
  b.x=(b.x+mod(cell.x,2.))*.5;
  vec2 s=vec2(dot(dir,cross(Y,n)),dir.y)*vec2(.539,.788)/max(.061,cosine);
  vec2 t=(step(vec2(0.),s)-b)/mix(vec2(-1.),vec2(1.),step(vec2(0.),s))/max(abs(s),vec2(.0001));
  float deep=.807+.361*unit;
  float distanceToRoom=min(min(t.x,t.y),deep);
  vec2 q=b+s*distanceToRoom;
  float wall=1.-smoothstep(.82,1.,distanceToRoom/deep);
  float side=step(t.x,t.y)*wall;
  float top=(1.-step(t.x,t.y))*wall*step(.0,s.y);
  float bottom=wall-side-top;
  float edge=min(min(q.x,1.-q.x),min(q.y,1.-q.y));
  float strip=1.-smoothstep(.053,.128,abs(fract(distanceToRoom*2.117)-.483));
  strip*=smoothstep(.121,.169,min(q.x,1.-q.x));
  // Every pair of windows shares a tenant and light temperature. A blind
  // may be lowered in just one room. Fade the slats below pixel scale.
  vec3 kelvin=mix(vec3(1.,.593,.284),vec3(1.,.833,.566),floorSeed);
  kelvin=mix(kelvin,vec3(.68,.858,1.),smoothstep(.68,.769,seed*.214+floorSeed*.82));
  vec2 addressPoint=clamp(mix(q,b,.379),vec2(.014),vec2(.986));
  float type=hash(apartment.yx+vec2(7.717,.133));
  float id=16.+floor(type*15.998);
  if(mod(floor(unit*37.91),2.)>.5)addressPoint.x=1.-addressPoint.x;
  vec2 address=(vec2(mod(id,4.),floor(id/4.))+vec2(addressPoint.x,1.-addressPoint.y))/vec2(4.,8.);
  vec3 backdrop=textureLod(interiors,address,clamp(log2(max(1.,dist*.129)),0.,5.)).rgb;
  float near=1.-smoothstep(38.,152.,dist);
  float sill=mix(.246,.711,smoothstep(.0,.041,edge));
  vec3 room=mix(vec3(sill),backdrop*(1.41+.38*unit),near);
  room=mix(room,vec3(.172+.27*unit),side);
  room=mix(room,vec3(.055+.138*unit),bottom);
  room=mix(room,vec3(.436+.184*floorSeed+strip*1.231),top);
  float curtain=step(.611,seed)*(1.-smoothstep(.127+.64*unit,.157+.64*unit,1.-b.y));
  float slat=.5+.5*cos(166.7*b.y);
  room=mix(room,vec3(.38+.186*slat*(1.-smoothstep(.002,.023,footprint.y))),curtain);
  float reveals=(.68+.32*smoothstep(.023,.146,b.y))*(1.-.31*smoothstep(.76,.997,b.y));
  vec3 lightInside=room*kelvin*(.04+lamp*(.593+.311*seed)*nightfall());
  lightInside+=room*day*vec3(.124,.139,.161);
  vec3 ref=reflect(dir,n);
  ref.y+=(seed-.5)*.016;
  vec3 sky=skyTint(ref);
  vec3 shift=(world-probePos)*vec3(.014,.008,.014);
  vec3 ray=normalize(ref+clamp(shift,-.316,.316));
  vec3 city=textureLod(probe,ray,.562+.614*seed).rgb/.69;
  float horizon=1.-smoothstep(-.16,.49,ref.y);
  float proximity=(1.-smoothstep(32.,138.,dist))*(1.-smoothstep(14.,49.,world.y));
  sky*=mix(vec3(.364,.397,.46),vec3(.93,1.,1.),smoothstep(-.21,.093,ref.y));
  sky+=vec3(.166,.162,.143)*day*smoothstep(.11,.31,ref.y)*
    smoothstep(.431,.636,textureLod(surface,ref.xz/(.171+max(.0,ref.y))*.376+time*.00093,.72).r);
  vec3 reflected=mix(sky,city,(.379+.621*horizon)*(.274+.692*proximity));
  vec3 glass=tint*vec3(.364,.437,.502)*(.14+.945*day)*(.66+.391*seed);
  glass+=reflected*(.174+.148*day+.519*fresnel)*mix(vec3(.89,.927,1.04),tint,.221);
  glass+=lightInside*(.948-.69*fresnel);
  glass*=reveals*(.929+.071*shadow);
  vec2 border=min(glassUV,1.-glassUV);
  vec2 frame=vec2(.018,.039);
  vec2 cover=smoothstep(frame-footprint,frame+footprint,border);
  cover=mix(cover,vec2(.964,.922),smoothstep(.08,.32,footprint));
  float transom=1.-smoothstep(.009,.016+footprint.y,abs(b.y-.778));
  transom*=.344*step(.42,floorSeed)*(1.-smoothstep(.027,.061,footprint.y));
  vec3 frameColor=mix(vec3(.061,.096,.131),tint,.16)*(.22+.68*day);
  return mix(frameColor,glass,cover.x*cover.y*(1.-transom));
}

vec3 glazing(vec3 baseColor,vec3 dir,vec3 n,float dist,bool shop){
  float a=abs(n.x)>.75?world.z:world.x;
  float w=shop?2.18:1.78;
  vec2 pane=vec2(a/w,world.y/(shop?3.9:3.31));
  vec2 b=fract(pane),cell=floor(pane);
  float variety=hash(cell+floor(world.zx*.03125));
  float edge=min(min(b.x,1.-b.x),min(b.y,1.-b.y));
  float metal=1.-smoothstep(.009,.019,edge);
  vec3 ref=reflect(dir,n);
  ref.y+=(variety-.5)*.035;
  vec3 sky=skyTint(ref);
  // Parallax through glazing, with different blinds, mullions, ceiling strips
  // and interior color at each bay.
  vec2 side=vec2(dot(dir,cross(n,Y)),dir.y);
  vec2 back=b+side*.33/(.23+abs(dot(dir,n)));
  float ceiling=smoothstep(.69,.71,back.y);
  float floorMask=1.-smoothstep(.18,.245,back.y);
  float divider=1.-smoothstep(.015,.044,abs(fract(back.x*.81)-.5));
  float strip=step(.94,fract(back.y*2.83+variety))*(1.-step(.46,abs(fract(back.x)-.5)));
  float blind=step(.69,variety)*step(.3+variety*.42,b.y);
  vec3 interior=mix(vec3(1.,.691,.354),vec3(.66,.818,.909),step(.76,variety));
  float levels=.41+variety*.45+.24*ceiling+.37*strip-.29*floorMask-.21*divider-.24*blind;
  float lamps=shop?.83:step(.614,variety);
  float living=mix(lamps*levels,shop?.196:.029,day);
  float key=floor(tex.x*.5+.21);
  float slot=shop?(key>=64.?mod(key,16.):floor(hash(floor(pose.xy)+vec2(key,1.17*key))*15.999)):
    (world.y>25.?24.+floor(variety*7.99):16.+floor(variety*7.99));
  vec2 roomUV=shop?tex-vec2(key*2.,0.):b;
  if(shop&&mod(floor(key/16.),2.)>.5)roomUV.x=1.-roomUV.x;
  roomUV+=side*(shop?.143:.081)/(.6+abs(dot(dir,n)));
  roomUV=clamp(roomUV,vec2(.011),vec2(.989));
  vec2 address=(vec2(mod(slot,4.),floor(slot/4.))+vec2(roomUV.x,1.-roomUV.y))/vec2(4.,8.);
  vec3 detail=textureLod(interiors,address,clamp(log2(max(1.,dist*(shop?.093:.147))),0.,5.)).rgb;
  float visibility=1.-smoothstep(36.,100.,dist);
  vec3 room=detail*mix(vec3(.94,1.,1.18),interior,.18)*mix(shop?1.37:lamps*1.34+.083,shop?.553:.23,day);
  if(!shop){
    room*=.71+.27*hash(cell.yx+vec2(.1,.7));
    room*=1.-.36*blind;
  }else{
    // Fade towards the jamb and vary illumination across each premises.
    float border=min(roomUV.y,1.-roomUV.y);
    float strip=smoothstep(.01,.134,border);
    room*=mix(.59,.92,strip)*(.921+.125*hash(pose.xy+key));
    metal=.097;
  }
  vec3 col=baseColor*(.13+.28*day)*(.64+.32*variety);
  float fresnel=pow(1.-sat(dot(-dir,n)),3.);
  float street=1.-smoothstep(3.,23.,world.y);
  vec3 wallProject=normalize(ref+clamp((world-probePos)*.016,-.285,.285));
  vec3 nearby=textureLod(probe,wallProject,shop?.77:1.43).rgb/.69;
  vec3 reflection=mix(sky,nearby,street*(1.-smoothstep(32.,90.,dist))*.68);
  col+=reflection*((shop?.081:.137)+.347*fresnel+.159*day);
  if(shop){
    float sweep=abs(fract(a*.14+world.y*.097)-.313);
    col+=vec3(.052,.061,.079)*day*(1.-smoothstep(.083,.203,sweep))*fresnel;
  }
  col+=mix(interior*living,room,visibility)*(1.-fresnel*.39);
  col*=1.-.51*metal*(1.-smoothstep(60.,145.,dist));
  return col;
}

vec3 localLighting(vec3 n,vec3 dir,float dist,vec3 baseColor,float mode,vec4 lightMap){
  float night=nightfall();
  if(night<.01&&patrol<.01)return vec3(0.);
  vec2 d=world.xz-headlamp.xy;
  float range=dot(d,headlamp.zw);
  float across=dot(d,vec2(-headlamp.w,headlamp.z));
  float width=abs(across);
  // Two overlapping low beams. The upper cutoff keeps light on the
  // road and the bottom of vehicles without flooding whole facades.
  float throwDist=max(0.,range-2.04);
  float axis=.714+throwDist*.049;
  float spread=.51+throwDist*.152;
  vec2 power=across<0.?playerLights.xy:playerLights.yx;
  float beams=power.x*exp(-sq((width-axis)/spread))+.68*power.y*exp(-sq((width+axis)/spread));
  float pool=exp(-sq(width/(1.22+throwDist*.397)))*(.5*power.x+.5*power.y);
  float cutoff=1.-smoothstep(.587,1.438,world.y+range*.013);
  float cone=smoothstep(1.989,2.935,range)*(1.-smoothstep(8.4,41.,range))*cutoff;
  float nearRoad=exp(-sq((range-8.2)/7.4));
  vec3 diffuse=vec3(.556,.693,.873)*cone*(.21*pool+beams*(.68+.47*nearRoad))*(.52+.48*night);
  diffuse+=vec3(.065,.083,.118)*pool*cutoff*smoothstep(.4,2.7,range)*(1.-smoothstep(4.,16.,range));
  diffuse+=lightMap.rgb*(1.-smoothstep(4.,10.,world.y))*(.58+.55*max(n.y,0.));
  vec3 moving=vec3(0.);
  if(dist<82.&&(world.y<5.||distance(world.xz,lensOrigin.xz)<7.5))for(int i=0;i<6;i++){
    vec3 delta=pointLight[i].xyz-world;
    float d2=dot(delta,delta);
    float f=sat(1.-d2*pointLight[i].w);
    moving+=pointColor[i]*f*f*(.38+.62*sat(dot(n,delta*inversesqrt(d2+.01))));
  }
  float flash=patrol*(1.-smoothstep(.3,11.,length(d)));
  vec3 police=flash*mix(vec3(.261,.016,.01),vec3(.01,.053,.315),step(.5,fract(time*3.)));
  return ((diffuse*night+moving)*(.224+.71*baseColor)+police)*(mode==-1.?.78:1.);
}
`;

const shadedFragment=cityFragment+`
float crackedPane(float dist){
  if(fracture.z<=.0||wear.z>-.29||abs(wear.x)>.79||wear.y<fracture.w-.026)return 0.;
  return crazing(vec2(wear.x,(wear.y-fracture.w)*1.47),dist*.00045);
}
void main(){
  vec3 n=safeNormal(),dir=world-eye;
  float dist=length(dir);
  dir/=max(dist,.001);
  if(dot(normalHint,normalHint)>.01){
    vec3 smoothN=normalize(normalHint);
    float gloss=.925*(1.-.62*smoothstep(.074,.62,wear.w));
    n=normalize(mix(n,smoothN*sign(dot(n,smoothN)),gloss));
  }
  float mode=floor(tint.a+.5);
  vec3 albedo=tint.rgb, rgb=albedo;
  float emission=0.;
  if(immersion>.0){
    float depth=max(0.,-world.y-.42);
    vec3 fog=seaFog(dir);
    vec2 coords=world.xz+vec2(.59,.38)*world.y;
    vec2 grit=texture(surface,coords*.122+time*vec2(-.017,.029)).rg-.5;
    vec2 uv=coords+grit*.496+time*vec2(.251,-.16)-sun.xz*world.y*.47;
    float j=texture(surface,uv*.126+vec2(.001,.018)*time).g;
    float h=texture(surface,uv.yx*vec2(.172,.149)-vec2(.014,.023)*time).r;
    float ridge=abs(j*.58+h*.42-.499);
    float caustic=pow(1.-smoothstep(.001,.088,ridge),2.);
    float near=1.-smoothstep(9.,25.,dist);
    if(mode==4.){
      // Refracted sky inside the cone. Outside it, grazing rays see the dark
      // underside of the surface, with rippled highlights and the hull above.
      vec3 lensN=normalize(vec3(normalHint.x+.26*grit.x,1.,normalHint.z+.26*grit.y));
      float through=smoothstep(.557,.748,dot(dir,lensN));
      vec3 ray=normalize(dir+lensN*.29);
      float sunspot=pow(sat(dot(ray,sun)),239.)*day*(1.-rain);
      rgb=mix(fog*(1.097+grit.r*.361),skyTint(ray)*vec3(.498,.839,.941),through);
      rgb+=vec3(.914,.988,.971)*(sunspot*2.34+caustic*.136*through);
      emission=sunspot;
    }else{
      if(mode==-27.){
        vec3 detail=texture(surface,world.xz*.661).rgb;
        float sand=sin(world.x*12.041+world.z*6.391+sin(world.z*.784)*2.9+j*1.241);
        rgb=mix(albedo,vec3(.278,.456,.313),smoothstep(.467,.82,grit.x+.423));
        rgb*=.813+.302*detail.r+.054*sand;
        // Close sand carries a softened contact shadow below the swimmer.
        vec2 shade=world.xz-subject.xz+sun.xz*.246;
        rgb*=1.-.43*exp(-dot(shade,shade)*1.58)*near;
      }
      float ndl=.378+.625*sat(dot(n,normalize(vec3(sun.x*.46,.827,sun.z*.46))));
      vec3 direct=mix(vec3(.173,.288,.392),vec3(1.206,1.137,1.113),day);
      // A warm, narrow shoulder lamp recovers colour near the diver,
      // particularly after dusk. Far objects still lose reds first.
      float cone=smoothstep(.735,.978,dot(dir,basis[2]))*exp(-dist*.127);
      float front=.36+.64*sat(dot(n,-dir));
      float lamp=(1.-.717*day)*cone*(.67+front*.538);
      vec3 water=vec3(.177,.574,.647);
      vec3 diffuse=vec3(.163,.312,.342)*(.48+.52*day);
      diffuse+=direct*ndl*(.666+caustic*near*.487)*(1.-.306*rain);
      diffuse+=lamp*vec3(1.429,1.198,1.003);
      vec3 color=rgb*diffuse;
      if(mode==-29.){
        float speckles=texture(surface,world.xz*3.695+world.y*1.29).g;
        color*=.857+.422*speckles;
        color+=albedo*vec3(.447,.218,.119)*(.418+.582*day);
      }
      if(mode==-15.)color+=vec3(.87,.717,.391)*pow(sat(dot(reflect(dir,n),sun)),22.);
      if(mode==1.||mode==8.){color=albedo*1.47;emission=.82;}
      vec3 atten=exp(-vec3(.083,.034,.021)*(dist+.28*depth));
      rgb=mix(fog,color,atten);
      rgb+=.071*water*pow(sat(1.-abs(dot(n,dir))),3.)*near;
    }
    float haze=1.-exp(-dist*(.031+rain*.029));
    vec3 filtered=mix(rgb,fog,haze);
    filtered=mix(filtered,fog,smoothstep(16.,32.,dist));
    frag=vec4(max(filtered,vec3(0.))*.69,emission);return;
  }
  if(mode==-26.){
    float f=1.-sat(abs(dot(n,dir)));
    float a=texture(surface,world.xz*.714+vec2(world.y*.21-time*1.574,time*.5)).g;
    vec3 col=mix(vec3(.51,.752,.86),vec3(.97,.988,1.),sat(f*.7+a*.79));
    col*=mix(vec3(.41,.55,.72),vec3(1.07),day);
    float scattered=step(.83,albedo.r);
    frag=vec4(col*.69,mix(.14+.48*a+.18*f,.58+.36*a,scattered));return;
  }
  if(mode==-30.){
    // Integrate a transparent arc at speed instead of showing a rapidly
    // aliasing solid blade in the windscreen.
    vec2 p=tex*2.-1.;
    float r=length(p);
    if(r>1.||r<.156)discard;
    float a=atan(p.y,p.x);
    float pass=.42+.39*cos(3.*a-time*17.+r*.6)+.12*cos(6.*a-time*34.+r*.6);
    vec3 col=mix(albedo,vec3(.941,.876,.706),smoothstep(.787,.83,r));
    float tips=smoothstep(.781,.879,r);
    float opacity=(.119+.151*pass+.122*tips)*(1.-smoothstep(.96,1.,r));
    if(albedo.b>albedo.r+.022){
      // With a longer disc the blade roots occupy more of each turn.
      // A swept exposure leaves three soft silhouettes and two tip bands.
      float sweep=cos(3.*a-time*14.1-.186*r*r);
      float blade=smoothstep(.531,.984,sweep);
      float strobe=smoothstep(.858,.874,r)*(1.-smoothstep(.902,.924,r))+smoothstep(.976,.981,r);
      col=mix(albedo,vec3(1.,.762,.127),strobe);
      opacity=(.061+.39*blade/(.81+r)+.07*strobe+.146*pow(1.-r,2.))*(1.-smoothstep(.991,1.,r));
    }
    frag=vec4(col*(.183+.456*day),opacity);return;
  }
  if(mode==-23.){
    float edge=pow(1.-sat(abs(dot(n,dir))),3.);
    vec3 ref=reflect(dir,n);
    vec3 shine=textureLod(probe,ref,.86).rgb/.69;
    shine+=vec3(1.,.814,.554)*day*(1.-rain)*pow(sat(dot(ref,sun)),273.);
    float chip=crackedPane(dist);
    frag=vec4(mix(shine*.88+albedo*.125,vec3(.81,.9,.93),chip)*.69,.203+.47*edge+.33*chip);
    return;
  }
  if(mode==-16.){
    vec2 uv=vec2(1.-tex.x,1.-tex.y);
    frag=vec4(texture(rearView,uv).rgb*vec3(.83,.91,.94)+vec3(.018,.031,.038),.04);
    return;
  }
  if(mode==-17.){
    vec3 screen=texture(display,tex).rgb;
    frag=vec4(screen*(.67+.117*nightfall()),.12*smoothstep(.51,1.,screen.g));
    return;
  }
  // Left and right soles share one mesh. The fractional material
  // channel carries pressure and fade without a draw call per step.
  if(mode==-43.||mode==-44.){
    float opacity=sat((tint.a-mode)*2.5);
    float mask=0.;
    if(mode==-44.){
      float r=length(tex);
      mask=1.-smoothstep(.017,.089,abs(r-.854));
      mask+=.631*(1.-smoothstep(.014,.071,abs(r-.536)));
    }else{
      float heel=length((tex-vec2(.028,-.566))*vec2(1.78,2.716));
      float toe=length((tex-vec2(-.034,.434))*vec2(1.468,1.956));
      float arch=length((tex-vec2(.218,-.137))*vec2(2.548,2.01));
      float outline=min(min(heel,toe),arch);
      float aa=clamp(fwidth(outline),.045,.286);
      float blocks=smoothstep(.256,.483,abs(fract(9.*tex.y-.571*abs(tex.x))-.5));
      float tread=1.-.386*blocks*(1.-smoothstep(.06,.29,fwidth(tex.y)));
      mask=tread*(1.-smoothstep(.929-aa,.971+aa,outline));
    }
    frag=vec4(rgb*.69*mix(.245,1.,day),mask*opacity*decalFade);return;
  }
  if(mode==6.||mode==-13.||mode==-14.){
    float fade=1.-smoothstep(.256,.519,length(tex-.5));
    if(mode==-13.){
      float ribs=smoothstep(.17,.27,abs(fract(tex.x*4.)-.5));
      float film=.68+.32*ribs*(1.-smoothstep(.032,.16,fwidth(tex.x)));
      fade=(1.-smoothstep(.34,.5,abs(tex.x-.5)))*.626*film*tex.y;
    }
    frag=vec4(rgb*.69,fade*decalFade);
    return;
  }
  float height=clamp(.5+.48*n.y,0.,1.);
  float shadow=sunVisibility(n,dist);
  float incidence=max(dot(n,light),0.);
  vec4 lightMap=pools(world);
  vec3 shadeColor=mix(vec3(.456,.559,.691),vec3(.52,.501,.609),dusk);
  vec3 bounce=mix(vec3(.457,.39,.326),vec3(.532,.337,.235),dusk);
  vec3 direct=mix(vec3(.703,.649,.556),vec3(1.02,.584,.245),dusk);
  vec3 ambient=mix(bounce,shadeColor,height)*(.77+.27*height);
  ambient=mix(vec3(.135,.181,.261)*(.58+.46*height),ambient,day);
  ambient+=rain*day*vec3(.082,.09,.099);
  vec3 sunlight=mix(vec3(.123,.159,.222),direct,day)*(1.-rain*.8);
  vec3 lit=ambient+sunlight*incidence*shadow;
  // The counter lamps are on at noon as well as at night. The shell casts
  // a real shadow. A row of low warm lights models the short throw inside.
  vec2 room=world.xz-dinerRoom.xy;
  if(world.y>.134&&world.y<3.506&&all(lessThan(abs(room),dinerRoom.zw))){
    vec3 pendant=vec3(2.314*round(room.x/2.314)-room.x,2.392-world.y,-2.17-room.y);
    float illumination=max(0.,dot(n,normalize(pendant+vec3(.001))));
    float spots=(1.-smoothstep(.7,3.1,length(pendant)))*(.28+.68*illumination);
    float rail=exp(-1.52*abs(room.y+2.273));
    float wall=smoothstep(4.,6.12,-room.y)+smoothstep(10.7,14.,abs(room.x));
    lit=ambient*.52+vec3(1.,.787,.582)*(.431+spots*.59+.128*wall+.106*height)
       +vec3(.091,.017,.009)*rail+sunlight*incidence*shadow*.571;
  }
  vec2 aisle=world.xz-shopRoom.xy;
  if(world.y>.135&&world.y<3.464&&all(lessThan(abs(aisle),shopRoom.zw))){
    vec2 units=vec2(4.136,3.774);
    vec2 across=round(aisle/units)*units-aisle;
    vec3 bulb=vec3(across.x,3.22-world.y,across.y);
    float overhead=max(0.,dot(n,normalize(bulb+vec3(.001))));
    float spots=1.-smoothstep(.85,3.91,length(bulb));
    float rail=smoothstep(4.72,6.27,abs(aisle.y));
    lit=ambient*.39+vec3(1.,.876,.733)*(.446+.166*height+
       (.124+.428*overhead)*spots)+vec3(.052,.11,.136)*rail+sunlight*incidence*shadow*.47;
  }
  vec2 lobby=world.xz-lobbyRoom.xy;
  if(world.y>.136&&world.y<4.021&&all(lessThan(abs(lobby),lobbyRoom.zw))){
    vec3 pendant=vec3(.47-lobby.x,3.06-world.y,8.28*round(lobby.y/8.28)-lobby.y);
    float incidenceLamp=max(0.,dot(n,normalize(pendant+vec3(.001))));
    float spots=(1.-smoothstep(.55,4.73,length(pendant)))*(.25+.6*incidenceLamp);
    float accent=smoothstep(4.,6.75,-lobby.x);
    float windows=smoothstep(1.,6.5,lobby.x);
    lit=ambient*.39+vec3(1.,.81,.636)*(.442+.174*height+.566*spots+.196*accent)
       +vec3(.077,.143,.155)*windows*day+sunlight*incidence*shadow*.53;
  }
  vec2 hall=world.xz-gameRoom.xy;
  bool arcade=world.y>.138&&world.y<4.01&&all(lessThan(abs(hall),gameRoom.zw));
  if(arcade){
    float lamp=1.-smoothstep(.45,2.86,length(hall));
    float rim=sin(hall.y*1.36)*.5+.5;
    vec3 wash=mix(vec3(.34,.13,.26),vec3(.11,.21,.49),rim);
    vec3 spotlight=vec3(1.09,1.131,1.19)*lamp*(.45+.433*height);
    lit=ambient*.27+vec3(.188,.121,.213)+wash+spotlight;
  }
  float occlusion=lightMap.a*(1.-smoothstep(.13,1.28,world.y))*.45;
  float night=nightfall();
  vec3 ref=reflect(dir,n);
  float facing=sat(dot(ref,sun));
  float fresnel=pow(1.-sat(dot(-dir,n)),3.);
  if(mode>=9.5){
    vec3 paint=signColor(mode);
    rgb=paint*mix(.74+.39*lit,vec3(1.17),night*.9);
    if(world.y<1.27)rgb=paint*(.87-.29*night);
    emission=night*smoothstep(.46,.98,max(rgb.r,max(rgb.g,rgb.b)))*.68;
  }else if(mode==-22.){
    float d=length(world.xz-pose.xy);
    float v=d>3.2?-d:d;
    vec3 b=texture(surface,vec2(v*.334-time*.31,world.y*.314+time*.061)).rgb;
    float ripple=smoothstep(.29,.66,b.g);
    rgb=mix(vec3(.199,.587,.669),vec3(.872,.994,1.),.23+.65*ripple);
    rgb=mix(rgb,skyTint(ref),.161+.181*fresnel);
    rgb*=mix(vec3(.218,.894,1.15),vec3(.79)+.29*lit,day);
    emission=smoothstep(.49,.77,b.r)*night*.92;
  }else if(mode==4.){
    rgb=sea(dir,dist,shadow);
    emission=max(0.,rgb.r-1.1);
  }else if(mode==1.||mode==8.){
    float intensity=mode==1.||arcade?1.:night;
    rgb=albedo*mix(lit,vec3(1.12+intensity*night*.58),intensity);
    emission=intensity*(.47+.51*night);
  }else if(mode==-39.){
    // Lens behind a square LED matrix. An integer grid avoids smearing a
    // tiny font atlas across the lens when viewed at an angle.
    const int walk[15]=int[15](0,24,60,24,112,504,1646,1763,224,240,408,396,1804,3086,0);
    const int hold[15]=int[15](0,192,720,724,724,724,1020,1020,3068,4092,2044,1016,504,496,0);
    const int digit[45]=int[45](4,12,4,4,4,4,4,4,14,14,17,1,1,2,4,8,16,31,14,17,1,2,6,1,1,17,14,2,6,10,18,18,31,2,2,2,31,16,16,30,1,1,1,17,14);
    int code=int(.5+100.*fract(signalPhase));
    bool go=code==10,flash=code>0&&code<10;
    vec2 uv=tex*vec2(21.,15.);
    ivec2 pixel=ivec2(uv);
    int row=clamp(pixel.y,0,14),col=pixel.x-(flash?0:4);
    int mask=go?walk[row]:hold[row];
    bool on=(col>=0&&col<12)&&((mask>>clamp(11-col,0,11))&1)==1;
    if(flash&&col>=14&&col<19&&row>=3&&row<12){
      mask=digit[clamp(9*(code-1)+row-3,0,44)];
      on=((mask>>(18-col))&1)==1;
    }else if(flash&&fract(time*1.77)>.67)on=false;
    float bulbs=1.-smoothstep(.356,.485,length(fract(uv)-.5));
    float shine=on?mix(.813,.354+bulbs*.71,1.-smoothstep(.28,1.,fwidth(uv.y))):0.;
    rgb=albedo*lit+(go?vec3(1.21,1.47,1.48):vec3(1.65,.37,.04))*shine;
    emission=.79*shine;
  }else if(mode<=-9.&&mode>=-11.){
    float phase=-mode-9.;
    float on=1.-step(.5,abs(phase-signalPhase));
    rgb=albedo*(.108+on*1.37);emission=on;
  }else if(mode==-24.||mode==-25.){
    vec2 d=world.xz-pose.xy;
    float x=dot(d,vec2(pose.z,-pose.w));
    float on=mode==-24.?trim.y:max(step(1.5,trim.z),step(.18,trim.z*x));
    rgb=albedo*((.116+.265*day)+on*1.623);
    emission=on*(1.-wear.w);
  }else if(mode==-7.||mode==-8.){
    float on=mode==-7.?(.76+night*.29+vehicle.x*1.17):(.61+night*.81)*vehicle.y;
    rgb=albedo*(on+.13*day);
    emission=min(1.,on*on*1.26)*(1.-wear.w);
  }else if(mode==-33.){
    rgb=roomGlass(albedo,dir,n,dist,tex,shadow);
    rgb+=vec3(1.196,.891,.586)*shadow*pow(facing,363.)*(1.-rain);
    emission=night*smoothstep(.531,1.12,max(rgb.r,rgb.b))*.513;
  }else if(mode==-2.||mode==-12.){
    rgb=glazing(albedo,dir,n,dist,mode==-12.);
    rgb+=vec3(1.28,.97,.541)*shadow*pow(facing,296.)*(1.-rain);
    emission=night*smoothstep(.66,1.16,max(rgb.r,rgb.b))*.69;
  }else if(mode==3.||mode==-5.||mode==-37.){
    rgb=asphalt(albedo,dir,n,dist,mode,shadow,lit);
  }else if(mode==-40.||mode==-41.||mode==-42.){
    // Diffuse light wraps around the cheek and knuckles. Light reflected
    // from the ground keeps a face readable under an awning or a hat.
    float near=1.-smoothstep(7.,21.,dist);
    float face=sat(dot(n,-dir));
    float wrap=sat((dot(light,n)+.42)*.704)-incidence;
    vec3 fill=mix(vec3(.092,.102,.139),vec3(.218,.171,.146),day);
    fill*=near*(.48+.52*face)*(1.-.879*shadow*incidence);
    float edge=pow(1.-face,2.61)*(.27+.73*height);
    if(mode==-40.){
      vec3 soft=lit+fill+vec3(1.,.672,.52)*sunlight*max(.0,wrap)*shadow*.86;
      float sheen=pow(facing,24.)*shadow*day;
      rgb=albedo*soft+vec3(1.,.802,.699)*(.117*sheen+.035*edge*near);
      rgb+=vec3(.083,.035,.017)*edge*shadow*day*sat(dot(light,dir));
    }else if(mode==-41.){
      // Attached to the local model so texture does not swim when turning.
      vec2 weave=vec2(wear.x+.573*wear.z,wear.y-.267*wear.z);
      float yarn=texture(surface,weave*2.34).b-.5;
      rgb=albedo*(lit+fill*.61)*(1.+yarn*.102*near);
      rgb+=vec3(.115,.126,.147)*edge*(.33+.67*day)*near;
    }else{
      rgb=albedo*(lit+fill*.76)+vec3(.144,.126,.118)*(.56*edge+pow(facing,13.)*shadow)*near*(.26+.74*day);
    }
  }else if(mode==-38.){
    // Staggered domes catch light on the upper-left of each plate.
    vec2 grid=world.xz*17.97;
    vec2 local=fract(grid)-.5;
    float near=1.-smoothstep(.38,1.14,max(fwidth(grid.x),fwidth(grid.y)));
    float r=length(local);
    float dome=(1.-smoothstep(.157,.276,r))*near;
    float spec=sat(.5-dot(local,sun.xz)*2.61);
    float rim=smoothstep(.15,.21,r)*(1.-smoothstep(.226,.323,r))*near;
    vec3 matColor=albedo*(.928+.156*texture(surface,world.xz*.52).b);
    rgb=matColor*lit*(1.-rim*.39+(.91*spec-.326)*dome);
    rgb+=dome*spec*.156*day*shadow;
  }else if(mode==-35.){
    // Concentrated specular response from both fluorescent rails. A
    // bright perimeter lets the player see the steel against the artwork.
    vec3 chrome=textureLod(probe,ref,1.33).rgb;
    float edge=pow(1.-sat(dot(-dir,n)),1.67);
    float band=max(0.,1.-abs(ref.y-.261)*3.22);
    rgb=vec3(.578,.819,1.03)*(.551+.54*sat(ref.y)+edge*2.32)+chrome*.385
       +vec3(1.212,.973,.624)*band;
    emission=.201+edge*.579;
  }else if(mode==2.||mode==-1.||mode==-15.){
    bool enamel=mode==-1.;
    bool chrome=mode==-15.||(mode==2.&&albedo.r>.54);
    bool glass=!enamel&&!chrome;
    vec3 local=world-probePos;
    vec3 sampleDir=normalize(ref+local*.034);
    // Small droplets catch the sky on enamel and windshield glass. Anchor
    // the pattern to the body frame so it travels with the vehicle.
    float beads=.0;
    float sprayRain=max(rain,valet.z);
    if(!chrome&&sprayRain>.01&&dist<10.){
      vec2 d=world.xz-pose.xy;
      vec2 uv=vec2(dot(d,vec2(pose.z,-pose.w)),dot(d,pose.wz));
      uv+=world.y*vec2(.417,.805);
      vec2 cell=uv*vec2(54.,39.);
      float seed=hash(floor(cell));
      vec2 q=fract(cell)-.5+vec2(.22*sin(seed*115.),.19*cos(seed*47.));
      float diam=.039+.152*seed;
      beads=sprayRain*(1.-smoothstep(diam*.54,diam+.032,length(q)))*
        (1.-smoothstep(4.2,10.,dist))*smoothstep(.43,.744,seed);
      sampleDir=normalize(sampleDir+beads*vec3(q.x,q.y,-q.x)*2.3);
    }
    vec3 environment=textureLod(probe,sampleDir,glass?.32:chrome?.76:.46).rgb/.69;
    environment=mix(environment,skyTint(ref)*(.44+.38*sat(ref.y+.1)),smoothstep(18.,115.,length(local)));
    float glint=pow(facing,434.)+.21*pow(facing,40.);
    float specular=1.18*glint*shadow*day*(1.-rain);
    // Multi-layer interference pigments travel toward a second hue at
    // grazing angles. Keep the darker tint on the lower body panels.
    if(enamel&&trim.x>.5){
      float u=smoothstep(.07,.873,1.-sat(-dot(n,dir))+.124*dot(n,light));
      vec3 side=trim.x<1.5?vec3(.107,.164,.554):trim.x<2.5?vec3(1.,.479,.064):trim.x<3.5?vec3(.708,.087,.469):trim.x<4.5?vec3(1.,.786,.189):trim.x<5.5?vec3(.078,.872,.693):trim.x<6.5?vec3(1.,.201,.097):trim.x<7.5?vec3(.169,.89,.896):trim.x<8.5?vec3(1.,.934,.413):vec3(1.,.492,.274);
      float v=clamp(max(albedo.r,max(albedo.g,albedo.b))*1.628,.13,1.);
      albedo=mix(albedo*1.13,side*v,u);
      float flake=texture(surface,world.xz*1.82+world.y*vec2(.97,1.17)).b;
      specular+=max(0.,flake-.613)*4.16*day*shadow*pow(sat(dot(n,light)),4.);
    }
    vec3 pearl=pow(max(albedo,vec3(.001)),vec3(.76));
    if(enamel){
      rgb=albedo*lit*(.66+.34*height);
      rgb+=pearl*(.05+.195*pow(sat(dot(light,reflect(dir,n))),8.))*day*shadow;
      rgb+=environment*(.163+.52*fresnel)*(.65+.35*height);
      rgb+=environment*pearl*.14;
      rgb*=.71+.29*smoothstep(.1,.58,world.y);
    }else if(glass){
      rgb=albedo*lit*.34+environment*(.313+.56*fresnel);
    }else{
      rgb=albedo*lit*.446+environment*(.56+.36*fresnel)*(.081+.91*albedo.r);
    }
    rgb+=vec3(1.22,.96,.649)*specular*(chrome?.48+.52*albedo.r:1.);
    rgb+=vec3(.191,.21,.233)*beads*(.54+.46*day);
    if((valet.x+valet.y)>.009&&dist<49.){
      // Salt, road spray and foam are anchored to the door sills. The
      // highest concentration is just aft of the driven wheels.
      vec2 delta=world.xz-pose.xy;
      vec2 panel=vec2(dot(delta,vec2(pose.z,-pose.w)),dot(delta,pose.wz));
      float level=world.y-valet.w;
      vec2 uv=vec2(panel.y+.673*panel.x,level+.363*panel.x);
      vec3 grit=texture(surface,uv*vec2(.274,.699)).rgb;
      vec3 streak=texture(surface,uv*vec2(.819,1.413)).rgb;
      float kick=1.-smoothstep(.071,.86,abs(abs(panel.y-.282)-1.303));
      float dirt=1.-smoothstep(.02,.783+.281*kick+.513*grit.g,level);
      float sand=smoothstep(.291,.754,.568*grit.g+.387*streak.r+.244*streak.b);
      float coat=sat(valet.x*(dirt*(.326+.979*sand)+.12*grit.r))*(1.-smoothstep(28.,49.,dist));
      rgb=mix(rgb,vec3(.487,.326,.185)*lit*(.717+.582*grit.r),coat);
      if(valet.y>.001){
        float along=world.z-pose.y;
        float mask=washPass==0.?1.:smoothstep(-.471,.864,
          sign(washPass)*(along-(abs(washPass)-10.))+.331*(streak.b-.5));
        vec2 pool=texture(surface,uv*vec2(1.27,.379)+vec2(0.,.211*time)).gb;
        float trail=.33*streak.g+.218*grit.r+.31*pool.x+.168*pool.y;
        float film=smoothstep(.324,.631,trail);
        float specks=smoothstep(.614,.757,streak.g+.121*grit.b);
        rgb=mix(rgb,(lit*.586+.261+.118*specks)*vec3(.828,.969,1.),mask*sat(valet.y*(.22+film*.771+specks*.274)));
      }
    }
    emission=smoothstep(.72,1.53,specular);
    if(glass){
      rgb=mix(rgb,vec3(.76,.871,.92)*(.65+.51*day),crackedPane(dist));
    }else if(wear.w>.041&&dist<36.){
      // Scrapes stay attached to the deformed panel. Alternating short
      // abrasions cut through the paint into primer and bare alloy.
      vec2 p=vec2(abs(wear.z)>1.82?wear.x:wear.z,wear.y+.074*wear.x+.038*wear.z);
      p.y+=.25*max(0.,abs(wear.z)-1.44);
      vec3 grit=texture(surface,p*vec2(.79,3.6)).rgb;
      vec2 cuts=p*vec2(5.6,74.);
      float seed=hash(floor(cuts));
      float line=abs(fract(cuts.y)-.5+(grit.g-.5)*.32);
      float scratch=(1.-smoothstep(.035,.209,line))*smoothstep(.43,.76,seed);
      float edge=smoothstep(.11,.91,wear.w);
      float exposed=scratch*smoothstep(.26,.68,grit.b+.154*edge);
      float scuff=smoothstep(.049,.28,wear.w)*(1.-smoothstep(18.,36.,dist));
      vec3 metal=mix(vec3(.113,.111,.122)*lit,vec3(.33,.35,.383)*lit+environment*.082,exposed);
      float amount=scuff*min(.88,.63*exposed+edge*(.226+.173*grit.r));
      // Crushed paint loses its mirror finish even between gouges.
      rgb/=1.+scuff*edge*.65*max(rgb.r,max(rgb.g,rgb.b));
      rgb=mix(rgb,metal,amount);
      emission*=(1.-amount)*(1.-.79*edge);
    }
  }else{
    if(mode==7.||mode==5.){
      vec2 s=world.xz;
      vec3 detail=texture(surface,s/5.64).rgb-.5;
      float grain=texture(surface,s/2.62).b-.5;
      if(mode==7.){
        vec2 grid=abs(fract(s*vec2(.667,.5)+detail.g*.0018)-.5);
        float joint=max(grid.x,grid.y);
        float tile=hash(floor(s*vec2(.667,.5)))-.5;
        float seams=(1.-smoothstep(14.,51.,dist))*(1.-smoothstep(.22,.41,world.y));
        float boundary=smoothstep(.488,.5,joint);
        float worn=(1.-smoothstep(.0,.117,abs(.496-joint)))*max(0.,-grain)*seams;
        float patina=texture(surface,s/18.16).r-.5;
        rgb*=1.+tile*.108+.128*detail.r+.192*grain-.346*boundary*seams-.44*worn+.132*patina;
        rgb*=mix(.84,1.,texture(surface,s*.063).a);
        rgb*=1.-wet*(.061+smoothstep(.013,.31,-patina)*.088);
        rgb=mix(rgb*lit,mirror(ref,detail.gb*.031,2.4),wet*.22*fresnel);
      }else{
        float dune=texture(surface,s*.041).g-.5;
        float ripple=sin(s.x*16.16+dune*17.8+detail.r*4.45+s.y*1.5)*.034;
        bool atKey=s.y>425.&&s.x< -122.&&s.x> -346.;
        float width=atKey?keyShore(s):s.x-49.;
        float swash=smoothstep(-4.84,-.53,width+detail.g*.85+1.484*dune+.32*sin(.8*time+.81*s.y));
        vec3 speckle=texture(surface,s*vec2(1.18,1.04)).rgb;
        rgb*=(.929+ripple+detail.g*.18+grain*.37+dune*.211-swash*.251)*lit;
        rgb*=1.-.21*smoothstep(.86,1.,speckle.b)*(1.-smoothstep(3.,24.,dist));
        rgb=mix(rgb,mirror(ref,detail.rg*.062,2.38),swash*(.115+.311*fresnel)*shadow);
        rgb+=pow(facing,26.)*vec3(.43,.32,.211)*swash*shadow;
        if(width> -4.6){
          float edge=tide(world.xz)+detail.g*.47;
          vec3 coast=sea(dir,dist,shadow);
          rgb=mix(rgb,coast,max(smoothstep(-.50,.024,edge),smoothstep(.84,1.641,width)));
        }
      }
    }else if(foliage(mode)){
      vec3 leaf=leafColor();
      float angle=abs(dot(n,light));
      float backlit=pow(max(0.,dot(dir,light)),3.);
      vec3 through=vec3(.374,.37,.064)*backlit*(.4+.61*angle)*shadow*day;
      rgb=leaf*(ambient*.91+sunlight*(.31+.611*angle)*shadow)+through*leaf;
    }else if(mode==-3.||mode==-6.){
      float edge=abs(dot(n,light));
      vec3 transmittance=vec3(.28,.242,.039)*edge*shadow*day;
      rgb=albedo*(ambient+.63*sunlight*edge*shadow)+transmittance*(.38+.35*fresnel);
      if(mode==-6.)rgb*=.78+texture(surface,world.xz*.58).g*.42;
    }else if(mode==-36.){
      // A shallow tiled pool. The lane marks are refracted with the floor.
      // Swimmer interference and wind both perturb the reflected sky.
      vec2 p=world.xz;
      vec2 d=p-subject.xz;
      float r=max(length(d),.017);
      float nearWater=1.-smoothstep(.54,2.61,abs(world.y-subject.y));
      float wake=sin(19.*r-time*8.8)*exp(-1.02*r)*nearWater;
      vec2 a=texture(surface,p*.277+vec2(.058,-.072)*time).rg-.5;
      vec2 b=texture(surface,p*.527+vec2(-.128,.059)*time+a*.038).gr-.5;
      vec2 wobble=a*.156+b*.127+d/r*wake*.174;
      float incidence=abs(dir.y);
      vec3 ray=reflect(dir,normalize(vec3(wobble.x,1.,wobble.y)));
      vec2 below=(tex-.5)*vec2(8.4,17.4067)+wobble*1.21+dir.xz*.277;
      float edge=min(4.2-abs(below.x),8.703-abs(below.y));
      vec2 tile=abs(fract(below*4.)-.5);
      float grid=smoothstep(.43,.494,max(tile.x,tile.y))*(1.-smoothstep(4.,21.,dist));
      float line=abs(fract(below.x/2.8+.5)-.5)*2.8;
      float paint=1.-smoothstep(.091,.124,line);
      float tee=abs(abs(below.y)-7.42);
      paint=max(paint,float(tee<.127&&line<.547))*float(abs(below.y)<7.546);
      float sunlace=1.-smoothstep(.014,.116,abs(a.x+a.y+b.y-b.x-.14));
      float side=1.-smoothstep(-.013,.078,edge);
      vec3 floorCol=mix(vec3(.088,.767,.791),vec3(.041,.421,.62),paint);
      floorCol*=.94+.18*grid-.2*side+.32*sunlace-.19*a.y;
      vec3 depth=floorCol*(vec3(.142,.298,.413)+lit*.745);
      float rim=pow(1.-incidence,3.);
      vec3 sky=skyTint(ray);
      vec3 blue=textureLod(probe,ray,.749).rgb/.69;
      sky=mix(sky,blue,.62*(1.-smoothstep(26.,70.,dist)));
      rgb=mix(depth,sky,.174+.511*rim);
      rgb+=vec3(1.75,1.33,.912)*shadow*pow(sat(dot(ray,light)),285.)*(1.-rain);
      rgb+=vec3(.136,.296,.328)*(1.-smoothstep(.0,.41,max(edge,0.)))*night;
      rgb+=abs(wake)*.196;
      emission=night*.303;
    }else if(mode==-34.){
      vec2 at=abs(n.y)>.75?world.xz:vec2(world.x+world.z,world.y);
      vec3 grit=texture(surface,at*vec2(.334,.58)).rgb-.5;
      float rough=texture(surface,at*.857).z-.5;
      float runs=texture(surface,at*vec2(.187,.019)+grit.xy*.013).r;
      float wear=.119*grit.g+.296*grit.b+.19*rough+.17*(runs-.5);
      float stain=(1.-smoothstep(.22,2.67,world.y+.312*grit.x));
      vec3 chalk=albedo*(1.+wear-.163*stain);
      rgb=mix(chalk,vec3(.66,.504,.41),.21*stain)*lit;
      rgb+=pow(facing,23.)*shadow*(.025+.098*wet);
    }else if(mode==-31.){
      vec2 local=world.xz-lensOrigin.xz;
      float r=length(local);
      float around=atan(local.y,local.x)*10.822;
      vec2 p=r<4.89?vec2(around,world.y*5.883):vec2((world.x+world.z)*2.647,world.y*5.883);
      p.x+=mod(floor(p.y),2.)*.5;
      vec2 edge=abs(fract(p)-.5);
      vec2 dust=texture(surface,vec2(world.x+world.z,world.y)*vec2(.259,.191)).rg;
      float grain=texture(surface,p*.271).b;
      float weather=texture(surface,p*vec2(.071,.013)).g;
      float joint=max(smoothstep(.46,.498,edge.x),smoothstep(.421,.496,edge.y));
      float grout=joint*(1.-smoothstep(8.,37.,dist));
      rgb*=.94+.189*(dust.r-.5)+.157*weather+.181*(grain-.5)+.193*(hash(floor(p))-.5);
      rgb=mix(rgb,vec3(.649,.544,.447),.412*grout);
      rgb*=lit*(.871+.129*smoothstep(.11,2.441,world.y));
    }else if(mode==-18.){
      vec2 d=world.xz-pose.xy;
      vec2 uv=vec2(dot(d,pose.wz),dot(d,vec2(pose.z,-pose.w)));
      float plank=floor(uv.x*3.84);
      vec2 st=vec2(uv.x*3.84,uv.y*.195+.174*plank);
      float grain=texture(surface,uv*vec2(.683,.059)).g-.5;
      vec2 boundary=smoothstep(vec2(.458,.493),vec2(.489,.499),abs(fract(st)-.5));
      float shade=1.+.16*grain+.18*(hash(floor(st))-.5);
      shade*=1.-.46*max(boundary.x,boundary.y)*(1.-smoothstep(11.,44.,dist));
      rgb*=lit*shade;
      rgb+=pow(facing,33.)*shadow*(.066+wet*.142);
    }else if(mode==-4.){
      float bark=texture(surface,vec2(world.x+world.z,world.y*2.5)*.19).g;
      float scars=fract(world.y*5.4+.29*sin((world.x+world.z)*6.)+.11*bark);
      rgb*=lit*(.71+.45*bark-.254*step(.781,scars));
    }else{
      vec2 st=abs(n.y)>.8?world.xz:vec2(world.x+world.z,world.y);
      vec4 fleck=texture(surface,st/4.2);
      float soot=texture(surface,st*vec2(.047,.008)).g;
      rgb*=(.926+fleck.b*.131+.124*(soot-.5))*lit;
      if(mode==9.)rgb*=.77+.23*abs(sin(tex.x*16.));
    }
  }
  if(wash[0].w>.0&&world.y<.28&&abs(n.y)>.8&&(mode==0.||mode==7.)){
    vec2 mottling=texture(surface,world.xz*.18).rg;
    float pool=washAt(world.xz,mottling);
    if(pool>.01){
      vec2 rings=texture(surface,world.xz*.89+time*.13).gr-.5;
      vec3 ref=reflect(dir,normalize(vec3(rings.x*.09,1.,rings.y*.09)));
      float rim=pow(1.-abs(dir.y),3.);
      vec3 reflected=mirror(ref,vec2(.021,.091)*rings,1.01);
      rgb=mix(rgb,mix(rgb*.611,reflected,.19+.51*rim),pool);
    }
  }
  if(mode!=4.&&mode!=1.&&mode!=-7.&&mode!=-8.){
    if(mode<9.5)rgb+=localLighting(n,dir,dist,albedo,mode,lightMap);
    rgb*=1.-occlusion;
  }
  if(vehicle.z>.006){
    vec2 d=world.xz-pose.xy;
    vec2 local=vec2(dot(d,vec2(pose.z,-pose.w)),dot(d,pose.wz));
    if(local.x*vehicle.w>.57&&local.y>-.79&&local.y<.38&&world.y>.26&&world.y<1.34)
      rgb=mix(rgb,vec3(.049,.061,.078),min(.91,vehicle.z*2.3));
  }
  rgb=aerial(rgb,dir,dist);
  frag=vec4(max(vec3(0.),rgb*.69),emission*(1.-smoothstep(123.,373.,dist)));
}`;

const bloomFragment=`#version 300 es
precision highp float;
uniform sampler2D source;
uniform vec2 axis;
uniform float extract;
in vec2 uv;
out vec4 frag;
vec3 sampleGlow(vec2 q){
  vec4 c=texture(source,q);
  return c.rgb*mix(1.,max(c.a,smoothstep(.70,.992,max(c.r,max(c.g,c.b)))),extract);
}
void main(){
  vec3 c=sampleGlow(uv)*.227027;
  c+=(sampleGlow(uv+axis*1.384615)+sampleGlow(uv-axis*1.384615))*.316216;
  c+=(sampleGlow(uv+axis*3.230769)+sampleGlow(uv-axis*3.230769))*.07027;
  frag=vec4(c,1.);
}`;

// A live, mirrored bumper camera. Reconstruct each pixel's intersection
// with the road. Constant-curvature steering predicts the two tyre arcs.
const parkingFragment=`#version 300 es
precision highp float;
uniform sampler2D rearView;
uniform vec4 track;
uniform vec3 alert;
in vec2 uv;
out vec4 frag;
void main(){
  vec3 rgb=texture(rearView,vec2(1.-uv.x,uv.y)).rgb/.69;
  rgb=pow(max(vec3(.001),rgb),vec3(.839))*vec3(.98,1.041,1.069);
  vec2 q=(uv*2.-1.)*vec2(1.395,.58125);
  float y=sin(track.w)+q.y*cos(track.w);
  float distance=track.x/max(.001,-y);
  float z=distance*(cos(track.w)-q.y*sin(track.w)),x=q.x*distance;
  float k=track.y,o=alert.z;
  float radial=length(vec2(1.-k*x,k*(z+o)));
  float lane=(2.*x-k*(x*x+z*(z+2.*o)))/(radial+1.);
  float across=abs(abs(lane)-track.z);
  float dash=min(abs(z-1.38),min(abs(z-2.72),abs(z-5.15)));
  float d=min(across,max(dash,abs(abs(lane)-track.z+.118)-.118));
  float pixel=max(.013,fwidth(d));
  float line=1.-smoothstep(.015,.023+pixel,d);
  line*=smoothstep(.84,1.08,z)*(1.-smoothstep(5.15,5.36,z));
  line*=1.-smoothstep(.811,1.04,abs(k*z));
  vec3 paint=z<1.43?vec3(1.,.285,.203):z<2.76?vec3(1.,.74,.22):vec3(.34,1.,.82);
  rgb=mix(rgb,paint,line*.95);
  vec2 inset=abs(uv-.5);
  rgb*=1.-smoothstep(.22,.55,inset.y)*.164;
  if(alert.x<2.51&&uv.y<.04&&abs(uv.x-.5-.289*alert.y)<.14){
    rgb=alert.x<.75?vec3(1.,.25,.13):vec3(1.,.74,.22);
  }
  frag=vec4(rgb,1.);
}`;

const finishFragment=`#version 300 es
precision highp float;
uniform sampler2D frameTex, depthTex, bloomTex, veilTex;
uniform vec2 pixel,solar;
uniform vec3 windshield;
uniform vec2 washing;
uniform float quality,exposure,speed,aspect,focused;
in vec2 uv;
out vec4 frag;
`+atmosphereGL+windshieldGL+`
float depth(vec2 q){
  return .08/(1.00016-texture(depthTex,q).r);
}
vec3 cameraPoint(vec2 q){
  return vec3((q*2.-1.)*lens,1.)*depth(q);
}
float obscurance(float z){
  // View-space, depth-aware creases. Reject discontinuities at silhouettes.
  vec3 p=vec3((uv*2.-1.)*lens,1.)*z;
  vec3 dx=dFdx(p), dy=dFdy(p);
  vec3 n=-normalize(cross(dx,dy));
  if(z>97.||quality<.5||abs(dx.z)+abs(dy.z)>.54)return 0.;
  vec2 axis=vec2(.826,.562);
  float occlusion=0.;
  float range=min(.67,z*.087);
  float width=clamp(range/(z*lens.y*2.),.007,.054);
  for(int i=0;i<8;i++){
    float f=(float(i)+1.)/8.;
    vec2 delta=vec2(axis.x/aspect,axis.y)*width*f*f;
    vec3 d=cameraPoint(uv+delta)-p;
    float lengthSq=dot(d,d)+.00008;
    occlusion+=max(0.,dot(d,n)*inversesqrt(lengthSq)-.135)*sat(1.-lengthSq/(range*range));
    axis=mat2(-.737369,.67549,-.67549,-.737369)*axis;
  }
  return sat(occlusion*.116)*(1.-smoothstep(30.,96.,z));
}

float luminance(vec3 c){return dot(c,vec3(.239,.654,.107));}
vec3 antialias(vec2 p){
  vec3 m=texture(frameTex,p).rgb;
  vec3 n=texture(frameTex,p+vec2(0.,pixel.y)).rgb;
  vec3 w=texture(frameTex,p-vec2(pixel.x,0.)).rgb;
  vec3 e=texture(frameTex,p+vec2(pixel.x,0.)).rgb;
  vec3 s=texture(frameTex,p-vec2(0.,pixel.y)).rgb;
  float W=luminance(w),E=luminance(e),N=luminance(n),S=luminance(s),M=luminance(m);
  float lo=min(min(W,E),min(N,S)),hi=max(max(W,E),max(N,S));
  float range=max(hi,M)-min(lo,M);
  if(range<.051)return m;
  vec2 dir=vec2(S-N,E-W);
  dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+.039),vec2(-3.),vec2(3.))*pixel;
  vec3 a=(texture(frameTex,p+.295*dir).rgb+texture(frameTex,p-.295*dir).rgb)*.5;
  vec3 b=.25*(texture(frameTex,p+.693*dir).rgb+texture(frameTex,p-.693*dir).rgb)+.5*a;
  vec3 filtered=luminance(b)<lo||luminance(b)>hi?a:b;
  float subpixel=smoothstep(.28,.93,abs((N+S+W+E)*.25-M)/range);
  return mix(filtered,(w+e+n+s)*.25,subpixel*.355);
}
float streaks(vec2 p,float offset){
  vec2 grid=p*vec2(93.,10.)+vec2(offset,time*9.7);
  grid.x+=grid.y*.32;
  vec2 id=floor(grid);
  vec2 d=fract(grid)-.5;
  float r=hash(id);
  return step(.82,r)*max(0.,1.-abs(d.x)*22.)*max(0.,1.-abs(d.y)*3.);
}
// A bead has a refracted centre, a dark edge and a small catchlight.
// Reconstruct it on the windscreen, not on the camera, so it stays put as
// the driver glances sideways. The last blade crossing controls regrowth.
vec3 beads(vec3 color,vec2 pos,float amount,float cells){
  vec2 p=pos*cells,cell=floor(p);
  float u=hash(cell),v=hash(cell.yx+13.);
  vec2 offset=vec2(.23+.51*u,.21+.5*v);
  float phase=fract(time*(.167+.288*v)+u-v);
  float presence=smoothstep(0.,.13,phase)*(1.-smoothstep(.63,1.,phase));
  float radius=(.042+.132*v*v)*presence;
  if(radius<.006||u>amount*.87)return color;
  vec2 r=(fract(p)-offset)/radius;
  r.y=(r.y+phase*phase*.27)*(.8+.2*u);
  float d=length(r),wetArea=1.-smoothstep(.76,1.,d);
  if(wetArea<.005)return color;
  vec2 offsetUV=r*vec2(.005/aspect,.006);
  vec3 sampleColor=texture(frameTex,uv-offsetUV).rgb/.69;
  vec3 highlight=vec3(.57,.694,.73)*sq(max(0.,1.-length(r-vec2(-.23,.46))*2.));
  vec3 water=sampleColor*(.845+.23*max(0.,-r.y)-.14*d)+highlight*mix(.46,1.,day);
  return mix(color,water,wetArea*.78);
}
vec3 windshieldSurface(vec3 color,float z){
  vec3 ray=basis*vec3((uv*2.-1.)*lens,1.);
  float localZ=dot(ray.xz,vec2(-windshield.y,windshield.x));
  if(localZ>-.16)return color;
  float d=(-1.03+.223*.625/.78)/(localZ-ray.y*.625/.78);
  if(d<0.||d>z-.024)return color;
  vec2 p=vec2(dot(ray.xz,windshield.xy)*d,(ray.y*d+.223)/.78);
  if(p.x<-.59||p.x>1.23||p.y<-.017||p.y>.92)return color;
  if(fracture.z>.0){
    float chip=crazing(p-vec2(.34,0.),pixel.y*.54);
    color=mix(color,vec3(.8,.89,.94)*(.68+.44*day),.69*chip);
  }
  float wetGlass=max(rain,washing.y);
  if(wetGlass<.01||windshield.z<.75)return color;
  if(washing.x>.01){
    // Runoff gathers in scallops and slowly flows down the windscreen.
    vec2 loc=p*vec2(19.,7.);
    float runoff=.61+.316*sin(loc.x*2.+sin(loc.x*.761))+.079*cos(loc.x*4.18);
    float lip=sin(loc.y+runoff+time*1.31);
    float lather=smoothstep(.318,.844,runoff+lip*.173+.233*hash(floor(loc*4.1)));
    color=mix(color,vec3(.651,.843,.952)*(.51+.49*day),.577*washing.x*lather);
  }
  float layer=.89;
  for(int i=0;i<2;i++){
    vec2 r=p-vec2(i==0?-.507:.299,0.);
    float angle=atan(r.y,r.x);
    if(angle>.016&&angle<1.402&&length(r)>.16&&length(r)<.723){
      float crossing=acos(clamp(1.-(angle-.016)/.693,-1.,1.))/6.283185;
      float cycle=time*5.09/6.283185;
      float age=min(fract(cycle-crossing),fract(cycle+crossing));
      layer=min(layer,age*.96);
    }
  }
  layer=max(layer,washing.y);
  color=beads(color,p,layer*wetGlass,21.);
  color=beads(color,p+vec2(4.952,2.18),layer*wetGlass,42.);
  return color;
}
void main(){
  vec2 p=(uv-.5)*vec2(aspect,1.);
  float z=depth(uv), ao=obscurance(z);
  vec3 c=antialias(uv)/.69;
  c*=1.-ao;
  float motion=smoothstep(.32,.89,length(p))*speed*smoothstep(1.45,3.75,z);
  if(motion>.01){
    vec2 d=(uv-vec2(.5,.57))*.024*motion;
    c=mix(c,(texture(frameTex,uv-d).rgb+texture(frameTex,uv-d*.5).rgb+
             texture(frameTex,uv+d*.5).rgb+texture(frameTex,uv+d).rgb)*(.25/.69),motion*.79);
  }
  if(focused>.01&&abs(z-focused)>1.2){
    vec2 d=vec2(1.,aspect)*min(.006,.023*abs(1./z-1./focused));
    vec3 sum=vec3(0.);
    for(int i=0;i<12;i++){
      float a=2.39996*float(i);
      sum+=texture(frameTex,uv+vec2(cos(a),sin(a))*d*sqrt(float(i+1)/12.)).rgb;
    }
    c=mix(c,sum/(.69*12.),smoothstep(.0,.002,d.x)*.84);
  }
  vec3 glow=texture(bloomTex,uv).rgb, veil=texture(veilTex,uv).rgb;
  c+=(glow*.363+veil*.31)*mix(1.21,.69,day);
  vec2 sp=(solar-.5)*vec2(aspect,1.);
  float inFrame=1.-smoothstep(.491,.533,max(abs(solar.x-.5),abs(solar.y-.5)));
  if(inFrame>0.&&day>.01&&sun.y>0.){
    float visibility=.0;
    for(int i=0;i<6;i++){
      float a=float(i)*1.0472;
      visibility+=step(450.,depth(solar+vec2(cos(a)/aspect,sin(a))*.013))*.16667;
    }
    vec2 delta=p-sp;
    float l=length(delta);
    float halo=.071/(.153+3.72*l*l)+.088*exp(-11.*l);
    float line=exp(-78.*abs(delta.y)-3.3*abs(delta.x));
    float ghost=1.-smoothstep(.042,.05,length(p+.81*sp));
    vec3 lensFlare=vec3(1.,.526,.183)*(halo+line*.25)+vec3(.105,.337,.391)*ghost*.168;
    c+=inFrame*day*visibility*lensFlare*(1.-rain)*(.55+.46*dusk);
  }
  if(immersion>.0){
    vec3 ray=normalize(basis*vec3((uv*2.-1.)*lens,1.));
    vec2 direction=ray.xz-sun.xz*ray.y*.521;
    float light=0.;
    // Sample the water column towards the surface for broad light shafts.
    for(int i=0;i<5;i++){
      float d=(float(i)+.38)*1.57;
      vec2 cell=(eye.xz+direction*d+vec2(.219,.129)*time)*.059;
      light+=smoothstep(.411,.82,textureLod(surface,cell,1.3).g)*smoothstep(d-.89,d+1.,z);
    }
    float scatter=(.59+.41*ray.y)*day*(1.-.87*rain);
    c+=vec3(.074,.203,.185)*light*.172*scatter;
    c*=vec3(.97,1.035,1.042)-dot(p,p)*.111;
  }
  if(rain>.01&&immersion<=.0){
    float streak=streaks(p,4.)+streaks(p*1.53,18.);
    c+=rain*streak*(.16+.098*day)*smoothstep(1.,7.,z);
  }
  if(windshield.z>.0&&(rain>.01||fracture.z>.0||washing.y>.01))c=windshieldSurface(c,z);
  // Soft shoulder and split-tone grade. Preserve the white point on signage.
  c=max(c*exposure,vec3(0.));
  float luma=luminance(c);
  c=mix(vec3(luma),c,mix(.984,1.061,day));
  c=(c-.32)*1.089+.312;
  c+=vec3(.006,.018,.026)*(1.-smoothstep(.018,.51,luma));
  c+=vec3(.024,.004,-.017)*smoothstep(.44,1.06,luma)*day;
  c=min(c,vec3(.762))+vec3(.238)*(1.-exp(-max(vec3(0.),c-.762)*4.202));
  c*=1.-.174*smoothstep(.235,1.31,length(p));
  c+=(hash(gl_FragCoord.xy)-.5)*.009;
  frag=vec4(c,1.);
}`;

// A bounded batch of depth-tested glints. Light sprites are kept very small,
// so lamps glow against the sky without shining through other vehicles.
const lightVertex=`#version 300 es
layout(location=0)in vec4 source;
layout(location=1)in vec4 color;
uniform mat4 vp;
uniform float focal;
out vec4 tint;
flat out float mist;
void main(){
  vec4 p=vp*vec4(source.xyz,1.);
  gl_Position=p;
  gl_Position.z-=.014/max(p.w,.3);
  mist=source.w<0.?1.:0.;
  gl_PointSize=clamp(focal*abs(source.w)/max(p.w,.24),3.,148.+108.*mist);
  tint=color;
  tint.a*=smoothstep(.32,1.2,p.w)*(1.-smoothstep(95.,194.,p.w));
}`;
const lightFragment=`#version 300 es
precision highp float;
in vec4 tint;
flat in float mist;
uniform float day;
out vec4 frag;
void main(){
  vec2 p=gl_PointCoord-.5;
  float rad=dot(p,p);
  if(mist>.5&&tint.b>1.071){
    float rim=exp(-abs(rad-.137)*61.);
    float glint=exp(-dot(p+vec2(.142,.215),p+vec2(.142,.215))*307.);
    float alpha=(.14*max(0.,1.-rad*6.)+.86*rim+glint)*tint.a;
    frag=vec4(tint.rgb*(.33+.36*day)*alpha,alpha*.68);return;
  }
  if(mist>.5){
    float body=1.-smoothstep(.0,.239,rad);
    float vapor=clamp(body*body*tint.a,0.,.54);
    frag=vec4(tint.rgb*(.22+.47*day)*vapor,vapor);
    return;
  }
  float mask=pow(max(0.,1.-4.*rad),2.)/(1.+rad*195.);
  float line=exp(-abs(p.y)*92.-abs(p.x)*8.);
  frag=vec4(tint.rgb*tint.a*(mask+.34*line),0.);
}`;
