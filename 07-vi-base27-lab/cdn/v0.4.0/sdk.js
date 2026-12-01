/* VI.LLM.ASM Web SDK 0.4.0 — Long Ngo / MIT.
   Bundled CVNSS4.0 converter retains separate rights. */
(function(root){
"use strict";
const cv=typeof module==="object"&&module.exports?module.exports:root.CVNSSConverter;
if(!cv||cv.VERSION!=="5.0.0-audit-safe")throw Error("CVNSS4.0 missing");
const A=" abcdefghijklmnopqrstuvwxyz", L=2,D=32,H=2,F=64,T=32,V=27,P=22368,HD=D/H;
const base=typeof document!=="undefined"&&document.currentScript?.src?new URL(".",document.currentScript.src).href:null;
function normalize(s){if(typeof s!=="string"||s.length>100000)throw Error("Expected text <=100000 chars");const v=cv.fromCqn(s.normalize("NFC")).cvss;if(/[^\x00-\x7f]/.test(v))throw Error("non ASCII CVSS");return v.toLowerCase().replace(/[^a-z]+/g," ").trim()}
function ids(s){if(typeof s!=="string"||/[^a-z ]/.test(s))throw Error("Base27 only: space and a-z");return Array.from(s,c=>A.indexOf(c))}
function trits(i){if(!Number.isInteger(i)||i<0||i>26)throw Error("Base27 ID 0..26");return [Math.floor(i/9)-1,Math.floor(i/3)%3-1,i%3-1]}
function bigram(train){if(typeof train!=="string"||train.length>100000)throw Error("training text");const w=new Uint8Array(729);let n=0;for(const line of train.split(/\r?\n/)){const a=ids(line);for(let i=1;i<a.length;i++){const j=a[i]*27+a[i-1];w[j]=Math.min(127,w[j]+1);n++}}if(!n)throw Error("No transitions");function predict(i){let best=-1,m=0;for(let j=0;j<27;j++){let s=w[j*27+i];if(s>m){best=j;m=s}}return best}
return Object.freeze({weights:()=>w.slice(),generate(prompt,steps=12){let a=ids(prompt);if(!a.length||!Number.isInteger(steps)||steps<0||steps>200)throw Error("invalid generation");for(let i=0;i<steps;i++){const j=predict(a.at(-1));if(j<0)break;a.push(j)}return a.map(i=>A[i]).join("")}})}
function fromCheckpoint(buf){
if(!(buf instanceof ArrayBuffer)||buf.byteLength!==576+4*P)throw Error("Invalid checkpoint length");
const b=new Uint8Array(buf),v=new DataView(buf),u=i=>v.getUint32(i,true);
if(u(0)!==0x54504741||u(4)!==1||[V,D,L,H,F,T].some((n,i)=>u(8+4*i)!==n)||v.getBigUint64(32,true)!==160n||v.getBigUint64(40,true)!==BigInt(P))throw Error("AGPT smoke shape/version");
for(let i=0;i<V;i++){const c=A.charCodeAt(i);if(b[64+i]!==c||b[320+c]!==i)throw Error("Vocabulary mismatch")}
const eps=v.getFloat32(48,true),theta=v.getFloat32(52,true);if(!(eps>0&&eps<1&&theta>1&&theta<1e9))throw Error("Numerical config");
const w=new Float32Array(P);for(let i=0;i<P;i++){w[i]=v.getFloat32(576+4*i,true);if(!Number.isFinite(w[i]))throw Error("Non-finite weight")}
let off=0;const take=n=>{const x=w.subarray(off,off+n);off+=n;return x};
const emb=take(V*D),layers=Array.from({length:L},()=>({n1:take(D),q:take(D*D),k:take(D*D),v:take(D*D),o:take(D*D),n2:take(D),g:take(F*D),u:take(F*D),d:take(D*F)})),last=take(D),head=take(V*D);
if(off!==P)throw Error("weight layout");
function norm(x,w){let s=0;for(const i of x)s+=i*i;const inv=1/Math.sqrt(s/D+eps);return x.map((z,i)=>z*inv*w[i])}
function linear(x,w,n){return Array.from({length:n},(_,j)=>{let s=0;for(let i=0;i<x.length;i++)s+=x[i]*w[j*x.length+i];return s})}
function rope(x,pos){for(let h=0;h<H;h++)for(let i=0;i<HD/2;i++){let j=h*HD+i,k=j+HD/2,a=pos/Math.pow(theta,2*i/HD),c=Math.cos(a),s=Math.sin(a),u=x[j],v=x[k];x[j]=u*c-v*s;x[k]=v*c+u*s}return x}
function next(tokens){let x=tokens.map(i=>Array.from(emb.subarray(i*D,(i+1)*D)));
for(const l of layers){const n=x.map(z=>norm(z,l.n1)),q=n.map((z,i)=>rope(linear(z,l.q,D),i)),k=n.map((z,i)=>rope(linear(z,l.k,D),i)),v=n.map(z=>linear(z,l.v,D));
x=x.map((z,t)=>{const att=[];for(let h=0;h<H;h++){let o=h*HD,s=[];for(let u=0;u<=t;u++){let a=0;for(let j=0;j<HD;j++)a+=q[t][o+j]*k[u][o+j];s.push(a/Math.sqrt(HD))}const m=Math.max(...s),p=s.map(a=>Math.exp(a-m)),sum=p.reduce((a,b)=>a+b,0);for(let j=0;j<HD;j++){let a=0;for(let u=0;u<=t;u++)a+=p[u]/sum*v[u][o+j];att.push(a)}}const r=linear(att,l.o,D).map((a,i)=>a+z[i]),h2=norm(r,l.n2),g=linear(h2,l.g,F),u=linear(h2,l.u,F),a=g.map((v,i)=>v/(1+Math.exp(-v))*u[i]);return linear(a,l.d,D).map((a,i)=>a+r[i])})}
const logits=linear(norm(x.at(-1),last),head,V);if(logits.some(x=>!Number.isFinite(x)))throw Error("Non-finite logits");let best=0;for(let j=1;j<V;j++)if(logits[j]>logits[best])best=j;return best}
return Object.freeze({params:P,context:T,generate(prompt,steps=12){if(typeof prompt!=="string"||prompt.length>4096||!Number.isInteger(steps)||steps<0||steps>128)throw Error("generation bounds");const a=ids(prompt);if(!a.length)throw Error("empty prompt");for(let i=0;i<steps;i++)a.push(next(a.slice(-T)));return a.map(i=>A[i]).join("")}})
}
async function loadModel(options={}){const url=options.url|| (base?new URL("vi-smoke.ckpt",base).href:null),manifest=options.manifest|| (base?new URL("model.json",base).href:null);if(!url||!manifest)throw Error("Specify model and manifest URLs");const r=await fetch(manifest,{credentials:"omit"});if(!r.ok)throw Error("Manifest HTTP "+r.status);const m=await r.json();if(!/^[a-f0-9]{64}$/.test(m.checkpoint_sha256)||m.params!==P||m.checkpoint_bytes!==90048)throw Error("Manifest");const f=await fetch(url,{credentials:"omit"});if(!f.ok)throw Error("Model HTTP "+f.status);const b=await f.arrayBuffer();if(b.byteLength!==90048)throw Error("Model length");const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",b)),x=>x.toString(16).padStart(2,"0")).join("");if(hash!==m.checkpoint_sha256)throw Error("Model SHA-256 mismatch");return fromCheckpoint(b)}
const api=Object.freeze({version:"0.4.0",codec:cv,alphabet:A,normalize,encode:ids,trits,trainBigram:bigram,fromCheckpoint,loadModel,audit:()=>cv.audit(),selfTest(){const s=cv.selfTest();if(!s.ok||s.tests!==23||normalize("Tôi yêu tiếng Việt.")!=="toiy iwy tizb vidf"||trits(26).join()!=="1,1,1"||bigram("ab ab").generate("a",1)!=="ab")throw Error("SDK selftest");return {ok:true,codecTests:23,vocab:27}}});
if(typeof module==="object"&&module.exports)module.exports=api;else root.VILLM=api;
})(globalThis);
