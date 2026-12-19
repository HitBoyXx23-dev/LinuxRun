# Handoff v0.9
Removed GUI and HTTP server. Added real-mode 16-bit addressing LGDT/LIDT/SGDT/SIDT subset with 24-bit bases; no prefix support for these instructions. Descriptor tables are stored but not used for segment translation. Protected mode transitions still explicitly rejected. Next: descriptor validation and segment caches, protected mode decoder, paging, long mode, devices. Target archlinux-2026.12.01-x86_64.iso, not available for testing. Run node tests/test.js. Synthetic tests only.

## v0.10 handoff
protected.js adds a limited protected-mode interpreter. Next: data/stack segment caches, ModR/M and SIB addressing, arithmetic, exceptions and paging. Do not claim Arch boots. Run node tests/test.js.

## v0.13
Data/stack segment subset and direct memory operations tested. Next: ModR/M and SIB, arithmetic, exceptions and paging. No real ISO or Windows testing.

Added default 32-bit protected ModR/M and SIB addressing, MOV/LEA, selected ALU operations and short conditional branches. Synthetic test only; no paging or Linux boot. Address-size overrides and ADC/SBB remain unsupported.

v0.13: integrated legacy supervisor 4 KiB paging into protected instruction fetch, descriptor reads, data and stack accesses. CR2 records faults, but no guest exception delivery yet. PAE, long mode, large pages, user permissions and actual Arch boot remain unsupported. RAM remains 1 MiB. Tests are synthetic; Windows not tested.

## v0.14
PAE walker in paging.js uses 64-bit entries and supports 4 KiB and 2 MiB mappings within physical RAM. Protected CR4.PAE writes enabled. No NX, user permissions, complete reserved-bit validation or guest exception delivery. Next: EFER/MSR, four-level paging, 64-bit decoder, larger RAM and devices. Run node tests/test.js. Arch ISO unavailable; no Windows testing.

## v0.15
Added EFER RDMSR/WRMSR in protected mode and initial four-level supervisor paging, including high-half addresses. 23 regression groups pass. No 64-bit instruction execution, NX, full privilege checks or guest exceptions yet. RAM remains 1 MiB. Arch ISO and Windows untested. Next: 64-bit register file and instruction decoder.

## v0.21 handoff
exec64.js implements a limited long-mode interpreter; protected.js permits a far jump to a valid long code descriptor. Run node tests/test.js. Next: 64-bit ModR/M and SIB memory operands, RIP-relative addressing, conditional branches, exceptions and CPU/device integration. Arch ISO remains untested and unsupported; no external engines or GUI.

## v0.21
Added 64-bit ModR/M memory operands, SIB, RIP-relative addressing, LEA, immediate arithmetic and short/near conditional branches. 25 regression groups pass. Still supervisor-only partial CPU; no real Arch boot, Windows test, or hardware replication. Next: exceptions, devices and expanded RAM.

## v0.21 handoff
RAM sizing and BIOS E820 implemented; tests added to test.js. Next: A20, interrupt delivery, device bus and real ISO boot tracing. No GUI or external emulator.

## v0.21
Real-mode A20 gate via port 92h and BIOS INT 15h AX=24xx; byte IN/OUT and minimal COM1 transmit/status. Protected/long-mode port instructions, interrupts, timers and complete UART remain pending. Synthetic tests only; Arch ISO and Windows not tested.

## v0.21
Byte-sized IN/OUT now works in protected and long mode. Wide port accesses fail explicitly. Two regression groups added. Interrupt controllers, timers and real Linux boot remain pending.

## v0.21 update
Basic PIC register model and PIT channel 0 instruction-clock counter added. IRQ requests can be latched and acknowledged by the device model, but are not delivered to CPU handlers. Slave cascading, priority arbitration, accurate timing and other PIT channels remain incomplete. Two new regression groups pass. Arch ISO and Windows remain untested.

## v0.22 handoff
Added interrupts.js after timers.js in pc.js. Real-mode master PIC IRQs push FLAGS, CS, IP and clear IF/TF; IRET restores state. Existing BIOS INT shims remain unchanged. Fixed priority masking of lower/equal IRQs while an IRQ is in service. Tests in test.js cover IRQ delivery, STI delay, EOI, IRET and nested PIC priority. Next: protected-mode IDT gates and stack frames, then long-mode gates, HLT wakeup, slave PIC cascade and exceptions. No real ISO test performed.

## v0.23
Added ring-zero 32-bit IDT interrupt/trap gate delivery and IRET, CLI/STI shadow. Synthetic IRQ test passes. No privilege transitions, exception error codes, long-mode interrupts, HLT wakeup or real ISO validation. Next: long-mode interrupts and exception handling. Run node tests/test.js.

## v0.24
Added longirq.js: same-ring zero 64-bit interrupt/trap gates, aligned five-slot stack frame, CLI/STI shadow and IRETQ. Synthetic regression passes. No IST, privilege changes, exception error codes, HLT wakeup or real ISO validation. Next: exception delivery and wakeup. Run node tests/test.js. Windows untested; Arch cannot boot yet.

## v0.25
Added deterministic HLT wakeup for deliverable PIC interrupts and enabled PIT channel 0. The run loop fast-forwards the instruction clock to the next timer event when eligible. Two new regression groups cover wakeup and masked IRQs. No wall-clock waiting, asynchronous input, privilege transitions or real Linux boot support yet. Windows untested.

## v0.26
Added custom PCI configuration mechanism #1 with minimal read-only host/ISA bridge identities and absent-device responses. Protected and long mode port I/O now supports PCI word/dword access; other wide ports remain unsupported. Two new regression groups passed. No functional PCI storage device, real ISO boot or Windows validation.

## v0.27
Read-only polling ATAPI primary-master device: INQUIRY, REQUEST SENSE, TEST UNIT READY, READ CAPACITY and READ(10), up to 31 sectors per command. No PCI IDE bridge, DMA, IRQ, reset or string I/O yet. Next: connect IDE PCI function and implement REP INSW. Real Arch boot unverified.

## v0.28 handoff
Added PCI IDE function 1, ATAPI reset and dword PIO tests. Next: writable PCI configuration, storage IRQ and string I/O. Arch ISO and Windows remain untested.

## v0.29
PCI command register bits 0–2 can be written and read back per device. This is configuration storage only; device enable and bus mastering effects are not implemented. Added regression coverage. Arch boot remains unsupported.

