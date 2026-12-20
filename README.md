# LinuxRun

LinuxRun v0.35.101 is an experimental x86 emulator written in JavaScript. It
does not require a separate emulator. Install Node.js 22 or later. On Windows,
drop an ISO onto `run.bat`, or run:

```sh
node src/main.js "image.iso" --inspect
node src/main.js "image.iso" --ram=512 --serial-input
```

Use `--inspect` to read ISO metadata without booting. BIOS boot support is
experimental; UEFI is inspection-only.

This preview adds canonical SSE PREFETCH hints and MMX PADDQ/PSUBQ.
The unchanged official Arch ISO still does not reach a live shell.
CPUID feature reporting is unchanged. No ISO is included.
