// Read/translate all bytes before changing the x87 stack or storing any byte.
module.exports=(cpu,map)=>{
 const locations=(width,write)=>Array.from({length:width},(_,i)=>{
  const p=map(i,write);
  if(!Number.isInteger(p)||p<0||p>=cpu.mem.length)throw Error('x87 operand outside RAM');
  return p;
 });
 return {
  checkStore:width=>{locations(width,true);},
  loadBytes:width=>Buffer.from(locations(width,false).map(p=>cpu.mem[p])),
  storeBytes:data=>locations(data.length,true).forEach((p,i)=>{cpu.mem[p]=data[i];}),
  load:width=>locations(width,false).reduce((v,p,i)=>v|(BigInt(cpu.mem[p])<<BigInt(i*8)),0n),
  store:(width,value)=>locations(width,true).forEach((p,i)=>{cpu.mem[p]=Number((value>>BigInt(i*8))&255n);})
 };
};
