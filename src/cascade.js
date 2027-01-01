// Fixed IRQ2 cascade for the legacy pair of PICs.
module.exports=CPU=>{
 const write=CPU.prototype.portWrite,read=CPU.prototype.portRead;
 function init(c){if(!c.pic)read.call(c,0x21);if(c.cascadeReady)return;c.cascadeReady=true;const m=c.pic,s=c.slavePIC,pending=m.pending.bind(m),ack=m.acknowledge.bind(m);
 // IRQ2 is a level-derived cascade request: keep it asserted while an
 // unmasked slave request exists, and reassert it after master EOI if needed.
 m.pending=function(){
  if(s.pending()&&!(m.irr&4)&&!(m.isr&4))m.raise(2);
  return pending();
 };
 m.acknowledge=function(){
  const v=ack();
  if(v!==m.base+2)return v;
  const sv=s.acknowledge();
  return sv??s.base+7;
 };
 }
 CPU.prototype.portWrite=function(p,v){init(this);return write.call(this,p,v);};
 CPU.prototype.portRead=function(p){init(this);return read.call(this,p);};
 CPU.prototype.raiseIRQ=function(n){if(!Number.isInteger(n)||n<0||n>15)throw Error('Invalid IRQ');init(this);if(n<8)this.pic.raise(n);else this.slavePIC.raise(n-8);};
};
