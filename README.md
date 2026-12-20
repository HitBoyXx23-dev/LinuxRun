# LinuxRun

LinuxRun v0.35.95 is an experimental x86 emulator written in JavaScript. It
does not require a separate emulator. Install Node.js 22 or later. On Windows,
drop an ISO onto `run.bat`, or run:

```sh
node src/main.js "image.iso" --inspect
node src/main.js "image.iso" --ram=512 --serial-input
```

Use `--inspect` to read ISO metadata without booting. BIOS boot support is
experimental; UEFI is inspection-only.

This preview adds packed floating-point-to-MMX conversions and four SSE1 MMX
lane operations. The official December 2026 Arch ISO loads its
kernel and initramfs but still stops at the FPU/SSE/SSE2 check. Boot to a
shell, installation and reboot are not supported. No CPU feature bits were
added, and no ISO is included.
