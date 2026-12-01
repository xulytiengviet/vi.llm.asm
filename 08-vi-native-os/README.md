# Phase 08 — CVNSS4.0 native Transformer / bare-metal bridge (experimental)
Long Ngo / MIT extension; upstream NASM trainer preserved; converter separate license.

`node prepare.cjs` converts synthetic Vietnamese sentences to CVSS, checks SHA-256 and selfTest, normalizes lowercase ASCII and verifies exactly 27 symbols. Trainer auto-discovers sorted bytes (space ID 0, a–z 1–26), unlike Phase 07's a–z then space. Both are Base27, but not interchangeable IDs. No ternary weights claim.

`python3 08-vi-native-os/verify.py` trains genuine FP32 Mini-GPT with upstream NASM forward/backward/AdamW, saves AGPT v1, reloads greedy samples, and embeds exact checkpoint into a separate minimal Multiboot kernel. Independent freestanding scalar C inference implements RMSNorm, causal multihead attention, RoPE, SwiGLU and untied head; NASM boot enters long mode. RoPE tables generated from checkpoint metadata on host. QEMU TCG boots without Linux, JS, Python or filesystem and regenerates the samples, comparing with NASM trainer. No precomputed text embedded. This is a bare-metal inference payload, not full interactive OS, native codec or Nano-317K. Host validator handles corrupt checkpoint; boot checks header/vocab/finite weights. No claim of security certification.

## Reproduce (Linux x86-64, AVX2/FMA)
    sudo apt install nasm binutils gcc make python3 nodejs qemu-system-x86 grub-common
    python3 08-vi-native-os/verify.py

Outputs in build/vi-native: corpus.json, training.log, vi-smoke.ckpt, host.log, vi-os.elf, qemu.log, report.json. Report only written after all 10 gates pass; CI logs are the evidence. The smoke corpus is synthetic and repeated, no external quality claims. Target larger models only after this path passes. Use isolated QEMU, not physical hardware. Future: interactive serial input, native CVNSS codec, independent corpus, fixed ID ABI and Nano-317K, quantized backend, full kernel runtime.

## VI-SMOKE-22K model card
See [CDN model card](https://xulytiengviet.github.io/vi.llm.asm/cdn/v0.4.0/#model) for parameter breakdown, synthetic corpus and actual validation curve, intended use, limits, and runtime parity. 22,368 FP32 parameters (89,472 weight bytes), 90,048-byte AGPT checkpoint, context 32. Intended for end-to-end pipeline smoke and teaching, not production Vietnamese generation. Two fixed greedy prompts verified; no full logits or independent language quality claim.

## CVNSS4.0 Generative Chat Studio
CDN Chat has explicit local Base27 generation, online DeepSeek Teacher (CQN generation then converter) and experimental direct CVSS output with alphabet/canonical roundtrip rejection. No automatic fallback, no persistent key/history; explicit JSONL export with training_ready=false. DeepSeek is not CVNSS-trained and cannot replace native student. Tests mock external API; live API requires user key and CORS support. See [Chat](https://xulytiengviet.github.io/vi.llm.asm/cdn/v0.4.0/#chat).

## Reversible CVNSS-CIR v1
Browser SDK adds exact source transport with restore sidecar and a separate generated IR with explicit reviewed-lexicon CQN candidates. `generateIR` masks logits at each step to complete known words within budget; `generate` retains raw reference parity. Chat and live demo use constrained generation. This is a small lexicon, not semantic correctness, not native kernel constrained decoding. The original converter is unchanged. Independent corpus, full lexicon and native implementation remain R&D.

### CIR sync-2
Single Base27 projection for Unicode pass-through, explicit source-confirmed CVSS (`resolveCVSS`), indexed prefix masking and cancellable async inference. Raw native parity API unchanged. Browser and Node gates verify source confirmation, projection, progress/abort, and the existing native checkpoint. Lexicon remains small; no language quality or live DeepSeek API certification.
