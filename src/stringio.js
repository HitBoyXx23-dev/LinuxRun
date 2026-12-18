// One iteration per CPU step keeps REP interruptible and budgeted.
module.exports=function(c,op,n,rep,start,mode,addressBits=mode,sourceSegment="ds"){
 if(op===0xfc||op===0xfd){c.df=op===0xfd;return true;}
 if(op<0x6c||op>0x6f)return false;
 const input=op<0x6e,w=op&1?n:1,idx=input?7:6;
 const get=i=>BigInt.asUintN(addressBits,mode===64?c.reg64[i]:BigInt(c.wide[i]));
 const set=(i,v)=>{v=BigInt.asUintN(addressBits,v);if(mode===64){c.reg64[i]=v;c.wide[i]=Number(v&0xffffffffn);}else if(addressBits===32)c.wide[i]=Number(v);else c.r[i]=Number(v);};
 if(rep&&get(1)===0n)return true;
 const off=get(idx),port=Number(get(2)&65535n),seg=input?'es':sourceSegment;
 const addresses=Array.from({length:w},(_,i)=>{
  let a=off+BigInt(i);
  if(mode===64)return c.translate64(BigInt.asUintN(64,a),input);
  if(mode===32){const d=(seg==='cs'?c.protectedCS:c.protectedSegments?.[seg]);if(!d||(d.code&&(input||!d.writable))||d.expandDown||(input&&!d.writable)||a>BigInt(d.limit))throw Error('Invalid string I/O segment');return c.translate(d.base+Number(a),input);}
  if(addressBits===16)return c.addr(c[seg]??0,Number(a));
  const physical=(c[seg]??0)*16+Number(a);return c.a20?physical:physical&0xfffff;
 });
 if(addresses.some(p=>p<0||p>=c.mem.length))throw Error('String I/O outside RAM');
 if(input){const v=c.portReadWide(port,w);addresses.forEach((p,i)=>c.mem[p]=v>>>(8*i)&255);}else{let v=0;addresses.forEach((p,i)=>v|=c.mem[p]<<(8*i));c.portWriteWide(port,w,v>>>0);}
 set(idx,off+BigInt(c.df?-w:w));if(rep){set(1,get(1)-1n);if(get(1)!==0n){if(mode===64)c.rip=start;else c.ip=start;}}
 return true;
};
