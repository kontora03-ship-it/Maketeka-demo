import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildThermocup} from '../maketeka/thermocup.js';

// Export the same geometry used by the editor, with separate printable panels.
const destination=process.argv[2]||fileURLToPath(new URL('../maketeka/assets/thermocup.glb',import.meta.url));
const faces=[],normalSums=new Map();
const key=(group,p)=>group+':'+p.map(v=>v.toFixed(7)).join(',');
buildThermocup((points,color,uv,side,cloth,group,finish)=>{
 for(let j=1;j<points.length-1;j++){
  const ids=[0,j,j+1],p=ids.map(i=>points[i]),a=p[1].map((v,i)=>v-p[0][i]),b=p[2].map((v,i)=>v-p[0][i]);
  const n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],length=Math.hypot(...n);
  if(length<1e-8)continue;
  const unit=n.map(v=>v/length);
  for(const vertex of p){const k=key(group,vertex),sum=normalSums.get(k)||[0,0,0];unit.forEach((v,i)=>sum[i]+=v);normalSums.set(k,sum);}
  faces.push({p,uv:uv&&ids.map(i=>uv[i]),side,color,group,finish});
 }
},[],'#ffffff','#111111');
const groups=new Map(),materials=[],materialMap=new Map();
function material(color,finish){
 const key=color+finish;if(materialMap.has(key))return materialMap.get(key);
 const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
 const index=materials.length;materials.push({name:finish||'Powder-coated body',pbrMetallicRoughness:{baseColorFactor:[...rgb,1],metallicFactor:finish==='metal'?1:0,roughnessFactor:finish==='metal'?.27:finish==='rubber'?.9:finish==='plastic'?.55:.6}});materialMap.set(key,index);return index;
}
for(const f of faces){
 const name=f.side?'Body_Print_'+f.side:f.group.replace(/-flat-\d+$/,'');
 let g=groups.get(name);if(!g){g={name,p:[],n:[],uv:[],indices:[],material:material(f.color,f.finish)};groups.set(name,g);}
 for(const i of [0,2,1]){
  const [x,y,z]=f.p[i],sum=normalSums.get(key(f.group,f.p[i])),len=Math.hypot(...sum);
  g.indices.push(g.p.length/3);g.p.push(x/1000,(94.5-y)/1000,z/1000);g.n.push(sum[0]/len,-sum[1]/len,sum[2]/len);g.uv.push(...(f.uv?.[i]||[0,0]));
 }
}
// Reuse identical vertices while preserving normal and UV seams.
for(const g of groups.values()){
 const seen=new Map(),p=[],n=[],uv=[],indices=[];
 for(let i=0;i<g.p.length/3;i++){
  const P=g.p.slice(i*3,i*3+3),N=g.n.slice(i*3,i*3+3),U=g.uv.slice(i*2,i*2+2);
  const key=[...P,...N,...U].map(v=>v.toFixed(8)).join(',');
  let index=seen.get(key);
  if(index===undefined){index=p.length/3;seen.set(key,index);p.push(...P);n.push(...N);uv.push(...U);}
  indices.push(index);
 }
 Object.assign(g,{p,n,uv,indices});
}
const meshes=[...groups.values()],doc={asset:{version:'2.0',generator:'Maketeka thermocup exporter'},scene:0,scenes:[{nodes:meshes.map((_,i)=>i)}],nodes:meshes.map((g,i)=>({name:g.name,mesh:i})),meshes:[],materials,buffers:[],bufferViews:[],accessors:[],extras:{units:'metres',dimensions_mm:{diameter:82,height:189},printPanels:['Body_Print_front','Body_Print_back'],printPanel_mm:{width:36*Math.PI,height:126},note:'Static visual mockup. Printed width is nominal at mid-body; this is not a manufacturing dieline.'}};
let offset=0;const chunks=[];
function accessor(values,type,componentType){
 const array=componentType===5126?new Float32Array(values):new Uint16Array(values),bytes=Buffer.from(array.buffer),view=doc.bufferViews.length,size={VEC3:3,VEC2:2,SCALAR:1}[type];
 if(!values.every(Number.isFinite))throw Error('Non-finite geometry');
 doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length});chunks.push(bytes);offset+=bytes.length;const padding=(4-offset%4)%4;if(padding){chunks.push(Buffer.alloc(padding));offset+=padding;}
 const a={bufferView:view,componentType,count:values.length/size,type};
 if(type==='VEC3'){a.min=Array(3).fill(Infinity);a.max=Array(3).fill(-Infinity);values.forEach((v,i)=>{a.min[i%3]=Math.min(a.min[i%3],v);a.max[i%3]=Math.max(a.max[i%3],v);});}
 doc.accessors.push(a);return doc.accessors.length-1;
}
for(const g of meshes){if(g.p.length/3>65535)throw Error('Index overflow');doc.meshes.push({name:g.name,primitives:[{attributes:{POSITION:accessor(g.p,'VEC3',5126),NORMAL:accessor(g.n,'VEC3',5126),TEXCOORD_0:accessor(g.uv,'VEC2',5126)},indices:accessor(g.indices,'SCALAR',5123),material:g.material}]});}
doc.buffers=[{byteLength:offset}];const raw=Buffer.from(JSON.stringify(doc)),json=Buffer.concat([raw,Buffer.alloc((4-raw.length%4)%4,32)]),bin=Buffer.concat(chunks),header=Buffer.alloc(12),jh=Buffer.alloc(8),bh=Buffer.alloc(8);
header.writeUInt32LE(0x46546c67);header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+bin.length,8);jh.writeUInt32LE(json.length);jh.writeUInt32LE(0x4e4f534a,4);bh.writeUInt32LE(bin.length);bh.writeUInt32LE(0x004e4942,4);
fs.mkdirSync(path.dirname(path.resolve(destination)),{recursive:true});fs.writeFileSync(destination,Buffer.concat([header,jh,json,bh,bin]));
console.log(JSON.stringify({file:destination,meshes:meshes.length,triangles:faces.length,bytes:fs.statSync(destination).size}));
