const fs=require('node:fs'),os=require('node:os'),readline=require('node:readline/promises');
const {boot}=require('./pc');
const {formatState,runTraced}=require('./trace');
(async()=>{
 console.log('LinuxRun custom emulator v0.35.102');
 console.log('Host:',os.cpus()[0].model,os.cpus().length+' logical CPUs',Math.round(os.totalmem()/2**30)+' GiB RAM');
 let p=process.argv.slice(2).find(x=>!x.startsWith('--'));
 if(!p){const r=readline.createInterface({input:process.stdin,output:process.stdout});p=await r.question('ISO path: ');r.close();}
 p=p.trim().replace(/^"|"$/g,'');const fd=fs.openSync(p,'r');
 try{
  const info=require('./iso').inspect(fd);console.log('ISO:',JSON.stringify(info,null,2));
  const bios=info.entries.filter(e=>e.platform===0&&e.bootable&&e.media===0);
  console.log('BIOS boot candidates:',bios.length);
  if(!bios.length)console.log('No compatible BIOS no-emulation boot entry. EFI-only ISO images cannot boot in LinuxRun yet.');
  if(process.argv.includes('--inspect'))return;
  const opt=process.argv.find(x=>x.startsWith('--ram='));
  const ram=opt?Number(opt.slice(6)):Math.max(64,Math.min(1024,Math.floor(os.freemem()/1048576/4)));
  const budgetArg=process.argv.find(x=>x.startsWith('--steps='));
  const budget=budgetArg?Number(budgetArg.slice(8)):1000000;
  if(!Number.isSafeInteger(budget)||budget<1||budget>500000000)throw Error('--steps must be between 1 and 500000000');
  const traceArg=process.argv.find(x=>x.startsWith('--trace='));
  const traceEvery=traceArg?Number(traceArg.slice(8)):0;
  if(!Number.isSafeInteger(traceEvery)||traceEvery<0)throw Error('--trace must be a nonnegative integer');
  console.log('Guest RAM:',ram,'MiB');const cpu=boot(fd,ram);
  const disk=process.argv.find(x=>x.startsWith('--disk='));
  try{if(disk)cpu.attachDisk(disk.slice(7));
   if(process.argv.includes('--serial-input'))await require('./serial-terminal').runSerialTerminal(cpu,{budget,traceEvery});
   else if(traceEvery)runTraced(cpu,{budget,traceEvery,write:line=>console.log(line)});
   else cpu.run(budget);
  }catch(err){console.error('Guest failure:',err.message);console.error('Last CPU state:',formatState(cpu));throw err;}
  finally{cpu.closeDisk();}
 }finally{fs.closeSync(fd);}
})().catch(e=>{console.error(e.message);process.exitCode=1});
