# LinuxRun

LinuxRun v0.35.91 is an experimental x86 emulator written in JavaScript. It does not
require a separate emulator.

Install Node.js 22 or later. On Windows, drop an ISO onto `run.bat`, or run:

```sh
node src/main.js "image.iso" --inspect
node src/main.js "image.iso" --ram=512 --serial-input
```

Use `--inspect` to read ISO metadata without booting. BIOS boot support is
experimental; UEFI is inspection-only. The official Arch Linux December 2026
ISO loads its kernel and initramfs, then stops at the FPU/SSE/SSE2 feature
check. Booting to a shell, installation, and reboot are not supported yet.

This preview adds eight SSE1 MMX integer operations and x87 conditional
moves and examination (`FCMOV` and `FXAM`). It does not advertise full
FPU/SSE/SSE2 support or remove the kernel feature check.

This preview also adds the register-only MOVDQ2Q and MOVQ2DQ transfers
between XMM and MMX state. This does not complete the CPU feature sets
required by Arch Linux.
