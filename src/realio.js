// Real-mode port and string instructions, inside the existing IRQ wrapper.
module.exports=CPU=>{const step=CPU.prototype.step;CPU.prototype.step=function(){
 if(this.cr?.[0]&1)return step.call(this);
 const start=this.ip;let op=this.byte(),wide=false,rep=false,n=0,address=false,seg="ds";
 while(op===0x66||op===0xf3||op===0xf2||op===0x67||[0x26,0x2e,0x36,0x3e,0x64,0x65].includes(op)){if(++n>=15)throw Error('Too many prefixes');if(op===0x66)wide=true;else if(op===0x67)address=true;else if(op===0xf3||op===0xf2)rep=true;else seg=({0x26:"es",0x2e:"cs",0x36:"ss",0x3e:"ds",0x64:"fs",0x65:"gs"})[op];op=this.byte();}
 if(op>=0x6c&&op<=0x6f)return require('./stringio')(this,op,wide?4:2,rep,start,16,address?32:16,seg);
 if(!address&&seg==="ds"&&[0xe4,0xe5,0xe6,0xe7,0xec,0xed,0xee,0xef].includes(op))return require('./io')(this,op,wide?4:2,()=>this.byte(),()=>this.wide[0],(v,w)=>{if(w===1)this.set8(0,v);else if(w===2)this.r[0]=v;else this.wide[0]=v;},this.r[2]);
 this.ip=start;return step.call(this);
};};
