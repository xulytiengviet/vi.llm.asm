/* Chat Studio / Long Ngo / MIT. No persistence, no automatic cloud fallback. */
(function(){
"use strict";
const $=id=>document.getElementById(id),sdk=globalThis.VILLM, endpoint="https://api.deepseek.com/chat/completions";
const modes={local:"LOCAL: sinh ký hiệu Base27 với constrained decoder và IR khả nghịch; không phải chatbot, không gửi dữ liệu ra mạng (trừ tải SDK/checkpoint).",teacher:"ONLINE: gửi CQN và CVSS cùng lịch sử phiên tới DeepSeek; sinh CQN rồi chuyển mã cục bộ.",direct:"ONLINE EXPERIMENT: yêu cầu DeepSeek sinh CVSS từ lexicon đã duyệt; kiểm định IR, không fallback."};
let records=[],history=[],busy=false,ctrl=null,model=null,serial=0;
function text(id,v){$(id).textContent=v}
function clearKey(){$("ds-key").value=""}
function validCVSS(s){return typeof s==="string"&&/^[a-z ]+$/.test(s)&&!!s.trim()}
function prepare(raw,format){
if(!raw.trim()||raw.length>4000)throw Error("Nhập 1–4000 ký tự.");
if(format==="cvss"){
const normalized=raw.toLowerCase();if(!$("chat-confirm-cqn").value.trim()&&!validCVSS(normalized))throw Error("CVSS chưa xác nhận: chỉ a-z và space; nhập Quốc ngữ xác nhận nếu cần dấu câu.");
const confirmed=$("chat-confirm-cqn").value;const ir=confirmed.trim()?sdk.ir.resolveCVSS(raw,confirmed):sdk.ir.validateGenerated(normalized.trim()),cqn=sdk.ir.decode(ir);
return {original:raw,format,cqn,cvss:ir.cvss,base27:ir.base27,canonical:true,ir};
}
const ir=sdk.ir.encode(raw);return {original:raw,format,cqn:sdk.ir.decode(ir),cvss:ir.cvss,base27:ir.base27,ir};
}
function previewCVSS(s){return sdk.codec.fromCvss(s).cqn}
function append(role,rec,source){
const el=document.createElement("article"),title=document.createElement("h3");title.textContent=role+" / "+source;el.append(title);
for(const [label,key] of [["Gốc / RAW","original"],["CQN (nguyên văn / ứng viên IR)","cqn"],["CVSS","cvss"],["Base27 chuẩn hóa","base27"],["IR khả nghịch","ir"],["Lưu ý","note"]]){
if(rec[key]===undefined)continue;const d=document.createElement("details");d.open=key==="cqn"||key==="cvss"||key==="note";const s=document.createElement("summary"),pre=document.createElement("pre");s.textContent=label;pre.textContent=typeof rec[key]==="object"?JSON.stringify(rec[key],null,2):String(rec[key]);d.append(s,pre);el.append(d)}
$("chat-log").append(el);while($("chat-log").children.length>100)$("chat-log").firstElementChild.remove();
}
function setBusy(v){busy=v;$("chat-send").disabled=v;$("chat-stop").disabled=!v;$("chat-reset").disabled=v;$("chat-mode").disabled=v;$("chat-format").disabled=v;$("chat-confirm-cqn").disabled=v;$("chat-steps").disabled=v||$("chat-mode").value!=="local";$("ds-model").disabled=v;$("ds-max").disabled=v}
function reset(){history=[];records=[];$("chat-confirm-cqn").value="";$("chat-log").replaceChildren();text("chat-status","[ READY ] Phiên mới.");}
function configure(){reset();text("chat-mode-info",modes[$("chat-mode").value]);$("chat-steps").disabled=$("chat-mode").value!=="local";if($("chat-mode").value!=="local")$("chat-settings").open=true}
$("chat-mode").onchange=configure;
$("chat-format").onchange=()=>{$("chat-confirm-panel").hidden=$("chat-format").value!=="cvss";$("chat-confirm-cqn").value=""};
$("chat-reset").onclick=reset;
$("ds-clear").onclick=clearKey;
$("chat-stop").onclick=()=>{++serial;ctrl?.abort();ctrl=null;setBusy(false);text("chat-status","[ STOPPED ] Yêu cầu có thể đã được tính phí nếu gửi tới API.")};
window.addEventListener("pagehide",()=>{clearKey();ctrl?.abort()});
$("chat-export").onclick=()=>{if(!records.length){text("chat-status","[ EMPTY ] Chưa có bản ghi hoàn tất.");return}const content=records.map(x=>JSON.stringify(x)).join("\n")+"\n",url=URL.createObjectURL(new Blob([content],{type:"application/x-ndjson"}));const a=document.createElement("a");a.href=url;a.download="villm-chat-session.jsonl";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
async function cloud(mode,input,signal){
const key=$("ds-key").value.trim(),name=$("ds-model").value,max=Number($("ds-max").value);
if(!key||key.length>512)throw Error("Nhập API key DeepSeek trong Settings.");
if(!["deepseek-flash","deepseek-v4-pro"].includes(name)||!Number.isInteger(max)||max<64||max>2048)throw Error("Cấu hình model/max tokens không hợp lệ.");
const system=mode==="teacher"?"Bạn là trợ lý tiếng Việt. Dữ liệu JSON của người dùng có CQN và CVSS, sử dụng CQN để hiểu nghĩa, CVSS là biểu diễn tham chiếu. Trả lời bằng Quốc ngữ tiếng Việt rõ ràng, không tự tuyên bố đã train CVNSS4.0.":"Thử nghiệm tạo sinh CVNSS4.0. Dữ liệu JSON có CQN và CVSS tham chiếu. Chỉ trả về chuỗi CVSS chữ thường a-z và dấu cách, không Markdown, không dấu câu, không giải thích. Chỉ dùng các mã đã duyệt sau: "+sdk.ir.lexicon().map(x=>x.code).join(" ")+". Không chắc thì không tự tuyên bố chính xác.";
const user={role:"user",content:JSON.stringify({cqn:input.cqn,cvss:input.cvss,base27:input.base27,format:input.format})};
const messages=[{role:"system",content:system},...history.slice(-12),user];
const res=await fetch(endpoint,{method:"POST",credentials:"omit",redirect:"error",referrerPolicy:"no-referrer",headers:{"Content-Type":"application/json","Authorization":"Bearer "+key},body:JSON.stringify({model:name,messages,thinking:{type:"disabled"},safety_check:{level:"high"},stream:false,max_tokens:max}),signal});
if(!res.ok)throw Error("DeepSeek HTTP "+res.status+(res.status===401?" — kiểm tra API key":res.status===402?" — kiểm tra số dư":res.status===429?" — giới hạn tần suất":""));
const j=await res.json(),choice=j.choices?.[0],raw=choice?.message?.content;
if(choice?.finish_reason==="refusal"||choice?.finish_reason==="content_filter"||choice?.message?.refusal)throw Error("DeepSeek từ chối nội dung.");
if(choice?.finish_reason!=="stop"||typeof raw!=="string"||!raw.trim()||raw.length>20000)throw Error("Kết quả API thiếu, bị cắt hoặc không hợp lệ.");
let output;
if(mode==="teacher"){const ir=sdk.ir.encode(raw);output={original:raw,cqn:sdk.ir.decode(ir),cvss:ir.cvss,base27:ir.base27,ir,note:"DeepSeek sinh CQN; IR giữ sidecar khi cần để khôi phục nguyên văn."}}
else {if(!validCVSS(raw))throw Error("CVSS trực tiếp không hợp lệ: alphabet. Không tự sửa hoặc fallback.");const ir=sdk.ir.validateGenerated(raw);output={original:raw,cvss:raw,base27:raw,cqn:sdk.ir.decode(ir),ir,note:"Direct EXP: từ vựng đã duyệt, IR có lựa chọn rõ ràng; chưa kiểm chứng ngữ nghĩa."}}
return {output,source:name,turns:[user,{role:"assistant",content:raw}]};
}
$("chat-send").onclick=async()=>{
if(busy)return;const ticket=++serial,mode=$("chat-mode").value,format=$("chat-format").value,raw=$("chat-input").value;const requestController=new AbortController();ctrl=requestController;const signal=requestController.signal;setBusy(true);text("chat-status","[ RUNNING ] "+mode);let timer;
try{if(!sdk.selfTest().ok)throw Error("SDK selfTest");
const input=prepare(raw,format);if(!input.base27&&mode==="local")throw Error("Không có ký hiệu Base27 để sinh local. IR Quốc ngữ vẫn được bảo toàn.");if(input.canonical===false&&mode!=="local")throw Error("CVSS đầu vào không qua canonical roundtrip; dùng Quốc ngữ hoặc sửa mã.");
let result;
if(mode==="local"){const n=Number($("chat-steps").value);if(!Number.isInteger(n)||n<1||n>32)throw Error("Local: 1–32 ký hiệu mới.");
timer=setTimeout(()=>requestController.abort(),30000);model=model||await sdk.loadModel({signal});clearTimeout(timer);if(ticket!==serial)return;const g=await model.generateIRAsync(input.base27,n,{signal,onProgress:p=>{if(ticket===serial)text("chat-status","[ GENERATING ] "+p.generated+"/"+p.budget)}});result={source:"VI-SMOKE-22K / IR constrained",output:{original:g.cvss,cvss:g.cvss,base27:g.cvss,cqn:g.cqn,ir:g.ir,note:"Chỉ hiển thị phần sinh mới; từ vựng có kiểm duyệt, lựa chọn CQN rõ ràng. Không bảo đảm câu có nghĩa hoặc đúng ý."}}}
else{timer=setTimeout(()=>requestController.abort(),90000);result=await cloud(mode,input,signal)}
if(ticket!==serial)return;
append("USER",input,format.toUpperCase());append("ASSISTANT",result.output,result.source);
records.push({schema:"vi-chat-v2",mode,source:result.source,input,output:result.output,training_ready:false});if(records.length>50)records.shift();
if(result.turns){history.push(...result.turns);history=history.slice(-12)}
$("chat-input").value="";$("chat-confirm-cqn").value="";text("chat-status","[ DONE ] "+result.source);
}catch(e){if(ticket===serial)text("chat-status","[ ERROR ] "+(e.name==="AbortError"?"Timeout / cancelled":e instanceof TypeError?"Kết nối thất bại hoặc CORS. Không gửi lại tự động; kiểm tra mạng và API.":e.message))}
finally{clearTimeout(timer);if(ticket===serial){setBusy(false);ctrl=null}}
};
configure();
})();
