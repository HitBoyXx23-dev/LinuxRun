// Deterministic HLT wakeup for the existing instruction-clock PIT.
module.exports=CPU=>{
 CPU.prototype.run=function(limit=1000000){
  if(!Number.isSafeInteger(limit)||limit<1)throw Error('Invalid instruction budget');
  for(let i=0;i<limit;i++){
   if(this.halted){
    if(!this.iff||!this.pic){console.log('\nGuest halted.');return;}
    if(!this.pic.pending()&&this.pit?.enabled&&!(this.pic.mask&1)&&!this.pic.isr){this.pit.tick(this.pit.count);}
    if(!this.pic.pending()){console.log('\nGuest halted (no deliverable interrupt).');return;}
    this.halted=false;this.irqShadow=false;
   }
   const location=this.protectedCS?.long ? `RIP=${this.rip.toString(16)}` : `CS:IP=${this.cs.toString(16)}:${this.ip.toString(16)}`;
   try{this.step();}catch(e){e.message+=` [${location}, instruction ${i+1}]`;throw e;}
  }
  throw Error('Instruction budget exhausted');
 };
};
