// Shared port instructions for protected and long mode. No host hardware access.
module.exports=function(cpu,op,n,fetch,get,set,dx){
 if(![0xe4,0xe5,0xe6,0xe7,0xec,0xed,0xee,0xef].includes(op))return false;
 const port=op<0xe8?fetch():dx&65535, width=op&1?Math.min(n,4):1, output=!!(op&2);
 if(output)cpu.portWriteWide(port,width,Number(get())>>>0);else set(cpu.portReadWide(port,width),width);
 return true;
};
