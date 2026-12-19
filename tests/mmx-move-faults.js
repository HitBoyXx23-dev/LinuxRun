const assert=require('node:assert/strict'),{CPU}=require('../src/pc');
const value=0x8877665544332211n;
function protectedCpu(){
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x80010021,0,0,0x2000,0]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 c.mem.writeUInt32LE(0x3003,0x2000);c.mem.writeUInt32LE(0x9003,0x301c);c.mem.writeUInt32LE(0xa003,0x3014);
 c.fxLegacy=Buffer.alloc(160);c.fxLegacy.writeUInt16LE(0x37f,0);c.fxLegacy.writeUInt16LE(0x1800,2);
 c.fxLegacy[4]=0x08;c.fxLegacy.writeBigUInt64LE(value,32);
 return c;
}
for(const [op,code] of [[0x6f,0],[0x7f,2]]){
 const c=protectedCpu();
 c.mem.set([0x0f,op,0x1d,0xfc,0x5f,0,0],0x9c00);
 c.mem.fill(0x5a,0xaffb,0xb005);
 const old=Buffer.from(c.fxLegacy);
 let fault;c.protectedInterrupt=(v,e)=>{fault=[v,e,c.ip];};
 c.step();assert.deepEqual(fault,[14,code,0x7c00]);assert.deepEqual(c.fxLegacy,old);
 assert.equal(c.mem.readBigUInt64LE(0xaffc),0x5a5a5a5a5a5a5a5an);
 c.mem.writeUInt32LE(0xb003,0x3018);c.step();
 assert.equal(c.ip,0x7c07);assert.equal(c.fxLegacy.readUInt16LE(2),0);assert.equal(c.fxLegacy[4],255);
 if(op===0x7f)assert.equal(c.mem.readBigUInt64LE(0xaffc),value);
 else assert.equal(c.fxLegacy.readBigUInt64LE(32+3*16),0x5a5a5a5a5a5a5a5an);
 assert.equal(c.mem[0xaffb],0x5a);assert.equal(c.mem[0xb004],0x5a);
}
for(const [bytes,bits,vector] of [
 [[0x0f,0x7f,0x1d,0xff,0xff,0,0],0,16],
 [[0x0f,0x6f,0x1d,0xfc,0x5f,0,0],0,16],
 [[0x0f,0x77],0,16],
 [[0x0f,0x6f,0xdb],4,6],
 [[0x0f,0x7f,0xdb],8,7],
 [[0xf0,0x0f,0x77],0,6],
 [[0xf0,0x0f,0x6f,0xdb],0,6]
]){
 const c=protectedCpu();c.cr[0]|=bits;
 c.fxLegacy.writeUInt16LE(0x37e,0);c.fxLegacy.writeUInt16LE(0x98c1,2);
 c.mem.set(bytes,0x9c00);
 const old=Buffer.from(c.fxLegacy);
 let fault;c.protectedInterrupt=(v,e)=>{fault=[v,e,c.ip];};
 c.step();assert.deepEqual(fault,[vector,undefined,0x7c00]);assert.deepEqual(c.fxLegacy,old);
}
{
 const c=protectedCpu();
 c.ip=0x7ffe;c.mem.set([0x0f,0x6f],0x9ffe);
 c.fxLegacy.writeUInt16LE(0x37e,0);c.fxLegacy.writeUInt16LE(0x98c1,2);
 const old=Buffer.from(c.fxLegacy);
 let fault;c.protectedInterrupt=(v,e)=>{fault=[v,e,c.ip];};
 c.step();assert.deepEqual(fault,[14,0,0x7ffe]);assert.deepEqual(c.fxLegacy,old);
}
{
 const c=new CPU();c.mem.set([0xf0,0x0f,0x7f,0xc0],0x7c00);
 let fault;c.realInterrupt=v=>{fault=[v,c.ip];};
 c.step();assert.deepEqual(fault,[6,0x7c00]);assert.equal(c.fxLegacy,undefined);
}
{
 const c=new CPU();
 c.cr=new Uint32Array([0x80010021,0,0,0x2000,32]);c.efer=256n;
 for(const [p,v] of [[0x2000,0x3003n],[0x3000,0x4003n],[0x4000,0x83n]])c.mem.writeBigUInt64LE(v,p);
 c.enter64(0x7c00,8,{base:0,limit:0xffffffff,code:true,wide:false,long:true});
 c.reg64[8]=0x603n;c.mem.writeBigUInt64LE(value,0x603);
 c.mem.set([0x41,0x0f,0x6f,0x38,0x0f,0x77,0x0f,0xae,0x05,0x23,0x00,0x00,0x00],0x7c00);
 c.step();assert.equal(c.fxLegacy.readBigUInt64LE(144),value);assert.equal(c.fxLegacy[4],255);
 c.step();c.step();
 assert.equal(c.fxLegacy[4],0);assert.equal(c.rip,0x7c0dn);
 assert.equal(c.mem[0x7c34],0);assert.equal(c.mem.readBigUInt64LE(0x7c30+144),value);
 assert.equal(c.mem.readUInt16LE(0x7c30+152),0xffff);
}
console.log('MMX guest faults, split-page access/retry, REX address, and FXSAVE passed');
