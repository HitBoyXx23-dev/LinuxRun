const assert=require('node:assert/strict');
const {CPU}=require('../src/pc');
const cpu=new CPU();
cpu.cr=new Uint32Array([0x80010011,0,0,0x2000,544]);
cpu.efer=256n;
cpu.protectedCS={base:0,limit:0xffffffff,wide:true};
cpu.gdtr={base:0x600,limit:15};
cpu.mem.set([255,255,0,0,0,0x9a,0xaf,0],0x608);
for(const [addr,v] of [[0x2000,0x3003n],[0x3000,0x4003n],[0x4000,0x83n]])cpu.mem.writeBigUInt64LE(v,addr);
cpu.ip=0x8000;
cpu.mem.set([0xea,0,0x90,0,0,8,0],0x8000);
cpu.step();
assert.equal(cpu.rip,0x9000n);
cpu.xmm=Array(16).fill(0x99n);
cpu.mxcsr=0x1f00;
cpu.z=cpu.cf=true;
const forms=[0x60,0x61,0x62,0x63,0x67,0x68,0x69,0x6a,0x6b,0x6c,0x6d];
const rows=require('node:fs').readFileSync(0,'utf8').trim().split('\n');
assert.equal(rows.length,17424);
const seen=new Set(),hex=x=>BigInt('0x'+x);
for(const line of rows){
 const [op,pattern,form,a,b,want]=line.split(' ');
 const k=Number(op),p=Number(pattern),f=Number(form),ext=forms[k];
 assert(ext&&Number.isInteger(p)&&p>=0&&p<528&&Number.isInteger(f)&&f>=0&&f<=2,line);
 const key=(k*528+p)*3+f;
 assert(!seen.has(key),line);
 seen.add(key);
 const src=hex(b);
 cpu.xmm[8]=hex(a);cpu.xmm[9]=src;
 cpu.rip=0x9000n;
 const code=f===2?[0x66,0x44,0x0f,ext,0x05,0xf7,0,0,0]:[0x66,0x45,0x0f,ext,f===1?0xc0:0xc1];
 cpu.mem.set(code,0x9000);
 if(f===2){
  cpu.mem.writeBigUInt64LE(BigInt.asUintN(64,src),0x9100);
  cpu.mem.writeBigUInt64LE(src>>64n,0x9108);
 }
 cpu.step();
 assert.deepEqual([cpu.xmm[8],cpu.xmm[9],cpu.rip,cpu.mxcsr,cpu.z,cpu.cf],
  [hex(want),src,0x9000n+BigInt(code.length),0x1f00,true,true],line);
 assert(cpu.xmm.every((v,j)=>j===8||j===9||v===0x99n),line);
}
console.log('All 17,424 native SSE2 pack/unpack results passed through long mode');
