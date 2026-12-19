# LinuxRun

LinuxRun v0.35.84 is a preview of an original Node.js x86 emulator. It
does not run a separate emulator behind the CLI. Install Node.js 22 or
newer; on Windows, you can drop an ISO onto `run.bat` or start it from a
terminal. Ubuntu and Windows run the CPU regressions; an Arch guest
install has not been verified on either.

Inspect an ISO without booting:
```sh
node src/main.js path/to/image.iso --inspect
```

**Arch status:** The official December 2026 ISO loads the kernel and
initramfs using its BIOS menu, then stops at the FPU/SSE/SSE2 requirement.
LinuxRun cannot yet boot that ISO to a shell, install Arch, or reboot an
installed guest. A zero host exit after a guest halt is not a boot pass.
See [TEST-RESULTS.txt](TEST-RESULTS.txt) for the exact run.

## Release history

### v0.9
Custom Node.js x86 interpreter, CLI only. Install Node.js 22+, double-click run.bat or drag an ISO onto it. Alternatively: node src/main.js "path.iso" --inspect. No external emulator. Real Arch Linux cannot boot yet. RAM remains 1 MiB. Host specifications are detected, not replicated. BIOS no-emulation boot entries only; UEFI inspection only. Windows launcher not tested.

## v0.10
Initial ring-zero protected-mode far jump, GDT code descriptor decoding, immediate MOV and relative jumps. Paging, data segments, interrupts and Linux boot remain unsupported. 14 synthetic regression groups pass. Windows untested.

## v0.13
Added ring-zero data and stack segment loads, bounded direct memory MOV, PUSH/POP and near CALL/RET. 15 synthetic test groups pass. No paging or Arch boot yet.

Version 0.13 adds partial protected-mode ModR/M, SIB and arithmetic support. Arch ISO boot remains unsupported.

v0.13 adds experimental legacy 32-bit paging and protected-mode control register instructions. Not yet capable of booting Arch Linux. Run `node tests/test.js` for regression tests.

## v0.14
Adds experimental supervisor-only PAE paging (4 KiB and 2 MiB mappings), CR4.PAE writes in protected mode, and three synthetic regression groups. No NX, user-mode permissions, guest exception delivery or long mode. Arch Linux still cannot boot. RAM remains 1 MiB; Windows untested.

## v0.15
Added EFER RDMSR/WRMSR in protected mode and initial four-level supervisor paging, including high-half addresses. 23 regression groups pass. No 64-bit instruction execution, NX, full privilege checks or guest exceptions yet. RAM remains 1 MiB. Arch ISO and Windows untested. Next: 64-bit register file and instruction decoder.

## v0.21
Experimental 64-bit code segment entry, 16 general registers, REX, immediate MOV, register arithmetic, stack and near branches. 24 synthetic regression groups. No general 64-bit memory operands, interrupts, devices or real Linux boot. Windows untested.

## v0.21
Added 64-bit ModR/M memory operands, SIB, RIP-relative addressing, LEA, immediate arithmetic and short/near conditional branches. 25 regression groups pass. Still supervisor-only partial CPU; no real Arch boot, Windows test, or hardware replication. Next: exceptions, devices and expanded RAM.

## v0.21
Configurable contiguous guest RAM (1–2048 MiB), launcher defaults to one quarter of free host RAM capped at 1024 MiB with a 64 MiB floor. Override with `node src/main.js image.iso --ram=512`. BIOS E820 memory map and AH=88 extended memory reporting. 27 regression groups pass. Still no real Arch boot, Windows validation, hardware interrupts or full CPU compatibility.

## v0.21
Adds real-mode A20 and minimal COM1 serial output. Not yet capable of booting Arch Linux.

## v0.21
Byte-sized IN/OUT now works in protected and long mode. Wide port accesses fail explicitly. Two regression groups added. Interrupt controllers, timers and real Linux boot remain pending.

