const assert=require('node:assert/strict'),xmm=require('../src/xmmops');
const rows=require('node:fs').readFileSync(0,'utf8').trim().split('\n'),hex=t=>BigInt('0x'+t);
assert.equal(rows.length,20480);
for(const line of rows){
 const [op,i,a,b,out]=line.split(' '),k=Number(op),reg=hex(a),src=hex(b),want=hex(out);
 const cpu={cr:[16,0,0,0,1536],xmm:[reg,src],mxcsr:0x1f00,z:true,cf:true};
 const options={ext:k<2?0xc6:0x70,override:k===1||k===2,rep:[0,0,0,0xf2,0xf3][k],control:Number(i),reg:0,rm:1,mem:false};
 xmm.run(cpu,options);
 assert.deepEqual([cpu.xmm[0],cpu.xmm[1],cpu.mxcsr,cpu.z,cpu.cf],[want,src,0x1f00,true,true],line);
 if(reg===src){
  cpu.xmm[0]=reg;xmm.run(cpu,{...options,rm:0});
  assert.equal(cpu.xmm[0],want,line);
 }
}
console.log('All 20,480 native shuffle results passed, including register aliases');
