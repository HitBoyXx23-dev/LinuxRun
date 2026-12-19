// FXSAVE/FXRSTOR and MXCSR paths share the x87 legacy image and XMM file.
const MASK=0xffff;
const mxDefault=0x1f80;
function checkMx(value){
 if((value>>>0)>MASK)throw Error('Invalid MXCSR reserved bits');
 return value;
}
function run(cpu,op,count,location,width){
 const vector=op>=2||!!(cpu.cr?.[4]&512);
 if(op>=2&&!vector)throw Error('SSE unavailable');
 if(op<2){
  // With OSFXSR disabled save only the x87/MMX portion; leave the
  // vector state and software-owned bytes unchanged.
  const indices=[];
  for(let i=0;i<160+(vector?count*16:0);i++){
   if(!vector&&i>=24&&i<32)continue;
   indices.push(i);
  }
  const physical=indices.map(i=>location(i,op===0));
  const image=Buffer.alloc(160+(vector?count*16:0));
  if(op===0){
   if(cpu.fxLegacy)cpu.fxLegacy.copy(image,0,0,160);else image.writeUInt16LE(0x037f,0);
   if(vector){
    image.writeUInt32LE(cpu.mxcsr??mxDefault,24);image.writeUInt32LE(MASK,28);
    for(let i=0;i<count;i++){
     const v=cpu.xmm?.[i]??0n,at=160+i*16;
     image.writeBigUInt64LE(BigInt.asUintN(64,v),at);image.writeBigUInt64LE(BigInt.asUintN(64,v>>64n),at+8);
    }
   }
   indices.forEach((i,j)=>{cpu.mem[physical[j]]=image[i];});
  }else{
   indices.forEach((i,j)=>{image[i]=cpu.mem[physical[j]];});
   const mx=vector?checkMx(image.readUInt32LE(24)):undefined;
   const next=vector?Array.from({length:count},(_,i)=>image.readBigUInt64LE(160+i*16)|(image.readBigUInt64LE(168+i*16)<<64n)):null;
   cpu.fxLegacy=Buffer.from(image.subarray(0,160));
   cpu.x87LegacyPointers=undefined;
   if(vector){
    cpu.mxcsr=mx;
    const xmm=cpu.xmm??=Array(16).fill(0n);
    next.forEach((v,i)=>{xmm[i]=v;});
   }
  }
  return;
 }
 const physical=Array.from({length:width??4},(_,i)=>location(i,op===3));
 if(op===2){
  const value=physical.reduce((v,p,i)=>v+cpu.mem[p]*2**(i*8),0);
  cpu.mxcsr=checkMx(value);
 }else{
  const value=cpu.mxcsr??mxDefault;
  physical.forEach((p,i)=>{cpu.mem[p]=(value>>>(i*8))&255;});
 }
}
module.exports=run;
