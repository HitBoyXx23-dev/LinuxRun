// Usage: cc -O2 -mno-red-zone tests/sse-compare-oracle.c -o /tmp/sse-compare-oracle
// /tmp/sse-compare-oracle | node tests/sse-compare-diff.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {compare}=require('../src/ssefloat');
const lines=fs.readFileSync(0,'utf8').trim().split('\n');
assert.equal(lines.length,5664,'expected the complete native comparison oracle run');
for(const line of lines){
 const [w,mx,ordered,a,b,eflags,flags]=line.split(' ');
 const hex=s=>BigInt('0x'+s);
 assert.deepEqual(compare(hex(a),hex(b),Number(w),ordered==='1',Number(hex(mx))),
  {eflags:Number(hex(eflags)),flags:Number(hex(flags))},line);
}
console.log(`All ${lines.length} native SSE compare EFLAGS and MXCSR checks passed`);