## v0.30 handoff
Added cascade.js and ATAPI IRQ14 notifications. Tests cover dual EOI, alternate status and nIEN. Next: accurate interrupt line behavior, string I/O, DMA, writable disks and CPU exceptions. No real ISO or Windows validation.

## v0.31 handoff
Added stringio.js and decoder integration in protected.js and exec64.js. Tests exercise actual ATAPI packet transfer via REP INSW and REP OUTSD. Next: real-mode string I/O, address overrides, exception delivery, DMA and real boot tracing. Windows and actual Arch ISO not tested.

## v0.32
Real-mode scalar port I/O (8/16/32-bit) and REP INS/OUTS with 16-bit addressing, including operand-size override. 53 regression groups passed under Node.js. Address-size and segment overrides, DMA, writable disks, CPU exceptions and real Arch boot remain incomplete. Windows not tested.

## v0.33
Real-mode string I/O now supports 32-bit address-size override (ECX/ESI/EDI) and source segment overrides for OUTS; INS retains ES. Two new regression groups passed. Other instruction families do not gain address overrides. DMA, persistent disks, full CPU exceptions and real Arch boot remain incomplete; Windows not tested.

## v0.34
Optional secondary-master ATA raw disk: `node src/main.js image.iso --disk=disk.img`. Use a disposable, existing regular file sized in multiples of 512 bytes; guest writes modify it. Supports polling LBA28 PIO read/write, identify and flush. No BIOS disk integration, DMA or disk IRQ yet. Two new tests passed (persistence across reopen and bounds rejection). Arch boot and Windows remain untested.

## v0.35
Secondary ATA IRQ15 for read/identify/error and completed writes; nIEN masks new IRQs, alternate status preserves device IRQ flag. Deselected drive data transfers ignored. Simplified whole-command PIO, no per-sector IRQ timing or DMA. Arch boot and Windows remain untested. Run `node tests/test.js`.

Unreleased development: secondary IDE bus-master DMA read/write with PRDT bounds validation; synchronous only, no ATAPI DMA. Synthetic tests pass.

Unreleased: primary ATAPI DMA data-in, PRDT validation, completion IRQ14 and separate features latch. Synchronous exact-length transfers only.

