const fs=require("node:fs"),assert=require("node:assert/strict"),path=require("node:path");
const dir=process.argv[2],sdk=require(path.resolve(dir,"vi-llm.js")),m=JSON.parse(fs.readFileSync(path.join(dir,"model.json"))),b=fs.readFileSync(path.join(dir,"vi-smoke.ckpt"));
assert(sdk.selfTest().ok);assert.deepEqual(sdk.encode(" az"),[0,1,26]);assert.equal(sdk.codec.fromCqn("Tôi yêu tiếng Việt.").cvss,"Toiy iwy tizb Vidf.");
const model=sdk.fromCheckpoint(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
for(const [i,p] of ["toiy ","chugj ta "].entries())assert.equal(model.generate(p,12),m.samples[i]);
assert.throws(()=>sdk.fromCheckpoint(new ArrayBuffer(20)));
for(const s of ["Tôi yêu tiếng Việt!  Hòa bình.","oà òa uỷ ủy","ed os od of es","Tiếng Việt\n123 / ABC 😀","a\u0301","  ",""]){const ir=sdk.ir.encode(s);assert.equal(sdk.ir.decode(JSON.parse(JSON.stringify(ir))),s)}
for(const s of ["abc","zzzz","t","ed","toiy xyz","toiy  cha","toiy "])assert.throws(()=>sdk.ir.validateGenerated(s));
for(const {code,cqn} of sdk.ir.lexicon()){const ir=sdk.ir.validateGenerated(code);assert.equal(sdk.ir.decode(ir),cqn);assert.equal(sdk.normalize(cqn),code)}
for(const p of ["toiy ","chugj ta ","toiy iwy tizb vidf"])for(const n of [1,2,4,12,32]){const g=model.generateIR(p,n);assert(g.generatedSymbols<=n);assert.equal(sdk.ir.decode(g.ir),g.cqn);assert.equal(sdk.normalize(g.cqn),g.cvss);assert.deepEqual(model.generateIR(p,n),g)}
const tampered=sdk.ir.validateGenerated("toiy");tampered.words[0].cqn="sai";assert.throws(()=>sdk.ir.decode(tampered));
for(const s of ["Tiếng Việt\n123 / ABC 😀","😀","oà òa uỷ ủy"]){const q=sdk.ir.encode(s);assert.equal(q.base27,sdk.normalize(s));assert.equal(sdk.ir.decode(q),s)}
for(const x of ["oà òa uỷ ủy","Tôi yêu tiếng Việt!"]){const q=sdk.ir.encode(x);assert.equal(sdk.ir.decode(sdk.ir.resolveCVSS(q.cvss,x)),x);assert.equal(sdk.ir.decode(sdk.ir.resolveCVSS(q.base27,x)),x)}
assert.throws(()=>sdk.ir.resolveCVSS("abc","Tôi"));assert.throws(()=>sdk.ir.decode({...sdk.ir.encode("Tôi"),projection_lossy:false}));
(async()=>{const g=await model.generateIRAsync("toiy",12);assert.deepEqual(g,model.generateIR("toiy",12));const ac=new AbortController();await assert.rejects(()=>model.generateIRAsync("toiy",32,{signal:ac.signal,onProgress:()=>ac.abort()}),{name:"AbortError"});console.log("PASS async generation, abort, unified projection and confirmed CVSS")})().catch(e=>{console.error(e);process.exitCode=1});
console.log("PASS CIR source exact, rejected raw, lexicon candidates, masked generation and tampering");
console.log("PASS CDN UMD/CommonJS + real checkpoint greedy parity");
