const assert=require('node:assert/strict'),{CPU}=require('../src/pc');
const opcodes=[0xec,0xed,0xe8,0xe9,0xdc,0xdd,0xd8,0xd9,0xe0,0xe3,0xd5,0xe5,0xe4,0xf4,0xf5,0xf6];
const d={base:0,limit:0xffff,wide:true,writable:true},pc=0x7c00;
for(const ext of opcodes){
 const c=new CPU();
 c.cr=new Uint32Array([0x80010021,0,0,0x2000,512]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 c.mem.writeUInt32LE(0x3003,0x2000);c.mem.writeUInt32LE(0x9003,0x301c);c.mem.writeUInt32LE(0xa003,0x3014);
 c.xmm=Array.from({length:16},(_,i)=>0xa1122334455667788n+BigInt(i));const old=c.xmm.slice();
 c.mxcsr=0x5fc0;c.cf=true;c.z=true;
 let trap;
 c.protectedInterrupt=(v,e)=>{trap=[v,e,c.ip];};
 const trigger=(code,vector,error)=>{
  c.mem.set(code,0x9c00);c.ip=pc;trap=null;c.step();
  assert.deepEqual(trap,[vector,error,pc]);assert.deepEqual(c.xmm,old);
  assert.equal(c.mxcsr,0x5fc0);assert(c.cf&&c.z);
 };
 trigger([0x66,0x0f,ext,0x05,0xf8,0x5f,0,0],13,0); // misaligned and crosses unmapped page
 trigger([0x66,0x0f,ext,0x05,0,0x60,0,0],14,0); // aligned but unmapped
 c.cr[0]|=8;
 trigger([0x66,0x0f,ext,0x05,0,0x60,0,0],7,undefined);
 c.cr[0]&=~8;c.cr[4]&=~512;
 trigger([0x66,0x0f,ext,0xc1],6,undefined);
 c.cr[4]|=512;
 for(const prefix of [[0xf0,0x66],[0xf3],[0xf2],[0x66,0xf3],[0xf2,0x66]]){
  trigger([...prefix,0x0f,ext,0x05,0,0x60,0,0],6,undefined);
 }
}
console.log('Packed SSE2 precise #UD, #NM, #GP, and #PF preserve destination, flags and MXCSR');
