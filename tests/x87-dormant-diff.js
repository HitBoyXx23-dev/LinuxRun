const assert=require('node:assert/strict'),{CPU}=require('../src/pc');
const rows=require('node:fs').readFileSync(0,'utf8').trim().split('\n');
assert.equal(rows.length,40);
const cases=[
 [[0xdd,0xd8]],[[0xde,0xd9]],[[0xd9,0xe8]],[[0xdb,0xe3]],
 [[0xde,0xd9],[0xd9,0xe8],[0xdd,0xd8],[0xdb,0xe3]]
];
const seen=new Set();
for(const line of rows){
 const [a,b,t,f,raw]=line.split(' '),top=Number(a),op=Number(b);
 assert(Number.isInteger(top)&&top>=0&&top<8&&Number.isInteger(op)&&op>=0&&op<cases.length,line);
 const key=top*cases.length+op;assert(!seen.has(key),line);seen.add(key);
 const cpu=new CPU();
 cpu.cr=new Uint32Array([32,0,0,0,0]);
 cpu.fxLegacy=Buffer.alloc(160);
 const state=cpu.fxLegacy;
 state.writeUInt16LE(0x37f,0);state.writeUInt16LE(top<<11,2);
 state[4]=(1<<top)|(1<<((top+1)&7));
 for(let n=0;n<8;n++){
  const p=(n+top)&7;
  state.writeBigUInt64LE(0x8000aba0c0d0e000n+BigInt(p),32+16*n);
  state.writeUInt16LE(0x3ff8+p,40+16*n);
 }
 cpu.mem.set(cases[op].flat(),0x7c00);
 for(const _ of cases[op])cpu.step();
 assert.equal((state.readUInt16LE(2)>>>11)&7,Number(t),line);
 assert.equal(state[4],Number(f),line);
 const actual=Array.from({length:8},(_,n)=>state.subarray(32+n*16,42+n*16).toString('hex')).join('');
 assert.equal(actual,raw,line);
}
console.log('All 40 native x87 dormant payload, TOP and physical tag cases passed');
