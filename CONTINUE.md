# LinuxRun development handoff

## Current objective
Boot the unchanged, official Arch Linux ISO to a usable live shell inside LinuxRun itself. Do not substitute a VM or another emulator.

## Repository state
- Default branch: `main`
- Current preview: `v0.35.105`
- Runtime: Node.js 22+
- Emulator: custom JavaScript x86 implementation
- No ISO is bundled.

## Known boot status
- Linux kernel 6.12.123 previously reached boot logging, memory setup, and self-tests, but stopped before userspace.
- The unchanged stock Arch ISO previously stopped during CPU feature checks.
- CPUID now advertises the implemented x87 FPU, TSC, MMX, FXSR, PAE, MSR, PSE, CX8 and CMOV features, with regression tests. Local APIC and SSE/SSE2 remain deliberately unadvertised until their implementations are complete.

## Current change
- Adds a built-in Node.js test runner using `node --test`.
- Adds regression coverage for ATAPI READ(10) multi-phase PIO reads, INQUIRY identity, READ CAPACITY geometry, and REQUEST SENSE reporting.
- Corrects long-mode noncanonical virtual-address handling: it now raises a guest #GP(0) instead of leaking a host exception.
- Adds four-level paging regression tests for translation, accessed/dirty bits, NX instruction-fetch faults, and noncanonical-address exceptions.
- Corrects CPUID leaf 1 to expose the implemented x87 FPU, TSC and MMX bits while continuing to withhold APIC, SSE and SSE2 bits that are not complete.
- Adds CPUID feature-contract and RDTSC regression tests.
- Fixes legacy slave-PIC cascade tracking so IRQ2 is reasserted when an unmasked slave request remains pending after master EOI.
- Adds regression tests for slave PIC delivery, slave and master masking, EOI handling, and PIT channel-zero IRQ generation.
- GitHub Actions run #40 passed syntax validation and all 13 regression tests.
- Fixes the startup banner so it reports v0.35.105 consistently with package.json and README.md.
- GitHub Actions verified the combined ATAPI and x86-64 paging regression suite: 6 tests passed, 0 failed.
- CI run #30 passed both JavaScript syntax validation and all six regression tests.
- CI now runs JavaScript syntax checks across `src/` and `test/` before running the regression suite.
- These tests are regression coverage only; they do not prove the Arch ISO boots.

## Next engineering priorities
1. Run `npm run check` and `npm test` on Node.js 22+ and fix any regression failures.
2. Reproduce the exact stock Arch boot stop with the original ISO and preserve the complete trace/log.
3. Map the kernel's reported CPU requirements to implemented CPUID bits and instruction support. Never claim SSE/SSE2 or other features that are not fully implemented.
4. Continue kernel boot-path work from the first reproducible fault, with focused tests for every new instruction/device behavior.
5. Verify the unchanged Arch ISO reaches a live shell before describing LinuxRun as boot-capable.

## Important constraints
- Keep work on `main`.
- Do not include or redistribute an Arch ISO.
- Do not claim successful boot without an actual end-to-end test using the original ISO.
