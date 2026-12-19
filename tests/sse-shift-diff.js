const assert=require('node:assert/strict'),xmm=require('../src/xmmops');
const rows=require('node:fs').readFileSync(0,'utf8').trim().split('\n'),hex=t=>BigInt('0x'+t);
assert.equal(rows.length,9216);
for(const line of rows){
 const [op,a,b,out]=line.split(' ');
 const c={cr:[16,0,0,0,1536],mxcsr:0x9fc4,xmm:[hex(a),hex(b)],z:true,cf:true};
 xmm.run(c,{ext:Number(hex(op)),override:true,rep:0,reg:0,rm:1,mem:false});
 assert.deepEqual([c.xmm[0],c.xmm[1],c.mxcsr,c.z,c.cf],[hex(out),hex(b),0x9fc4,true,true],line);
}
console.log(`All ${rows.length} native SSE2 packed variable shift checks passed`);
