// Reproduce: cc -O2 -Wall -Wextra -Werror tests/x87-special-oracle.c -o /tmp/x87-special
// /tmp/x87-special | node tests/x87-special-diff.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {binary}=require('../src/x87format');
const ops=['add','multiply','subtract','reverseSubtract','divide','reverseDivide'];
const lines=fs.readFileSync(0,'utf8').trim().split('\n');
assert.equal(lines.length,3456,'expected the complete native x87 special oracle run');
for(const line of lines){
 const [op,cw,a,b,out,sw]=line.split(' ');
 const hex=x=>BigInt('0x'+x);
 const result=binary(hex(a),hex(b),ops[Number(op)],Number(hex(cw)));
 assert.deepEqual({raw:result.raw,sw:result.flags|(result.increment?0x200:0)},
  {raw:hex(out),sw:Number(hex(sw))},line);
}
console.log(`All ${lines.length} native x87 special-value result and status comparisons passed`);
