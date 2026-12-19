// Reproduce: cc -O2 -Wall -Wextra -Werror tests/x87-unary-oracle.c -o /tmp/x87-unary
// /tmp/x87-unary | node tests/x87-unary-diff.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {unary}=require('../src/x87format');
const lines=fs.readFileSync(0,'utf8').trim().split('\n');
assert.equal(lines.length,6720,'expected the complete native x87 unary oracle run');
for(const line of lines){
 const [op,cw,input,output,flags]=line.split(' ');
 const hex=s=>BigInt('0x'+s);
 const r=unary(hex(input),op==='0'?'sqrt':'round',Number(hex(cw)));
 assert.deepEqual({raw:r.raw,sw:r.flags|(r.increment?0x200:0)},{raw:hex(output),sw:Number(hex(flags))},line);
}
console.log(`All ${lines.length} native x87 square-root and integer-rounding checks passed`);
