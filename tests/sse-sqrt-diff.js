// Usage: cc -O2 tests/sse-sqrt-oracle.c -o /tmp/sse-sqrt-oracle
// /tmp/sse-sqrt-oracle | node tests/sse-sqrt-diff.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const arithmetic=require('../src/ssefloat');
const lines=fs.readFileSync(0,'utf8').trim().split('\n');
assert.equal(lines.length,8416,'expected the complete native oracle run');
for(const line of lines){
 const [w,mx,input,result,flags]=line.split(' ');
 const hex=s=>BigInt('0x'+s);
 const actual=arithmetic(0n,hex(input),Number(w),0x51,Number(hex(mx)));
 assert.deepEqual(actual,{raw:hex(result),flags:Number(hex(flags))},line);
}
console.log(`All ${lines.length} native SSE square-root result and flag comparisons passed`);
