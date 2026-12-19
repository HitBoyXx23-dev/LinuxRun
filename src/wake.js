// Deterministic HLT wakeup for the existing instruction-clock PIT.
module.exports=CPU=>{
 CPU.prototype.resumeHalted=function(){
  if(!this.halted)return true;
  if(!this.iff||!this.pic)return false;
  if(!this.pic.pending()&&this.pit?.enabled&&!(this.pic.mask&1)&&!this.pic.isr)this.pit.tick(this.pit.count);
  if(!this.pic.pending())return false;
  this.halted=false;
  this.irqShadow=false;
  return true;
 };
 CPU.prototype.run=function(limit=1000000){
  if(!Number.isSafeInteger(limit)||limit<1)throw Error('Invalid instruction budget');
  for(let i=0;i<limit;i++){
   if(!this.resumeHalted()){
    console.log(this.iff&&this.pic?'\nGuest halted (no deliverable interrupt).':'\nGuest halted.');
    return;
   }
   const wasLong=!!this.protectedCS?.long,cs=this.cs,ip=wasLong?this.rip:this.ip;
   try{this.step();}catch(e){
    const location=wasLong?`RIP=${ip.toString(16)}`:`CS:IP=${cs.toString(16)}:${ip.toString(16)}`;
    e.message+=` [${location}, instruction ${i+1}]`;throw e;
   }
  }
  throw Error('Instruction budget exhausted');
 };
};
