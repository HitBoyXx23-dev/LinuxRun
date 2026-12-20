const {setImmediate:yieldHost}=require('node:timers/promises');

// Polling and non-FIFO receive IRQ for COM1. At an eligible HLT, wait for
// host input without consuming guest instruction budget or synthetic time.
async function runSerialTerminal(cpu,{budget,traceEvery=0,input=process.stdin,write=console.log}){
 const pending=[];
 let stopped=false,ended=input.readableEnded||input.destroyed,previousRaw,error,wake;
 const notify=()=>{const signal=wake;wake=undefined;signal?.();};
 const onData=chunk=>{
  for(const byte of chunk){
   if(byte===3){stopped=true;break;}
   if(pending.length<4096)pending.push(byte===10?13:byte);
  }
  notify();
 };
 const onEnd=()=>{ended=true;notify();};
 const onError=e=>{error=e;onEnd();};
 const signals={SIGINT:()=>stop(130),SIGTERM:()=>stop(143)};
 const stop=code=>{process.exitCode=code;stopped=true;notify();};
 const pump=()=>{while(pending.length&&cpu.queueSerialByte(pending[0]))pending.shift();};
 if(input.isTTY){previousRaw=input.isRaw;input.setRawMode(true);}
 input.on('data',onData);input.on('end',onEnd);input.on('close',onEnd);input.on('error',onError);
 if(input===process.stdin)for(const [name,fn] of Object.entries(signals))process.on(name,fn);
 input.resume();
 try{
  for(let count=0;count<budget;){
   if((count&0x7fff)===0)await yieldHost();
   if(error)throw error;
   if(stopped){write('Serial terminal stopped.');return;}
   if((count&0x7fff)===0||cpu.halted)pump();
   if(!cpu.resumeHalted()){
    if(!ended&&cpu.canWaitForSerialIRQ?.()){
     await new Promise(resolve=>{wake=resolve;if(stopped||ended||pending.length)notify();});
     continue;
    }
    write('Guest halted (no deliverable interrupt).');return;
   }
   if(traceEvery&&count%traceEvery===0)write('Step '+count+': '+require('./trace').formatState(cpu));
   const long=!!cpu.protectedCS?.long,cs=cpu.cs,ip=long?cpu.rip:cpu.ip;
   try{cpu.step();}catch(e){
    const location=long?'RIP='+ip.toString(16):'CS:IP='+cs.toString(16)+':'+ip.toString(16);
    e.message+=' ['+location+', instruction '+(count+1)+']';throw e;
   }
   count++;
  }
  throw Error('Instruction budget exhausted');
 }finally{
  input.off('data',onData);input.off('end',onEnd);input.off('close',onEnd);input.off('error',onError);input.pause();
  if(input===process.stdin)for(const [name,fn] of Object.entries(signals))process.off(name,fn);
  if(input.isTTY)input.setRawMode(Boolean(previousRaw));
 }
}
module.exports={runSerialTerminal};
