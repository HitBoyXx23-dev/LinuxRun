const assert=require('node:assert/strict'),{CPU}=require('../src/pc');
const rows=require('node:fs').readFileSync(0,'utf8').trim().split('\n');
assert.equal(rows.length,5376);
const seen=new Set(),cpu=new CPU();
cpu.cr=new Uint32Array([32,0,0,0,0]);
for(const line of rows){
 const [t,m,p,o,r,sw,ftw,payload]=line.split(' ');
 const [top,mask,pattern,op,i]=[t,m,p,o,r].map(Number);
 assert([top,mask,pattern,op,i].every(Number.isInteger)&&top>=0&&top<8&&mask>=0&&mask<2&&pattern>=0&&pattern<8&&op>=0&&op<7&&i>=0&&i<(op<5?8:1),line);
 const key=[top,mask,pattern,op,i].join(':');assert(!seen.has(key),line);seen.add(key);
 const tags=[0,1,1<<i,0x80,0xff,0x7f,0x81,0xa6][pattern];
 const state=cpu.fxLegacy=Buffer.alloc(160);
 state.writeUInt16LE(0x37e|mask,0);state.writeUInt16LE(0x4700|(top<<11),2);
 state[4]=(tags<<top)|(tags>>>(8-top));
 for(let n=0;n<8;n++){
  const phy=(n+top)&7;
  state.writeBigUInt64LE(0x8000aba0c0d0e000n+BigInt(phy),32+16*n);
  state.writeUInt16LE(0x3ff8+phy,40+16*n);
 }
 const code=[[0xdd,0xc0+i],[0xd9,0xc0+i],[0xd9,0xc8+i],[0xdd,0xd0+i],[0xdd,0xd8+i],[0xd9,0xf6],[0xd9,0xf7]][op];
 cpu.mem.set([...code,0x9b],0x7c00);cpu.ip=0x7c00;
 let fault;cpu.realInterrupt=v=>{fault=[v,cpu.ip];};
 cpu.step();assert.equal(fault,undefined,line);
 assert.equal(state.readUInt16LE(2)&(op===0?0xb8ff:0xbaff),parseInt(sw,16),line);
 assert.equal(state[4],+ftw,line);
 assert.equal(Array.from({length:8},(_,n)=>state.subarray(32+n*16,42+n*16).toString('hex')).join(''),payload,line);
 cpu.step();
 assert.deepEqual(fault,(parseInt(sw,16)&0x8080)===0x8080?[16,0x7c02]:undefined,line);
}
console.log('All 5,376 native x87 stack control/register move cases and deferred WAIT checks passed');
