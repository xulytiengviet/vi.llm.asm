# VI.LLM.ASM / Terminal Research Lab v0.3 RC2

Giao diện trắng đen monospace. Phase 07 độc lập; giữ nguyên phase 01–06. Bigram 27 ký hiệu, 729 trọng số INT8, kernel GNU Assembly x86-64 System V; browser là JS reference. Không phải LLM Transformer, không phải firmware ESP32.

## Reproduce (Linux x86-64 / WSL2)
```sh
make test
node reproduce.cjs converter/CONVERTER.JS
python3 verify_repro.py
python3 -m http.server 8000
```
Open http://localhost:8000. Browser automatically loads the exact integrated converter via SRI; optional file picker compares SHA-256. Requires a secure context (HTTPS or localhost). No upload. The integrated converter retains its separate license; see converter/NOTICE.txt.

Expected fixture: 23 converter tests, 27 Base27 mappings, 1002 native dot cases, 729 logits parity, 16/39 held-out character predictions. Four synthetic training sentences and two synthetic test sentences; not independent quality benchmark. No transitions across documents. Case/punctuation discarded; canonical conversion ambiguous. Keep original text separately.

Local reference report from 2026-12-01: Linux x86-64, GCC 14.2, Node 22.16. New lab code follows MIT; converter is separately licensed. No claim of Stable. Independent corpus, browser integration testing, device measurements, and actual NanoLLM training are pending.

## Architecture and correct use
Read [Vietnamese manual](manual.html#architecture), [upstream phases](manual.html#phases), [benchmark methodology](manual.html#benchmark) and [scope](manual.html#scope). Phase 07 is an independent experimental extension; upstream performance figures are not VI results. No change to upstream Qwen3 tokenizer/weights. Browser runs JS reference; native uses Python plus GNU assembly scalar dot kernel. Long Ngo develops the Vietnamese extension under MIT; original upstream notices and separate converter license remain.

## Pascal / 1990s Web UI (RC2)
Open index.html via localhost or HTTPS. Integrated converter/CONVERTER.JS is byte-identical to the supplied file; SHA-256 pinned via SRI and audited on load. No file picker required. Directory.html lists the public files. Optional local file verification accepts only the identical hash. The converter is excluded from MIT; see converter/NOTICE.txt.
