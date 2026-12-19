const assert=require('node:assert/strict'),{CPU}=require('../src/pc');
const rows=require('node:fs').readFileSync(0,'utf8').trim().split('\n');
assert.equal(rows.length,16);
const seen=new Set();
for(const line of rows){
 const [op,mask,fsw,ftw,st0,memory]=line.split(' '),k=Number(op),m=Number(mask);
 assert(Number.isInteger(k)&&k>=0&&k<8&&[0,1].includes(m),line);
 const key=k*2+m;assert(!seen.has(key),line);seen.add(key);
 const cpu=new CPU();cpu.cr=new Uint32Array([32,0,0,0,0]);
 const dest=0x600,src=0x610;
 cpu.mem.fill(0x5a,dest-1,dest+11);cpu.mem.writeUInt16LE(m?0x037f:0x037e,0x650);cpu.mem.writeUInt32LE(0x3f800000,src);
 const code=[0xdb,0xe3,0xd9,0x2e,0x50,0x06];
 if(k<2)for(let n=0;n<8;n++)code.push(0xd9,0xe8);
 const opcodes=[
  [0xd9,0xe8],[0xd9,0x06,0x10,0x06],[0xd9,0x1e,0x00,0x06],[0xdd,0x1e,0x00,0x06],
  [0xdb,0x3e,0x00,0x06],[0xd8,0xc1],[0xde,0xc1],[0xd8,0x06,0x10,0x06]
 ];
 code.push(...opcodes[k],0xdf,0xe0,0x9b);
 cpu.mem.set(code,0x7c00);
 for(let n=0;n<4+(k<2?8:0);n++)cpu.step();
 const fx=cpu.fxLegacy,sw=Number.parseInt(fsw,16),tags=Number.parseInt(ftw,16);
 assert.equal(cpu.r[0]&0xbac1,sw,line);
 assert.equal(fx[4],tags,line);
 if(st0!=='-')assert.equal(fx.readBigUInt64LE(32)|(BigInt(fx.readUInt16LE(40))<<64n),BigInt('0x'+st0),line);
 assert.equal(Buffer.from(cpu.mem.subarray(dest,dest+10)).reverse().toString('hex'),memory,line);
 assert.deepEqual([cpu.mem[dest-1],cpu.mem[dest+10]],[0x5a,0x5a],line);
 const waitIP=cpu.ip;let fault=null;cpu.realInterrupt=v=>{fault=[v,cpu.ip];};cpu.step();
 assert.deepEqual(fault,m?null:[16,waitIP],line);
}
console.log('All 16 native x87 stack fault status, result and deferred WAIT cases passed');
