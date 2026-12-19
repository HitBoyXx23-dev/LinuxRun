// Usage: cc -O2 -Wall -Wextra -Werror tests/sse-from-int-oracle.c -o /tmp/sse-from-int-oracle
// /tmp/sse-from-int-oracle | node tests/sse-from-int-diff.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {fromInteger}=require('../src/ssefloat');
const lines=fs.readFileSync(0,'utf8').trim().split('\n');
assert.equal(lines.length,8368,'expected the complete native integer-to-float oracle run');
for(const line of lines){
 const [s,d,mx,a,b,flags]=line.split(' ');
 const hex=x=>BigInt('0x'+x);
 assert.deepEqual(fromInteger(hex(a),Number(s),Number(d),Number(hex(mx))),{raw:hex(b),flags:Number(hex(flags))},line);
}
console.log(`All ${lines.length} native SSE integer-to-float result and MXCSR checks passed`);
