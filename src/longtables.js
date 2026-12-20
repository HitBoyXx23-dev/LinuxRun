// IA-32e descriptor-table loads and task-register selection. Task switching,
// privilege stack switching and IST delivery are separate operations.
const u=v=>BigInt.asUintN(64,v);
const canonical=v=>u(BigInt.asIntN(48,v))===v;
function fault(vector,errorCode){
 throw Object.assign(Error('Long descriptor operation fault'),{guestSimd:vector,errorCode});
}
function addresses(cpu,base,len,write,stack,user){
 const virtual=Array.from({length:len},(_,i)=>u(base+BigInt(i)));
 if(virtual.some(v=>!canonical(v)))fault(stack?12:13,0);
 return virtual.map(v=>cpu.translate64(v,write,false,user));
}
function read(cpu,base,len,stack,user){
 return Buffer.from(addresses(cpu,base,len,false,stack,user).map(p=>cpu.mem[p]));
}
module.exports=(cpu,opcode,group,mem,addr,stack,index,bits,prefix)=>{
 if(prefix)fault(6);
 if(opcode===1){
  if((group!==2&&group!==3)||!mem)fault(6);
  if(cpu.cs&3)fault(13,0);
  const b=read(cpu,addr,10,stack,false),base=b.readBigUInt64LE(2);
  if(!canonical(base))fault(13,0);
  cpu[group===2?'gdtr':'idtr']={base,limit:b.readUInt16LE(0)};
  return;
 }
 if(group!==1&&group!==3)fault(6);
 if(group===1){
  if((cpu.cs&3)&&(cpu.cr[4]&0x800))fault(13,0);
  const value=BigInt(cpu.taskRegister?.selector??0);
  if(mem){
   const p=addresses(cpu,addr,2,true,stack,undefined);
   cpu.mem[p[0]]=Number(value&255n);cpu.mem[p[1]]=Number(value>>8n);
  }else{
   cpu.reg64[index]=bits===16?(cpu.reg64[index]&~65535n)|value:value;
   if(index<8)cpu.wide[index]=Number(cpu.reg64[index]&0xffffffffn);
  }
  return;
 }
 if(cpu.cs&3)fault(13,0);
 const selector=mem?read(cpu,addr,2,stack,false).readUInt16LE(0):Number(cpu.reg64[index]&65535n),
       off=selector&0xfff8,code=selector&0xfffc,gdt=cpu.gdtr;
 if(!off&&!(selector&4))fault(13,0);
 if((selector&4)||!gdt||off+15>gdt.limit)fault(13,code);
 const at=u(BigInt(gdt.base)+BigInt(off));
 const b=read(cpu,at,16,false,false),access=b[5];
 if((access&0x1f)!==9||(b[13]&31))fault(13,code);
 if(!(access&128))fault(11,code);
 const base=BigInt(b.readUInt16LE(2))|(BigInt(b[4])<<16n)|(BigInt(b[7])<<24n)|(BigInt(b.readUInt32LE(8))<<32n);
 if(!canonical(base))fault(13,code);
 const limit=(b.readUInt16LE(0)|((b[6]&15)<<16))*(b[6]&128?4096:1)+(b[6]&128?4095:0);
 // The architectural busy-bit update is a locked read-modify-write of
 // the whole descriptor; preflight every write translation before commit.
 const write=addresses(cpu,at,16,true,false,false);
 cpu.mem[write[5]]=access|2;
 cpu.taskRegister={selector,base,limit};
};
