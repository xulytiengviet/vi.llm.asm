"""Fail-closed Phase 08 acceptance, uses actual native trainer and boots exact weights."""
import hashlib, json, math, pathlib, re, struct, subprocess, sys
ROOT=pathlib.Path(__file__).resolve().parents[1]
OUT=ROOT/"build/vi-native"; OUT.mkdir(parents=True,exist_ok=True)
HERE=ROOT/"08-vi-native-os"
A=b" abcdefghijklmnopqrstuvwxyz"
L,D,H,F,T,STEPS=2,32,2,64,32,160
P=2*27*D+L*(2*D+4*D*D+3*F*D)+D
gates=[]
def gate(name,ok):
    if not ok: raise RuntimeError(name)
    gates.append(name);print("PASS",name,flush=True)
def run(args,timeout=180,check=True):
    p=subprocess.run([str(x) for x in args],cwd=ROOT,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=timeout)
    if check and p.returncode: raise RuntimeError(f"{args}: {p.returncode}\n{p.stdout.decode(errors='replace')}")
    return p
def sha(b): return hashlib.sha256(b).hexdigest()
def validate(b):
    if len(b)!=576+4*P: raise ValueError("length")
    magic,ver,v,d,l,h,f,t,step,n,eps,theta=struct.unpack_from("<4s7I2Q2f",b)
    if (magic,ver,v,d,l,h,f,t,step,n)!=(b"AGPT",1,27,D,L,H,F,T,STEPS,P):raise ValueError("header")
    if not(0<eps<1 and 1<theta<1e9):raise ValueError("numerical config")
    if b[64:91]!=A or any(b[320+x]!=i for i,x in enumerate(A)):raise ValueError("vocab")
    if any(not math.isfinite(x[0]) for x in struct.iter_unpack("<f",b[576:])):raise ValueError("weights")
    return eps,theta
