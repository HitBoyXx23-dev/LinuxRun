const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const xmm=require('../src/xmmops');
for(const mxcsr of [0x1f00,0x0f80,0x0f00,0x1f20])for(const truncate of [false,true]){
 const dst=0x13579bdfaabbccddabcd0123deadbeefn;
 const cpu={cr:[0x10,0,0,0,1536],xmm:[0x3f8000003fc000007fc01234n,dst],mxcsr};
 const [status,out]=execFileSync(process.argv[2],[mxcsr.toString(16),truncate?'1':'0'],{encoding:'utf8'}).trim().split(' ');
 assert.throws(()=>xmm.run(cpu,{ext:0x5b,override:!truncate,rep:truncate?0xf3:0,reg:1,rm:0,mem:false}),{guestSimd:19});
 assert.deepEqual([cpu.mxcsr,cpu.xmm[1]],[parseInt(status,16),BigInt('0x'+out)]);
}
console.log('All 8 native packed-conversion fault frames and destination checks passed');
