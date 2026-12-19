// Same-privilege IA-32e interrupt gates, without IST or exception error codes.
module.exports=CPU=>{
 const step=CPU.prototype.step,u=v=>BigInt.asUintN(64,v);
 const canonical=v=>u(BigInt.asIntN(48,v))===v;
 const read=(c,a,n,x=false,user)=>{let v=0n;for(let i=0;i<n;i++)v|=BigInt(c.mem[c.translate64(u(a+BigInt(i)),false,x,user)])<<BigInt(i*8);return v;};
 CPU.prototype.longInterrupt=function(vector,errorCode){
  const t=this.idtr,off=vector*16;if(!t||off+15>t.limit)throw Error('IDT bounds');
  const a=BigInt(t.base)+BigInt(off),lo=read(this,a,8,false,false),hi=read(this,a+8n,8,false,false),attr=Number(lo>>40n&255n),sel=Number(lo>>16n&65535n);
  if(!(attr&128)||![14,15].includes(attr&31)||(lo>>32n&255n)||(hi>>32n))throw Error('Unsupported long IDT gate');
  const ip=(lo&65535n)|((lo>>48n)<<16n)|((hi&0xffffffffn)<<32n),d=this.descriptor(sel);
  if(!d.code||!d.long||d.wide||(sel&3)||(this.cs&3)||!canonical(ip))throw Error('Unsupported long interrupt target');
  const sp=this.reg64[4],next=u((sp&~15n)-(errorCode===undefined?40n:48n)),values=[this.rip,BigInt(this.cs),BigInt(this.irqFlags()),sp,BigInt(this.ss)];
  if(errorCode!==undefined)values.unshift(BigInt(errorCode));
  const addresses=Array.from({length:values.length*8},(_,i)=>this.translate64(u(next+BigInt(i)),true));
  addresses.forEach((p,i)=>this.mem[p]=Number(values[Math.floor(i/8)]>>BigInt(i%8*8)&255n));
  this.reg64[4]=next;this.rip=ip;this.cs=sel;this.protectedCS=d;this.tf=false;if((attr&15)===14)this.iff=false;this.halted=false;
 };
 CPU.prototype.step=function(){
  if(!this.protectedCS?.long)return step.call(this);
  const shadow=this.irqShadow;this.irqShadow=false;
  if(this.iff&&!shadow&&this.pic?.pending()){this.longInterrupt(this.pic.acknowledge());return;}
  const op=Number(read(this,this.rip,1,true));
  if(op===0xfa||op===0xfb){this.rip=u(this.rip+1n);this.iff=op===0xfb;this.irqShadow=this.iff;this.pit?.tick();return;}
  if(op===0x48&&read(this,u(this.rip+1n),1,true)===0xcfn){const sp=this.reg64[4],ip=read(this,sp,8),sel=Number(read(this,sp+8n,8)&65535n),flags=read(this,sp+16n,8),rsp=read(this,sp+24n,8),ss=Number(read(this,sp+32n,8)&65535n),d=this.descriptor(sel);if(!d.code||!d.long||d.wide||(sel&3)||(ss&3)||!canonical(ip)||!canonical(rsp))throw Error('Unsupported IRETQ target');this.rip=ip;this.cs=sel;this.ss=ss;this.protectedCS=d;this.reg64[4]=rsp;this.restoreIRQFlags(Number(flags&0xffffffffn));this.pit?.tick();return;}
  return step.call(this);
 };
};
