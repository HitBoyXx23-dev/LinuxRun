const assert=require('node:assert/strict'),{CPU}=require('../src/pc');
const rows=require('node:fs').readFileSync(0,'utf8').trim().split('\n');
assert.equal(rows.length,80);
const done=new Set();
function makeGuest(mode){
 const cpu=new CPU(),d={base:0,limit:0xffffffff,wide:true,writable:true};
 if(mode==='long'){
  cpu.cr=new Uint32Array([0x80010021,0,0,0x2000,32]);cpu.efer=256n;
  for(const [p,v] of [[0x2000,0x3003n],[0x3000,0x4003n],[0x4000,0x83n]])cpu.mem.writeBigUInt64LE(v,p);
  cpu.enter64(0x7c00,8,{...d,code:true,wide:false,long:true});
 }else{
  cpu.cr=new Uint32Array([0x21,0,0,0,0]);cpu.protectedCS={...d,code:true};cpu.protectedSegments={ds:d};
 }
 return cpu;
}
for(const line of rows){
 const [w,t,k,f,original,stored,alive,reset,mx,xmm,raw]=line.split(' '),wide=+w,top=+t,type=+k;
 assert([0,1].includes(wide)&&Number.isInteger(top)&&top>=0&&top<8&&Number.isInteger(type)&&type>=0&&type<5,line);
 const id=[wide,top,type].join(':');assert(!done.has(id),line);done.add(id);
 const size=wide?108:94,source=0x603,target=0x703;
 assert(['0','1'].includes(f),line);
 assert.equal(original.length,2*size);assert.equal(stored.length,2*(size+1));
 for(const mode of ['protected','long']){
  const c=makeGuest(mode);
  const move=(group,where)=>{
   const mod=group*8+(mode==='long'?4:5);
   return [...(wide?[]:[0x66]),0xdd,mod,...(mode==='long'?[0x25]:[]),where&255,where>>>8,0,0];
  };
  c.mem.set([...move(4,source),...move(6,target),...move(6,target+128)],0x7c00);
  Buffer.from(original,'hex').copy(c.mem,source);
  c.mem.fill(0x5a,target-1,target+size+1);
  c.mxcsr=0x5fc0;c.xmm=Array(16).fill(0n);c.xmm[0]=0x100f0e0d0c0b0a090807060504030201n;
  c.step();assert.equal(c.fxLegacy.subarray(0,5).toString('hex'),alive,line);
  c.step();
  assert.equal(c.mem[target-1],0x5a);
  const actual=Buffer.from(c.mem.subarray(target,target+size+1)),expected=Buffer.from(stored,'hex');
  // Ignore host-specific reserved words, but include all documented fields.
  if(wide)for(const o of [2,6,10,26]){actual.writeUInt16LE(0,o);expected.writeUInt16LE(0,o);}
  // CPUID.7.0:EBX[13] deprecates FCS/FDS. The guest deliberately
  // retains the old selector fields; compare the native zeroed host
  // view only on those CPUs, and assert the actual guest round-trip.
  if(f==='1')for(const o of wide?[16,24]:[8,12]){
   assert.equal(expected.readUInt16LE(o),0,line);
   assert.equal(actual.readUInt16LE(o),Buffer.from(original,'hex').readUInt16LE(o),line);
   actual.writeUInt16LE(0,o);
  }
  assert.deepEqual(actual,expected,mode+' '+line);
  assert.equal(c.fxLegacy.subarray(0,5).toString('hex'),reset,line);
  assert.equal(c.mxcsr,Buffer.from(mx,'hex').readUInt32LE(),line);
  assert.equal(c.xmm[0].toString(16),Buffer.from(xmm,'hex').reverse().toString('hex'),line);
  const payload=Array.from({length:8},(_,q)=>c.fxLegacy.subarray(32+16*q,42+16*q).toString('hex')).join('');
  assert.equal(payload,raw,line);
  assert.equal(c.x87LegacyPointers,undefined);
  c.step();
  const after=c.mem.subarray(target+128,target+128+size);
  assert.equal(after.readUInt16LE(wide?8:4),0xffff,line);
  assert.equal(after.readUInt16LE(wide?12:6),0,line);
  assert.equal(after.readUInt16LE(wide?20:10),0,line);
 }
}
console.log('All 80 native x87 legacy images match protected and long guest formats (160 comparisons)');
