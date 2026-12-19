const assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const xmm=require('../src/xmmops');
const raw=x=>{const b=Buffer.alloc(8);b.writeDoubleLE(x);return b.readBigUInt64LE();};
const sn=0x7ff0000000000001n,sub=1n,overflow=raw(2**128),tiny=raw(2**-149),inexact=raw(2**-150);
const cases=[
 [0x1f00,sn,sub,false],[0x1f00,sn,overflow,false],[0x1e80,sub,overflow,false],
 [0x1b80,overflow,inexact,false],[0x1780,overflow,inexact,false],[0x1380,overflow,inexact,false],
 [0x1780,tiny,0n,true],[0x1780,inexact,0n,true],[0x0f80,inexact,0n,true],
 [0x1b80,overflow,0n,true],[0x0f80,overflow,0n,true],[0x9780,tiny,0n,true]
];
for(const [mx,lo,hi,scalar] of cases){
 const dst=0x13579bdfaabbccddabcd0123deadbeefn;
 const c={cr:[16,0,0,0,1536],mxcsr:mx,xmm:[lo|(hi<<64n),dst],z:true};
 const [mxNative,xmmNative]=execFileSync(process.argv[2],
  [mx,lo,hi].map(x=>x.toString(16)).concat(scalar?'1':'0'),{encoding:'utf8'}).trim().split(' ');
 assert.throws(()=>xmm.run(c,{ext:0x5a,override:!scalar,rep:scalar?0xf2:0,reg:1,rm:0,mem:false}),{guestSimd:19});
 assert.deepEqual([c.mxcsr,c.xmm[1],c.z],[parseInt(mxNative,16),BigInt('0x'+xmmNative),true],
  [mx,lo,hi,scalar].join(' '));
}
console.log(`All ${cases.length} native SSE float-width exception frame checks passed`);
