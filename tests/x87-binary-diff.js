// Usage: cc -O2 -Wall -Wextra -Werror tests/x87-binary-oracle.c -o /tmp/x87-binary-oracle
// /tmp/x87-binary-oracle | node tests/x87-binary-diff.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {binary,fromIEEE}=require('../src/x87format');
const ops=['add','multiply','subtract','reverseSubtract','divide','reverseDivide'];
const lines=fs.readFileSync(0,'utf8').trim().split('\n');
assert.equal(lines.length,6912,'expected the complete finite native x87 oracle run');
for(const line of lines){
 const [op,cw,a,b,out,sw]=line.split(' ');
 const hex=x=>BigInt('0x'+x);
 const r=binary(fromIEEE(hex(a),8),fromIEEE(hex(b),8),ops[Number(op)],Number(hex(cw)));
 assert.deepEqual({raw:r.raw,sw:r.flags|(r.increment?0x200:0)},{raw:hex(out),sw:Number(hex(sw))},line);
}
console.log(`All ${lines.length} finite x87 result and status comparisons passed`);
