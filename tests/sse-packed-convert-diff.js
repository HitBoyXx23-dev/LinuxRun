const assert=require('node:assert/strict');
const fs=require('node:fs');
const xmm=require('../src/xmmops');
const rows=fs.readFileSync(0,'utf8').trim().split('\n');
const hex=t=>BigInt('0x'+t);
assert.equal(rows.length,7680,'expected complete packed conversion oracle');
for(const row of rows){
 const [op,mx,input,out,status]=row.split(' ');
 const cpu={cr:[0x10,0,0,0,1536],xmm:[0x13579n,hex(input)],mxcsr:Number(hex(mx)),cf:true,z:true};
 xmm.run(cpu,{ext:0x5b,override:op==='1',rep:op==='2'?0xf3:0,reg:0,rm:1,mem:false});
 assert.deepEqual([cpu.xmm[0],cpu.xmm[1],cpu.mxcsr,cpu.cf,cpu.z],[hex(out),hex(input),Number(hex(status)),true,true],row);
}
console.log(`All ${rows.length} native SSE2 packed conversion results and MXCSR checks passed`);
