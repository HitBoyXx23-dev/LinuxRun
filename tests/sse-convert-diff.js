// Usage: cc -O2 -Wall -Wextra -Werror tests/sse-convert-oracle.c -o /tmp/sse-convert-oracle
// /tmp/sse-convert-oracle | node tests/sse-convert-diff.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {toInteger}=require('../src/ssefloat');
const lines=fs.readFileSync(0,'utf8').trim().split('\n');
assert.equal(lines.length,18304,'expected the complete native conversion oracle run');
for(const line of lines){
 const [w,d,mx,truncate,input,output,flags]=line.split(' ');
 const hex=s=>BigInt('0x'+s);
 assert.deepEqual(toInteger(hex(input),Number(w),Number(d),truncate==='1',Number(hex(mx))),
  {raw:hex(output),flags:Number(hex(flags))},line);
}
console.log(`All ${lines.length} native SSE integer conversion result and MXCSR checks passed`);
