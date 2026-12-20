# LinuxRun

LinuxRun v0.35.98 is an experimental x86 emulator written in JavaScript. It
does not require a separate emulator. Install Node.js 22 or later. On Windows,
drop an ISO onto `run.bat`, or run:

```sh
node src/main.js "image.iso" --inspect
node src/main.js "image.iso" --ram=512 --serial-input
```

Use `--inspect` to read ISO metadata without booting. BIOS boot support is
experimental; UEFI is inspection-only.

This preview adds protected/long x87 FLDENV and FNSTENV. The official
December 2026 Arch ISO still does not reach a live shell. No CPU feature
flags were added, and no ISO is included.
