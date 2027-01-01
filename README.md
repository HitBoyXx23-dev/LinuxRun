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

This preview includes ATAPI regression tests for multi-phase READ(10), INQUIRY,
READ CAPACITY, and REQUEST SENSE, plus x86-64 page-walk, exception, cascaded PIC, and PIT timer tests. With Node.js 22 or later, run `npm run check`
to syntax-check the JavaScript source and `npm test` to run the regression suite.
GitHub Actions runs both checks on pushes to `main` and pull requests.
The unchanged official Arch ISO still does not reach a live shell. CPUID now
reports tested x87 FPU, TSC and MMX support, but local APIC and SSE/SSE2 are
still withheld pending complete implementations. Legacy cascaded PIC handling has additional regression coverage. No ISO is included.
