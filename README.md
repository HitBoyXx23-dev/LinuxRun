# LinuxRun

LinuxRun v0.35.105 is an experimental x86 emulator written in JavaScript. It
does not require a separate emulator. Install Node.js 22 or later. On Windows,
drop an ISO onto `run.bat`, or run:

```sh
node src/main.js "image.iso" --inspect
node src/main.js "image.iso" --ram=512 --serial-input
```

Use `--inspect` to read ISO metadata without booting. BIOS boot support is
experimental; UEFI is inspection-only.

This preview includes regression tests for multi-phase ATAPI READ(10) PIO.
Run `npm test` with Node.js 22 or later. The unchanged official Arch ISO
still does not reach a live shell. CPUID is unchanged, and no ISO is included.
