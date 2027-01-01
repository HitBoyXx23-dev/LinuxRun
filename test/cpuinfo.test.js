const test=require('node:test');
const assert=require('node:assert/strict');
const {cpuid,rdtsc}=require('../src/cpuinfo');

test('CPUID advertises implemented x87, TSC, MMX and baseline control features only',()=>{
 const [eax,ecx,edx,ebx]=cpuid(1);
 assert.equal(eax,0x00000400);
 assert.equal(ecx,0);
 for(const bit of [0,3,4,5,6,8,15,23,24])assert.ok(edx&(1<<bit),`expected CPUID.1:EDX bit ${bit}`);
 // Do not claim local APIC or SSE/SSE2 before those subsystems are complete.
 for(const bit of [9,25,26])assert.equal(edx&(1<<bit),0,`unexpected CPUID.1:EDX bit ${bit}`);
 assert.equal(ebx,0);
});

test('CPUID extended leaves expose long mode without inventing extra extensions',()=>{
 assert.equal(cpuid(0x80000000)[0],0x80000001);
 assert.equal(cpuid(0x80000001)[3],0x20000000);
 assert.deepEqual(cpuid(0x80000002),[0,0,0,0]);
});

test('RDTSC returns the emulator instruction counter as a 64-bit value',()=>{
 const cpu={tsc:0x100000002n};
 assert.deepEqual(rdtsc(cpu),[2,1]);
});
