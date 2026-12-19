const assert=require('node:assert/strict');
const fs=require('node:fs');
const xmm=require('../src/xmmops');
const rows=fs.readFileSync(0,'utf8').trim().split('\n');
assert.equal(rows.length,32544,'expected complete legacy SSE compare-mask oracle');
const hex=t=>BigInt('0x'+t);
for(const row of rows){
 const [shape,control,mx,a,b,out,status]=row.split(' '),code=Number(shape);
 const cpu={cr:[0x10,0,0,0,1536],xmm:[hex(a),hex(b)],mxcsr:Number(hex(mx)),
  cf:true,pf:false,af:true,z:false,sf:true,of:false};
 xmm.run(cpu,{ext:0xc2,override:code===1,rep:[0,0,0xf3,0xf2][code],
  control:Number(control),reg:0,rm:1,mem:false});
 assert.deepEqual([cpu.xmm[0],cpu.xmm[1],cpu.mxcsr,cpu.cf,cpu.pf,cpu.af,cpu.z,cpu.sf,cpu.of],
  [hex(out),hex(b),Number(hex(status)),true,false,true,false,true,false],row);
}
console.log(`All ${rows.length} native SSE compare-mask and MXCSR checks passed`);
