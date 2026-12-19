// Ordinary real-mode address-size override (32-bit ModR/M and SIB).
exports.decode32=(cpu,m,override)=>{
 const mode=m>>>6,rm=m&7;
 if(mode===3)throw Error('Expected real-mode memory operand');
 let base=rm,off=0;
 if(rm===4){
  const sib=cpu.byte(),index=(sib>>>3)&7;
  base=sib&7;
  if(index!==4)off+=cpu.wide[index]*2**(sib>>>6);
 }
 const dword=()=>cpu.word()|(cpu.word()<<16);
 const hasBase=mode!==0||base!==5;
 if(hasBase)off+=cpu.wide[base];else off+=dword();
 if(mode===1)off+=(cpu.byte()<<24)>>24;
 if(mode===2)off+=dword();
 const seg=override||(hasBase&&(base===4||base===5)?'ss':'ds');
 return {seg:cpu[seg]??0,off:off>>>0};
};
exports.check32=(off,size)=>{
 if(off>0x10000-size)throw Error('Real-mode 32-bit address exceeds segment limit');
};