## v0.21 update
Basic PIC register model and PIT channel 0 instruction-clock counter added. IRQ requests can be latched and acknowledged by the device model, but are not delivered to CPU handlers. Slave cascading, priority arbitration, accurate timing and other PIT channels remain incomplete. Two new regression groups pass. Arch ISO and Windows remain untested.

## v0.22 update
Real-mode master PIC IRQ delivery through the IVT, CLI/STI (one-instruction STI shadow), PUSHF/POPF and IRET, and fixed PIC priority nesting. Two new regression groups pass. Protected/long-mode interrupts, slave cascade delivery, HLT wakeup, MOV SS interrupt shadow and guest exceptions remain unimplemented. Arch Linux and Windows launch are untested; Arch cannot boot yet.

## v0.23
Initial 32-bit protected-mode hardware interrupt delivery and IRET. Still cannot boot Arch Linux. CLI only; Windows untested.

## v0.24
Added longirq.js: same-ring zero 64-bit interrupt/trap gates, aligned five-slot stack frame, CLI/STI shadow and IRETQ. Synthetic regression passes. No IST, privilege changes, exception error codes, HLT wakeup or real ISO validation. Next: exception delivery and wakeup. Run node tests/test.js. Windows untested; Arch cannot boot yet.

## v0.25
Added deterministic HLT wakeup for deliverable PIC interrupts and enabled PIT channel 0. The run loop fast-forwards the instruction clock to the next timer event when eligible. Two new regression groups cover wakeup and masked IRQs. No wall-clock waiting, asynchronous input, privilege transitions or real Linux boot support yet. Windows untested.

## v0.26
Added custom PCI configuration mechanism #1 with minimal read-only host/ISA bridge identities and absent-device responses. Protected and long mode port I/O now supports PCI word/dword access; other wide ports remain unsupported. Two new regression groups passed. No functional PCI storage device, real ISO boot or Windows validation.

## v0.27
Read-only polling ATAPI primary-master device: INQUIRY, REQUEST SENSE, TEST UNIT READY, READ CAPACITY and READ(10), up to 31 sectors per command. No PCI IDE bridge, DMA, IRQ, reset or string I/O yet. Next: connect IDE PCI function and implement REP INSW. Real Arch boot unverified.

## v0.28
PCI multifunction IDE identification, ATAPI software reset signature and 32-bit PIO transfers. PCI configuration remains read-only; no DMA, IRQ or real Linux boot validation.

## v0.29
PCI command register bits 0–2 can be written and read back per device. This is configuration storage only; device enable and bus mastering effects are not implemented. Added regression coverage. Arch boot remains unsupported.

## v0.30
Adds fixed IRQ2 PIC cascading and initial ATAPI IRQ14 notification, status acknowledgment and nIEN suppression. Two new synthetic regression groups pass. Interrupt timing and line-level behavior remain simplified; no DMA or real Arch boot validation. CLI only.

## v0.31
Protected 32-bit and long-mode string port I/O (INS/OUTS, REP, operand override, direction flag). REP executes one element per step. No address-size or segment overrides, privilege checks or real-mode string I/O added. Real Arch boot remains unverified and unsupported.

## v0.32
Real-mode scalar port I/O (8/16/32-bit) and REP INS/OUTS with 16-bit addressing, including operand-size override. 53 regression groups passed under Node.js. Address-size and segment overrides, DMA, writable disks, CPU exceptions and real Arch boot remain incomplete. Windows not tested.

## v0.33
Real-mode string I/O now supports 32-bit address-size override (ECX/ESI/EDI) and source segment overrides for OUTS; INS retains ES. Two new regression groups passed. Other instruction families do not gain address overrides. DMA, persistent disks, full CPU exceptions and real Arch boot remain incomplete; Windows not tested.

## v0.34
Optional secondary-master ATA raw disk: `node src/main.js image.iso --disk=disk.img`. Use a disposable, existing regular file sized in multiples of 512 bytes; guest writes modify it. Supports polling LBA28 PIO read/write, identify and flush. No BIOS disk integration, DMA or disk IRQ yet. Two new tests passed (persistence across reopen and bounds rejection). Arch boot and Windows remain untested.

