const assert=require('node:assert/strict'),xmm=require('../src/xmmops');
const rows=require('node:fs').readFileSync(0,'utf8').trim().split('\n'),hex=s=>BigInt('0x'+s);
assert.equal(rows.length,71680);
for(const l of rows){
 const [kind,src,...expected]=l.split(' '),v=hex(src),sentinel=0x123456789abcdfffn;
 const c={cr:[16,0,0,0,1536],xmm:[sentinel,v],mxcsr:0x1f00,cf:true,pf:true,z:false};
 let gpr=0xdeadbeefcafebaben;
 const run=(ext,override,rep,reg,rm,width=32)=>xmm.run(c,{ext,override,rep,reg,rm,intBits:width,mem:false,
  readInt:()=>v,writeInt:(_i,result,bits)=>{assert.equal(bits,width);gpr=result;}});
 if(kind==='mask'){
  for(const [i,ext,ov]of [[0,0x50,false],[1,0x50,true],[2,0xd7,true]]){
   run(ext,ov,0,0,1);
   assert.equal(gpr,hex(expected[i]),l);
   assert.deepEqual(c.xmm,[sentinel,v]);
  }
 }else if(kind[0]==='g'){
  run(0x6e,true,0,0,1,Number(kind.slice(1)));assert.equal(c.xmm[0],hex(expected[0]),l);
 }else if(kind[0]==='x'){
  run(0x7e,true,0,1,0,Number(kind.slice(1)));assert.equal(gpr,hex(expected[0]),l);
 }else{
  if(kind==='qload')run(0x7e,false,0xf3,0,1);
  else run(0xd6,true,0,1,0);
  assert.equal(c.xmm[0],hex(expected[0]),l);
 }
 assert.equal(c.xmm[1],v,l);
 assert.deepEqual([c.mxcsr,c.cf,c.pf,c.z],[0x1f00,true,true,false],l);
}
console.log('All 6,144 native SSE MOVD/MOVQ cases and 196,608 mask results passed');
