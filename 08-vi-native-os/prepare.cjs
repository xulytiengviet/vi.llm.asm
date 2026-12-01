// MIT adapter; converter remains separately licensed.
const fs=require("node:fs"),crypto=require("node:crypto"),path=require("node:path");
const f=path.resolve(__dirname,"../07-vi-base27-lab/converter/CONVERTER.JS"),hash=b=>crypto.createHash("sha256").update(b).digest("hex");
const sha=hash(fs.readFileSync(f));if(sha!=="8137cdf0949444f5e7cec215befc9391d768701c9dafc5f93adcf3d0e58ba708")throw Error("codec SHA");
const cv=require(f),st=cv.selfTest();if(!st.ok||st.tests!==23)throw Error("codec test");
const train=["Tôi yêu tiếng Việt.","Chúng ta học mỗi ngày.","Máy tính xử lý ngôn ngữ.","Bé đọc sách, viết chữ, nghe nhạc.","Gió thổi qua vườn xanh, hoa nở đẹp.","Quyển sách về khoa học giúp hiểu thế giới.","Phở nóng, bánh mì, cơm và nước.","Kỹ sư nghiên cứu thuật toán và rô bốt.","Đường phố đông người, xe chạy chậm.","Hãy giữ gìn môi trường và bảo vệ rừng.","Sáng nay trời mưa, chiều trời nắng.","Mỗi người có một câu chuyện khác nhau."];
const val=["Tôi học tiếng Việt để hiểu thế giới.","Chúng ta cùng đọc và viết mỗi ngày."];
const enc=s=>{let v=cv.fromCqn(s.normalize("NFC")).cvss;if(/[^\x00-\x7f]/.test(v))throw Error("nonascii");return v.toLowerCase().replace(/[^a-z]+/g," ").trim()};
const a=train.map(enc).join(" ")+" ",b=val.map(enc).join(" ")+" ";
const n=Math.ceil(a.length*32/9),repeat=(s,n)=>s.repeat(Math.ceil(n/s.length)).slice(0,n);
const tr=repeat(a,9*n),va=repeat(b,n),out=tr+va;
if([...new Set(tr)].sort().join("")!==" abcdefghijklmnopqrstuvwxyz")throw Error("training vocabulary incomplete");
const dir=process.argv[2];if(!dir)throw Error("output dir required");fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,"corpus.txt"),out);
fs.writeFileSync(path.join(dir,"corpus.json"),JSON.stringify({codec_sha256:sha,selftest:23,train:train.map(enc),validation:val.map(enc),train_bytes:tr.length,val_bytes:va.length,corpus_sha256:hash(out),vocab:" abcdefghijklmnopqrstuvwxyz",note:"synthetic repeated documents; no claim of independent model quality"},null,2));
console.log("PASS codec + 27 byte vocabulary; synthetic corpus",out.length);
