// SSE1 reciprocal and reciprocal-square-root estimates. The architecture
// specifies a relative-error limit, not a universal vendor lookup table.
const transfer=Buffer.alloc(4);
exports.has=op=>op===0x52||op===0x53;
exports.lane=(raw,op)=>{
 const value=Number(BigInt.asUintN(32,raw));
 const sign=value>=0x80000000?0x80000000:0;
 const magnitude=value&0x7fffffff;
 if(magnitude>0x7f800000)return BigInt(value|0x00400000) & 0xffffffffn;
 if(magnitude<0x00800000)return BigInt(sign+0x7f800000); // denormals are signed zero
 if(op===0x53){
  // On the checked native implementations, approximation flushes the
  // reciprocal of 2^126 and larger to signed zero, independent of FTZ.
  if(magnitude>=0x7e800000)return BigInt(sign);
 }else{
  if(sign)return 0xffc00000n;
  if(magnitude===0x7f800000)return 0n;
 }
 transfer.writeUInt32LE(value,0);
 const x=transfer.readFloatLE(0);
 transfer.writeFloatLE(op===0x53?1/x:1/Math.sqrt(x),0);
 return BigInt(transfer.readUInt32LE(0));
};
