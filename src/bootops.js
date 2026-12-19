// Additional real-mode bootloader instructions, preserving existing IRQ wrapper.
module.exports=CPU=>{const step=CPU.prototype.step;CPU.prototype.step=function(){
 if(this.cr?.[0]&1)return step.call(this);
 const start=this.ip;let op=this.byte(),wide=false,rep=0,seg='ds',segOverride=false,n=0;
 while([0x66,0xf2,0xf3,0x26,0x2e,0x36,0x3e,0x64,0x65].includes(op)){if(++n>=15)throw Error('Too many prefixes');if(op===0x66)wide=true;else if(op===0xf2||op===0xf3)rep=op;else{seg=({38:'es',46:'cs',54:'ss',62:'ds',100:'fs',101:'gs'})[op];segOverride=true;}op=this.byte();}
 // Segment stack instructions in real mode; operand size controls stack slot size.
 const pushes={6:'es',14:'cs',22:'ss',30:'ds',160:'fs',168:'gs'},pops={7:'es',23:'ss',31:'ds',161:'fs',169:'gs'};
 const memOperand=modrm=>{
  const mode=modrm>>6,rm=modrm&7;
  if(mode===3)throw Error('Expected real-mode memory operand');
  const bx=this.r[3],bp=this.r[5],si=this.r[6],di=this.r[7];
  let addr=[bx+si,bx+di,bp+si,bp+di,si,di,bp,bx][rm],useStack=[2,3,6].includes(rm);
  if(mode===0&&rm===6){addr=this.word();useStack=false;}
  else if(mode===1)addr+=(this.byte()<<24)>>24;
  else if(mode===2)addr+=this.word();
  const segment=this[segOverride?seg:(useStack?'ss':'ds')]??0;
  return offset=>this.addr(segment,addr+offset);
 };
 let stackOp=op;if(op===0x0f){const next=this.byte();
  const cc=next&15;
  const {of,cf,z,sf,pf}=this;
  const conditions=[!!of,!!cf,!!z,!!cf||!!z,!!sf,!!pf,!!sf!==!!of,!!z||!!sf!==!!of];
  const holds=conditions[cc>>1]!==!!(cc&1);
  if(!rep&&!wide&&next>=0x80&&next<=0x8f){
   const displacement=this.word();
   if(holds)this.ip=(this.ip+displacement)&65535;
   return;
  }
  if(!rep&&next>=0x90&&next<=0x9f){
   const value=+holds;
   const modrm=this.byte(),mode=modrm>>6,rm=modrm&7;
   if(mode===3){this.set8(rm,value);return;}
   this.mem[memOperand(modrm)(0)]=value;
   return;
  }
  if(!rep&&!wide&&next===0xb2){
   const modrm=this.byte(),address=memOperand(modrm);
   const ptr=Array.from({length:4},(_,i)=>address(i));
   if(ptr.some(a=>a>=this.mem.length))throw Error('LSS pointer outside RAM');
   const offset=this.mem[ptr[0]]|(this.mem[ptr[1]]<<8);
   this.ss=this.mem[ptr[2]]|(this.mem[ptr[3]]<<8);
   this.r[(modrm>>3)&7]=offset;
   this.irqShadow=true;
   return;
  }
  stackOp=[160,161,168,169].includes(next)?next:-1;}else if(op>=160)stackOp=-1;
 if(pushes[stackOp]||pops[stackOp]){const size=wide?4:2;
  if(pushes[stackOp]){const value=this[pushes[stackOp]]||0;this.r[4]-=size;for(let j=0;j<size;j++)this.mem[this.addr(this.ss,this.r[4]+j)]=value>>>(8*j);}
  else{const value=this.mem[this.addr(this.ss,this.r[4])]|this.mem[this.addr(this.ss,this.r[4]+1)]<<8;this.r[4]+=size;this[pops[stackOp]]=value;if(stackOp===23)this.irqShadow=true;}
  return;
 }
 if(op===0xa6||op===0xa7){
  const width=op===0xa6?1:wide?4:2;
  if(rep&&!this.r[1])return;
  const load=(segment,offset)=>{let v=0;for(let i=0;i<width;i++)v|=this.mem[this.addr(this[segment],offset+i)]<<(8*i);return v>>>0;};
  const a=load(seg,this.r[6]),b=load('es',this.r[7]);
  const sign=2**(width*8-1),n=(a-b)>>>0,value=width===4?n:n&((sign<<1)-1);
  this.cf=a<b;
  this.of=!!((a^b)&(a^value)&sign);
  this.af=!!((a^b^value)&16);
  this.z=value===0;
  this.sf=!!(value&sign);
  let q=value&255;q^=q>>4;q^=q>>2;q^=q>>1;this.pf=!(q&1);
  const delta=this.df?-width:width;
  this.r[6]+=delta;
  this.r[7]+=delta;
  if(rep&&--this.r[1]&&(rep===0xf3?this.z:!this.z))this.ip=start;
  return;
 }
 if([0xa4,0xa5,0xaa,0xab,0xac,0xad].includes(op)){const w=op&1?(wide?4:2):1,delta=this.df?-w:w;if(rep&&!this.r[1])return;const load=(s,o)=>{let v=0;for(let j=0;j<w;j++)v|=this.mem[this.addr(this[s],o+j)]<<(8*j);return v>>>0};const store=(s,o,v)=>{for(let j=0;j<w;j++)this.mem[this.addr(this[s],o+j)]=v>>>(8*j)};if(op<=0xa5){store('es',this.r[7],load(seg,this.r[6]));this.r[6]+=delta;this.r[7]+=delta;}else if(op<=0xab){store('es',this.r[7],this.wide[0]);this.r[7]+=delta;}else{const v=load(seg,this.r[6]);if(w===1)this.set8(0,v);else if(w===2)this.r[0]=v;else this.wide[0]=v;this.r[6]+=delta;}if(rep&&--this.r[1])this.ip=start;return;}
 if(!rep&&!wide&&op===0x60){
  const sp=this.r[4];
  for(let i=0;i<8;i++)this.push(i===4?sp:this.r[i]);
  return;
 }
 if(!rep&&!wide&&op===0x61){
  for(let i=7;i>=0;i--)if(i===4)this.r[4]+=2;else this.r[i]=this.pop();
  return;
 }
 if(!n&&op===0x68){this.push(this.word());return;}if(!n&&op===0x6a){const v=this.byte();this.push(v&128?v|0xff00:v);return;}
 this.ip=start;return step.call(this);
};};
