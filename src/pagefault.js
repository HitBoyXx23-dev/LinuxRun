// Deliver supervisor page faults through existing same-ring IDT gates.
// Not a transactional instruction engine: partial side effects are possible.
module.exports=CPU=>{
 const step=CPU.prototype.step;
 CPU.prototype.step=function(){
  const ip=this.ip,rip=this.rip;
  try{return step.call(this)}catch(e){
   if(!e.guestPageFault||!(this.cr?.[0]&1)||!this.protectedCS)throw e;
   this.ip=ip;this.rip=rip;this.irqShadow=false;
   if(this.protectedCS.long)this.longInterrupt(14,e.errorCode);
   else this.protectedInterrupt(14,e.errorCode);
  }
 };
};
