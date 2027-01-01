// One CPUID view in every execution mode.
// Array order is the emulator's register order: EAX, ECX, EDX, EBX.
function cpuid(leaf){
 switch(leaf>>>0){
 case 0:return [1,0x20202020,0x6e755278,0x756e694c];
 case 1:return [0x00000400,0,0x01808179,0]; // FPU, TSC, PSE, MSR, PAE, CX8, CMOV, MMX, FXSR
 // The IA-32e execution path already exposes LM when queried from long mode.
 // The boot-time query must see the same CPU, without promising other bits.
 case 0x80000000:return [0x80000001,0,0,0];
 case 0x80000001:return [0,0,0x20000000,0];
 default:return [0,0,0,0];
 }
}
function rdtsc(cpu){
 const value=BigInt.asUintN(64,cpu.tsc??0n);
 return [Number(value&0xffffffffn),Number(value>>32n)];
}
module.exports={cpuid,rdtsc};
