const assert=require('node:assert/strict');
const fs=require('node:fs'),xmm=require('../src/xmmops');
const rows=fs.readFileSync(0,'utf8').trim().split('\n'),hex=t=>BigInt('0x'+t);
assert.equal(rows.length,17920);
for(const line of rows){
 const [op,mx,src,dst,out,status]=line.split(' '),k=Number(op);
 const c={cr:[16,0,0,0,1536],mxcsr:Number(hex(mx)),xmm:[hex(dst),hex(src)],cf:true,z:true};
 xmm.run(c,{ext:0x5a,override:k===1,rep:[0,0,0xf3,0xf2][k],reg:0,rm:1,mem:false});
 assert.deepEqual([c.xmm[0],c.xmm[1],c.mxcsr,c.cf,c.z],[hex(out),hex(src),Number(hex(status)),true,true],line);
}
console.log(`All ${rows.length} native SSE float-width and MXCSR checks passed`);
