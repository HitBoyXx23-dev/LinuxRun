# LinuxRun

LinuxRun v0.35.100 is an experimental x86 emulator written in JavaScript. It
does not require a separate emulator. Install Node.js 22 or later. On Windows,
drop an ISO onto `run.bat`, or run:

```sh
node src/main.js "image.iso" --inspect
node src/main.js "image.iso" --ram=512 --serial-input
```

Use `--inspect` to read ISO metadata without booting. BIOS boot support is
experimental; UEFI is inspection-only.

This preview adds the SSE2 CVTTPD2DQ, CVTPD2DQ and CVTDQ2PD packed
conversions. The unchanged official Arch ISO still does not reach a
live shell. No CPU feature flags or ISO image are included in this update.