## v0.35
Secondary ATA IRQ15 for read/identify/error and completed writes; nIEN masks new IRQs, alternate status preserves device IRQ flag. Deselected drive data transfers ignored. Simplified whole-command PIO, no per-sector IRQ timing or DMA. Arch boot and Windows remain untested. Run `node tests/test.js`.

Development only: secondary IDE DMA prototype, not a complete Linux boot implementation.

Development: primary ATAPI DMA data-in subset (not a full hardware implementation).

Unreleased: explicit UD2 (#UD) and INT3 (#BP) delivery through existing real-mode and same-ring protected/long-mode gates. Fault and trap return addresses tested. Other unsupported instructions remain diagnostics; page faults, error codes, privilege transitions and gate DPL checks remain incomplete. 65 passing regression messages on Node 22/Linux. No v0.36 release.

Development: same-ring exception gates support explicit error-code stack frames. Automatic page-fault delivery remains pending.

Development: automatic supervisor page-fault delivery for supported paging modes; not a complete exception engine.

## v0.35.1
Experimental snapshot only. Run `node tests/test.js` for synthetic regressions. Arch Linux boot/install and Windows execution are not verified. See CONTINUE.md for limitations.

## v0.35.2
Fix real-mode 66 31/33 XOR, add dword ModR/M MOV, AND, OR and TEST. Synthetic regression coverage; actual Arch boot and Windows remain unverified. Address and segment overrides for these operations remain incomplete.

## v0.35.3 development build
Source is in `src/`, regression tests in `tests/`. Run `run.bat` or `node src/main.js path/to/arch.iso`. Added real-mode MOVS/STOS/LODS with REP and operand-size overrides, and immediate PUSH. Actual Arch ISO is not available in the test environment; full boot remains unverified. Windows batch execution is untested.

## v0.35.4
Real-mode segment MOV (8C/8E) supports memory and register operands, including segment overrides. Existing 32-bit operand decoder accepts segment prefixes in either order. Actual Arch boot and Windows execution remain unverified; address-size overrides and other instruction families remain incomplete.

## v0.35.5
Real-mode segment PUSH/POP (ES, CS push only, SS, DS, FS, GS), 16/32-bit stack slots and POP SS interrupt shadow. Protected-mode segment stack instructions remain incomplete. Actual Arch ISO and Windows not tested.

## v0.35.7
Real-mode XCHG, POP r/m, FE/FF INC/DEC and near indirect CALL/JMP/PUSH, far immediate CALL and RET, LEAVE, CBW and CWD. Three new regression groups pass. Far indirect transfers and 32-bit variants remain incomplete. Arch ISO and Windows not tested.

## v0.35.7
Adds real-mode shift/rotate groups, TEST and conditional loops.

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

### v0.35.29
Added AL/EAX/RAX immediate arithmetic and TEST, with sign extension and flags. Regression tests pass. 16-bit operand override and actual Linux boot remain incomplete.

## v0.35.30
Added long-mode BSWAP, BSF and BSR for 32/64-bit operands. Zero-input scans set ZF and retain the destination in this implementation. Full Linux boot, 16-bit overrides and privilege enforcement remain incomplete.

## v0.35.31
Added 32/64-bit BT, BTS, BTR and BTC register and memory forms, including immediate indexes and signed memory bit-string offsets. Two new regression groups pass. LOCK and 16-bit forms remain unsupported. Real Arch boot and Windows execution remain unverified.

## v0.35.32
Added long-mode XCHG byte, dword and qword register/memory forms and accumulator short forms. Flags preserved. Single CPU only; explicit LOCK and multi-CPU atomicity are not implemented. Real ISO boot and Windows remain unverified.

## v0.35.33
Added 32/64-bit XADD and CMPXCHG with arithmetic flags and register/memory operands. LOCK and multicore atomicity remain unsupported. Real ISO boot remains unverified.

## v0.35.34
Added long-mode LAHF, SAHF, CLC, STC and CMC; tested existing direction flag controls. Linux boot and Windows execution remain unverified.

### v0.35.35
Added restricted LOCK prefix decoding for supported memory read-modify-write instructions in the single-CPU long-mode interpreter. Invalid register and non-writing forms are rejected. This is not multicore atomicity or complete architectural exception handling.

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
Additional SSE2 packed logical and min/max instructions. Experimental emulator, not a Linux-ready release.

## v0.35.45
Long-mode RDTSC now reads a deterministic guest instruction counter instead of the host wall clock. Added regression coverage. This is not a calibrated or full cross-mode TSC implementation. Linux ISO boot and installation remain unverified and unsupported.

## Boot tracing (v0.35.46)
`node src/main.js path/to/linux.iso --ram=512 --trace=10000 --steps=5000000` prints guest CPU state at each trace interval and on failure. `--trace` is optional; `--steps` limits guest instructions. The synthetic test suite does not prove Linux boot compatibility.

### v0.35.47 boot catalog compatibility
Hybrid EFI/BIOS El Torito catalogs now select a bootable x86 BIOS no-emulation entry, including section entries. EFI-only images remain unsupported. Run `node tests/test.js` to verify the synthetic BIOS and hybrid ISO cases. Real Linux boot is not yet verified.

### v0.35.48 update
ISO inspection exposes the El Torito `loadSegment`; the boot loader uses the selected entry's segment directly. The CLI reports the number of supported BIOS no-emulation boot entries. EFI-only boot is not supported. Run `node tests/test.js` for regression checks. Real Linux kernel boot is not yet verified.

### v0.35.49 update

Tracing no longer changes timer-driven guest wakeup: normal execution and `--trace=N` use the same HLT handling. Tested with the synthetic timer interrupt and ISO fixtures; a real Linux kernel boot and Windows execution remain unverified.

### v0.35.50: actual Arch bootloader progress

Booted the checksum- and signature-verified Arch Linux 2026.12.01 ISO far enough to print the ISOLINUX banner, read boot media, and execute protected-mode bootloader code. Both traced and untraced boots stop on the same unsupported protected-mode LTR (task register load). The Arch kernel, installer, and shell do not boot yet. See TEST-RESULTS.txt for reproduction and the last CPU state. The ISO is not bundled.

### v0.35.51: deeper Arch loader execution

The same verified Arch Linux 2026.12.01 ISO passes LTR, returns from protected mode for BIOS calls, and resumes protected-mode code. Callable BIOS entries cover the observed text display, disk reads, memory reporting and headless keyboard status. The latest repeatable stop is protected-mode opcode FE at CS:IP `0020:00102b18`; the Linux kernel, installer and shell still do not start. See TEST-RESULTS.txt.

### v0.35.52: Syslinux module loading

The verified December 2026 Arch ISO runs past the protected-mode byte instruction failures and loads Syslinux modules and its initial configuration from the unmodified ISO. Enhanced BIOS keyboard status reports an empty input queue and no active modifiers; it does not provide interactive input. See TEST-RESULTS.txt for the latest boot stop. The ISO is not bundled.

### v0.35.53: PCI BIOS and text console

Syslinux now gets through the PCI BIOS probe using the emulator's actual PCI model. The firmware also handles text-window scrolling and clear operations. See TEST-RESULTS.txt for the latest exact-ISO outcome. This is not the finished Arch release.

For a serial boot menu, start LinuxRun with the ISO path and `--serial-input`. Press Enter once the menu appears; Ctrl+C stops the host terminal session. For example:

```
node src/main.js archlinux-2026.12.01-x86_64.iso --ram=512 --steps=250000000 --serial-input
```

This provides polling COM1 input, not a graphical console, keyboard controller, or UART interrupts. It does not establish a completed Arch boot.

### v0.35.54: Linux setup runs and reports the next hardware gate

The December 2026 Arch image loads its kernel and initramfs and now runs the real-mode setup's CPU check. With LinuxRun's current CPU feature reporting, the guest detects i486 rather than the x86-64 it requires. LinuxRun does not override that decision or claim a full Arch boot. See TEST-RESULTS.txt.

### v0.35.55: boot CPU compatibility

The real-mode Arch setup now sees the same long-mode capability as a running IA-32e program. It accepts the added MSR, PAE, CMPXCHG8B and CMOV support and reports the remaining FPU, FXSR, SSE and SSE2 compatibility gaps. The unmodified December ISO still does not reach a live shell; see TEST-RESULTS.txt.

### v0.35.56: FX state across execution modes

The December Arch ISO accepts the modeled FXSR capability. The guest still requires FPU, SSE, and SSE2; the new x87 and packed XMM paths are subsets and do not constitute a completed Linux boot. Run the tests in TEST-RESULTS.txt.

### v0.35.57: x87 memory operations

LinuxRun can now load and store tested x87 floating-point formats in guest memory, round stores according to the control word, and restart a tested faulting store without popping the value. The exact Arch ISO still requires more FPU, SSE and SSE2 support before booting Linux userspace.

### v0.35.58: basic SSE floating-point arithmetic

LinuxRun now runs tested packed and scalar binary32/binary64 add, subtract, multiply and divide operations in protected and 64-bit mode. The native comparison covered every rounding mode. This is still only a subset of x87/SSE/SSE2, not a finished Arch-compatible CPU.

### v0.35.59: SSE special values and traps

Tested SSE arithmetic now preserves the correct NaN payloads, infinity signs
and MXCSR flags on the native comparison cases. The implemented instructions
are also decoded in real mode. The exact Arch ISO still needs broader
FPU/SSE/SSE2 support before it boots.

### v0.35.60: SSE square root

SQRTSS, SQRTSD, SQRTPS, and SQRTPD use exact integer rounding for binary32
and binary64. Scalar operations preserve the destination's other lanes.
Replay the optional native x86-64 verification with the commands at the
top of `tests/sse-sqrt-diff.js`. This is not full FPU/SSE/SSE2 support.

### v0.35.61: scalar SSE comparison

COMISS, UCOMISS, COMISD, and UCOMISD now set the guest condition flags and
report MXCSR exceptions. Tests cover signed zero, unordered NaNs, denormals,
unaligned scalar memory, and preserving flags on an unmasked exception.
The exact Arch ISO still needs a broader CPU implementation.

### v0.35.62: scalar float-to-integer conversion

LinuxRun now converts binary32 and binary64 to signed 32-bit or, in
64-bit mode with REX.W, 64-bit integers. Both MXCSR-directed rounding and
truncation are supported. The optional native differential checks can be
reproduced using the commands in `tests/sse-convert-diff.js`.

### v0.35.63: scalar signed integer-to-float conversion

CVTSI2SS and CVTSI2SD convert register or memory inputs to binary32 and
binary64, respecting MXCSR rounding without discarding the other XMM bits.
32-bit inputs work in real, protected and long mode; REX.W selects 64-bit
inputs in long mode. Reproduce the optional native check using the commands
in `tests/sse-from-int-diff.js`.

### v0.35.64: finite x87 arithmetic

Added finite x87 subtraction and division, including reverse forms,
integer memory operands, and register forms that pop the stack. The
supported arithmetic now honors the x87 precision and rounding controls.
The optional native tests can be reproduced using the commands in
`tests/x87-binary-diff.js`.

### v0.35.65: x87 special values

x87 floating-point arithmetic now handles the tested infinities, signed
zeros and NaN combinations when exceptions are masked. It preserves
NaN payloads on the supported paths and reports masked invalid operation
and division-by-zero status. This is not a complete x87 exception model.

### v0.35.66: x87 integer stores

FIST, FISTP and FISTTP now write supported signed 16-, 32- and 64-bit
destinations. The integer conversion uses the control word or truncates
as specified. The tested cross-page store fault does not write part of
the integer or pop the source.

### v0.35.67: x87 comparisons

Added x87 ordered and unordered comparisons, FTST, integer memory
comparison, and FNSTSW AX. The tested forms update the specified status
word or CPU flags and pop the requested number of stack entries.

### v0.35.68: deferred x87 exceptions

Supported unmasked invalid and divide-by-zero operations can leave a
pending x87 exception rather than committing their result. With CR0.NE
enabled, FWAIT or the next waiting x87 instruction delivers #MF. FNSTSW
can inspect the pending state and FNCLEX can clear it without waiting.

### v0.35.69: x87 square roots and integral rounding

FSQRT and FRNDINT now update ST(0), honor the x87 rounding control and
set the tested exception/status bits. FSQRT also honors the three
supported precision settings and preserves negative zero.

### v0.35.70: legacy SSE comparison masks

Adds CMPPS/CMPPD and CMPSS/CMPSD in real, protected, and long modes.
All eight legacy compare predicates return all-ones or all-zero masks.
Scalar forms keep upper XMM bits, and none of the four instructions write
EFLAGS. It handles MXCSR denormals and NaNs, and does not commit a partial
vector when an unmasked SIMD exception occurs. AVX forms are not provided.

Native x86-64 cross-check: 32,544 mask and MXCSR cases. This is progress
toward the instruction set Arch requires, not an Arch boot-ready claim.
See the [Intel instruction reference](https://intel.github.io/SDM/category/fp-comparison.html).

### v0.35.71: packed SSE2 integer conversions

Adds the four-lane legacy CVTDQ2PS, CVTPS2DQ and CVTTPS2DQ instructions.
The two rounded forms use MXCSR rounding; the truncating form does not.
An unmasked exception does not write a partial vector. If an invalid input
traps, it suppresses newly computed precision status while preserving any
already-sticky flags. Legacy packed memory operands must be 16-byte aligned.
See [Intel’s integer conversion reference](https://intel.github.io/SDM/category/integer-conversion.html).

### v0.35.72: SSE width conversions and packed shifts

Adds the four legacy CVTPS2PD/CVTPD2PS/CVTSS2SD/CVTSD2SS forms, plus eight
SSE2 variable-count packed logical and arithmetic shifts. It handles signed
NaNs, denormals, precise destination suppression, scalar upper-lane preservation
and unsigned shift counts from the source's low 64 bits. This does not add
immediate shifts (0F 71/72/73), MMX or AVX forms.
See Intel's references for [width conversions](https://intel.github.io/SDM/category/fp-conversion.html)
and [integer shifts](https://intel.github.io/SDM/category/integer-shift.html).

### v0.35.73: XMM transfers and sign masks

Adds legacy XMM MOVD/MOVQ register and memory forms, plus MOVMSKPS,
MOVMSKPD and the XMM form of PMOVMSKB. Transfers use exact 4/8-byte
memory widths and permit unaligned addresses. GPR dword writes clear high
bits in long mode. Sign masks extract bit patterns without performing FP
arithmetic. MMX forms are not included.
See [Intel's data-transfer instruction reference](https://intel.github.io/SDM/category/data_transfer.html).

### v0.35.74: legacy SSE shuffles

Adds SHUFPS, SHUFPD, PSHUFD, PSHUFLW and PSHUFHW, with all 256 immediate
encodings checked against actual x86-64 hardware. Packed operands are
16 bytes even for the F2/F3 encodings. The low/high halfword variants copy
the untouched half from the source register or memory. This does not add
MMX PSHUFW or AVX encodings. See [Intel's PSHUFLW reference](https://intel.github.io/SDM/instruction/PSHUFLW.html).

### v0.35.75: packed immediate SSE2 shifts

Supports PSRLW/D/Q, PSRAW/D, PSLLW/D/Q, PSRLDQ and PSLLDQ on XMM
registers. All 256 counts run against native x86-64 for each operation.
The emulator uses the unmasked imm8 count and preserves MXCSR and EFLAGS.
MMX is not included. This change does not advertise new CPU feature bits
or establish that the official Arch ISO can reach its live shell.

### v0.35.76: SSE2 packed interleave and saturation

Adds eight low/high XMM interleaves and three saturating pack operations:
PACKSSWB, PACKUSWB and PACKSSDW. Register, alias and aligned memory forms
are compared against native x86-64. This incremental update does not
advertise additional CPU feature bits or establish an Arch live shell.

### v0.35.77: SSE lane moves and floating interleaves

Supports MOVLPS/HPS, MOVLPD/HPD, MOVHLPS/LHPS and UNPCKL/HPS/PD in the
canonical legacy encodings. Low/high memory moves transfer exactly eight
bytes and preserve the opposite register half on loads. Floating
interleaves keep the 16-byte alignment rule for memory operands. Intel
describes the data-transfer behavior in the
[Software Developer’s Manual, Volume 1](https://cdrdv2-public.intel.com/843827/253665-sdm-vol-1-dec-24.pdf#page=272).
SSE3 repeated-lane forms and new CPU feature bits are not included.

### v0.35.78: x87 stack fault behavior

Full-stack pushes, empty floating stores, and supported binary arithmetic
with an empty x87 input now track the invalid-operation and stack-fault
flags. A masked fault commits the defined indefinite value; an unmasked
fault preserves the destination and defers the guest exception. Memory
faults are tested before status and stack updates where a memory access
must occur. This is partial x87 support, not full FPU/SSE/SSE2 readiness.

### v0.35.79: x87 empty comparisons, unary operations, and integer stores

Extends stack-fault handling to supported compares, FSQRT/FRNDINT and
FIST/FISTP/FISTTP. Empty comparisons report unordered; unmasked faults
do not pop. Masked empty integer stores write the signed indefinite value
at the exact destination width; unmasked stores do not write. Native and
guest tests cover flags, deferred exceptions and atomic memory faults.
Raw CPU feature reporting is unchanged; exact Arch boot is not complete.

### v0.35.80: x87 register payloads and basic MMX moves

Popping or resetting the x87 stack preserves the physical register
payloads, including slots marked empty. Bare MMX MOVQ and EMMS share
that register file and reproduce native TOP/tag transitions. MOVQ uses
exactly eight operand bytes, including unaligned memory and split-page
faults. This does not advertise full FPU, SSE or SSE2 support and does
not make Arch Linux bootable yet.

### v0.35.81: x87 stack controls and register moves

FFREE marks the addressed physical register empty without overwriting
its bits. FDECSTP and FINCSTP rotate the logical stack while preserving
physical tags. FLD, FXCH, FST and FSTP register forms now implement
masked and unmasked empty-stack behavior, including the ST0 alias
and the FLD empty-source priority over a full push destination.
This does not change the advertised CPU features.

### v0.35.82: protected-format x87 save and restore

FNSAVE and FRSTOR now handle the legacy 94- and 108-byte state images
in protected and long mode. They preserve all eight raw x87 payloads,
rebuild physical tags, and keep XMM/MXCSR separate. A split-page operand
is checked before changing guest memory or x87 state. FNSAVE can save a
pending exception before reset; FRSTOR waits on an already pending fault.
This is not general real-mode environment support or a completed Arch boot.

### v0.35.83: packed SSE2 integer arithmetic

Sixteen 128-bit SSE2 operations now cover saturating addition and
subtraction, rounded averages, widening and high/low multiplies,
pairwise multiply-add, and sums of absolute differences. They preserve
integer flags and MXCSR. The decoder checks the mandatory prefix,
device availability and 16-byte memory alignment before committing a
destination. The exact Arch ISO still does not reach a shell.

### v0.35.84: SSE word lanes, non-temporal stores, and fences

PINSRW and PEXTRW now support exact word lanes and the proper general
register widths. MOVNTPS, MOVNTPD, and MOVNTDQ write one aligned 16-byte
value. Canonical LFENCE, MFENCE, and SFENCE are accepted by the
synchronous single-CPU memory model; this does not emulate caches or
timing. The exact Arch ISO still does not reach a shell.
