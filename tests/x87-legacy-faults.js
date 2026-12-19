const assert=require('node:assert/strict'),{CPU}=require('../src/pc');
const d={base:0,limit:0xffff,wide:true,writable:true};
const seed=(c,pending)=>{
 const b=c.fxLegacy=Buffer.alloc(160);
 b.writeUInt16LE(pending?0x037e:0x037f,0);b.writeUInt16LE(pending?0x98c1:0x1800,2);
 b[4]=8;b.writeBigUInt64LE(0x8000000000000100n,32);b.writeUInt16LE(0x3ffa,40);
 c.x87LegacyPointers={ip:0x12345678,dp:0x87654321,cs:0x1234,ds:0x9876,op:0x41};
 c.mxcsr=0x5fc0;c.xmm=Array(16).fill(0n);c.xmm[0]=1n<<120n;
 return Buffer.from(b);
};
function paged(){
 const c=new CPU();
 c.cr=new Uint32Array([0x80010021,0,0,0x2000,0]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 c.mem.writeUInt32LE(0x3003,0x2000);c.mem.writeUInt32LE(0x9003,0x301c);c.mem.writeUInt32LE(0xa003,0x3014);
 c.mem.fill(0x5a,0xaff7,0xb070);
 return c;
}
for(const wide of [false,true])for(const mode of ['save','restore','wait-save','pending-restore','pending-save']){
 const c=paged(),pending=mode.includes('pending')||mode==='wait-save',old=seed(c,pending);
 const pointers={...c.x87LegacyPointers};
 const save=mode.endsWith('save'),prefix=wide?[]:[0x66],size=wide?108:94;
 const code=[...(mode==='wait-save'?[0x9b]:[]),...prefix,0xdd,save?0x35:0x25,0xf8,0x5f,0,0];
 c.mem.set(code,0x9c00);
 if(!save){
  c.mem.writeUInt16LE(0x037e,0xaff8);c.mem.writeUInt16LE(1,0xaff8+(wide?4:2));
  if(!wide)c.mem.writeUInt16LE(0xfffc,0xaffc);
 }
 const oldFirst=Buffer.from(c.mem.subarray(0xaff7,0xb000)),oldSecond=Buffer.from(c.mem.subarray(0xb000,0xb070));
 let fault;
 c.protectedInterrupt=(v,e)=>{fault=[v,e,c.ip];};
 c.step();
 assert.deepEqual(fault,['wait-save','pending-restore'].includes(mode)?[16,undefined,0x7c00]:[14,save?2:0,0x7c00]);
 assert.deepEqual(c.fxLegacy,old);assert.deepEqual(c.x87LegacyPointers,pointers);
 assert.deepEqual(c.mem.subarray(0xaff7,0xb000),oldFirst);assert.deepEqual(c.mem.subarray(0xb000,0xb070),oldSecond);
 if(['wait-save','pending-restore'].includes(mode))continue;
 c.mem.writeUInt32LE(0xb003,0x3018);c.step();assert.equal(c.ip,0x7c00+code.length);
 assert.equal(c.mxcsr,0x5fc0);assert.equal(c.xmm[0],1n<<120n);
 if(save){
  assert.equal(c.mem.readUInt16LE(0xaff8),pending?0x037e:0x037f);
  assert.equal(c.mem.readUInt16LE(0xaff8+(wide?4:2)),pending?0x98c1:0x1800);
  assert.equal(c.mem[0xaff8+size],0x5a);assert.equal(c.mem[0xaff7],0x5a);
  assert.equal(c.fxLegacy.readUInt16LE(0),0x037f);assert.equal(c.fxLegacy.readUInt16LE(2),0);assert.equal(c.fxLegacy[4],0);
  assert.equal(c.x87LegacyPointers,undefined);
 }else{
  assert.equal(c.fxLegacy.readUInt16LE(0),0x037e);assert.equal(c.fxLegacy.readUInt16LE(2),0x8081);
  c.mem[0x9c00+code.length]=0x9b;c.step();
  assert.deepEqual(fault,[16,undefined,0x7c00+code.length]);
 }
}
{
 const c=new CPU(),old=seed(c,false);
 c.cr=new Uint32Array([0x21,0,0,0,0]);c.protectedCS={...d,code:true,wide:false};c.protectedSegments={ds:d};
 c.mem.set([0xdd,0x36,0x03,0x06,0xdd,0x26,0x03,0x06,0x66,0xdd,0x36,0x0f,0x07],0x7c00);
 c.mem.fill(0x5a,0x5ff,0x6ff);
 c.mem.fill(0x5a,0x70e,0x790);
 c.step();assert.equal(c.mem[0x603+94],0x5a);
 c.step();assert.equal(c.fxLegacy.readUInt16LE(2),old.readUInt16LE(2));
 c.step();assert.equal(c.mem[0x70f+108],0x5a);
 assert.equal(c.mem.readUInt32LE(0x70f+12),0x5678);assert.equal(c.mem.readUInt32LE(0x70f+20),0x4321);
 assert.equal(c.mem.readUInt16LE(0x70f+18),0);
}
{
 const c=new CPU();
 c.cr=new Uint32Array([0x80010021,0,0,0x2000,32]);c.efer=256n;
 for(const [p,v] of [[0x2000,0x3003n],[0x3000,0x4003n],[0x4000,0x83n]])c.mem.writeBigUInt64LE(v,p);
 c.enter64(0x7c00,8,{...d,code:true,wide:false,long:true});seed(c,false);
 c.mem.set([0x66,0x48,0xdd,0x34,0x25,0x03,0x06,0,0],0x7c00);
 c.mem.fill(0x5a,0x602,0x603+109);
 c.step();assert.equal(c.rip,0x7c09n);
 assert.equal(c.mem.readUInt32LE(0x603+12),0x12345678);
 assert.equal(c.mem[0x602],0x5a);assert.equal(c.mem[0x603+107],0);
 assert.equal(c.mem[0x603+108],0x5a);
}
console.log('Legacy x87 split-page save/restore, pending #MF, protected width and long REX.W passed');
