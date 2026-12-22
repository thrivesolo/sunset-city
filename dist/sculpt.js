'use strict';
// Blender exports indexed positions, a normal per split corner and a small
// material palette. Expand only when a model is used. This also works inside
// the offline scene exporter and in JS engines without a DOM or atob().
const decodedSculptures=new WeakMap();
function unpackSculpture(asset){
  if(decodedSculptures.has(asset))return decodedSculptures.get(asset);
  const [scale,palette,count,encoded]=asset,alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const length=encoded.length*3/4-(encoded.endsWith('==')?2:encoded.endsWith('=')?1:0);
  const data=new DataView(new ArrayBuffer(length));
  let bits=0,value=0,offset=0;
  for(let i=0;i<encoded.length&&offset<length;i++){
    value=(value<<6)|alphabet.indexOf(encoded[i]);
    bits+=6;
    if(bits>=8){bits-=8;data.setUint8(offset++,value>>bits)}
  }
  const start=count*9,index=new Uint16Array((length-start)/2);
  for(let i=0;i<index.length;i++)index[i]=data.getUint16(start+i*2,true);
  const points=new Float32Array(count*6),slot=new Uint8Array(count);
  for(let i=0;i<count;i++){
    const p=9*i,j=i*6;
    for(let k=0;k<3;k++)points[j+k]=data.getInt16(p+k*2,true)/scale;
    let x=data.getInt8(p+6)/127,y=data.getInt8(p+7)/127,z=1-abs(x)-abs(y);
    if(z<0){x+=x<0?-z:z;y+=y<0?-z:z}
    const mag=1/sqrt(x*x+y*y+z*z);
    points[j+3]=x*mag;points[j+4]=y*mag;points[j+5]=z*mag;
    slot[i]=data.getUint8(p+8);
  }
  const mesh={points,index,palette,slot};
  decodedSculptures.set(asset,mesh);return mesh;
}
function sculpture(g,asset,paint={}){
  const {points:p,index,palette,slot}=unpackSculpture(asset);
  const materials=palette.map(c=>colorInfo(paint[c]||c));
  const pos=[0,0,0];
  for(let i=0;i<index.length;i++){
    const v=index[i],j=v*6;
    pos[0]=p[j];pos[1]=p[j+1];pos[2]=p[j+2];
    const x=p[j+3]*g.c+p[j+5]*g.s,z=p[j+5]*g.c-p[j+3]*g.s;
    // Encode the hemisphere in an unused UV channel, like the characters.
    g.vertex(pos,materials[slot[v]],10+x,p[j+4]+(z<0?-3:3));
  }
}
