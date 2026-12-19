// Real-mode PCI BIOS 2.10 subset, backed by the same mechanism #1 as guest I/O.
function access(cpu,bus,devfn,reg,width,data){
 const saved=cpu.pciAddress;
 try{
  cpu.portWriteWide(0xcf8,4,(0x80000000|(bus<<16)|(devfn<<8)|(reg&252))>>>0);
  if(data===undefined)return cpu.portReadWide(0xcfc+(reg&3),width);
  cpu.portWriteWide(0xcfc+(reg&3),width,data);
 }finally{cpu.pciAddress=saved;}
}
module.exports=function pciBios(cpu){
 const sub=cpu.get8(0);
 const finish=status=>{cpu.set8(4,status);cpu.cf=status!==0;return {carry:cpu.cf};};
 if(cpu.get8(4)!==0xb1)return finish(0x86);
 if(sub===1){
  cpu.wide[2]=0x20494350;cpu.r[3]=0x0210;cpu.set8(1,0);cpu.set8(0,1);
  return finish(0);
 }
 if(sub===2||sub===3){
  const vendor=cpu.r[2],device=cpu.r[1],classId=cpu.wide[1]&0xffffff;
  let index=cpu.r[6];
  if(sub===2&&vendor===0xffff)return finish(0x83);
  for(let devfn=0;devfn<256;devfn++){
   const id=access(cpu,0,devfn,0,4);
   if((id&65535)===0xffff)continue;
   const match=sub===2?(id&65535)===vendor&&(id>>>16)===device:access(cpu,0,devfn,8,4)>>>8===classId;
   if(match&&index--===0){cpu.r[3]=devfn;return finish(0);}
  }
  return finish(0x86);
 }
 if(sub>=8&&sub<=13){
  const bus=cpu.get8(7),devfn=cpu.get8(3),reg=cpu.r[7],write=sub>=11;
  const width=1<<((sub-8)%3);
  if(reg+width>256||reg%width!==0)return finish(0x87);
  if(bus!==0)return finish(0x86);
  if(write)access(cpu,bus,devfn,reg,width,cpu.wide[1]);
  else{
   const value=access(cpu,bus,devfn,reg,width);
   if(width===1)cpu.set8(1,value);else if(width===2)cpu.r[1]=value;else cpu.wide[1]=value;
  }
  return finish(0);
 }
 return finish(0x81);
};
