// Architectural MSR register operand width is fixed, regardless of prefixes.
module.exports=(cpu,opcode,start,mode)=>{
 const long=mode===64,real=mode===16;
 const read=i=>long?Number(cpu.reg64[i]&0xffffffffn):cpu.wide[i];
 const write=(i,v)=>{cpu.wide[i]=v;if(long)cpu.reg64[i]=BigInt(v);};
 try{
  if(!real&&(cpu.cs&3))throw Object.assign(Error('Privileged MSR operation'),{msrFault:true});
  const index=read(1);
  if(opcode===0x30)cpu.writeMSR(index,(BigInt(read(2))<<32n)|BigInt(read(0)));
  else{
   const v=cpu.readMSR(index);
   write(0,Number(v&0xffffffffn));write(2,Number((v>>32n)&0xffffffffn));
  }
 }catch(error){
  if(!error.msrFault)throw error;
  if(long){cpu.rip=start;cpu.longInterrupt(13,0);}
  else{cpu.ip=start;if(real)cpu.realInterrupt(13);else cpu.protectedInterrupt(13,0);}
 }
};
