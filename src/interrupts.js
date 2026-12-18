// Initial real-mode IRQ delivery. BIOS software interrupt shims remain separate.
module.exports=CPU=>{
 const step=CPU.prototype.step;
 const bits={cf:0,pf:2,af:4,z:6,sf:7,tf:8,iff:9,df:10,of:11};
 CPU.prototype.irqFlags=function(){let v=2;for(const [k,b] of Object.entries(bits))if(this[k])v|=1<<b;return v;};
 CPU.prototype.restoreIRQFlags=function(v){for(const [k,b] of Object.entries(bits))this[k]=!!(v&(1<<b));};
 CPU.prototype.realInterrupt=function(vector){const a=vector*4;const ip=this.mem.readUInt16LE(a),cs=this.mem.readUInt16LE(a+2);this.push(this.irqFlags());this.push(this.cs);this.push(this.ip);this.iff=false;this.tf=false;this.cs=cs;this.ip=ip;this.halted=false;};
 CPU.prototype.step=function(){
  if(this.cr?.[0]&1)return step.call(this);
  const shadow=this.irqShadow;this.irqShadow=false;
  if(this.iff&&!shadow&&this.pic?.pending()){const vector=this.pic.acknowledge();this.realInterrupt(vector);return;}
  const op=this.mem[this.addr(this.cs,this.ip)];
  if([0xfa,0xfb,0xcf,0x9c,0x9d].includes(op)){
   this.byte();if(op===0xfa)this.iff=false;else if(op===0xfb){this.iff=true;this.irqShadow=true;}else if(op===0xcf){this.ip=this.pop();this.cs=this.pop();this.restoreIRQFlags(this.pop());}else if(op===0x9c)this.push(this.irqFlags());else this.restoreIRQFlags(this.pop());
   if(this.pit)this.pit.tick();return;
  }
  return step.call(this);
 };
};
