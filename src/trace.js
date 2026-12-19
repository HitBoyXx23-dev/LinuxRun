// Lightweight deterministic boot tracing. No external emulation engine.
function formatState(cpu){
 const mode=cpu.protectedCS?.long?'long64':cpu.cr?.[0]&1?'protected32':'real16';
 const ip=mode==='long64'?cpu.rip:cpu.ip;
 const regs=mode==='long64'?(cpu.reg64||[]):(cpu.wide||[]);
 return JSON.stringify({mode,cs:cpu.cs,ip:'0x'+BigInt(ip??0).toString(16),
  tsc:String(cpu.tsc??0n),cr0:'0x'+(cpu.cr?.[0]??0).toString(16),
  cr3:'0x'+(cpu.cr?.[3]??0).toString(16),cr4:'0x'+(cpu.cr?.[4]??0).toString(16),
  eax:regs[0]===undefined?null:'0x'+BigInt(regs[0]).toString(16),
  esp:regs[4]===undefined?null:'0x'+BigInt(regs[4]).toString(16),halted:!!cpu.halted});
}
function runTraced(cpu,{budget=1000000,traceEvery=10000,write=console.log}={}){
 if(!Number.isSafeInteger(budget)||budget<1)throw Error('Invalid instruction budget');
 if(!Number.isSafeInteger(traceEvery)||traceEvery<1)throw Error('Invalid trace interval');
 for(let i=0;i<budget;i++){
  if(!cpu.resumeHalted()){write('Guest halted after '+i+' steps: '+formatState(cpu));return i;}
  if(i%traceEvery===0)write('Step '+i+': '+formatState(cpu));
  try{cpu.step();}catch(err){write('Fault at step '+i+': '+formatState(cpu));throw err;}
 }
 throw Error('Instruction budget exhausted at '+formatState(cpu));
}
module.exports={formatState,runTraced};
