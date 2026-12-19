// Ring-zero 32-bit interrupt/trap gates only. No privilege transitions.
module.exports=CPU=>{
 const step=CPU.prototype.step;
 CPU.prototype.protectedInterrupt=function(vector,errorCode){
  const t=this.idtr, off=vector*8;
  if(!t||off+7>t.limit)throw Error('IDT bounds');
  const a=t.base+off, lo=this.linearRead(a,4,false,false), hi=this.linearRead(a+4,4,false,false), attr=(hi>>>8)&255;
  if(!(attr&128)||![14,15].includes(attr&31))throw Error('Unsupported IDT gate');
  const sel=lo>>>16,d=this.descriptor(sel),ip=((hi&0xffff0000)|(lo&65535))>>>0;
  if(!d.code||!d.wide||d.long||ip>d.limit||(sel&3))throw Error('Unsupported interrupt target');
  const ss=this.protectedSegments?.ss, sp=this.wide[4];
  if(!ss?.wide||!ss.writable||ss.expandDown||sp<(errorCode===undefined?12:16)||sp-1>ss.limit)throw Error('Invalid interrupt stack');
  this.linearWrite(ss.base+sp-4,4,this.irqFlags());this.linearWrite(ss.base+sp-8,4,this.cs);this.linearWrite(ss.base+sp-12,4,this.ip);
  if(errorCode!==undefined)this.linearWrite(ss.base+sp-16,4,errorCode);
  this.wide[4]=sp-(errorCode===undefined?12:16);this.cs=sel;this.protectedCS=d;this.ip=ip;this.tf=false;if((attr&15)===14)this.iff=false;
 };
 CPU.prototype.step=function(){
  if(!(this.cr?.[0]&1)||!this.protectedCS?.wide||this.protectedCS.long)return step.call(this);
  const shadow=this.irqShadow;this.irqShadow=false;
  if(this.iff&&!shadow&&this.pic?.pending()){this.protectedInterrupt(this.pic.acknowledge());return;}
  const op=this.linearRead(this.protectedCS.base+this.ip,1,true);
  if(op===0xfa||op===0xfb){this.ip++;this.iff=op===0xfb;this.irqShadow=this.iff;this.pit?.tick();return;}
  if(op===0xcf){const ss=this.protectedSegments?.ss,sp=this.wide[4];if(!ss?.wide||sp+11>ss.limit)throw Error('Invalid IRET stack');const ip=this.linearRead(ss.base+sp,4),sel=this.linearRead(ss.base+sp+4,4)&65535,flags=this.linearRead(ss.base+sp+8,4),d=this.descriptor(sel);if(!d.code||!d.wide||d.long||ip>d.limit||(sel&3))throw Error('Unsupported IRET target');this.ip=ip;this.cs=sel;this.protectedCS=d;this.wide[4]=sp+12;this.restoreIRQFlags(flags);this.pit?.tick();return;}
  return step.call(this);
 };
};
