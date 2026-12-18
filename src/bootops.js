// Additional real-mode bootloader instructions, preserving existing IRQ wrapper.
module.exports=CPU=>{const step=CPU.prototype.step;CPU.prototype.step=function(){
 if(this.cr?.[0]&1)return step.call(this);
 const start=this.ip;let op=this.byte(),wide=false,rep=0,seg='ds',n=0;
 while([0x66,0xf2,0xf3,0x26,0x2e,0x36,0x3e,0x64,0x65].includes(op)){if(++n>=15)throw Error('Too many prefixes');if(op===0x66)wide=true;else if(op===0xf2||op===0xf3)rep=op;else seg=({38:'es',46:'cs',54:'ss',62:'ds',100:'fs',101:'gs'})[op];op=this.byte();}
 // Segment stack instructions in real mode; operand size controls stack slot size.
 const pushes={6:'es',14:'cs',22:'ss',30:'ds',160:'fs',168:'gs'},pops={7:'es',23:'ss',31:'ds',161:'fs',169:'gs'};
 let stackOp=op;if(op===0x0f){const next=this.byte();stackOp=[160,161,168,169].includes(next)?next:-1;}else if(op>=160)stackOp=-1;
 if(pushes[stackOp]||pops[stackOp]){const size=wide?4:2;
  if(pushes[stackOp]){const value=this[pushes[stackOp]]||0;this.r[4]-=size;for(let j=0;j<size;j++)this.mem[this.addr(this.ss,this.r[4]+j)]=value>>>(8*j);}
  else{const value=this.mem[this.addr(this.ss,this.r[4])]|this.mem[this.addr(this.ss,this.r[4]+1)]<<8;this.r[4]+=size;this[pops[stackOp]]=value;if(stackOp===23)this.irqShadow=true;}
  return;
 }
 if([0xa4,0xa5,0xaa,0xab,0xac,0xad].includes(op)){const w=op&1?(wide?4:2):1,delta=this.df?-w:w;if(rep&&!this.r[1])return;const load=(s,o)=>{let v=0;for(let j=0;j<w;j++)v|=this.mem[this.addr(this[s],o+j)]<<(8*j);return v>>>0};const store=(s,o,v)=>{for(let j=0;j<w;j++)this.mem[this.addr(this[s],o+j)]=v>>>(8*j)};if(op<=0xa5){store('es',this.r[7],load(seg,this.r[6]));this.r[6]+=delta;this.r[7]+=delta;}else if(op<=0xab){store('es',this.r[7],this.wide[0]);this.r[7]+=delta;}else{const v=load(seg,this.r[6]);if(w===1)this.set8(0,v);else if(w===2)this.r[0]=v;else this.wide[0]=v;this.r[6]+=delta;}if(rep&&--this.r[1])this.ip=start;return;}
 if(!n&&op===0x68){this.push(this.word());return;}if(!n&&op===0x6a){const v=this.byte();this.push(v&128?v|0xff00:v);return;}
 this.ip=start;return step.call(this);
};};
