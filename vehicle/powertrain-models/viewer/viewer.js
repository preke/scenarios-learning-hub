/* MIT License
Copyright (c) 2026 IHERD preview contributors
Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
Applies to the preview software only. Embedded models retain their individual notices and terms. */
(() => {
'use strict';
const mounts = new WeakMap();

function normalizeType(type) {
 const value = String(type || 'bev').toLowerCase();
 if (value === 'ice') return 'ice';
 return value === 'hev' || value === 'hybrid' ? 'hybrid' : 'bev';
}

// Only the fixed, authored interface is parsed here. Model metadata is displayed with textContent.
const interfaceMarkup = `<header part="header"><h1>整车爆炸图</h1><div class="vehicle-switch" role="group" aria-label="动力类型"><button data-kind="ice" aria-pressed="false">燃油</button><button data-kind="hybrid" aria-pressed="false">混动</button><button data-kind="bev" aria-pressed="true">纯电</button></div></header>
<main part="main"><div class="plate">
<div class="figure-heading"><h2 id="vehicle-title">整车总成</h2><p>拖动旋转，滚轮缩放。点选总成查看安装位置与相关课程。</p></div>
<div class="view"><canvas id="canvas" tabindex="0" aria-label="整车三维爆炸图。方向键旋转，加减键缩放。"></canvas><svg class="wires" id="wires" aria-hidden="true"></svg><div class="overlay" id="tags" aria-label="整车总成标注"></div><div class="tools"><button id="zoomin" title="放大" aria-label="放大">＋</button><button id="zoomout" title="缩小" aria-label="缩小">−</button><button id="reset" title="复位视角">复位</button></div><p id="state" role="status"></p></div>
<div class="controls"><button id="collapse" aria-pressed="false">合成整车</button><label for="explosion">展开程度</label><input id="explosion" type="range" min="0" max="100" value="100"><output id="amount" for="explosion">100%</output><button id="expand" aria-pressed="true">拆开整车</button></div>
<div class="detail" aria-live="polite"><h2 id="detailTitle">装配关系</h2><div class="focus-panel"><p id="detail"></p><dl id="related" hidden><div><dt>相关课程</dt><dd id="courses"></dd></div><div><dt>知识点</dt><dd id="concepts"></dd></div></dl></div></div>
<div class="about"><details id="distribution-rights"><summary>查看车型来源、教学假设与许可</summary><div class="credit-block">
<p id="description"></p><p id="assumption"></p><p id="credit"></p><p id="rights"></p><div class="links" id="sources"></div>
<details><summary>许可及版权声明全文</summary><pre id="notice"></pre></details></div></details></div>
</div></main>`;
const styles = `*{box-sizing:border-box}
:host{display:block;min-width:0;isolation:isolate;margin:0;background:#edf3f3;color:#193538;font:15px/1.55 system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif}
button,select,input{font:inherit}
button,select{color:inherit;background:white;border:1px solid #afc4c4;border-radius:8px;cursor:pointer}
button{padding:.42rem .8rem}
button:focus-visible,select:focus-visible,input:focus-visible,canvas:focus-visible{outline:3px solid #e38b4d;outline-offset:2px}
button:hover:not(:disabled){border-color:#20716c}
button[aria-pressed=true]{background:#176861;border-color:#176861;color:white}
button:disabled{opacity:.45;cursor:default}
h1,h2,p{margin:0}
h1{font-size:clamp(25px,3.3vw,38px);letter-spacing:-.058em;line-height:1.18}
h2{font-size:20px}
small{font-size:13px}
header{padding:24px max(24px,calc((100vw - 1500px)/2 + 24px));background:#123f40;color:white;display:flex;align-items:center;justify-content:space-between;gap:20px}
header p{font-size:14px;color:#d2e5e5;max-width:40em}
main{max-width:1500px;margin:18px auto;padding:0 20px 22px}
.plate{border:1px solid #c5d6d7;border-radius:13px;overflow:hidden;background:white}
.view{position:relative;height:clamp(400px,65vh,790px);background:radial-gradient(ellipse at 50% 50%,#fff,#eaf1f1)}
canvas{display:block;width:100%;height:100%;touch-action:none;cursor:grab}
canvas:active{cursor:grabbing}
.tools{display:flex;gap:4px;position:absolute;top:10px;right:12px;z-index:2}
.tools button{font-size:15px;min-width:34px;line-height:1;padding:8px 10px}
.controls{display:flex;align-items:center;gap:12px;padding:13px 20px;flex-wrap:wrap;border-top:1px solid #cfdddc}
.controls label{font-size:14px}
.controls input{flex:1;min-width:75px;accent-color:#146c65}
.controls output{font-variant-numeric:tabular-nums;width:3em;text-align:right}
.detail{padding:12px 20px;border-top:1px solid #dfebea;display:flex;align-items:baseline;gap:12px;min-height:52px}
.detail h2{white-space:nowrap;font-size:16px}
.detail p{color:#4a6668;font-size:14px}
.about{padding:12px 20px;font-size:13px;border-top:1px solid #dfebea;color:#53696b}
.about a{color:#176660}
.about p+p{margin-top:4px}
.overlay,.wires{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.wires path{stroke:#537773;fill:none;stroke-width:1.15;vector-effect:non-scaling-stroke}
.wires path.back{stroke:#f6fcfc;stroke-width:3.4}
.wires circle{fill:#fff;stroke:#28645d;stroke-width:1.7}
.wires .active path:not(.back){stroke:#a95a15;stroke-width:2}
.wires .active circle{fill:#ffc779;stroke:#9c4f19}
.tag{position:absolute;pointer-events:auto;transform:translateY(-50%);white-space:normal;overflow-wrap:anywhere;line-height:1.23;padding:5px 8px;font-size:14px;font-weight:600;border:1px solid #a7c1be;background:#faffff;color:#204846;box-shadow:0 1px 4px #254f4b15}
.tag[aria-pressed=true]{background:#ffe0b6;border-color:#ac621d;color:#50310e}
#state{position:absolute;left:12px;bottom:10px;padding:4px 10px;background:white;color:#87471b}
#state:empty{display:none}
@media(max-width:700px){header{display:block;padding:17px 15px}
header p{margin-top:7px;font-size:13px}
main{padding:0 8px 14px;margin:8px auto}
.view{height:clamp(375px,57vh,550px)}
.tag{font-size:12px;padding:4px 3px}
.controls{gap:6px;padding:9px}
.controls button{padding:4px 8px}
.controls label{font-size:12px}
.detail{display:block;padding:10px 12px}
.about{padding:10px 12px}
.tools{right:6px;top:6px}
.tools button{min-width:30px;padding:7px}
}
.vehicle-switch{display:inline-flex;gap:3px;padding:4px;border-radius:10px;background:#e9f2f1}

.vehicle-switch button{border:0;background:transparent;color:#365859;font-size:15px;font-weight:600;min-width:60px;line-height:1.6}

.vehicle-switch button[aria-pressed=true]{background:#176861;color:#fff}

header h1{font-size:clamp(23px,2.5vw,34px);letter-spacing:.005em}

.figure-heading{padding:12px 19px;display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 18px;border-bottom:1px solid #d8e4e2}

.figure-heading h2{font-size:clamp(18px,1.5vw,22px)}

.figure-heading p{color:#53696b;font-size:13px}

.about summary{cursor:pointer;color:#215c58;font-size:14px;font-weight:650;width:fit-content}

.about .credit-block{margin:10px 0 0}

.about .links{display:flex;flex-wrap:wrap;gap:4px 16px;padding:6px 0}

.about pre{font:12px/1.6 ui-monospace,monospace;white-space:pre-wrap;overflow-wrap:anywhere;color:#40585a}

.focus-panel{flex:1;min-width:0}

#related[hidden]{display:none}
#related{font-size:13px;color:#235650;margin:6px 0 0;display:flex;flex-wrap:wrap;gap:4px 16px}
#related div{display:flex;align-items:baseline;gap:6px}
#related dt{font-weight:650}
#related dd{margin:0;color:#476365}

@media(max-width:700px){header{display:flex;padding:12px;gap:8px}
 .vehicle-switch button{min-width:40px;padding:5px 7px}
 .figure-heading{padding:10px 12px}
}
`;

function mount(container, options = {}) {
 if (!(container instanceof HTMLElement)) throw new TypeError('整车查看器需要一个 DOM 容器。');
 const assets = window.MotorPowertrainModelData;
 if (!Array.isArray(assets) || !assets.length) throw new Error('整车模型资料尚未加载。');
 mounts.get(container)?.dispose();
 const host = document.createElement('div');
 host.className = 'motor-powertrain-component';
 const root = host.attachShadow({mode:'open'});
 const style = document.createElement('style');
 style.textContent = styles;
 const parsed = new DOMParser().parseFromString(interfaceMarkup,'text/html');
 root.append(style, ...[...parsed.body.children].map(node=>document.importNode(node,true)));
 container.append(host);
 const $ = id => root.getElementById(id);
 let disposed = false;
const canvas=$('canvas');
function context(type, options) {
 try { return canvas.getContext(type, options); }
 catch { return null; }
}
const gl=context('webgl2',{antialias:true,alpha:true,preserveDrawingBuffer:true});
const cpu=gl?null:context('2d');
let program,loc={},model,selected=-1,yaw=0.45,pitch=0.47,zoom=1,step=0,paintFrame=0;
let held=null,activeVehicle=null,transitionFrame=0;
const one=[1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function mul(a,b){const out=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)out[4*c+r]+=a[4*k+r]*b[4*c+k];return out}
function transform(m,p){return [0,1,2].map(i=>m[i]*p[0]+m[4+i]*p[1]+m[8+i]*p[2]+m[12+i])}
function trs(t,q,s){const [x,y,z,w]=q;return [
(1-2*y*y-2*z*z)*s[0],(2*x*y+2*z*w)*s[0],(2*x*z-2*y*w)*s[0],0,
(2*x*y-2*z*w)*s[1],(1-2*x*x-2*z*z)*s[1],(2*y*z+2*x*w)*s[1],0,
(2*x*z+2*y*w)*s[2],(2*y*z-2*x*w)*s[2],(1-2*x*x-2*y*y)*s[2],0,...t,1]}
function bounds(){return {lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity]}}
function add(b,v){for(let i=0;i<3;i++){b.lo[i]=Math.min(b.lo[i],v[i]);b.hi[i]=Math.max(b.hi[i],v[i])}}
function center(b){return b.lo.map((v,i)=>(v+b.hi[i])/2)}
function size(b){return Math.hypot(...b.hi.map((v,i)=>v-b.lo[i]))||1}
function corners(b){let v=[];for(let x of [b.lo[0],b.hi[0]])for(let y of [b.lo[1],b.hi[1]])for(let z of [b.lo[2],b.hi[2]])v.push([x,y,z]);return v}
function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
function makeProgram(){
const vs=shader(gl.VERTEX_SHADER,`#version 300 es
layout(location=0) in vec3 position;layout(location=1) in vec3 normal;
uniform mat4 world;uniform mat4 camera;out vec3 worldPosition;out vec3 worldNormal;
void main(){vec4 p=world*vec4(position,1.0);worldPosition=p.xyz;worldNormal=transpose(inverse(mat3(world)))*normal;gl_Position=camera*p;}`);
const fs=shader(gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;in vec3 worldPosition;in vec3 worldNormal;out vec4 pixel;
uniform vec4 color;uniform int style;uniform bool hasNormal;uniform bool picking;
void main(){if(picking){pixel=color;return;}vec3 n=hasNormal?normalize(worldNormal):normalize(cross(dFdx(worldPosition),dFdy(worldPosition)));
float light=0.57+0.36*abs(dot(n,normalize(vec3(-0.45,0.86,0.25))))+0.12*abs(dot(n,normalize(vec3(0.7,0.1,-0.5))));
vec3 lit=pow(max(color.rgb*light,vec3(0.0)),vec3(1.0/2.2));
if(style==1)lit=mix(lit,vec3(1.0,0.57,0.12),0.72);if(style==2)lit=mix(lit,vec3(0.71,0.76,0.77),0.78);pixel=vec4(lit,color.a);}`);
program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
gl.useProgram(program);for(const k of ['world','camera','color','style','hasNormal','picking'])loc[k]=gl.getUniformLocation(program,k);
gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
}
function loadGLB(encoded){
let bytes;
if(typeof Uint8Array.fromBase64==='function')bytes=Uint8Array.fromBase64(encoded);
else{const binary=atob(encoded);bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i)}
const dv=new DataView(bytes.buffer),jsonSize=dv.getUint32(12,true);
const j=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+jsonSize)));
const start=20+jsonSize+8,bufferCache=new Map(),accessCache=new Map(),objects=[],pieces=[];
const arrayTypes={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
const counts={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
function accessor(i){
 if(accessCache.has(i))return accessCache.get(i);
 const a=j.accessors[i],v=j.bufferViews[a.bufferView],Type=arrayTypes[a.componentType],n=counts[a.type],k=Type.BYTES_PER_ELEMENT;
 if(!v||!Type||!n||a.sparse)throw Error('模型包含预览暂不支持的数据布局');
 const offset=start+(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||n*k;
 let data;
 if(stride===n*k&&offset%k===0)data=new Type(bytes.buffer,offset,a.count*n);
 else{data=new Type(a.count*n);const get={5120:'getInt8',5121:'getUint8',5122:'getInt16',5123:'getUint16',5125:'getUint32',5126:'getFloat32'}[a.componentType];
 for(let ix=0;ix<a.count;ix++)for(let c=0;c<n;c++)data[ix*n+c]=dv[get](offset+ix*stride+c*k,true)}
 const info={...a,data,n};accessCache.set(i,info);return info;
}
function gpu(i,target){
 const key=target+'_'+i;if(!bufferCache.has(key)){const b=gl.createBuffer();bufferCache.set(key,b);gl.bindBuffer(target,b);gl.bufferData(target,accessor(i).data,gl.STATIC_DRAW)}else gl.bindBuffer(target,bufferCache.get(key));
}
function primitive(p,group,node){
 if((p.mode??4)!==4)return;
 const pos=accessor(p.attributes.POSITION),b=bounds();
 if(pos.min&&pos.max){add(b,pos.min);add(b,pos.max)}else{for(let i=0;i<pos.data.length;i+=3)add(b,pos.data.subarray(i,i+3))}
 const mid=center(b);let anchor=null,nearest=Infinity;
 for(let k=0;k<pos.data.length;k+=3){const d=(pos.data[k]-mid[0])**2+(pos.data[k+1]-mid[1])**2+(pos.data[k+2]-mid[2])**2;if(d<nearest){nearest=d;anchor=[pos.data[k],pos.data[k+1],pos.data[k+2]]}}
 const vao=gl?gl.createVertexArray():null;if(gl)gl.bindVertexArray(vao);
 for(const [name,slot] of [['POSITION',0],['NORMAL',1]]){
  const idx=p.attributes[name];if(!gl||idx==null)continue;const a=accessor(idx);
  gpu(idx,gl.ARRAY_BUFFER);gl.enableVertexAttribArray(slot);gl.vertexAttribPointer(slot,a.n,a.componentType,Boolean(a.normalized),0,0);
 }
 const idx=p.indices!=null?accessor(p.indices):null;if(idx&&gl)gpu(p.indices,gl.ELEMENT_ARRAY_BUFFER);
 const mat=j.materials?.[p.material],color=mat?.pbrMetallicRoughness?.baseColorFactor||[0.53,0.62,0.64,1];
 objects.push({vao,node,group,anchor,data:gl?null:pos.data,index:!gl&&idx?idx.data:null,norm:p.attributes.NORMAL!=null,indices:idx?.componentType,count:idx?.count??pos.count,color,blend:mat?.alphaMode==='BLEND',corners:corners(b)});
}
const roots=j.scenes[j.scene??0].nodes;
const top=roots.length===1&&j.nodes[roots[0]].mesh==null&&j.nodes[roots[0]].children?.length?j.nodes[roots[0]].children:roots;
for(const root of top)pieces.push({root,name:j.nodes[root].name||'总成 '+(pieces.length+1),box:bounds(),delta:[0,0,0]});
const groups=new Map(pieces.map((p,i)=>[p.root,i]));
function visit(i,group){group=groups.get(i)??group;const n=j.nodes[i];if(n.mesh!=null)for(const p of j.meshes[n.mesh].primitives)primitive(p,group,i);
 for(const child of n.children||[])visit(child,group)}
for(const root of roots)visit(root,0);
if(!objects.length)throw Error('此模型没有可显示的三角面');
const clip=(j.animations||[]).find(a=>/拆|爆|explode/i.test(a.name||''))??j.animations?.[0],tracks=new Map();
let tMin=Infinity,tMax=-Infinity;
for(const ch of clip?.channels||[]){
 const path=ch.target.path;if(!['translation','rotation','scale'].includes(path))continue;
 const s=clip.samplers[ch.sampler],times=accessor(s.input).data,values=accessor(s.output).data;
 if(!tracks.has(ch.target.node))tracks.set(ch.target.node,[]);
 tracks.get(ch.target.node).push({path,times,values,interpolation:s.interpolation||'LINEAR'});
 tMin=Math.min(tMin,times[0]);tMax=Math.max(tMax,times[times.length-1]);
}
function matrices(f){
 const output=[],time=tracks.size?tMin+f*(tMax-tMin):0;
 function walk(i,parent){
  const node=j.nodes[i];let a={translation:node.translation||[0,0,0],rotation:node.rotation||[0,0,0,1],scale:node.scale||[1,1,1]};
  for(const track of tracks.get(i)||[])a[track.path]=sample(track,time);
  let local=node.matrix??trs(a.translation,a.rotation,a.scale),world=mul(parent,local);
  if(!tracks.size&&f&&groups.has(i)){world=world.slice();const delta=pieces[groups.get(i)].delta;for(let k=0;k<3;k++)world[12+k]+=f*delta[k]}
  output[i]=world;for(const child of node.children||[])walk(child,world);
 }
 for(const root of roots)walk(root,one);return output;
}
const initial=matrices(0),whole=bounds();
for(const obj of objects)for(const p of obj.corners){const v=transform(initial[obj.node],p);add(whole,v);add(pieces[obj.group].box,v)}
const mid=center(whole),diag=size(whole);
for(const [i,p] of pieces.entries()){
 const pos=center(p.box);const delta=pos.map((v,k)=>v-mid[k]);const mag=Math.hypot(...delta);
 if(!Number.isFinite(mag))continue;
 const part=j.nodes[p.root].extras?.partId||'';
 if(part==='carrier'||part==='shaft'||part==='sun'||part==='ring'){
  const axis=part==='carrier'?-0.38:part==='shaft'?0.5:part==='sun'?0.27:-0.62;p.delta=[0,0,axis*diag];
 }else if(mag<diag*0.065){
  const ang=2*Math.PI*i/pieces.length;p.delta=[0.25*diag*Math.cos(ang),0.38*diag,0.25*diag*Math.sin(ang)];
 }else{p.delta=delta.map(v=>v/mag*diag*0.32)}
}
return {objects,pieces,nodes:j.nodes,matrices,hasTracks:tracks.size>0,release(){if(!gl)return;for(const b of bufferCache.values())gl.deleteBuffer(b);for(const o of objects)gl.deleteVertexArray(o.vao)}};
}
function sample(tr,time){
const n=tr.path==='rotation'?4:3,cubic=tr.interpolation==='CUBICSPLINE',stride=cubic?3*n:n;
const v=tr.values,tt=tr.times;
let right=1;while(right<tt.length&&tt[right]<time)right++;
const r=Math.min(right,tt.length-1),l=Math.max(0,r-1),dur=tt[r]-tt[l],u=dur?clamp((time-tt[l])/dur,0,1):0;
const a=l*stride+(cubic?n:0),b=r*stride+(cubic?n:0),out=[];
if(tr.interpolation==='STEP'){const p=time>=tt[r]?b:a;return Array.from(v.subarray(p,p+n))}
if(cubic){
 const h00=2*u*u*u-3*u*u+1,h10=u*u*u-2*u*u+u,h01=-2*u*u*u+3*u*u,h11=u*u*u-u*u;
 for(let i=0;i<n;i++)out.push(h00*v[a+i]+h10*dur*v[a+n+i]+h01*v[b+i]+h11*dur*v[b-n+i]);
}else{
 let w0=1-u,w1=u;if(n===4){
 let dot=0;for(let i=0;i<4;i++)dot+=v[a+i]*v[b+i];const sign=dot<0?-1:1;dot=Math.min(1,Math.abs(dot));
 if(dot<0.9995){const theta=Math.acos(dot),den=Math.sin(theta);w0=Math.sin((1-u)*theta)/den;w1=Math.sin(u*theta)/den}w1*=sign;
 }
 for(let i=0;i<n;i++)out.push(w0*v[a+i]+w1*v[b+i]);
}
if(n===4){const len=Math.hypot(...out)||1;return out.map(x=>x/len)}return out;
}
function cameraFor(points,aspect,canvasWidth){
const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
const axes=[[cy,0,-sy],[sy*sp,cp,cy*sp],[-sy*cp,sp,-cy*cp]];
const b=bounds();for(const p of points)add(b,axes.map(a=>a[0]*p[0]+a[1]*p[1]+a[2]*p[2]));
const mid=center(b),extent=b.hi.map((v,i)=>(v-b.lo[i])*0.5);
const safeWidth=Math.max(.38,1-2*labelSpace(canvasWidth)/canvasWidth);
const radius=Math.max(extent[0]/(aspect*safeWidth),extent[1]/.90,0.000001)*1.025/zoom,depth=Math.max(...extent,radius,0.00001)*2.3;
const scale=[1/(radius*aspect),1/radius,-1/depth];
const out=new Float32Array(16);for(let r=0;r<3;r++){for(let c=0;c<3;c++)out[c*4+r]=axes[r][c]*scale[r];out[12+r]=-mid[r]*scale[r]}out[15]=1;return out;
}
function render(picking=false){
if(!model)return;
const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
const dpr=gl?Math.min(devicePixelRatio||1,2):Math.min(1,900/rect.width);
const w=Math.max(2,Math.round(rect.width*dpr)),h=Math.max(2,Math.round(rect.height*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}

const matrices=model.matrices(step),visible=model.objects;
const points=visible.flatMap(o=>o.corners.map(p=>transform(matrices[o.node],p)));if(!points.length)return;
const camera=cameraFor(points,w/h,rect.width);if(!picking)positionTags(matrices,camera,rect.width,rect.height);
if(!gl){softwareRender(visible,matrices,camera,w,h);return}
gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);gl.uniformMatrix4fv(loc.camera,false,camera);gl.uniform1i(loc.picking,Number(picking));gl.disable(gl.BLEND);
if(picking)gl.disable(gl.DITHER);else gl.enable(gl.DITHER);
for(const obj of [...visible.filter(o=>!o.blend),...visible.filter(o=>o.blend)]){
 if(!picking&&obj.blend){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)}
 const id=obj.group+1;
 gl.uniform4fv(loc.color,picking?[(id&255)/255,((id>>8)&255)/255,((id>>16)&255)/255,1]:obj.color);
 gl.uniformMatrix4fv(loc.world,false,matrices[obj.node]);gl.uniform1i(loc.style,selected<0?0:obj.group===selected?1:2);gl.uniform1i(loc.hasNormal,Number(obj.norm));gl.bindVertexArray(obj.vao);
 if(obj.indices)gl.drawElements(gl.TRIANGLES,obj.count,obj.indices,0);else gl.drawArrays(gl.TRIANGLES,0,obj.count);
}
gl.depthMask(true);gl.disable(gl.BLEND);gl.bindVertexArray(null);
}
let groupPixels;
function softwareRender(visible,matrices,camera,w,h){
 const frame=cpu.createImageData(w,h),rgba=frame.data,depth=new Float32Array(w*h);depth.fill(Infinity);groupPixels=new Uint16Array(w*h);
 for(const obj of visible){
  const world=matrices[obj.node],m=mul(camera,world),data=obj.data,coords=new Float32Array(data.length);
  for(let k=0;k<data.length;k+=3){
   const x=data[k],y=data[k+1],z=data[k+2];
   coords[k]=(m[0]*x+m[4]*y+m[8]*z+m[12]+1)*w*.5;coords[k+1]=(1-m[1]*x-m[5]*y-m[9]*z-m[13])*h*.5;coords[k+2]=m[2]*x+m[6]*y+m[10]*z+m[14];
  }
  const idx=obj.index;
  for(let k=0;k<obj.count;k+=3){
   const a=3*(idx?idx[k]:k),b=3*(idx?idx[k+1]:k+1),c=3*(idx?idx[k+2]:k+2);
   const ax=coords[a],ay=coords[a+1],az=coords[a+2],bx=coords[b],by=coords[b+1],bz=coords[b+2],cx=coords[c],cy=coords[c+1],cz=coords[c+2];
   const abx=bx-ax,aby=by-ay,acx=cx-ax,acy=cy-ay,area=abx*acy-aby*acx;if(Math.abs(area)<.0001)continue;
   const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)-.5));
   const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(h-1,Math.floor(Math.max(ay,by,cy)-.5));if(x1<x0||y1<y0)continue;
   const ux=data[b]-data[a],uy=data[b+1]-data[a+1],uz=data[b+2]-data[a+2],vx=data[c]-data[a],vy=data[c+1]-data[a+1],vz=data[c+2]-data[a+2];
   const u0=world[0]*ux+world[4]*uy+world[8]*uz,u1=world[1]*ux+world[5]*uy+world[9]*uz,u2=world[2]*ux+world[6]*uy+world[10]*uz;
   const v0=world[0]*vx+world[4]*vy+world[8]*vz,v1=world[1]*vx+world[5]*vy+world[9]*vz,v2=world[2]*vx+world[6]*vy+world[10]*vz;
   const nx=u1*v2-u2*v1,ny=u2*v0-u0*v2,nz=u0*v1-u1*v0,inv=1/(Math.hypot(nx,ny,nz)||1);
   const light=.57+.36*Math.abs((-.45*nx+.86*ny+.25*nz)*inv)+.12*Math.abs((.7*nx+.1*ny-.5*nz)*inv);
   const col=obj.color.slice(0,3).map((v,i)=>{let n=Math.pow(Math.max(0,v*light),1/2.2);if(selected>=0)n=obj.group===selected?n*.28+[1,.57,.12][i]*.72:n*.22+[.71,.76,.77][i]*.78;return Math.round(255*n)});
   const invArea=1/area,du=acy*invArea,dv=-aby*invArea;
   for(let y=y0;y<=y1;y++){
    const dy=y+.5-ay,dx=x0+.5-ax;let u=(dx*acy-dy*acx)*invArea,v=(abx*dy-aby*dx)*invArea;
    for(let x=x0,p=y*w+x0;x<=x1;x++,p++,u+=du,v+=dv){
     if(u<0||v<0||u+v>1)continue;const z=az+u*(bz-az)+v*(cz-az);
     if(z>=depth[p])continue;depth[p]=z;groupPixels[p]=obj.group+1;const q=4*p;
     rgba[q]=col[0];rgba[q+1]=col[1];rgba[q+2]=col[2];rgba[q+3]=Math.round((obj.blend?obj.color[3]:1)*255);
    }
   }
  }
 }
 cpu.putImageData(frame,0,0);
}
function repaint(){
 if(disposed||paintFrame)return;
 paintFrame=requestAnimationFrame(()=>{paintFrame=0;if(!disposed)render()});
}
function setStep(v){
 const value=clamp(Math.round(Number(v)),0,100);
 step=value/100;$('explosion').value=String(value);$('amount').value=value+'%';
 $('collapse').setAttribute('aria-pressed',String(value===0));$('expand').setAttribute('aria-pressed',String(value===100));repaint();
}
function cancelTransition(){if(transitionFrame)cancelAnimationFrame(transitionFrame);transitionFrame=0}
function animateStep(target){
 cancelTransition();
 const start=step*100;
 if(start===target||window.matchMedia('(prefers-reduced-motion: reduce)').matches){setStep(target);return}
 const began=performance.now(),duration=420;
 function advance(now){const t=clamp((now-began)/duration,0,1);setStep(start+(target-start)*t*t*(3-2*t));
  transitionFrame=t<1?requestAnimationFrame(advance):0;
 }
 transitionFrame=requestAnimationFrame(advance);
}
function labelSpace(w){return w<650?Math.max(56,Math.min(104,w*.175)):Math.min(162,Math.max(114,w*.125))}
function createTags(){
 $('wires').replaceChildren();$('tags').replaceChildren();
 const ns='http://www.w3.org/2000/svg';
 for(const [i,p] of model.pieces.entries()){
  const tag=document.createElement('button');tag.textContent=p.name;tag.className='tag';tag.dataset.group=i;tag.addEventListener('click',()=>select(i));$('tags').append(tag);
  const group=document.createElementNS(ns,'g'),back=document.createElementNS(ns,'path'),wire=document.createElementNS(ns,'path'),dot=document.createElementNS(ns,'circle');back.classList.add('back');dot.setAttribute('r','3.4');
  group.append(back,wire,dot);$('wires').append(group);
 }
}
function positionTags(matrices,camera,w,h){
 const gap=w<650?5:12,gutter=labelSpace(w),tagWidth=gutter-gap-5;
 const slots=model.pieces.map((piece,i)=>{
  const geos=model.objects.filter(o=>o.group===i);
  const obj=geos.reduce((a,o)=>a.count>o.count?a:o);
  const clip=transform(camera,transform(matrices[obj.node],obj.anchor));
  return {i,x:(clip[0]+1)*w*.5,y:(1-clip[1])*h*.5};
 }).sort((a,b)=>a.x-b.x);
 const leftCount=Math.ceil(slots.length/2),minY=44,maxY=h-27;
 for(const [side,arr] of [slots.slice(0,leftCount),slots.slice(leftCount)].entries()){
  arr.sort((a,b)=>a.y-b.y);const spacing=Math.min(w<650?49:55,(maxY-minY)/Math.max(1,arr.length-1));
  const targets=arr.map((s,i)=>clamp(s.y,minY+i*spacing,maxY-(arr.length-1-i)*spacing));
  for(let i=1;i<targets.length;i++)targets[i]=Math.max(targets[i],targets[i-1]+spacing);
  for(let k=0;k<arr.length;k++){
   const s=arr[k],tag=$('tags').children[s.i],group=$('wires').children[s.i];
   const tx=side?w-gap-tagWidth:gap,ty=targets[k],end=side?tx:tx+tagWidth,knee=side?end-12:end+12;
   tag.style.width=tagWidth+'px';tag.style.left=tx+'px';tag.style.top=ty+'px';
   const path='M '+s.x+' '+s.y+' L '+knee+' '+ty+' L '+end+' '+ty;
   group.children[0].setAttribute('d',path);group.children[1].setAttribute('d',path);group.children[2].setAttribute('cx',s.x);group.children[2].setAttribute('cy',s.y);
  }
 }
}
function detail(){
 if(!model)return;
 for(const [i,btn] of Array.from($('tags').children).entries()){btn.setAttribute('aria-pressed',String(i===selected));$('wires').children[i].classList.toggle('active',i===selected)}
 const part=model.pieces[selected];
 const topic=part?activeVehicle.topics[model.nodes[part.root].extras.assemblyId??model.nodes[part.root].extras.groupId]:null;
 $('related').hidden=!topic;$('courses').textContent=topic?.[0]||'';$('concepts').textContent=topic?.[1]||'';
 $('detailTitle').textContent=part?part.name:'装配关系';
 $('detail').textContent=part?(model.nodes[part.root].extras?.teachingQuestion||'沿引线找到部件，拖动滑杆观察它在车上的安装位置。'):'沿引线找到各总成，拖动滑杆，对比它们在车身合拢前后的位置。';
}
function select(i){selected=selected===i?-1:i;detail();repaint()}
function resetView(){[yaw,pitch]=activeVehicle.camera;zoom=1;repaint()}
function scaleBy(v){zoom=clamp(zoom*v,.32,6);repaint()}
function openVehicle(id){
 const a=assets.find(item=>item.id===normalizeType(id));if(disposed||!a||activeVehicle===a)return;
 cancelTransition();held=null;selected=-1;
 if(model)model.release();model=null;activeVehicle=a;
 $('tags').replaceChildren();$('wires').replaceChildren();$('state').textContent='';
 $('vehicle-title').textContent=a.label;canvas.setAttribute('aria-label',a.label+' 三维爆炸图。方向键旋转，加减键缩放。');
 for(const btn of root.querySelectorAll('[data-kind]'))btn.setAttribute('aria-pressed',String(btn.dataset.kind===a.id));
 for(const key of ['description','assumption','credit','rights','notice'])$(key).textContent=a[key];
 const links=a.links.map(([name,url])=>{const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=name+' ↗';return link});
 $('sources').replaceChildren(...links);
 try{
  if(!gl&&!cpu)throw Error('浏览器未能建立绘图画布。');
  model=loadGLB(a.glb);createTags();detail();resetView();setStep(100);
 }catch(error){$('state').textContent='模型加载失败。'+error.message;console.error(error)}
}
function pick(x,y){
 if(!model)return;render(Boolean(gl));const r=canvas.getBoundingClientRect(),px=new Uint8Array(4);
 const ix=clamp(Math.floor((x-r.left)*canvas.width/r.width),0,canvas.width-1),iy=clamp(canvas.height-1-Math.floor((y-r.top)*canvas.height/r.height),0,canvas.height-1);
 let hit;if(gl){gl.readPixels(ix,iy,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);hit=(px[0]+256*px[1]+65536*px[2])-1}else hit=groupPixels[(canvas.height-1-iy)*canvas.width+ix]-1;
 if(hit>=0&&hit<model.pieces.length)select(hit);render();
}
for(const btn of root.querySelectorAll('[data-kind]')){
 btn.addEventListener('click',()=>{
  const kind=btn.dataset.kind;
  openVehicle(kind);
  if(options.onTypeChange)options.onTypeChange(kind==='hybrid'?'hev':kind);
 });
}
if(typeof options.onClose==='function'){
 root.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!event.defaultPrevented){
   event.preventDefault();event.stopPropagation();options.onClose();
  }
 });
}
$('explosion').addEventListener('pointerdown',cancelTransition);
$('explosion').addEventListener('input',e=>{cancelTransition();setStep(e.target.value)});
$('collapse').onclick=()=>animateStep(0);$('expand').onclick=()=>animateStep(100);

$('zoomin').onclick=()=>scaleBy(1.2);$('zoomout').onclick=()=>scaleBy(1/1.2);$('reset').onclick=resetView;
canvas.addEventListener('pointerdown',e=>{if(held||e.button!==0)return;held={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,moved:false};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!held||held.id!==e.pointerId)return;const dx=e.clientX-held.x,dy=e.clientY-held.y;
 if(Math.hypot(e.clientX-held.sx,e.clientY-held.sy)>4)held.moved=true;
 if(held.moved){yaw-=dx*.009;pitch=clamp(pitch+dy*.009,-1.51,1.51);repaint()}held.x=e.clientX;held.y=e.clientY});
canvas.addEventListener('pointerup',e=>{if(!held||held.id!==e.pointerId)return;const click=!held.moved;held=null;if(click)pick(e.clientX,e.clientY)});
canvas.addEventListener('pointercancel',()=>held=null);canvas.addEventListener('wheel',e=>{e.preventDefault();scaleBy(Math.exp(-clamp(e.deltaY,-300,300)*.002))},{passive:false});
canvas.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')yaw+=.12;else if(e.key==='ArrowRight')yaw-=.12;else if(e.key==='ArrowUp')pitch=clamp(pitch+.12,-1.51,1.51);else if(e.key==='ArrowDown')pitch=clamp(pitch-.12,-1.51,1.51);else if(e.key==='+'||e.key==='=')scaleBy(1.15);else if(e.key==='-')scaleBy(1/1.15);else return;e.preventDefault();repaint()});
const observer=new ResizeObserver(repaint);
function dispose(){
 if(disposed)return;
 disposed=true;observer.disconnect();cancelTransition();
 if(paintFrame)cancelAnimationFrame(paintFrame);
 if(model)model.release();
 model=null;groupPixels=null;held=null;
 if(gl){
  if(program)gl.deleteProgram(program);
  gl.getExtension('WEBGL_lose_context')?.loseContext();
 }
 root.replaceChildren();host.remove();mounts.delete(container);
}
try{
 if(gl)makeProgram();
 openVehicle(options.type);
 observer.observe(canvas);
} catch(error){
 dispose();
 throw error;
}
const controller={setType:openVehicle,dispose};
mounts.set(container,controller);
return controller;
}
window.MotorPowertrainAtlas = Object.freeze({mount});
})();
