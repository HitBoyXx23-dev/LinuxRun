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
const rows=require('node:fs').readFileSync(0,'utf8').trim().split('\n');
assert.equal(rows.length,3072);
const seen=new Set(),hex=x=>BigInt('0x'+x);
for(const line of rows){
 const [op,form,test,a,b,want,mem]=line.split(' '),k=Number(op),f=Number(form),i=Number(test);
 assert(Number.isInteger(k)&&k>=0&&k<12&&Number.isInteger(f)&&f>=0&&f<=2&&Number.isInteger(i)&&i>=0&&i<128,line);
 assert(f===0||[0,2,3,4,8,9].includes(k),line);
 const key=(k*3+f)*128+i;
 assert(!seen.has(key),line);seen.add(key);
 const src=hex(b),ext=0x12+k%6,addr=[0x14,0x15].includes(ext)?0x9100:0x9101;
 cpu.xmm[8]=hex(a);cpu.xmm[9]=src;
 cpu.rip=0x9000n;
 const code=k>=6?[0x66]:[];
 if(f===0){
  const d=addr-(0x9000+code.length+8);
  code.push(0x4c,0x0f,ext,0x05,d&255,(d>>8)&255,0,0);
 }else code.push(0x4d,0x0f,ext,f===1?0xc1:0xc0);
 cpu.mem.set(code,0x9000);
 cpu.mem[addr-1]=cpu.mem[addr+16]=0x5a;
 cpu.mem.writeBigUInt64LE(BigInt.asUintN(64,src),addr);
 cpu.mem.writeBigUInt64LE(src>>64n,addr+8);
 cpu.step();
 const written=cpu.mem.readBigUInt64LE(addr)|(cpu.mem.readBigUInt64LE(addr+8)<<64n);
 assert.deepEqual([cpu.xmm[8],cpu.xmm[9],cpu.rip,written,cpu.mem[addr-1],cpu.mem[addr+16],cpu.mxcsr,cpu.z,cpu.cf],
  [hex(want),src,0x9000n+BigInt(code.length),hex(mem),0x5a,0x5a,0x1f00,true,true],line);
 assert(cpu.xmm.every((v,j)=>j===8||j===9||v===0x99n),line);
}
console.log('All 3,072 native SSE lane movement and interleave results passed through long mode');
