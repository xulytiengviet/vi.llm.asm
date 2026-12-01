# Stable acceptance / VI.LLM.ASM 0.3 RC1
Long Ngo — Vietnamese extension, MIT. Upstream MIT notices preserved. Converter separately licensed.
No release is Stable merely because CI succeeds. No external certification is claimed.

| Gate | Required evidence |
|---|---|
| Native Phase 07 | 1002/1002 dot, 27/27 Base27, 729/729 logits and exact fixture reconstruction |
| Browser | Chromium, Firefox, WebKit E2E on same commit; deployed URL smoke; mobile width |
| Licensed converter | 23/23 selfTest and real converter end-to-end on authorized machine; SHA-256 pin |
| Integrated build | phases 01–04, 06 compile; phase 05 userspace parity; phase 07 native |
| Runtime | QEMU Qwen3 smoke, mini-GPT parity; separate isolated hypervisor and eBPF kernel verification, Zero-App OS runtime |
| Security | independent review, dependency/SBOM and license audit; no unresolved critical/high findings |
| Release | reproducible artifacts, hash manifest, documented supported OS/browser, install/update/uninstall test |
| Model quality | independent corpus and documented thresholds before claiming a Vietnamese LLM |
| Approval | signed scope-specific acceptance record with commit and log links |

Status: RC1. A failed, cancelled, skipped or unavailable mandatory gate is NOT a pass. Public CI cannot distribute the proprietary converter; run the licensed local test and retain its output. No firmware/hardware claims. Full-system stable requires all runtime gates; isolated tests must not run on production hosts.
