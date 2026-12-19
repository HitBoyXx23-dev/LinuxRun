const assert=require('node:assert/strict'),{CPU}=require('../src/pc');
const rows=require('node:fs').readFileSync(0,'utf8').trim().split('\n');
assert.equal(rows.length,46);
const seen=new Set();
const opcodes=[
 [0xd9,0xfa],[0xd9,0xfc],[0xd8,0xd1],[0xd8,0xd9],[0xde,0xd9],
 [0xdd,0xe1],[0xdd,0xe9],[0xda,0xe9],[0xdb,0xf1],[0xdf,0xf1],[0xdb,0xe9],[0xdf,0xe9],
 [0xd9,0xe4],[0xd8,0x1e,0x10,0x06],[0xde,0x1e,0x10,0x06],
 [0xdf,0x16,0,6],[0xdf,0x1e,0,6],[0xdf,0x0e,0,6],[0xdb,0x16,0,6],
 [0xdb,0x1e,0,6],[0xdb,0x0e,0,6],[0xdf,0x3e,0,6],[0xdd,0x0e,0,6]
];
for(const line of rows){
 const [op,mask,fsw,ftw,ef,st0,memory]=line.split(' '),k=Number(op),m=Number(mask);
 assert(Number.isInteger(k)&&k>=0&&k<23&&[0,1].includes(m),line);
 const key=k*2+m;assert(!seen.has(key),line);seen.add(key);
 const cpu=new CPU();cpu.cr=new Uint32Array([32,0,0,0,0]);
 const dest=0x600,src=0x610;
 cpu.mem.fill(0x5a,dest-1,dest+11);cpu.mem.writeUInt16LE(m?0x037f:0x037e,0x650);cpu.mem.writeUInt32LE(0x3f800000,src);
 cpu.mem.set([0xdb,0xe3,0xd9,0x2e,0x50,0x06,...opcodes[k],0xdf,0xe0,0x9b],0x7c00);
 cpu.step();cpu.step();
 cpu.of=cpu.sf=cpu.z=cpu.af=cpu.cf=true;cpu.pf=false;
 cpu.step();cpu.step();
 const fx=cpu.fxLegacy,sw=Number.parseInt(fsw,16),tags=Number.parseInt(ftw,16);
 assert.equal(cpu.r[0]&(k>=2&&k<=14?0xffc1:0xbac1),sw,line);
 assert.equal(fx[4],tags,line);
 const actualEf=(cpu.of?0x800:0)|(cpu.sf?0x80:0)|(cpu.z?0x40:0)|(cpu.af?0x10:0)|(cpu.pf?4:0)|(cpu.cf?1:0);
 assert.equal(actualEf,Number.parseInt(ef,16),line);
 if(st0!=='-')assert.equal(fx.readBigUInt64LE(32)|(BigInt(fx.readUInt16LE(40))<<64n),BigInt('0x'+st0),line);
 assert.equal(Buffer.from(cpu.mem.subarray(dest,dest+10)).reverse().toString('hex'),memory,line);
 assert.deepEqual([cpu.mem[dest-1],cpu.mem[dest+10]],[0x5a,0x5a],line);
 const waitIP=cpu.ip;let fault=null;cpu.realInterrupt=v=>{fault=[v,cpu.ip];};cpu.step();
 assert.deepEqual(fault,m?null:[16,waitIP],line);
}
console.log('All 46 native x87 empty operand cases passed');
