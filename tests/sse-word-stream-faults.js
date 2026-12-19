const assert=require('node:assert/strict'),{CPU}=require('../src/pc');
const cpu=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true},pc=0x7c00;
cpu.cr=new Uint32Array([0x80010021,0,0,0x2000,512]);cpu.protectedCS={...d,code:true};cpu.protectedSegments={ds:d};
cpu.mem.writeUInt32LE(0x3003,0x2000);cpu.mem.writeUInt32LE(0x9003,0x301c);cpu.mem.writeUInt32LE(0xa003,0x3014);
cpu.mem.fill(0x5a,0xaff0,0xb020);
cpu.xmm=Array.from({length:16},(_,i)=>0xa1122334455667788n+BigInt(i));let old=cpu.xmm.slice();
cpu.mxcsr=0x5fc0;cpu.cf=true;cpu.z=true;
let trap;
cpu.protectedInterrupt=(v,e)=>{trap=[v,e,cpu.ip];};
const trigger=(code,vector,error)=>{
 const before=Buffer.from(cpu.mem.subarray(0xaff0,0xb020));const gpr=Array.from(cpu.wide);
 cpu.mem.set(code,0x9c00);cpu.ip=pc;trap=null;cpu.step();
 assert.deepEqual(trap,[vector,error,pc]);assert.deepEqual(cpu.xmm,old);
 assert.equal(cpu.mxcsr,0x5fc0);assert(cpu.cf&&cpu.z);
 assert.deepEqual(cpu.mem.subarray(0xaff0,0xb020),before);assert.deepEqual(Array.from(cpu.wide),gpr);
};
for(const [ext,lead] of [[0x2b,[]],[0x2b,[0x66]],[0xe7,[0x66]]]){
 trigger([...lead,0x0f,ext,0xc1],6,undefined); // register destination forbidden
 trigger([0xf0,...lead,0x0f,ext,0x05,0,0x60,0,0],6,undefined);
 trigger([...lead,0x0f,ext,0x05,0xff,0x5f,0,0],13,0);
 trigger([...lead,0x0f,ext,0x05,0,0x60,0,0],14,2);
 cpu.cr[0]|=8;trigger([...lead,0x0f,ext,0x05,0,0x60,0,0],7,undefined);cpu.cr[0]&=~8;
 // A mapped but read-only aligned target faults before writing any bytes.
 cpu.mem.writeUInt32LE(0xb001,0x3018);
 trigger([...lead,0x0f,ext,0x05,0,0x60,0,0],14,3);
 cpu.mem.writeUInt32LE(0,0x3018);
}
trigger([0x66,0x0f,0xc5,0x05,0,0x60,0,0,0xff],6,undefined); // invalid m16 cannot reach data
trigger([0xf2,0x66,0x0f,0xc4,0xc1,0xff],6,undefined);
trigger([0x66,0x0f,0xc4,0x05,0xff,0x5f,0,0,0xff],14,0);
cpu.mem[0xafff]=0x55;cpu.mem[0xb000]=0x66;cpu.mem.writeUInt32LE(0xb003,0x3018);cpu.step();
assert.equal(cpu.ip,0x7c09);
assert.equal(cpu.xmm[0],old[0]|(0x6655n<<112n));
old=cpu.xmm.slice();
for(const op of [0xe8,0xf0,0xf8]){
 for(const prefix of [0x66,0xf2,0xf3,0xf0])trigger([prefix,0x0f,0xae,op],6,undefined);
 cpu.cr[0]|=12;cpu.cr[4]&=~512;
 cpu.mem.set([0x0f,0xae,op],0x9c00);cpu.ip=pc;trap=null;cpu.step();
 assert.equal(cpu.ip,0x7c03);assert.equal(trap,null);assert.deepEqual(cpu.xmm,old);
 assert.equal(cpu.mxcsr,0x5fc0);assert(cpu.cf&&cpu.z);
 cpu.cr[0]&=~12;cpu.cr[4]|=512;
}
console.log('SSE word/store operand faults, exact split m16 retry, and canonical fences passed');
