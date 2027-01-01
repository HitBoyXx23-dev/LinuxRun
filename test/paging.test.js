const test=require('node:test');
const assert=require('node:assert/strict');
const {CPU}=require('../src/pc');

function makeCPU(){
 const cpu=new CPU(null,4);
 cpu.cr=new Uint32Array(5);
 cpu.cr[3]=0x1000;
 cpu.cr[4]=0x20; // PAE
 cpu.efer=0x800n; // NXE
 // PML4 -> PDPT -> PD -> PT; map virtual 0x1000 to physical 0x5000.
 cpu.mem.writeBigUInt64LE(0x2007n,0x1000);
 cpu.mem.writeBigUInt64LE(0x3007n,0x2000);
 cpu.mem.writeBigUInt64LE(0x4007n,0x3000);
 cpu.mem.writeBigUInt64LE(0x5007n,0x4008);
 return cpu;
}

test('long-mode page walk translates addresses and records accessed/dirty bits',()=>{
 const cpu=makeCPU();
 assert.equal(cpu.translate64(0x1234),0x5234);
 assert.equal(cpu.mem.readBigUInt64LE(0x1000)&32n,32n);
 assert.equal(cpu.mem.readBigUInt64LE(0x2000)&32n,32n);
 assert.equal(cpu.mem.readBigUInt64LE(0x3000)&32n,32n);
 assert.equal(cpu.mem.readBigUInt64LE(0x4008)&32n,32n);
 assert.equal(cpu.translate64(0x1234,true),0x5234);
 assert.equal(cpu.mem.readBigUInt64LE(0x4008)&64n,64n);
});

test('NX mappings reject instruction fetches with a present page fault',()=>{
 const cpu=makeCPU();
 cpu.mem.writeBigUInt64LE(0x8000000000005007n,0x4008);
 assert.throws(()=>cpu.translate64(0x1000,false,true),error=>{
  assert.equal(error.guestPageFault,true);
  assert.equal(error.errorCode,0x11); // present + instruction fetch
  return true;
 });
});

test('noncanonical virtual addresses raise guest #GP instead of a host error',()=>{
 const cpu=makeCPU();
 assert.throws(()=>cpu.translate64(0x0000800000000000n),error=>{
  assert.equal(error.guestSimd,13);
  assert.equal(error.errorCode,0);
  return true;
 });
});
