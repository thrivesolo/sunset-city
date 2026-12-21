'use strict';
// Cielo 72. A two-seat convertible with a long bonnet and short rear deck.
// The upper stations stop at the cabin instead of running through the seats.
function cielo(g,paint){
  g.car=g.roadster=true;
  const chrome=',#dbd9d3',metal=',#a2a9aa',black='#17191d',rubber='#1d1b20',edge='#444246';
  const leather='#ae5a31',tan='#c47944',piping='#ffd09a',shadow='#352629';
  const finish=k=>'%#'+paint.slice(1).match(/../g).map(n=>clamp(round(parseInt(n,16)*k),0,255).toString(16).padStart(2,'0')).join('');
  const body=finish(1),flank=finish(.86),high=finish(1.14),lower=finish(.61);
  const stop='>#fc2b23',amber='!#ff9e36',head='<#fff6cc';
  const box=(...a)=>g.box(...a),rod=(...a)=>g.rod(...a),quad=(...a)=>g.quad(...a);
  const axle=1.377,tyre=.346,arch=.392,xFace=.984;
  const rows=[];
  function section(z,w,y,bottom=.174){
    const cab=z>=-.69&&z<=.912;
    const inner=cab?.743:min(.744,w-.166);
    const h=y-(cab?.043:.071),R=max(bottom+.024,y-.188);
    rows.push({z,cab,rim:[
      [w-.053,bottom,z],[w-.019,mix(bottom,R,.356),z],[w+.002,R,z],
      [w-.007,max(y-.117,R+.017),z],[w-.041,y-.018,z],[w-.109,y,z],
      [inner,h,z],[inner*.617,h+.013,z],[0,h+.031,z]
    ]});
  }
  section(-2.315,.696,.782,.339);
  section(-2.289,.814,.829,.269);
  section(-2.219,.903,.882,.217);
  section(-2.044,.963,.911);
  function archRows(z,y){
    section(z-arch-.012,.969,y-.026);
    for(let i=0;i<=16;i++){
      const a=PI*i/16;
      section(z-arch*cos(a),.964+.036*sin(a),y+.014*sin(a),tyre+arch*sin(a));
    }
    section(z+arch+.012,.973,y-.014);
  }
  archRows(-axle,.916);
  section(-.828,.968,.905);
  section(-.69,.959,.911);
  section(-.337,.956,.879);
  section(.117,.95,.862);
  section(.581,.951,.875);
  section(.827,.962,.902);
  section(.912,.967,.936);
  archRows(axle,.948);
  section(1.952,.969,.934);
  section(2.139,.941,.914);
  section(2.224,.89,.897,.221);
  section(2.277,.801,.879,.255);
  section(2.295,.709,.871,.323);
  for(let side of [-1,1]){
    const reflect=([x,y,z])=>[x*side,y,z];
    const surface=(a,b,c,d,col)=>quad(reflect(a),reflect(b),reflect(c),reflect(d),col);
    const line=(a,b,w,c,n=6)=>rod(reflect(a),reflect(b),w,w,c,n);
    const palette=[lower,flank,body,body,high,body,body,body];
    for(let i=1;i<rows.length;i++){
      const u=rows[i-1],v=rows[i],A=u.rim,B=v.rim;
      for(let k=0;k<8;k++){
        if(k>=6&&u.cab&&v.cab)continue;
        surface(A[k],A[k+1],B[k+1],B[k],palette[k]);
      }
      const bottom=a=>[a[0]-.229,a[1],a[2]];
      if(A[0][1]>.18||B[0][1]>.18)surface(A[0],B[0],bottom(B[0]),bottom(A[0]),black);
      line(A[4],B[4],.009,chrome,4);
      if(u.cab&&v.cab){
        const low=pt=>[pt[0],.313,pt[2]];
        surface(A[6],B[6],low(B[6]),low(A[6]),leather);
        line(A[6],B[6],.033,shadow);
        line(A[6],B[6],.016,chrome);
      }
      if(u.z< -1.923||v.z>1.913){
        const bumper=r=>[r[2][0]+.006,.419,r[2][2]];
        line(bumper(A),bumper(B),.054,chrome,8);
      }
    }
    for(let end of [0,rows.length-1]){
      let rim=rows[end].rim;
      for(let i=0;i<8;i++)g.tri(reflect(rim[i]),reflect(rim[i+1]),[0,rim[0][1],rim[0][2]],body);
    }
    // Door reveals, sill strips, lock, clasp and bullet mirrors.
    const S=(x,y,z,w,h,d,col)=>box(side*x,y,z,w,h,d,col);
    for(let z of [-.711,.683])line([.967,.24,z],[.967,.831,z],.007,shadow,5);
    S(.926,.214,-.022,.055,.044,1.891,chrome);
    S(.965,.728,.483,.021,.036,.196,metal);
    S(.979,.735,.471,.019,.019,.159,chrome);
    line([.963,.654,.533],[.973,.654,.533],.018,chrome);
    line([.89,.834,-.577],[1.057,1.006,-.623],.024,chrome);
    g.ball(side*1.08,1.027,-.652,.126,.081,.093,metal,14,8);
    g.ball(side*1.08,1.027,-.607,.119,.075,.064,black,14,7);
    g.ball(side*1.08,1.026,-.582,.107,.066,.046,'+#516573',14,7);
    // Cowl and sculpted bonnet vents.
    for(let i=0;i<9;i++){
      const z=-.858-i*.038;
      S(.459,.881+.0007*i,z,.296,.012,.019,black);
      S(.459,.886+.0007*i,z-.01,.296,.006,.01,metal);
    }
    S(.966,.548,-.854,.019,.186,.197,black);
    for(let i=0;i<4;i++)line([.976,.459,-.77-.046*i],[.982,.626,-.805-.046*i],.011,chrome,5);
    // A padded folded top and stitched bucket seats.
    const center=side*.401;
    g.ball(center,.774,.753,.352,.092,.157,shadow,12,6);
    g.ball(center,.467,.129,.316,.112,.357,leather,14,7);
    S(.403,.527,.125,.459,.061,.535,tan);
    const back=(x,t,d=0)=>[center+x*(1.-t*.159),.44+t*.551,.396+t*.108+d];
    for(let j=0;j<12;j++){
      const x=(j-6)*.048,X=x+.048;
      const dz=u=>-.054-.647*u*u;
      const v=(xx,t)=>back(xx,t,dz(xx));
      quad(v(x,0),v(X,0),v(X,1),v(x,1),j===0||j===11?leather:tan);
      quad(v(x,1),v(X,1),back(X,1,.072),back(x,1,.072),tan);
      quad(back(x,0,.072),back(x,1,.072),back(X,1,.072),back(X,0,.072),leather);
      if(j===1||j===11)rod(v(x,0),v(x,1),.005,.005,piping,4);
    }
    for(let s of [-1,1]){
      const x=s*.288;
      quad(back(x,0,-.105),back(x,1,-.105),back(x,1,.072),back(x,0,.072),leather);
      rod(back(x,0,-.105),back(x,1,-.105),.009,.006,piping,5);
      rod(back(.087*s,.93),back(.087*s,1.179),.013,.013,chrome,6);
    }
    g.ball(center,1.087,.518,.203,.112,.09,tan,14,8);
    for(let j=-3;j<=3;j++){
      const x=j*.048;
      rod(back(x,.18,-.055-.646*x*x),back(x,.853,-.055-.646*x*x),.004,.004,leather,4);
    }
    // The low windshield has an aluminium frame, seal and wing panes.
    line([.829,.849,-.721],[.729,1.413,-.345],.032,chrome,8);
    line([.797,.883,-.726],[.701,1.412,-.351],.022,black,6);
    line([.732,1.421,-.341],[0,1.443,-.392],.027,chrome,8);
    line([.796,.868,-.704],[0,.903,-.771],.021,black);
    line([.813,.886,-.441],[.775,1.103,-.525],.015,chrome);
    line([.224,.897,-.754],[.593,.973,-.681],.009,black,4);
    line([.245,.908,-.758],[.653,.946,-.663],.007,black,5);
    S(.432,1.352,-.361,.324,.069,.025,shadow);
    // Wire-spoke wheels, stainless trim and the recessed front disc.
    for(let z of [-axle,axle]){
      for(let k=0;k<16;k++){
        const v=(i,x,r=arch)=>[side*x,tyre+sin(i*PI/16)*r,z-cos(i*PI/16)*r];
        quad(v(k,.691),v(k,.966),v(k+1,.966),v(k+1,.691),black);
        g.tri(v(k,.691),v(k+1,.691),[.691*side,tyre,z],black);
        rod(v(k,.956+.038*sin(k*PI/16)),v(k+1,.956+.038*sin((k+1)*PI/16)),.011,.011,chrome,5);
      }
      const p=(x,r,a)=>[side*(xFace+x),tyre+r*tyre*cos(a),z+r*tyre*sin(a)];
      g.animate(1,[side*(xFace-.117),tyre,z],()=>{
        for(let i=0;i<32;i++){
          const a=i*TAU/32,b=a+TAU/32;
          const ring=(x,r,y,t,c)=>quad(p(x,r,a),p(x,r,b),p(y,t,b),p(y,t,a),c);
          ring(-.231,.918,-.204,1.,black);
          ring(-.204,1.,-.043,1.,rubber);
          ring(-.043,1.,-.006,.923,black);
          ring(-.006,.923,0,.863,rubber);
          ring(0,.863,.001,.816,'#ede7d4');
          ring(0,.816,0,.68,rubber);
          ring(0,.68,.014,.663,chrome);
          ring(.014,.663,.014,.61,metal);
          ring(.014,.61,-.021,.563,chrome);
          ring(-.021,.563,-.036,.42,edge);
          g.tri(p(-.036,.426,a),p(-.036,.426,b),p(-.036,0,0),black);
          g.tri(p(-.231,.918,a),p(-.231,.918,b),p(-.231,0,0),rubber);
          for(let sign of [-1,1]){
            const angle=a+sign*.491;
            quad(p(.011,.136,a),p(-.013,.617,angle),p(-.012,.617,angle+.032),p(.011,.139,a+.106),sign>0?chrome:metal);
          }
        }
        rod(p(-.012,0,0),p(.019,0,0),.075,.057,chrome,20);
        rod(p(.019,0,0),p(.023,0,0),.047,.041,black,18);
        rod(p(.023,0,0),p(.026,0,0),.023,.024,',#c99d51',14);
      });
    }
    // Four recessed circular lamps, split grilles and bumper guards.
    for(let k=0;k<2;k++){
      const x=.523+.242*k,z=k===0?-2.346:-2.321;
      line([x,.653,z+.133],[x,.653,z],.129,black,24);
      line([x,.653,z+.071],[x,.653,z+.014],.138,body,24);
      line([x,.653,z],[x,.653,z-.013],.122,chrome,24);
      line([x,.653,z-.014],[x,.653,z-.018],.101,head,24);
      line([x,.658,z-.019],[x,.658,z-.023],.067,'<#ffefd3',20);
      for(let j=0;j<3;j++)S(x,.621+.024*j,z-.025,.127,.004,.004,metal);
    }
    S(.206,.605,-2.326,.363,.202,.059,black);
    for(let j=0;j<7;j++)S(.206,.521+j*.028,-2.364,.351,.009,.014,metal);
    for(let t of [-1,1]){
      const z=t>0?2.317:-2.376;
      S(.367,.395,z,.735,.112,.081,chrome);
      line([.727,.395,z],[.943,.421,t*2.063],.053,chrome,9);
      S(.483,.39,z+t*.039,.083,.199,.051,black);
      S(.483,.39,z+t*.073,.039,.169,.034,chrome);
    }
    S(.799,.467,-2.278,.141,.053,.044,'t#ff971c');
    S(.936,.638,-2.082,.024,.044,.151,'#ef8e24');
    // Rear lamps in fluted chrome receivers, dual polished exhaust.
    S(.575,.659,2.289,.583,.231,.051,chrome);
    S(.575,.655,2.319,.544,.189,.023,black);
    for(let i=0;i<3;i++){
      S(.399+i*.173,.659,2.335,.145,.153,.035,i===2?'t#fe851c':stop);
      for(let j=0;j<3;j++)S(.399+i*.173,.613+j*.044,2.355,.139,.01,.012,i===2?'t#ffad51':'>#ff683c');
    }
    S(.396,.492,2.339,.15,.052,.031,'r#fff4cc');
    line([.638,.245,1.874],[.638,.241,2.391],.079,chrome,16);
    line([.638,.242,2.384],[.638,.242,2.394],.061,'#110f19',16);
    line([.693,.908,1.017],[.67,.889,2.061],.007,shadow);
    line([.131,.912,1.073],[.131,.88,1.873],.009,chrome);
  }
  box(0,.229,0,1.387,.086,4.213,black);
  box(0,.303,-2.07,1.646,.154,.349,lower);
  box(0,.29,2.067,1.658,.187,.314,lower);
  box(0,.368,-2.436,.497,.056,.041,black);
  box(0,.363,2.366,.38,.044,.014,metal);
  box(0,.299,0,1.827,.197,1.94,shadow);
  box(0,.534,.871,1.593,.605,.106,leather);
  g.ball(0,.871,.757,.78,.087,.178,'#292330',18,8);
  box(0,.68,-.606,1.549,.306,.204,leather);
  box(0,.804,-.647,1.557,.1,.348,black);
  box(0,.467,.061,.169,.253,.878,shadow);
  rod([0,.586,-.107],[0,.693,-.115],.016,.016,chrome,6);
  g.ball(0,.699,-.119,.041,.048,.041,black,8,5);
  const hub=[-.401,.827,-.22];
  rod([-.401,.697,-.562],hub,.032,.046,black,10);
  g.animate(5,hub,()=>{
    const wheel=a=>[hub[0]+.179*sin(a),hub[1]+.177*cos(a),hub[2]-.034*cos(a)];
    for(let j=0;j<32;j++)rod(wheel(j*TAU/32),wheel((j+1)*TAU/32),.014,.014,leather,6);
    for(let j=0;j<3;j++)rod(hub,wheel(PI*(j/1.5+.29)),.019,.013,chrome,6);
    g.ball(...hub,.049,.048,.024,chrome,10,5);
  });
  rod([0,1.42,-.375],[0,1.351,-.319],.013,.013,chrome,6);
  box(0,1.324,-.307,.232,.077,.036,black);
  box(0,1.325,-.291,.217,.062,.019,'+#7d91a1');
  box(0,.682,2.309,.514,.252,.047,chrome);
  g.label('CB  1972',0,.685,2.341,.472,.206,0,'#ffd878','#18252f');
  box(0,.597,-2.367,.056,.218,.044,chrome);
  box(0,.648,-2.397,.064,.081,.018,'#902f26');
  g.label('C I E L O',0,.835,2.301,.337,.062,0,'#fffce8','#30353c');
}

function cieloGlass(g){
  for(let side of [-1,1]){
    const p=(u,v)=>[u*side*(.821-.101*v),.88+.55*v-.028*u,
      -.763+v*.382+u*u*(.061-.018*v)];
    for(let j=0;j<9;j++){
      const a=j/9,b=(j+1)/9;
      g.quad(p(a,0),p(b,0),p(b,1),p(a,1),'h#9ec2ce');
    }
    g.tri([.806*side,.865,-.711],[.808*side,.861,-.42],[.779*side,1.106,-.54],'h#9ec2ce');
  }
}
