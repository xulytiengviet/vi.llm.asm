import "./vi-llm.js?rev=cir-sync-2";
const sdk=globalThis.VILLM;
if(!sdk)throw Error("VILLM initialization failed");
export default sdk;
export const {codec, ir, normalize, encode, trits, trainBigram, fromCheckpoint, audit, selfTest}=sdk;
export const loadModel=(opts={})=>sdk.loadModel({url:new URL("./vi-smoke.ckpt",import.meta.url).href,manifest:new URL("./model.json",import.meta.url).href,...opts});
