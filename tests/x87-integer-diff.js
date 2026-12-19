// Usage: cc -O2 -Wall -Wextra -Werror tests/x87-integer-oracle.c -o /tmp/x87-integer
// /tmp/x87-integer | node tests/x87-integer-diff.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {fromIEEE,toInteger,QUIET}=require('../src/x87format');
const lines=fs.readFileSync(0,'utf8').trim().split('\n');
assert.equal(lines.length,9280,'expected the complete native x87 integer-store oracle run');
for(const line of lines){
 const [w,op,cw,input,out,sw]=line.split(' ');
 const hex=x=>BigInt('0x'+x);
 // The oracle loads binary64 via FLD, which sets DE for exact denormals
 // and IE (and quiets) for signaling NaN, before executing the store.
 const raw=hex(input),exponent=(raw>>52n)&0x7ffn,fraction=raw&0xfffffffffffffn;
 const snan=exponent===0x7ffn&&!!fraction&&!(fraction&0x8000000000000n);
 const source=fromIEEE(raw,8)|(snan?QUIET:0n);
 const prior=snan?1:!exponent&&fraction?2:0;
 const r=toInteger(source,Number(w),op==='2'?3:(Number(hex(cw))>>>10)&3);
 assert.deepEqual({raw:r.raw,sw:r.flags|prior|(r.increment?0x200:0)},
  {raw:hex(out),sw:Number(hex(sw))},line);
}
console.log(`All ${lines.length} native x87 integer-store value and status comparisons passed`);
