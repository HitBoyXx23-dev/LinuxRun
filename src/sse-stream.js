// Synchronous non-temporal stores in the single-vCPU memory model.
const {requireSse}=require('./xmmops');
const mmx=require('./mmxstate');
function fault(v,text){
 throw Object.assign(Error(text),{guestSimd:v,errorCode:v===12||v===13?0:undefined});
}
function movntiForm(override,rep,lock,mem){
 if(override||rep||lock||!mem)fault(6,'Invalid MOVNTI encoding');
 // MOVNTI takes a GPR, not an XMM operand: no TS/EM/OSFXSR check.
}
function maskForm(override,rep,lock,m){
 if(rep||lock||m<192)fault(6,'Invalid MASKMOV encoding');
}
function locations(cpu,n,loc){
 return Array.from({length:n},(_,i)=>{
  const p=loc(i);
  if(!Number.isInteger(p)||p<0||p>=cpu.mem.length)throw Error('SIMD store outside RAM');
  return p;
 });
}
function movnti(cpu,width,data,loc){
 const bytes=locations(cpu,width,loc);
 bytes.forEach((p,i)=>{cpu.mem[p]=Number((data>>BigInt(8*i))&255n);});
}
function maskmov(cpu,d,m,loc,packedQ=false){
 let data,mask;
 if(packedQ){
  mmx.checkSseBridge(cpu);
  data=mmx.peek(cpu,d);mask=mmx.peek(cpu,m);
  // Native MASKMOVQ commits its MMX transition before the write check.
  mmx.enter(cpu);
 }else{
  requireSse(cpu);data=cpu.xmm?.[d]??0n;mask=cpu.xmm?.[m]??0n;
 }
 // Match processors that check write permission for all operand bytes, even
 // with a zero mask. Preflight before committing any selected data byte.
 const bytes=locations(cpu,packedQ?8:16,loc);
 bytes.forEach((p,i)=>{
  const at=BigInt(8*i);
  if((mask>>at)&128n)cpu.mem[p]=Number((data>>at)&255n);
 });
}
function linear64(cpu,address,stack=false){
 const a=BigInt.asUintN(64,address);
 if(BigInt.asUintN(64,BigInt.asIntN(48,a))!==a)fault(stack?12:13,'Noncanonical SIMD store address');
 return cpu.translate64(a,true);
}
module.exports={movntiForm,maskForm,movnti,maskmov,linear64,fault};
