const fs=require("node:fs"),assert=require("node:assert/strict"),path=require("node:path");
const dir=process.argv[2],sdk=require(path.resolve(dir,"vi-llm.js")),m=JSON.parse(fs.readFileSync(path.join(dir,"model.json"))),b=fs.readFileSync(path.join(dir,"vi-smoke.ckpt"));
assert(sdk.selfTest().ok);assert.deepEqual(sdk.encode(" az"),[0,1,26]);assert.equal(sdk.codec.fromCqn("Tôi yêu tiếng Việt.").cvss,"Toiy iwy tizb Vidf.");
const model=sdk.fromCheckpoint(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
for(const [i,p] of ["toiy ","chugj ta "].entries())assert.equal(model.generate(p,12),m.samples[i]);
assert.throws(()=>sdk.fromCheckpoint(new ArrayBuffer(20)));
console.log("PASS CDN UMD/CommonJS + real checkpoint greedy parity");
