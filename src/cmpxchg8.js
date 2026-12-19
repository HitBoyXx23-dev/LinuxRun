// Single-vCPU read/compare/write. Destination write permission is checked
// even when the compare fails. Translate all bytes before storing any.
module.exports=(cpu,locations,long=false)=>{
 if(locations.some(a=>!Number.isInteger(a)||a<0||a>=cpu.mem.length))throw Error('CMPXCHG8B operand outside RAM');
 let value=0n;
 for(let i=0;i<8;i++)value|=BigInt(cpu.mem[locations[i]])<<BigInt(8*i);
 const reg=i=>long?Number(cpu.reg64[i]&0xffffffffn):cpu.wide[i];
 const pair=(low,high)=>BigInt(reg(low))|(BigInt(reg(high))<<32n);
 const equal=value===pair(0,2),out=equal?pair(3,1):value;
 locations.forEach((a,i)=>{cpu.mem[a]=Number((out>>BigInt(8*i))&255n);});
 if(!equal){
  const lo=Number(value&0xffffffffn),hi=Number(value>>32n);
  cpu.wide[0]=lo;cpu.wide[2]=hi;
  if(long){cpu.reg64[0]=BigInt(lo);cpu.reg64[2]=BigInt(hi);}
 }
 cpu.z=equal;
};