run(["node",HERE/"prepare.cjs",OUT])
data=(OUT/"corpus.txt").read_bytes(); meta=json.loads((OUT/"corpus.json").read_text())
gate("01 codec pin/selfTest",meta["selftest"]==23 and meta["corpus_sha256"]==sha(data))
gate("02 exact Base27 sorted vocabulary",bytes(sorted(set(data[:len(data)*9//10])))==A and len(data)*9//10==meta["train_bytes"])
run(["make","train"])
exe=ROOT/"build/asm-gpt-train"
gate("03 native NASM ELF",exe.read_bytes()[:4]==b"\x7fELF" and b"INTERP" not in run(["readelf","-l",exe]).stdout)
ckpt=OUT/"vi-smoke.ckpt"
p=run([exe,"--data",OUT/"corpus.txt","--layers",L,"--dim",D,"--heads",H,"--hidden",F,"--batch",4,"--seq",T,"--steps",STEPS,"--lr","0.003","--seed",42,"--eval-every",20,"--eval-batches",8,"--log-every",20,"--sample-every",0,"--plain","-t",1,"--save",ckpt])
(OUT/"training.log").write_bytes(p.stdout); print(p.stdout.decode(),flush=True)
loss=[float(x) for x in re.findall(rb"val_loss=([0-9.]+)",p.stdout)]
gate("04 real training loss improvement",len(loss)>=2 and all(map(math.isfinite,loss)) and loss[-1]<loss[0])
b=ckpt.read_bytes(); eps,theta=validate(b)
gate("05 checkpoint AGPT shape/vocab/finite",True)
prompts=["toiy ","chugj ta "]
def sample(s):
    p=run([exe,"--load",ckpt,"--sample-only","--prompt",s,"--sample-tokens",12,"--temp",0,"--seed",42,"-t",1])
    x=p.stdout.rstrip(b"\r\n")
    if not x.startswith(s.encode()) or len(x)!=len(s)+12 or not set(x)<=set(A):raise RuntimeError(repr(p.stdout))
    return x
expected=[sample(s) for s in prompts]
gate("06 native checkpoint reload deterministic",expected==[sample(s) for s in prompts])
def arr(name,fn):
    return "static const float "+name+"[T][HD/2]={"+",".join("{"+",".join(float(fn(t/(theta**(2*i/(D//H))))).hex()+"f" for i in range(D//H//2))+"}" for t in range(T))+"};\n"
(OUT/"model.h").write_text(f"#define V 27\n#define L {L}\n#define D {D}\n#define H {H}\n#define HD (D/H)\n#define F {F}\n#define T {T}\n#define P {P}\n#define STEPS {STEPS}\n#define EPS {eps.hex()}f\n"+arr("RC",math.cos)+arr("RS",math.sin))
# Assembly incbin: exact original checkpoint; no logits or generated text in image.
(OUT/"payload.asm").write_text('section .rodata align=16\nglobal ckpt_start,ckpt_end\nckpt_start: incbin "'+str(ckpt)+'"\nckpt_end:\nsection .note.GNU-stack noalloc noexec nowrite progbits\n')
run(["nasm","-f","elf64",OUT/"payload.asm","-o",OUT/"payload.o"])
flags=["-O2","-fno-fast-math","-ffp-contract=off","-I",OUT]
run(["gcc",*flags,"-DHOST","-no-pie",HERE/"infer.c",OUT/"payload.o","-o",OUT/"host-ref"])
def outputs(raw):return re.findall(rb"VI-GEN:([ a-z]+)\r?\n",raw)
host=run([OUT/"host-ref"]).stdout;(OUT/"host.log").write_bytes(host)
gate("07 independent scalar transformer greedy parity",outputs(host)==expected and b"VI-AGPT-PASS" in host)
run(["nasm","-f","elf64",HERE/"boot.asm","-o",OUT/"boot.o"])
run(["gcc",*flags,"-m64","-ffreestanding","-fno-stack-protector","-fno-pie","-fno-pic","-fno-builtin","-mno-red-zone","-c",HERE/"infer.c","-o",OUT/"infer.o"])
run(["ld","-m","elf_x86_64","-T",HERE/"linker.ld","-nostdlib","-o",OUT/"vi-os.elf64",OUT/"boot.o",OUT/"infer.o",OUT/"payload.o"])
run(["objcopy","-O","elf32-i386",OUT/"vi-os.elf64",OUT/"vi-os.elf"])
run(["grub-file","--is-x86-multiboot",OUT/"vi-os.elf"])
gate("08 Multiboot bootable ELF",True)
q=run(["qemu-system-x86_64","-machine","pc,accel=tcg","-cpu","qemu64","-m","64M","-kernel",OUT/"vi-os.elf","-display","none","-serial","stdio","-monitor","none","-no-reboot","-device","isa-debug-exit,iobase=0xf4,iosize=0x04"],timeout=60,check=False)
(OUT/"qemu.log").write_bytes(q.stdout);print(q.stdout.decode(errors="replace"))
gate("09 bare-metal Transformer inference exact greedy parity",q.returncode==33 and b"VI-AGPT-BOOT" in q.stdout and b"VI-AGPT-PASS" in q.stdout and outputs(q.stdout)==expected)
for bad in [b[:20],b"XXXX"+b[4:],b[:64]+b"x"+b[65:],b[:576]+struct.pack("<I",0x7fc00000)+b[580:]]:
    try:validate(bad)
    except ValueError:continue
    raise RuntimeError("accepted corrupt checkpoint")
gate("10 corrupt checkpoint rejection (host validator)",True)
report={"status":"PASS","gates":gates,"params":P,"shape":{"L":L,"D":D,"H":H,"F":F,"T":T,"V":27},"steps":STEPS,"validation_loss":loss,"checkpoint_sha256":sha(b),"kernel_sha256":sha((OUT/"vi-os.elf").read_bytes()),"checkpoint_bytes":len(b),"kernel_bytes":(OUT/"vi-os.elf").stat().st_size,"samples":[x.decode() for x in expected],"scope":"synthetic smoke, FP32, fixed prompts, minimal bare-metal payload; not Nano317K or production OS"}
(OUT/"report.json").write_text(json.dumps(report,indent=2)+"\n");print(json.dumps(report,indent=2))
