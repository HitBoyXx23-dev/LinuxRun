# LinuxRun

LinuxRun v0.35.99 is an experimental x86 emulator written in JavaScript. It
does not require a separate emulator. Install Node.js 22 or later. On Windows,
drop an ISO onto `run.bat`, or run:

```sh
node src/main.js "image.iso" --inspect
node src/main.js "image.iso" --ram=512 --serial-input
```

Use `--inspect` to read ISO metadata without booting. BIOS boot support is
experimental; UEFI is inspection-only.

This preview adds real-mode FLDENV and FNSTENV. The unchanged official
Arch installation ISO does not reach a live shell. No CPU feature flags
were added. The preview does not include an ISO.
