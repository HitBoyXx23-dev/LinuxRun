// Explicit UD2 and INT3 support; unimplemented instructions remain host diagnostics.
module.exports=CPU=>{
 const step=CPU.prototype.step;
 CPU.prototype.step=function(){
  const long=this.protectedCS?.long,prot=!!(this.cr?.[0]&1)&&!!this.protectedCS;
  // Preserve hardware interrupt priority and existing interrupt shadow handling.
  if(this.iff&&!this.irqShadow&&this.pic?.pending())return step.call(this);
  const read=i=>long?this.mem[this.translate64(BigInt.asUintN(64,this.rip+BigInt(i)),false,true)]:prot?this.linearRead(this.protectedCS.base+this.ip+i,1,true):this.mem[this.addr(this.cs,(this.ip+i)&65535)];
  const op=read(0),vector=op===0xcc?3:op===0x0f&&read(1)===0x0b?6:null;
  if(vector===null)return step.call(this);
  this.irqShadow=false;
  if(vector===3){if(long)this.rip=BigInt.asUintN(64,this.rip+1n);else this.ip=prot?(this.ip+1)>>>0:(this.ip+1)&65535;}
  if(long)this.longInterrupt(vector);else if(prot)this.protectedInterrupt(vector);else this.realInterrupt(vector);
  this.pit?.tick();
 };
};
