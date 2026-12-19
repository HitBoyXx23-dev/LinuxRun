const {setImmediate:yieldHost}=require('node:timers/promises');

// Polling COM1 terminal; cooperative batches keep host stdin responsive.
async function runSerialTerminal(cpu,{budget,traceEvery=0,input=process.stdin,write=console.log}){
 const pending=[];let stopped=false,previousRaw;
 const onData=chunk=>{
  for(const byte of chunk){
   if(byte===3){stopped=true;break;}
   if(pending.length<4096)pending.push(byte===10?13:byte);
  }
 };
 if(input.isTTY){previousRaw=input.isRaw;input.setRawMode(true);}
 input.on('data',onData);input.resume();
 try{
  for(let count=0;count<budget;count++){
   if((count&0x7fff)===0){
    await yieldHost();
    if(stopped){write('Serial terminal stopped.');return;}
    while(pending.length&&cpu.queueSerialByte(pending[0]))pending.shift();
   }
   if(!cpu.resumeHalted()){write('Guest halted (no deliverable interrupt).');return;}
   if(traceEvery&&count%traceEvery===0)write('Step '+count+': '+require('./trace').formatState(cpu));
   const long=!!cpu.protectedCS?.long,cs=cpu.cs,ip=long?cpu.rip:cpu.ip;
   try{cpu.step();}catch(error){
    const location=long?'RIP='+ip.toString(16):'CS:IP='+cs.toString(16)+':'+ip.toString(16);
    error.message+=' ['+location+', instruction '+(count+1)+']';throw error;
   }
  }
  throw Error('Instruction budget exhausted');
 }finally{
  input.off('data',onData);input.pause();
  if(input.isTTY)input.setRawMode(Boolean(previousRaw));
 }
}
module.exports={runSerialTerminal};
