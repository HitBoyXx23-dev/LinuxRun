// Usage: cc -O2 -mno-red-zone -Wall -Wextra -Werror tests/x87-compare-oracle.c -o /tmp/x87-compare
// /tmp/x87-compare | node tests/x87-compare-diff.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const stack=require('../src/x87stack');
const {reset}=require('../src/x87env');
const opcodes=[[0xd8,0xd1],[0xd8,0xd9],[0xde,0xd9],[0xdd,0xe1],[0xdd,0xe9],[0xda,0xe9],
 [0xdb,0xf1],[0xdb,0xe9],[0xdf,0xf1],[0xdf,0xe9],[0xd9,0xe4]];
const lines=fs.readFileSync(0,'utf8').trim().split('\n');
assert.equal(lines.length,2992,'expected the complete native x87 compare oracle run');
const hex=s=>BigInt('0x'+s);
for(const line of lines){
 const [op,a,b,status,flags]=line.split(' '),code=Number(op),cpu={};
 reset(cpu);
 const mem=value=>({load:()=>value});
 assert(stack(cpu,0xdb,0x28,mem(hex(b))));
 assert(stack(cpu,0xdb,0x28,mem(hex(a))));
 assert(stack(cpu,...opcodes[code]));
 const sw=cpu.fxLegacy.readUInt16LE(2)&0x7f01;
 const ef=(cpu.z?64:0)|(cpu.pf?4:0)|(cpu.cf?1:0)|(cpu.of?0x800:0)|(cpu.sf?0x80:0)|(cpu.af?0x10:0);
 assert.deepEqual([sw,ef],[Number(hex(status)),Number(hex(flags))],line);
}
console.log(`All ${lines.length} native x87 compare, flag destination and TOP checks passed`);
