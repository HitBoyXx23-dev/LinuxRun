// Deterministic instruction-clock PIT and basic cascaded 8259 register model.
class PIC {
 constructor(base){this.base=base;this.mask=255;this.irr=0;this.isr=0;this.phase=0;this.readISR=false;}
 command(v){if(v&16){this.phase=1;this.icw4=!!(v&1);this.single=!!(v&2);this.mask=0;this.irr=this.isr=0;}else if((v&0x18)===8){if(v&2)this.readISR=!!(v&1);}else if(v&32){let n=v&64?v&7:Math.clz32(this.isr&-this.isr)^31;if(this.isr)this.isr&=~(1<<n);}}
 data(v){if(this.phase===1){this.base=v&248;this.phase=this.single?(this.icw4?3:0):2;}else if(this.phase===2){this.phase=this.icw4?3:0;}else if(this.phase===3){this.phase=0;}else this.mask=v;}
 raise(n){this.irr|=1<<n;}
 pending(){const active=this.isr&-this.isr;return this.irr&~this.mask&(active?active-1:255);}
 acknowledge(){let p=this.pending();if(!p)return null;let n=31-Math.clz32(p&-p);this.irr&=~(1<<n);this.isr|=1<<n;return this.base+n;}
}
class PIT {
 constructor(pic){this.pic=pic;this.reload=65536;this.count=65536;this.access=3;this.mode=3;this.low=null;this.readHigh=false;this.latch=null;this.enabled=false;}
 control(v){if(v>>6!==0)throw Error('Only PIT channel 0 implemented');let a=(v>>4)&3;if(!a){this.latch=this.count&65535;this.readHigh=false;return;}this.access=a;this.mode=(v>>1)&7;if(this.mode>=6)this.mode-=4;this.low=null;this.readHigh=false;this.latch=null;}
 write(v){let n;if(this.access===1)n=v;else if(this.access===2)n=v<<8;else if(this.low===null){this.low=v;return;}else{n=this.low|(v<<8);this.low=null;}this.reload=n||65536;this.count=this.reload;this.enabled=true;}
 read(){let n=this.latch??(this.count&65535);if(this.access===1){this.latch=null;return n&255;}if(this.access===2){this.latch=null;return n>>8;}let v=this.readHigh?n>>8:n&255;if(this.readHigh)this.latch=null;this.readHigh=!this.readHigh;return v;}
 tick(n=1){if(!this.enabled)return;this.count-=n;if(this.count<=0){this.pic.raise(0);if(this.mode===2||this.mode===3)this.count=((this.count%this.reload)+this.reload)%this.reload||this.reload;else{this.count=0;this.enabled=false;}}}
}
module.exports=CPU=>{const read=CPU.prototype.portRead,write=CPU.prototype.portWrite,step=CPU.prototype.step;function init(c){if(!c.pic){c.pic=new PIC(8);c.slavePIC=new PIC(0x70);c.pit=new PIT(c.pic);}}CPU.prototype.portRead=function(p){init(this);if(p===0x40)return this.pit.read();let x=p===0x20||p===0x21?this.pic:p===0xa0||p===0xa1?this.slavePIC:null;if(x)return p&1?x.mask:x.readISR?x.isr:x.irr;return read.call(this,p);};CPU.prototype.portWrite=function(p,v){init(this);v&=255;if(p===0x43)return this.pit.control(v);if(p===0x40)return this.pit.write(v);let x=p===0x20||p===0x21?this.pic:p===0xa0||p===0xa1?this.slavePIC:null;if(x)return p&1?x.data(v):x.command(v);return write.call(this,p,v);};CPU.prototype.step=function(){let r=step.call(this);if(this.pit)this.pit.tick();return r;};};