Unreleased: explicit UD2 (#UD) and INT3 (#BP) delivery through existing real-mode and same-ring protected/long-mode gates. Fault and trap return addresses tested. Other unsupported instructions remain diagnostics; page faults, error codes, privilege transitions and gate DPL checks remain incomplete. 65 passing regression messages on Node 22/Linux. No v0.36 release.

Unreleased: optional exception error-code stack frames in same-ring protected and long mode; synthetic vector 14 frame and return tests pass. Automatic page-fault delivery is not implemented.

Unreleased: typed supervisor paging faults and automatic same-ring vector 14 delivery, with saved instruction pointer and error code. Unmapped fetch regression passes. Partial instruction side effects, nested faults, user permissions and NX remain unsupported.

## v0.35.1
Experimental snapshot, not a completed release. Includes the unreleased BIOS disk, DMA and exception changes documented above. Arch boot/install and Windows execution are unverified; UEFI and networking remain incomplete.

## v0.35.2
Fix real-mode 66 31/33 XOR, add dword ModR/M MOV, AND, OR and TEST. Synthetic regression coverage; actual Arch boot and Windows remain unverified. Address and segment overrides for these operations remain incomplete.

## v0.35.3 handoff
Moved JS implementation to src/ and tests to tests/. Added bootops.js for real-mode string memory instructions and immediate pushes. Run node tests/test.js. Actual Arch boot is still blocked by incomplete CPU/firmware; obtain real ISO and reproduce next failure before claiming compatibility.

## v0.35.4 handoff
User reported segment-prefixed opcode 8C at CS:IP 0:7c7a. Fixed shared real-mode ModR/M segment moves and combined operand/segment prefixes for the existing wide decoder. Two new synthetic regression groups passed. Next: obtain actual boot image bytes and trace bootloader; full Arch boot is not established.

## v0.35.5
Real-mode segment PUSH/POP (ES, CS push only, SS, DS, FS, GS), 16/32-bit stack slots and POP SS interrupt shadow. Protected-mode segment stack instructions remain incomplete. Actual Arch ISO and Windows not tested.

## v0.35.7
Real-mode XCHG, POP r/m, FE/FF INC/DEC and near indirect CALL/JMP/PUSH, far immediate CALL and RET, LEAVE, CBW and CWD. Three new regression groups pass. Far indirect transfers and 32-bit variants remain incomplete. Arch ISO and Windows not tested.

## v0.35.7
Real-mode shifts, rotates, accumulator TEST and conditional loops. Actual Arch boot remains unverified; 32-bit variants are incomplete.

## v0.35.8
Real-mode F6/F7 TEST, NOT, NEG, MUL, IMUL, DIV and IDIV (8/16-bit), including divide-error delivery. Three new regression groups passed. 32-bit variants and actual Arch boot remain unverified; Windows not tested.

## v0.35.9
Real-mode operand-size override F7 arithmetic: TEST, NOT, NEG, MUL, IMUL, DIV and IDIV. BigInt preserves exact double-width arithmetic. Four new regression groups pass. Address-size overrides and protected-mode variants remain incomplete. Actual Arch ISO boot and Windows execution are unverified.

## v0.35.10
Real-mode operand-size override shifts and rotates (C1/D1/D3), including memory operands, carry and masked counts. Three new regression groups pass. Arch ISO boot and Windows remain unverified; protected-mode coverage remains incomplete.

## v0.35.11
Real-mode dword ADD/SUB/CMP register and memory forms, group 81/83 immediate ALU (including ADC/SBB), C7 immediate MOV. Two regression groups added; protected-mode and actual Arch boot remain incomplete and Windows untested.

## v0.35.12
Protected-mode ADC/SBB, INC/DEC, TEST and accumulator immediate arithmetic added. Two synthetic regression groups passed. Actual Arch ISO and Windows remain untested; protected mode remains incomplete.

## v0.35.13
Protected-mode near conditional branches, indirect near CALL/JMP, PUSH and INC/DEC (FF group), and RET with stack adjustment. Two new regression groups passed. Far transfers, full segmentation, real Arch boot and Windows validation remain incomplete.

## v0.35.14
Protected-mode byte MOV, MOVZX and MOVSX with register and memory sources. Two regression groups added. Default 32-bit addressing only; Arch boot and Windows unverified.

## v0.35.16
Protected-mode ModR/M 16-bit addressing, address-size overrides and data segment overrides for decoded memory operands. String instructions and CS data reads remain incomplete. Arch boot and Windows unverified.

## v0.35.16
Protected-mode MOVS, STOS, LODS, CMPS and SCAS with REP/REPNE, address-size and source segment overrides. String I/O now accepts protected address overrides. Readable code segments allowed for data reads. Two new regression groups. Ring-zero only; Arch and Windows boot unverified.

## v0.35.17
Expanded long-mode ADC/SBB, AND/OR and group 81 immediate arithmetic. Two regression groups added. Arch ISO boot and Windows remain unverified; privilege levels and broader long-mode instruction coverage remain incomplete.

## v0.35.18
Long-mode F7 group: 32/64-bit TEST, NOT, NEG, MUL, IMUL, DIV and IDIV. Two new multiply/divide regression groups passed. Divide faults use the existing long-mode interrupt path; fault delivery and other new variants are not independently tested here. Arch boot and Windows remain unverified.

## v0.35.19
Long-mode 32/64-bit shifts and rotates (C1/D1/D3), masked counts, register and memory operands. Three new regression groups. 16-bit variants and full Arch boot remain unverified; Windows not tested.

## v0.35.20
Long-mode CPUID (minimal leaves), EFER RDMSR/WRMSR and host-monotonic RDTSC approximation. Two regression groups added. No general MSR support, privilege enforcement, calibrated TSC or verified Arch boot.

## v0.35.21
Long-mode MOV to/from CR0, CR2, CR3, CR4 and CR8. Full-width CR2 and extended general registers supported. CR8 is stored only; no APIC priority integration. CR3 remains limited to 32 bits; privilege checks and mode exits are incomplete. Arch ISO and Windows not tested.

## v0.35.23
Added per-CPU STAR, LSTAR, CSTAR, SFMASK, FS_BASE, GS_BASE and KERNEL_GS_BASE MSR storage and canonical address validation. These are register state only; SYSCALL, SWAPGS and segment-base addressing are not implemented by this change. Arch boot and Windows remain untested.

### v0.35.23
Long-mode SWAPGS and FS/GS base addressing for existing ModR/M instructions; LEA excludes segment base. Synthetic tests pass. Full privilege enforcement, string segment overrides, SYSCALL/SYSRET and Arch boot remain incomplete.

## v0.35.24
Added long-mode PUSHFQ/POPFQ, signed immediate PUSH, RET imm16, CDQE/CWDE and CQO/CDQ. Two regression groups pass. Flag privilege handling is simplified; 16-bit variants, full privilege transitions, Arch boot and Windows validation remain incomplete.

## v0.35.25
Added long-mode MOVZX/MOVSX, CMOVcc and two-operand IMUL. Regression tests cover high-byte and REX byte registers, conditional moves and multiplication. Stable v1.0.0 requires actual Arch ISO boot, installation, persistent reboot, networking and Windows validation. These are not yet verified.

## v0.35.26
Added long-mode FF indirect near CALL/JMP, PUSH, INC/DEC and MOVSXD. Two regression groups passed. Far transfers, full privilege checks, Arch ISO boot and Windows execution remain unverified. Stable v1.0.0 requires actual boot, install, reboot and hardware validation.

## v0.35.27
Added long-mode byte MOV (immediate, register, memory), high-byte and REX byte registers, and SETcc. Regression tests cover RIP-relative writes and register preservation. Real Arch boot and Windows execution remain unverified. Next: byte arithmetic, system calls and hardware integration.

## v0.35.28
Long-mode byte ADD, OR, ADC, SBB, AND, SUB, XOR, CMP and TEST with ModRM register/memory operands and group 80 immediates. Two new regression groups pass. Accumulator immediate forms and full exception/privilege behavior remain pending. Arch ISO boot and Windows execution not verified.

## v0.35.29 handoff
Accumulator immediate arithmetic implemented in src/exec64.js. Two regression groups added. Next: operand-size overrides, byte shifts and real ISO boot tracing. Windows and Arch boot not verified.

## v0.35.30
Added long-mode BSWAP, BSF and BSR for 32/64-bit operands. Zero-input scans set ZF and retain the destination in this implementation. Full Linux boot, 16-bit overrides and privilege enforcement remain incomplete.

## v0.35.31
Added 32/64-bit BT, BTS, BTR and BTC register and memory forms, including immediate indexes and signed memory bit-string offsets. Two new regression groups pass. LOCK and 16-bit forms remain unsupported. Real Arch boot and Windows execution remain unverified.

## v0.35.32
Added long-mode XCHG byte, dword and qword register/memory forms and accumulator short forms. Flags preserved. Single CPU only; explicit LOCK and multi-CPU atomicity are not implemented. Real ISO boot and Windows remain unverified.

## v0.35.33
Added 32/64-bit XADD and CMPXCHG with arithmetic flags and register/memory operands. LOCK and multicore atomicity remain unsupported. Real ISO boot remains unverified.

## v0.35.34 handoff
Added LAHF/SAHF and carry controls in src/exec64.js. Regression tests cover flag preservation and existing CLD/STD. Next: operand overrides and privilege checks. GitHub import pending.

## v0.35.35 handoff
LOCK decoding added in src/exec64.js; regression coverage includes memory ADD/XADD and invalid forms. Next: operand-size overrides, architectural #UD delivery, paging permissions and actual ISO boot. Windows and Arch boot remain unverified.

## v0.35.36
Selected long-mode 16-bit operand overrides: MOV, arithmetic, CMP and TEST; preserve upper register bits and decode word immediates. Other word forms remain unsupported. Two regression groups passed. Real Linux boot and Windows execution remain unverified.

## v0.35.37
Added word accumulator immediate arithmetic and CBW/CWD in long mode, with regression tests. Real Linux boot and Windows testing remain pending.

## v0.35.38
Experimental SSE2 subset: XMM storage, MOVDQA, PXOR, PAND and POR. Tests cover MOVDQA, PXOR and alignment rejection. CPUID SSE advertisement, MXCSR, architectural faults, state save/restore and full Linux boot remain incomplete.

## v0.35.39
Added SSE2 MOVDQU unaligned 128-bit transfers, including extended XMM registers. Other F3 extended opcodes remain rejected. Full SSE2, MXCSR, privilege handling and real Linux boot remain incomplete.

## v0.35.40
Added LDMXCSR and STMXCSR in long mode, default 0x1f80, reserved-bit validation and regression tests. Floating-point arithmetic, FXSAVE/FXRSTOR and architectural exception delivery remain incomplete. Real ISO boot and Windows execution unverified.

## v0.35.41
Partial FXSAVE/FXRSTOR: XMM and MXCSR round trip, opaque legacy state, alignment and reserved-bit checks. No x87 execution or complete architectural exception semantics. Linux boot and Windows remain unverified.

## v0.35.42
Added SSE2 packed wrapping integer addition and subtraction (8/16/32/64-bit lanes), register and aligned memory forms. Byte and qword regression groups passed. Full Linux boot, Windows execution and GitHub synchronization remain unverified.

## v0.35.43
Added SSE2 PCMPEQB/W/D and PCMPGTB/W/D packed comparisons, with register and aligned memory operands. Two new regression groups passed. Full Linux boot, Windows execution and GitHub synchronization remain unverified or pending.

## v0.35.44
Added SSE2 PANDN, PMINUB, PMAXUB, PMINSW and PMAXSW. Three new synthetic regression groups pass. Actual Linux boot remains unverified; no target ISO was supplied. Windows untested.

## v0.35.45 handoff
Replaced host wall-clock based 64-bit RDTSC with a monotonic guest instruction counter. Added deterministic RDTSC regression test (two instruction steps produce delta 2). `node tests/test.js` passes on Node.js 22. This is not a calibrated hardware TSC; only the existing 64-bit execution path advances this counter. Real Linux boot, installer, networking, desktop and Windows testing remain incomplete. Next: implement cross-mode TSC accounting, accurate CPUID capability reporting, privilege and exception behavior, and boot tracing against a real Linux ISO.

## v0.35.46 handoff
Moved the guest instruction clock to the final CPU.step wrapper so real, protected, and long mode instructions all count (including fault attempts). Added `src/trace.js` with deterministic mode/register snapshots, `--trace=N` and `--steps=N` CLI options, failure-state reporting, and regression tests. No Arch ISO was provided or booted; real Linux boot remains unverified. Next: run `node src/main.js path/to/linux.iso --ram=512 --trace=10000 --steps=5000000` and fix the first observed failure. Do not claim full Linux boot based on synthetic tests.

## v0.35.47 handoff
Fixed El Torito selection for hybrid EFI/BIOS ISOs: choose bootable x86 BIOS no-emulation entry even when default is EFI, preserve its load segment, and validate image bounds. Added hybrid catalog regression test; existing synthetic ISO fixture now includes a standards-compliant descriptor terminator. `node tests/test.js` passes on Node 22. This does NOT implement UEFI or prove that Arch Linux boots. Next: test with a real ISO and fix the first actual guest fault. No QEMU dependency.

## v0.35.48 (2026-12-19)
- Reused the selected El Torito catalog entry's load segment directly, eliminating duplicate catalog traversal in `src/pc.js`.
- ISO inspection now reports `loadSegment` for each boot entry.
- CLI reports BIOS boot candidate count and explains EFI-only limitations.
- Added non-default boot load-segment regression test.
- Validation: `node tests/test.js` passes. A real Linux kernel boot remains unverified.
- Next: use a real BIOS-bootable ISO and capture the first unsupported instruction/fault; implement only the verified blockers. Do not claim Linux boots until a real kernel reaches a console.

## v0.35.49
- Fixed a bug that made `--trace` stop at the first HLT even when a timer interrupt could wake the guest. The traced and normal runners now share the same wakeup logic.
- Regression verifies identical guest instruction counts and final state after PIT/PIC wakeup. The synthetic ISO also ran through the CLI with tracing off and on.
- Next: use a real BIOS-bootable ISO to capture the first unsupported instruction or guest fault. No real Linux boot or Windows execution was verified.

## v0.35.50
- Real test image: official Arch Linux 2026.12.01 x86_64 ISO, verified against Arch's published SHA-256 and pinned PGP signing fingerprint. Boot with 128 MiB, no writable disk, Node 24/Linux.
- Fixed observed real-mode boot blockers: dword direct MOV, stack and flags instructions, SETcc, near Jcc, repeat CMPS, INC/DEC, MOVZX/MOVSX, immediate PUSH and diagnostic port 0x80. Added an El Torito read-only BIOS boot status response for the actual selected CD image, and kept buffer and drive checks.
- In protected mode, valid null data-segment loads keep the segment unusable; null SS still rejects. Added strictly ring-zero null LLDT handling without LDT lookup or non-null LDT support.
- All 178 synthetic regression messages passed. Real runs with and without trace reached the ISOLINUX protected-mode path and stopped on LTR AX (0F 00 D8, AX=0008), CS:IP=0020:89bb, attempted instruction 68,990. No task-register support, Arch kernel console, installation, or Windows host execution was verified. Next: model the TSS descriptor and LTR correctly, then rerun the same signed ISO; do not bypass descriptor checks.

## v0.35.51
- Implemented the 32-bit ring-zero LTR path for available, present GDT TSS descriptors, including the busy bit and remembered descriptor state. Hardware task switching, non-null LDTs and privilege transitions remain unimplemented.
- Added protected-mode instruction coverage for the observed loader path: byte ALU/TEST/SETcc/moffs, shifts and double shifts, exchanges, pop-to-memory with post-pop ESP, multiply/divide and bit operations, descriptor loads, flags, and a scoped 16-bit far-jump return to real mode. The real-mode return is only supported from interrupt-disabled, paging-off code and is not general hidden-segment-cache emulation.
- BIOS IVT entries model text display, ISO disk reads, conventional/E820 memory reporting, and no-key/modifier status. Calls through a BIOS far entry return via the original interrupt frame. No interactive keyboard or general graphics support is claimed.
- Verified the exact previously signed and checksum-verified Arch 2026.12.01 x86_64 ISO again. Traced and untraced runs now reach attempted instruction 1,264,510, stopping on protected FE at CS:IP 0020:00102b18 (post-decode IP 00102b19). No full Arch boot, kernel console, or Windows host validation.
- Next: inspect the FE operand from the actual boot trace, implement only the necessary guest semantics, and repeat both runs. Do not treat a higher step count or BIOS calls as Linux reaching userspace.

## v0.35.52
- Implemented protected byte INC/DEC (preserving carry), accumulator XCHG (word/dword), and byte SHL/SHR/SAR. Added BIOS enhanced keyboard nonblocking status and modifier query for the empty, headless input state. These changes do not provide interactive keyboard input.
- Advertise the existing COM1 UART at 0x3f8 in the BIOS Data Area. Syslinux requests serial output on this exact ISO. Port 3 is not redirected or treated as a valid UART.
- Reduced per-instruction overhead on the non-paged memory path. Paged accesses retain their existing translation and fault behavior. Normal execution still reports the original failing instruction address.
- Implemented the protected-mode x87 initialization and status/control-word stores used by Syslinux. Does not advertise complete x87 support or implement its arithmetic.
- A VBE controller query returns a BIOS failure status because the emulator has no graphical adapter. This does not configure graphics or modify the guest output buffer.
- See TEST-RESULTS.txt for the exact ISO, CLI command, last reached stage, and next blocker. No full Arch kernel boot or installation is claimed.
- Final traced and normal runs (512 MiB) both hit the fallback PCI BIOS probe (AX=B101h), attempted instruction 76,394,868. Investigate the caller and gap in INT 1Ah; use the existing PCI model if reporting any supported mechanism. Do not implement opcode F0 just to continue executing bytes in the real-mode interrupt table.

## v0.35.53
- Added callable INT 1Ah PCI installation, search and configuration services backed by the emulator's existing PCI bus. The guest sees the same bus via the BIOS and mechanism #1 I/O; this is not a general modern PCI or UEFI implementation.
- Added BIOS text-window scroll up/down and clear. It updates only the selected region and preserves neighboring cells.
- v1.0.0 is held. The exact December 2026 Arch ISO must boot to the live installer shell in LinuxRun. Installation to a disposable disk, persistent reboot, and Windows host validation remain outstanding.
- Reference: PCI BIOS Specification rev. 2.1, https://www-online.kek.jp/~yasu/Parallel-CAMAC/bios21spec.pdf
- Polling COM1 now has a bounded receive queue, distinct divisor-latch behavior, and a cooperative host terminal (`--serial-input`). No UART IRQ or standard graphical keyboard path.
- Guest execution reached the initial handoff after loading both kernel and initramfs. Added protected-mode JCXZ/JECXZ and LOOP family with address-size-correct count and unchanged flags.
- Final exact ISO CLI test loaded both files and entered the real-mode Linux setup code. Next blocker is 66 E8 rel32 at CS:IP 1000:02bf; bytes match the unmodified kernel image. This is not a live Linux boot.

## v0.35.54
- Implemented real-mode 32-bit near CALL/JMP and RET, including indirect CALL and 16-bit stack addressing, 32-bit ModR/M and SIB address override, LEA, IMUL, and dword ADC/SBB. Retain real-mode code/data limits; out-of-range control targets fault rather than silently truncating.
- The kernel's x87 reset/status/control probe and real-mode bit-test immediate now use the modeled x87 environment and architectural flag behavior. This is not a general x87 arithmetic implementation.
- The actual Arch install media entered Linux setup and its CPU check reported i486, then stopped because it requires x86-64. LinuxRun intentionally does not add unsupported CPUID flags. Next: use the exact guest requirements to implement and test the missing x86-64 feature contracts as real functionality, then retry kernel and userspace boot. The installer shell, persistent install/reboot, and Windows host run remain unverified. v1.0.0 and GitHub publication are held.

## v0.35.55
- Made CPUID use the same extended leaf in real, protected and long mode instead of making the loader see a different CPU. Guest RDTSC works in all three modes from the existing deterministic instruction clock.
- Added legacy 4 MiB PSE and supervisor NX for existing PAE and IA-32e page walkers, including execute-vs-data faults and the interrupt wrapper's early instruction fetches.
- Added CMOV, corrected real-mode TEST EAX imm32, made supported MSRs accessible from all modes, and implemented single-vCPU CMPXCHG8B, including write-permission and cross-page fault semantics. The tested PSE/MSR/PAE/CX8/CMOV support is reported to the guest. No blanket x86 feature claims.
- Arch now reaches the feature list rather than the i486-family error. Unadvertised FPU, FXSR, SSE, SSE2 are still required; continue with real CPU semantics rather than setting unsupported flags. Prior FXSAVE and SIMD were only a subset. No installer shell, disk installation, persistent reboot or Windows-host boot verification yet.

## v0.35.56
- Added modeled legacy and protected-mode FXSAVE/FXRSTOR and MXCSR paths shared with IA-32e. Eight XMM registers are saved/restored outside 64-bit mode; XMM8–15 and software-owned memory are not overwritten there. The long decoder retains sixteen XMM registers.
- Protected and long modes now share a packed XMM instruction implementation, including legacy aligned/unaligned 128-bit transfers, integer add/subtract, compare/min/max and bitwise operations.
- Added an initial x87 stack subset: constants, register duplication/exchange, sign operations, FSTP to stack register, and finite extended-precision register add/multiply at the default precision/rounding. TOP, abridged tags and 80-bit slot are shared with FX state. Verified one sequence against native x86 byte for byte. This is not broad x87 arithmetic, exception or rounding support.
- Arch accepts the tested FXSR capability and still requires FPU, SSE and SSE2; additional user/kernel CPU support is needed. Do not set the remaining flags to force progress. v1.0.0 remains on hold.
- Reference: Intel x86 instruction-set manual, FXSAVE memory layouts, https://www.intel.com/content/dam/www/public/us/en/documents/manuals/64-ia-32-architectures-software-developer-vol-2a-manual.pdf#page=515

## v0.35.57
- Added x87 memory operations: finite FLD/FST/FSTP for binary32/64 and extended80,
  signed integer loads, FLDCW, and selected memory add/multiply. The stack, FX
  state and rounding logic are shared by the real, protected, and long decoders.
- IEEE-to-extended conversions avoid host-number precision loss; finite x87
  stores follow the control-word rounding mode. Verified positive rounding
  thresholds, signed integer loads, and a cross-page FSTP fault that leaves both
  memory and the stack unchanged. One mixed-width 3.75 sequence matched native
  x86, including all ten bytes of the extended-precision record.
- General x87 exceptions, several encodings, special values, and SSE/SSE2
  floating-point coverage are still incomplete. The remaining CPUID flags
  stay off. Next: broaden the real FPU/SSE semantics, keeping the actual ISO
  as an independent boot gate. No live shell, install/reboot or v1 release.

## v0.35.58
- Implemented basic finite-input ADD/SUB/MUL/DIV for packed and scalar binary32/binary64 in protected and 64-bit mode, with MXCSR-directed rounding, status flags, and scalar MOVSS/MOVSD lane and memory-width behavior. Avoid double rounding by computing exact rational/dyadic results before one output rounding step.
- Native SSE test: 960 finite-input scalar results and status flags matched across all four rounding modes. Regression tests cover the decoded protected/long instruction paths, scalar memory width, packed multiplication, unmasked exception diagnostics and preservation of the destination.
- Remaining: instruction coverage beyond the tested subset; NaN/infinity inputs; full architectural SIMD exception delivery, controls and cross-mode support. Keep the generic FPU/SSE/SSE2 CPUID flags off until the actual feature contracts are implemented. The exact Arch ISO cannot boot to its live shell yet.

## v0.35.59
- Extended tested SSE add/subtract/multiply/divide to handle quiet/signaling
  NaNs, signed infinities, and invalid operand combinations. Arithmetic
  agrees with native result bits and MXCSR on 1,352 binary32/binary64
  special-value cases, plus the previous 960 finite cases.
- Routed the implemented SIMD register and memory opcodes through the
  real-mode decoder. The modeled unmasked SIMD arithmetic error now restarts
  through #XM when OS-enabled, or #UD otherwise. TS yields #NM before
  completing previously-supported operations. Destinations stay unchanged
  on the tested unmasked fault.
- Still not a complete x87/SSE/SSE2 feature contract. The exact December Arch
  ISO may reach the CPU gate but does not reach a live shell; do not advertise
  the remaining CPUID features until actual coverage supports them. Next:
  broaden conversions/comparisons, precise packed exception handling, and
  x87 arithmetic/control behavior. No v1 or GitHub release yet.
- Reference: Intel SIMD floating-point exceptions and NaN handling,
  https://cdrdv2-public.intel.com/843827/253665-sdm-vol-1-dec-24.pdf#page=280

## v0.35.60

- Added the four legacy SSE square-root forms through the shared decoder.
  The integer radicand yields a single rounded result using MXCSR; signed
  zero, denormals, infinities, and NaN payloads are handled before rounding.
- All 8,416 native x86-64 oracle results and MXCSR flags match across all four
  rounding modes, with and without DAZ/FTZ. Guest tests exercise all four
  forms and check packed lanes and scalar upper-lane preservation.
- Reference: [Intel SQRTPS](https://intel.github.io/SDM/instruction/SQRTPS.html)
  and [Intel SQRTSS](https://intel.github.io/SDM/instruction/SQRTSS.html).
- CPUID remains conservative. Next expand SSE comparisons/conversions,
  packed exception priority, and x87 arithmetic/control coverage.

## v0.35.61

- Added ordered and unordered scalar comparisons for binary32 and binary64
  through the shared real, protected and 64-bit decoders. Scalar memory is
  read at its actual width; NaNs, denormals and signed zero take distinct
  paths where required. Unmasked guest exceptions leave EFLAGS unchanged.
- Reproduce the 5,664 native comparisons with the two commands documented in
  `tests/sse-compare-diff.js`. The oracle checks both EFLAGS and MXCSR. The
  previous 8,416 native square-root cases are also still passing.
- [Intel instruction reference](https://intel.github.io/SDM/category/fp-comparison.html).
- Keep CPUID conservative. Next gaps include conversion instructions, packed
  floating-point comparison, packed exception priority, and x87 arithmetic.

## v0.35.62

- Implemented CVTSS2SI/CVTSD2SI and CVTTSS2SI/CVTTSD2SI. Results are rounded
  as exact integer ratios before the signed range check. The masked invalid
  result uses the architectural integer-indefinite encoding and unmasked
  exceptions do not overwrite the destination.
- Compared 18,304 result/MXCSR pairs with actual x86-64, checking binary32/64,
  32-/64-bit destinations, all rounding modes, truncation and DAZ; earlier
  compare and square-root native checks still pass.
- [Intel conversion instruction reference](https://intel.github.io/SDM/category/integer-conversion.html).
- Remaining CPUID features are not advertised. Next fill integer-to-float and
  packed comparison/conversion operations, and widen x87 arithmetic coverage.

## v0.35.63

- Added CVTSI2SS and CVTSI2SD. They read an actual signed integer GPR or
  scalar memory operand, round once, preserve other XMM bits, and leave the
  destination unchanged on a tested unmasked precision exception.
- All 8,368 native result/MXCSR pairs matched in four rounding modes, over
  both source widths and destination formats. The prior square-root,
  floating-point comparison, and float-to-integer comparisons still pass.
- [Intel conversion instruction reference](https://intel.github.io/SDM/category/integer-conversion.html).
- No change to FPU/SSE/SSE2 CPUID advertising. Next: additional x87
  arithmetic/control and packed comparisons, conversions and exceptions.

## v0.35.64

- Finite x87 add, multiply, subtract and divide now share exact ratio
  rounding across 24-, 53- and 64-bit precision and all four rounding modes.
  Added normal/reverse operations, signed integer memory sources,
  ST(i) destinations and explicit pop encodings.
- 6,912 finite cases matched native x86-64 extended result bits, precision
  status and C1. Guest checks cover real memory, protected pop and operand
  order, long signed integer reverse division, and single-precision rounding.
- [Intel x87 arithmetic reference](https://intel.github.io/SDM/category/fp-x87-arithmetic.html).
- Nonfinite operands, zero divisors, arithmetic underflow/overflow,
  exception delivery and many other instructions remain incomplete.
  CPU feature flags remain conservative; do not infer a successful boot
  from a host exit status.

## v0.35.65

- Added masked invalid/zero-divide behavior on x87 arithmetic, infinity
  signs, signed zeros, quiet/signaling NaN precedence and payload selection.
  IEEE binary32/64 and valid 80-bit memory paths can move those values;
  narrower loads and stores quiet signaling NaNs where required.
- 3,456 native extended result and status checks passed over the tested
  special values, all four rounding modes, and six arithmetic directions.
  The 6,912 previous finite arithmetic cases also passed again.
- [Intel architecture reference, x87 NaN behavior](https://cdrdv2-public.intel.com/851056/253665-087-sdm-vol-1.pdf#page=103).
- Full x87 denormal arithmetic, exponent overflow/underflow, deferred
  unmasked exceptions and many other operations remain incomplete.

## v0.35.66

- Added FIST and FISTP integer memory stores and the truncating FISTTP.
  Keeps or pops ST(0) as specified, stores the architected indefinite
  integer for masked invalid cases, and preserves the source and status
  when a tested cross-page memory store faults.
- All 9,280 native integer result and x87 status checks matched across
  tested widths, opcodes and control modes. Reproduce with the commands
  in `tests/x87-integer-diff.js`.
- [Intel x87 data transfer reference](https://intel.github.io/SDM/category/fp-x87-data_transfer.html).
- No feature-bit changes. Deferred unmasked exceptions, more x87
  operations and broad SSE/SSE2 coverage remain necessary.

## v0.35.67

- Added FCOM/FCOMP/FCOMPP, FUCOM/FUCOMP/FUCOMPP, FCOMI/FCOMIP,
  FUCOMI/FUCOMIP, FICOM/FICOMP and FTST for the modeled operand classes,
  plus direct AX status reads. Implemented condition flag destinations,
  signed-zero equality, ordered/quiet NaN distinction and one/two pops.
- All 2,992 native register comparisons matched x87 status/EFLAGS/TOP.
  Earlier x87 finite (6,912), special-value (3,456) and integer store
  (9,280) differential checks also passed.
- [Intel x87 comparison reference](https://intel.github.io/SDM/category/fp-x87-comparison.html).
- Full x87 denormals and delivery of unmasked exceptions, broad SIMD
  completeness, and the Arch live shell remain unverified.

## v0.35.68

- Added a first deferred-exception slice for unmasked x87 invalid and
  divide-by-zero operations in the supported arithmetic/compare/load
  paths. It sets the architectural pending bits and suppresses the
  destination write or pop before FWAIT/next waiting operation takes #MF
  with CR0.NE enabled.
- Added FNCLEX and FWAIT, with no-wait status/control/reset exceptions.
  Guest tests verify restart addresses, status clearing and MP/TS gating.
  The host oracle verifies status, skipped pop, and FNCLEX.
- [Intel WAIT/FWAIT](https://intel.github.io/SDM/instruction/WAIT-FWAIT.html)
  and [FCLEX/FNCLEX](https://intel.github.io/SDM/instruction/FCLEX-FNCLEX.html).
- Legacy IRQ13, unmasked x87 memory store exceptions, exponent/precision
  exception sequencing, full x87/SSE/SSE2 and Arch live boot remain incomplete.

## v0.35.69

- Added FSQRT and FRNDINT on modeled x87 inputs. FSQRT rounds from an
  exact scaled rational; FRNDINT uses rounding control without limiting
  the integer result to an integer destination type. Masked negative
  square roots return indefinite; the tested unmasked one defers #MF.
- All 6,720 native comparisons matched extended80 results and x87 status
  across the three precisions, four rounding modes, and the modeled
  finite/special inputs.
- [Intel FSQRT](https://intel.github.io/SDM/instruction/FSQRT.html) and
  [FRNDINT](https://intel.github.io/SDM/instruction/FRNDINT.html).
- Extended denormal arithmetic and some unmasked exceptions remain
  unsupported. Keep the incomplete CPU features unadvertised.

## v0.35.70

Implemented and differentially tested legacy 0F C2 compare-mask instructions.
The immediate is consumed before RIP-relative address resolution. Packed operands
remain 16 bytes and aligned; scalar operands use 4 or 8 bytes and preserve upper
destination lanes. Test assertions cover both sticky exception flags from separate
lanes, suppression of the destination on a fault, and retry with masks set.
Keep CPUID advertising conservative. Next gaps include packed float conversions,
remaining SSE/SSE2 operations, and full x87 exception behavior. The original Arch
image still needs a successful boot to shell before this is a release candidate.

## v0.35.71

The ordinary emulator now supports all three canonical 0F 5B legacy forms.
CVTDQ2PS shares the exact signed conversion helper with the scalar path.
CVTPS2DQ and CVTTPS2DQ use the exact float-to-signed helper per lane with
a vector commit only after exception checks. Native Linux tests read the
MXCSR and destination saved in the actual exception frame. Unaligned
packed memory delivers a restartable vector 13 with error code zero.

Full x87/SSE coverage and a successful official Arch live boot remain release
requirements. Keep CPUID conservative; do not bypass the Arch feature check.
Next steps include the width-changing packed/scalar float conversions
(0F 5A), outstanding SSE/SSE2 vector operations, and x87 exception semantics.

## v0.35.72 and next release gates

Implemented all four canonical legacy 0F 5A width conversions and eight
legacy 66-prefixed SSE2 variable-count shifts. Tests compare native result
bits, MXCSR, exception frames, effective address widths and register merging.
The narrowing-specific tininess rule is intentionally not generalized to
other IEEE operations until cross-checked.

1. Fill the remaining basic XMM data movement paths: MOVD/MOVQ to/from general
   registers, shuffles, unpack, and MOVMSK*/PMOVMSKB. Add exact native oracles.
2. Cover remaining SSE arithmetic and packed integer groups, x87 stack/fault
   behavior and state restore. Add an instruction/exception coverage ledger;
   never set feature bits solely to pass boot.
3. Boot the unchanged exact ISO to its live shell, then verify disk install,
   reboot into the installed system, and console on both supported host OSes.
   Synthetic guests, CI regression tests and an ISOLINUX menu do not meet that gate.

CI: 0.35.71's Ubuntu job compiled with fortified libc and rejected an unchecked
signal-frame output write under -Werror. The affected native oracles now check the
write result. The test matrix no longer cancels the other OS when one job fails.

## v0.35.73

Added canonical XMM MOVD/MOVQ transfers, three sign-mask opcodes, and guest
tests for restartable cross-page writes, register-only #UD, mandatory prefixes
and destination high-bit rules. Native x86-64 verification covers 6,144 move and
196,608 mask results. Next: SHUFPS/SHUFPD, unpack/pack, immediate shifts and
outstanding state/exception semantics. No generic feature bit changes.

## v0.35.74

Added the five legacy XMM shuffle forms at C6 and 70. The shared decoder
consumes imm8 before resolving a RIP-relative address. Native tests cover
all selectors, operand aliasing and ignored high SHUFPD selector bits;
guest tests also cover m128 alignment, page-fault restart and scalar-prefix
variants' packed memory width. Next CPU tranche: unpack/pack, immediate
packed shifts, remaining x87 state and exception behavior. No feature-bit
changes. An exact Arch live shell, installation and reboot are still gating.

## v0.35.75

Ten immediate SSE2 shifts now share lane arithmetic with the variable-count
shifts. Real, protected and long-mode decoding validates the register-only
forms before any operand address handling; long mode extends the destination
using REX.B and ignores REX.R on the opcode extension. The native oracle
runs all 256 counts with 16 data patterns. Guest regressions cover signed
saturation, whole-register byte movement, precise invalid encodings and #NM
retry. Next: packed interleave and saturating pack, then audit the remaining
x87 and MMX/state behavior before changing any feature bits. Arch live
shell, installation and reboot remain required.

## v0.35.76

Adds the XMM interleave and saturating-pack forms at 66 0F 60–6D
(60/61/62/63/67/68/69/6A/6B/6C/6D). The inputs are held stable through
aliasing; memory operands stay 16 bytes and aligned. Tests cover
saturation boundaries, register and RIP-relative memory operands,
precise #UD/#GP/#PF paths and retry without modifying the destination.
The next CPU tranche should cover the legacy 0F 12–17 lane moves/unpacks,
C4/C5 insert/extract, and x87/FX state convergence. No requirement was
bypassed and full exact-ISO boot, installation and reboot remain open.

## v0.35.77

Implemented the canonical legacy 0F 12–17 lane moves and float interleaves
for no mandatory prefix and 66, including memory-only forms, aliases, and
high XMM registers. Guest checks cover segment-end-width moves, unaligned
m64, invalid register forms, LOCK, m128 alignment, and atomic page-fault
retry for split m64 stores. The 3,072 native oracle comparisons cover all
valid destination/source combinations, exact output bytes and flags.
Next: C4/C5 insert/extract, packed integer arithmetic, and x87/FX state
convergence. Exact Arch live shell, installation and reboot remain open.

## v0.35.78

Adds architectural x87 stack-fault behavior for supported pushes when
full, floating stores from an empty ST0 (m32/m64/m80), and binary arithmetic
with an empty source or destination. Native FXSAVE/FNSTSW comparisons cover
TOP, tags, indefinite, suppression of unmasked writes, and deferred WAIT.
Tests also cover masked store and push memory-fault order. Empty operands
in compare, unary, x87 register moves and integer stores still require
dedicated implementation; empty-register dormant payloads are not modeled.
Next: compare/unary/integer store stack faults and format/state correctness.
No feature-bit changes. Exact Arch shell, installation and reboot remain open.

## v0.35.79

Extends x87 empty-operand behavior to supported comparisons, FSQRT/FRNDINT
and integer stores. Matches native empty-stack unordered status/EFLAGS and
masked pop behavior while deferring unmasked #MF without a pop. Memory
source faults precede x87 status changes; masked integer stores commit
exact sign-bit-only results after complete translation. Native suite covers
23 forms in both invalid-mask states; it does not assert behavior for
non-stack invalid exceptions or dormant register bits. Empty x87 register
moves, full FX/MMX state convergence, other arithmetic exception paths,
and the exact Arch live shell/installation/reboot remain open.

## v0.35.80

Preserves all eight physical x87 payloads when the FXSAVE logical stack
rotates (push, one/two pops, FNINIT). The physical abridged FTW remains
separate. Bare 0F 6F/7F MOVQ and 0F 77 EMMS share this file, set TOP=0,
and change tags only after any required memory succeeds. MMX result
registers set bits 64..79; source-only stores keep them unchanged.
No XMM/MXCSR change and no new CPUID flags. Native end-to-end checks
compare every physical slot across eight starting TOPs, exact MOVQ
bytes, and both masked status preservation and pending #MF behavior.
RIP-relative/base addressing and split page retry use existing paging;
FSAVE/FRSTOR, x87 register stack controls/moves, additional MMX/SSE
arithmetic, full CPU state and Arch shell/installation/reboot remain open.

## v0.35.81

The x87 native oracle starts from exact FXSAVE payloads and checks all
eight TOP values, eight tag patterns, both invalid masks, and all
register operands across FFREE, FLD, FXCH, FST and FSTP, plus both TOP
rotations. Checks cover all eight raw 80-bit payloads, physical tags,
defined fault/status bits and the next waiting instruction. Raw
register moves do not classify or quiet an occupied ext80 bit pattern.
Portable real/protected/long checks verify pending #MF and CR0.TS #NM
with no state change. FSAVE/FRSTOR legacy images and other x87/SIMD
instructions and exceptions remain unimplemented. No new feature bits.

## v0.35.82

Legacy protected-format FNSAVE/FRSTOR save 94 or 108 bytes according to
operand size. Native comparisons verify exact defined image fields,
canonical tag reconstruction from raw ext80 payloads, normalization of
FCW and pending status, all post-reset dormant raw payloads, and unchanged
XMM/MXCSR. Portable tests verify split-page save/restore and precise
retry, 16-bit protected-mode width switching, and WAIT vs. FNSAVE.
Imported legacy pointers round-trip in the defined fields and are cleared
by FNSAVE/FNINIT. Live FIP/FDP/FOP updates, conversion of legacy pointers
to/from FXSAVE formats, real-mode environment layouts, and FNSTENV/FLDENV
are not implemented. No CPU feature bits changed.

## v0.35.83

Adds PADDSB/W, PADDUSB/W, PSUBSB/W, PSUBUSB/W, PAVGB/W,
PMULLW/PMULHW/PMULHUW, PMULUDQ, PMADDWD, PSADBW, limited to the
legacy 66 prefixed XMM forms. Native integer intrinsics supply 4,160
reference outputs across register, alias, m128, and REX XMM cases in
real, protected and long execution. The native reference and ported
fault tests verify signed saturation, PMADDWD wrapping and PSADBW
zeroing. The previous legacy x87 oracle now respects the host CPUID
flag for deprecated FCS/FDS selector fields: verify those fields are
zero on such hosts and independently verify the legacy guest
round-trips them. No change to guest CPUID or legacy-selector semantics.

## v0.35.84

Adds XMM PINSRW/PEXTRW, NP MOVNTPS, 66 MOVNTPD and 66 MOVNTDQ.
The native differential suite covers all 256 immediates, exact m16
loads including split-page retry, full zero extension for PEXTRW, REX
XMM/GPRs, exact aligned m128 byte stores and canonical fences.
Portable tests cover invalid destination forms, write/read/format
faults, CR0.TS and preserved flags and MXCSR. Only the canonical
0F AE E8/F0/F8 fences are handled, and no cache/timing implementation
or other fence encodings are inferred. No FPU/SSE/SSE2 CPUID bits added.
