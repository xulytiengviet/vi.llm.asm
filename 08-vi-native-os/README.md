# Phase 08 — CVNSS4.0 native Transformer / bare-metal bridge (experimental)
Long Ngo / MIT extension; upstream NASM trainer preserved; converter separate license.

`node prepare.cjs` converts synthetic Vietnamese sentences to CVSS, checks SHA-256 and selfTest, normalizes lowercase ASCII and verifies exactly 27 symbols. Trainer auto-discovers sorted bytes (space ID 0, a–z 1–26), unlike Phase 07's a–z then space. Both are Base27, but not interchangeable IDs. No ternary weights claim.

`python3 08-vi-native-os/verify.py` trains genuine FP32 Mini-GPT with upstream NASM forward/backward/AdamW, saves AGPT v1, reloads greedy samples, and embeds exact checkpoint into a separate minimal Multiboot kernel. Independent freestanding scalar C inference implements RMSNorm, causal multihead attention, RoPE, SwiGLU and untied head; NASM boot enters long mode. RoPE tables generated from checkpoint metadata on host. QEMU TCG boots without Linux, JS, Python or filesystem and regenerates the samples, comparing with NASM trainer. No precomputed text embedded. This is a bare-metal inference payload, not full interactive OS, native codec or Nano-317K. Host validator handles corrupt checkpoint; boot checks header/vocab/finite weights. No claim of security certification.

## Reproduce (Linux x86-64, AVX2/FMA)
    sudo apt install nasm binutils gcc make python3 nodejs qemu-system-x86 grub-common
    python3 08-vi-native-os/verify.py

Outputs in build/vi-native: corpus.json, training.log, vi-smoke.ckpt, host.log, vi-os.elf, qemu.log, report.json. Report only written after all 10 gates pass; CI logs are the evidence. The smoke corpus is synthetic and repeated, no external quality claims. Target larger models only after this path passes. Use isolated QEMU, not physical hardware. Future: interactive serial input, native CVNSS codec, independent corpus, fixed ID ABI and Nano-317K, quantized backend, full kernel runtime.
