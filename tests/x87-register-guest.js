const assert=require('node:assert/strict'),{CPU}=require('../src/pc');
function guest(mode){
 const c=new CPU(),d={base:0,limit:0xffffffff,wide:true,writable:true};
 if(mode==='long'){
  c.cr=new Uint32Array([0x80010021,0,0,0x2000,32]);c.efer=256n;
  for(const [p,v] of [[0x2000,0x3003n],[0x3000,0x4003n],[0x4000,0x83n]])c.mem.writeBigUInt64LE(v,p);
  c.enter64(0x7c00,8,{...d,code:true,wide:false,long:true});
 }else if(mode==='protected'){
  c.cr=new Uint32Array([0x21,0,0,0,0]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 }else c.cr=new Uint32Array([32,0,0,0,0]);
 return c;
}
function seed(c){
 const b=c.fxLegacy=Buffer.alloc(160);
 b.writeUInt16LE(0x037f,0);b.writeUInt16LE(0x3a00,2);b[4]=0x81;
 b.writeBigUInt64LE(0x8000000000000001n,32);b.writeUInt16LE(0x7fff,40);
 b.writeBigUInt64LE(0x8000000000000000n,48);b.writeUInt16LE(0x3fff,56);
 return b;
}
const newlyImplemented=[[0xdd,0xc1],[0xd9,0xf7],[0xd9,0xf6],[0xd9,0xc0],[0xd9,0xc9],[0xdd,0xd1],[0xdd,0xd9]];
for(const mode of ['real','protected','long']){
 for(const cause of [7,16])for(const code of newlyImplemented){
  const c=guest(mode),b=seed(c);
  if(cause===7)c.cr[0]|=8;
  else{b.writeUInt16LE(0x37e,0);b.writeUInt16LE(0xb8c1,2);}
  const old=Buffer.from(b),pc=mode==='long'?0x7c00n:0x7c00;
  let fault;
  if(mode==='long')c.longInterrupt=v=>{fault=[v,c.rip];};
  else if(mode==='protected')c.protectedInterrupt=v=>{fault=[v,c.ip];};
  else c.realInterrupt=v=>{fault=[v,c.ip];};
  c.mem.set(code,0x7c00);c.step();
  assert.deepEqual(fault,[cause,pc]);assert.deepEqual(c.fxLegacy,old);
 }
 {
  const c=guest(mode),b=seed(c);
  // Copy raw ext80 signaling NaN into ST1, then FFREE ST1, then make
  // the freed physical register the logical top using FINCSTP.
  c.mem.set([0xdd,0xd1,0xdd,0xc1,0xd9,0xf7],0x7c00);
  c.step();
  assert.equal(b.readBigUInt64LE(48),0x8000000000000001n);
  assert.equal(b.readUInt16LE(56),0x7fff);
  assert.equal(b.readUInt16LE(2)&0x3f,0);
  c.step();assert.equal(b[4],0x80);
  c.step();assert.equal(b.readUInt16LE(2)&0x3a00,0);assert.equal(b[4],0x80);
  assert.equal(b.readBigUInt64LE(32),0x8000000000000001n);
  assert.equal(b.readUInt16LE(40),0x7fff);
 }
 {
  const c=guest(mode),b=seed(c);
  // ST1 empty and the destination below TOP is full.
  b.writeUInt16LE(0x0800,2);b[4]=0xfb;
  c.mem.set([0xd9,0xc1],0x7c00);c.step();
  assert.equal(b[4],0xfb);assert.equal(b.readUInt16LE(2)&0x3ac1,0x41);
  assert.equal(b.readBigUInt64LE(32),0xc000000000000000n);
  assert.equal(b.readUInt16LE(40),0xffff);
 }
}
console.log('x87 stack controls, raw register copies, and preserved state on #MF/#NM passed in all guest modes');
