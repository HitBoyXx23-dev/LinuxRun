const x87Bus=require('./x87bus');
const x87legacy=require('./x87legacy');
const mmx=require('./mmxstate');
const x87Stack=require('./x87stack');
const xmmOps=require('./xmmops');
const stream=require('./sse-stream');
const fxState=require('./fxstate');
const compare8=require('./cmpxchg8');
const msrOp=require('./msrop');
const condition=require('./condition');
const x87env=require('./x87env');
const {rdtsc}=require('./cpuinfo');
// Initial ring-zero protected-mode interpreter, flat or based segments, no paging.
module.exports=CPU=>{
const old=CPU.prototype.step,stringIO=require('./stringio'),portIO=require('./io');
CPU.prototype.descriptor=function(sel,dataRegister=null){const t=this.gdtr,off=sel&0xfff8;if(!t||sel&4||!off||off+7>t.limit||false)throw Error('Invalid GDT selector');const a=0,b=Buffer.alloc(8);for(let i=0;i<8;i++)b[i]=this.protectedCS?.long?this.mem[this.translate64(BigInt(t.base)+BigInt(off+i),false,false,false)]:this.linearRead(t.base+off+i,1,false,false);const access=b[a+5],flags=b[a+6];if(!(access&128)||!(access&16))throw Error('Unsupported segment access');
 const dpl=(access>>>5)&3,cpl=this.cs&3,rpl=sel&3;
 if(dataRegister===null){if(dpl!==0)throw Error('Unsupported segment access');}
 else if((access&8)||(dataRegister==='ss'?(dpl!==cpl||rpl!==cpl||!(access&2)):Math.max(cpl,rpl)>dpl))
  throw Error('Invalid data segment privilege');let limit=b.readUInt16LE(a)|((flags&15)<<16);if(flags&128)limit=limit*4096+4095;return {base:(b.readUInt16LE(a+2)|(b[a+4]<<16)|(b[a+7]<<24))>>>0,limit,wide:!!(flags&64),long:!!(flags&32),code:!!(access&8),writable:!!(access&2),expandDown:!(access&8)&&!!(access&4)};};
CPU.prototype.step=function(){if(!(this.cr?.[0]&1))return old.call(this);const fetch=()=>{const s=this.protectedCS;const a=s?s.base+this.ip:(this.cs<<4)+this.ip;if((s&&this.ip>s.limit))throw Error('Code segment bounds');this.ip=(this.ip+1)>>>0;return this.linearRead(a,1,true)};const imm=n=>{let v=0;for(let i=0;i<n;i++)v|=fetch()<<(i*8);return v>>>0};const start=this.ip;let n=this.protectedCS?.wide?4:2;let op=fetch(),rep=false,override=false,addrOverride=false,segOverride=null,locked=false;const prefixes={38:"es",46:"cs",54:"ss",62:"ds",100:"fs",101:"gs"};let prefixCount=0;while(op===0xf0||op===0x66||op===0x67||op===0xf3||op===0xf2||prefixes[op]){if(++prefixCount>=15)throw Error("Too many prefixes");if(op===0xf0)locked=true;else if(op===0x66)override=true;else if(op===0x67)addrOverride=true;else if(op===0xf3||op===0xf2)rep=op;else segOverride=prefixes[op];op=fetch()}const addrWide=!!this.protectedCS?.wide!==addrOverride;if(override)n=6-n;if(locked&&(op!==0x0f||rep)){if(op===0x0f)xmmOps.checkLanePrefixes(fetch(),locked,rep,override);throw Error('Unsupported protected LOCK operation');}if(stringIO(this,op,n,rep,start,32,addrWide?32:16,segOverride||"ds"))return;if(op===0xea){const off=imm(n),sel=imm(2),d=this.descriptor(sel);if(d.long){if(!this.longActive()||d.wide||!d.code)throw Error('Invalid long code segment');this.enter64(off,sel,d);return;}if(!d.code||off>d.limit)throw Error('Invalid code segment');this.cs=sel;this.protectedCS=d;this.ip=off;return}if(!this.protectedCS)throw Error('Protected mode requires far jump');const reg=(i)=>n===4?this.wide[i]:this.r[i];const put=(i,v)=>{if(n===4)this.wide[i]=v;else this.r[i]=v};
const address=(seg,off,size,write=false)=>{const d=seg==='cs'?this.protectedCS:this.protectedSegments?.[seg];if(!d||(d.code&&(write||!d.writable))||d.expandDown||(write&&!d.writable)||off+size-1>d.limit)throw Error('Invalid protected '+seg+' access');return d.base+off};
// 32-bit ModR/M and SIB effective addresses (default address size only).
const decode=(width=n,stackAfterPop)=>{const m=fetch(),mode=m>>>6,r=(m>>>3)&7,rm=m&7;if(mode===3)return {r,rm,get:()=>width===1?this.get8(rm):width===2?this.r[rm]:this.wide[rm],set:v=>width===1?this.set8(rm,v):width===2?this.r[rm]=v:this.wide[rm]=v};let off=0,seg='ds',base=rm;if(!addrWide){const pairs=[[3,6],[3,7],[5,6],[5,7],[6],[7],[5],[3]];if(mode===0&&rm===6)off=imm(2);else{off=pairs[rm].reduce((a,i)=>a+this.r[i],0);if(pairs[rm].includes(5))seg='ss';}if(mode===1)off+=(imm(1)<<24)>>24;if(mode===2)off+=imm(2);off&=65535;seg=segOverride||seg;return {r,off,address:(write=false,delta=0)=>address(seg,(off+delta)&65535,width,write),get:()=>this.linearRead(address(seg,off,width),width),set:v=>this.linearWrite(address(seg,off,width,true),width,v)};}if(rm===4){const sib=fetch(),idx=(sib>>>3)&7;base=sib&7;if(idx!==4)off=this.wide[idx]*2**(sib>>>6);}if(mode===0&&base===5)off+=imm(4);else{off+=base===4&&stackAfterPop!==undefined?stackAfterPop:this.wide[base];if(base===4||base===5)seg='ss';}if(mode===1)off+=(imm(1)<<24)>>24;if(mode===2)off+=imm(4);off>>>=0;seg=segOverride||seg;return {r,off,address:(write=false,delta=0)=>address(seg,(off+delta)>>>0,width,write),get:()=>this.linearRead(address(seg,off,width),width),set:v=>this.linearWrite(address(seg,off,width,true),width,v)};};
const loadDataSegment=(seg,sel)=>{
 let d=null;
 if(seg==='ss'||(sel&0xfffc)!==0){
  d=this.descriptor(sel,seg);
  if(d.code||d.expandDown||(seg==='ss'&&!d.writable))throw Error('Invalid data segment');
 }
 this.protectedSegments??={};this.protectedSegments[seg]=d;this[seg]=sel;
 if(seg==='ss')this.irqShadow=true;
};
const segmentStack=(seg,pop)=>{
 const ss=this.protectedSegments?.ss;
 if(!ss?.writable||ss.expandDown)throw Object.assign(Error('Invalid segment stack'),{guestSimd:12,errorCode:0});
 const sp=ss.wide?this.wide[4]:this.r[4],off=pop?sp:ss.wide?(sp-n)>>>0:(sp-n)&65535;
 // Use the documented 16-bit segment push store in a 32-bit slot.
 const width=pop?n:2;
 if(off+width-1>ss.limit)throw Object.assign(Error('Segment stack bounds'),{guestSimd:12,errorCode:0});
 if(pop)loadDataSegment(seg,this.linearRead(ss.base+off,width)&65535);
 else this.linearWrite(ss.base+off,width,this[seg]??0);
 const next=pop?off+n:off;
 if(ss.wide)this.wide[4]=next>>>0;else this.r[4]=next&65535;
};
const stackSegment={0x06:'es',0x07:'es',0x0e:'cs',0x16:'ss',0x17:'ss',0x1e:'ds',0x1f:'ds'};
if(!rep&&!locked&&stackSegment[op]){segmentStack(stackSegment[op],!!(op&1));return;}
const alu=(k,a,b,width=n)=>{const max=width===4?0xffffffff:width===2?65535:255,sign=width===4?0x80000000:width===2?0x8000:0x80;let raw,sub=false,logic=false;switch(k){case 0:raw=a+b;break;case 1:raw=a|b;logic=true;break;case 2:raw=a+b+ +!!this.cf;break;case 3:raw=a-b- +!!this.cf;sub=true;break;case 4:raw=a&b;logic=true;break;case 5:case 7:raw=a-b;sub=true;break;case 6:raw=a^b;logic=true;break;default:throw Error('Unsupported protected ALU group');}const v=width===4?raw>>>0:raw&max;this.cf=!logic&&(raw<0||raw>max);this.of=!logic&&!!((sub?a^b:~(a^b))&(a^v)&sign);this.af=!logic&&!!((a^b^v)&16);this.z=v===0;this.sf=!!(v&sign);let q=v&255;q^=q>>4;q^=q>>2;q^=q>>1;this.pf=!(q&1);return v;};
if([0xa4,0xa5,0xa6,0xa7,0xaa,0xab,0xac,0xad,0xae,0xaf].includes(op)){
 const w=op&1?n:1, get=i=>addrWide?this.wide[i]:this.r[i], set=(i,v)=>{if(addrWide)this.wide[i]=v;else this.r[i]=v;};
 if(rep&&!get(1))return;
 const src=[0xa4,0xa5,0xa6,0xa7,0xac,0xad].includes(op), dst=[0xa4,0xa5,0xa6,0xa7,0xaa,0xab,0xae,0xaf].includes(op), compare=[0xa6,0xa7,0xae,0xaf].includes(op);
 const a=src?this.linearRead(address(segOverride||'ds',get(6),w),w):w===1?this.get8(0):reg(0);
 if(compare){const b=this.linearRead(address('es',get(7),w),w);if(w===1){const v=(a-b)&255;this.cf=a<b;this.of=!!((a^b)&(a^v)&128);this.af=!!((a^b^v)&16);this.z=!v;this.sf=!!(v&128);let q=v;q^=q>>4;q^=q>>2;q^=q>>1;this.pf=!(q&1);}else alu(7,a,b);}
 else if(dst)this.linearWrite(address('es',get(7),w,true),w,a);else if(w===1)this.set8(0,a);else put(0,a);
 if(src)set(6,get(6)+(this.df?-w:w));if(dst)set(7,get(7)+(this.df?-w:w));
 if(rep){set(1,get(1)-1);if(get(1)&&(!compare||(rep===0xf3?this.z:!this.z)))this.ip=start;}return;
}
if(rep&&op!==0x0f)throw Error('Unsupported REP opcode');
if(portIO(this,op,n,fetch,()=>this.wide[0],(v,w)=>{this.wide[0]=w===4?v:w===2?(this.wide[0]&0xffff0000)|v:(this.wide[0]&0xffffff00)|v},this.wide[2]))return;
const signedMultiply=(destination,left,right,rightBits=n*8)=>{
 const width=n*8;
 const full=BigInt.asIntN(width,BigInt(left))*BigInt.asIntN(rightBits,BigInt(right));
 const v=BigInt.asIntN(width,full);
 put(destination,Number(BigInt.asUintN(width,v)));
 this.cf=this.of=full!==v;
};
if(op===0x0f){const ext=fetch();
 if(!rep&&!locked&&[0xa0,0xa1,0xa8,0xa9].includes(ext)){segmentStack((ext&8)?'gs':'fs',!!(ext&1));return;}

if(ext===0x18){
 const oldIp=this.ip,m=fetch();this.ip=oldIp;decode(1);
 if(locked||rep||override||m>=192||((m>>>3)&7)>3)throw Object.assign(Error('Invalid canonical PREFETCH encoding'),{guestSimd:6});
 return;
}
if(ext===0xf7){
 const m=fetch();stream.maskForm(override,rep,locked,m);
 const seg=segOverride||'ds',off=addrWide?this.wide[7]:this.r[7];
 stream.maskmov(this,(m>>>3)&7,m&7,i=>{
  const d=this.protectedSegments?.[seg];
  const index=addrWide?(off+i)>>>0:off+i;
  if(!d||d.code||d.expandDown||!d.writable||index>d.limit||(!addrWide&&index>0xffff))stream.fault(seg==='ss'?12:13,'MASKMOVDQU segment bounds');
  return this.translate(d.base+index,true);
 },!override);return;
}
if(ext===0xc3){
 const x=decode(4);stream.movntiForm(override,rep,locked,!!x.address);
 stream.movnti(this,4,BigInt(this.wide[x.r]),i=>this.translate(x.address(true)+i,true));
 return;
}
if(!override&&!rep&&mmx.supported(ext)){
 const x=ext===0x77?null:decode(8),vector=mmx.vector(this,locked);
 if(vector){this.ip=start;this.protectedInterrupt(vector);return;}
 const bus=x?.address?x87Bus(this,(i,w)=>this.translate(x.address(w)+i,w)):null;
 mmx.run(this,ext,x?.r,x?.rm,bus);return;
}
xmmOps.checkDataPackPrefixes(ext,override,rep,locked);
if(ext===0xae){
 const ip=this.ip,m=fetch();
 if(xmmOps.isFence(m)){xmmOps.checkFence(override,rep,locked);return;}
 this.ip=ip;
}
xmmOps.checkLanePrefixes(ext,locked,rep,override);
if(override&&xmmOps.immediateShift(ext)){
 xmmOps.checkShiftPrefixes(rep,locked);
 return xmmOps.runImmediateShift(this,ext,fetch(),false,fetch);
}
if(locked&&![0xc7,0xa3,0xab,0xb3,0xbb,0xba,0xb0,0xb1].includes(ext))throw Error('Unsupported protected LOCK operation');if(xmmOps.supported(ext,override,rep)){
 const x=decode(xmmOps.size(ext,rep,override)),mem=!!x.address,store=xmmOps.isStore(ext,rep,override);
 const control=xmmOps.immediate(ext)?fetch():0;
 xmmOps.checkOperand(ext,rep,override,mem);
 xmmOps.run(this,{ext,override,rep,control,reg:x.r,rm:x.rm,mem,linear:mem?x.address(store):0,
  location:(i,write)=>this.translate(x.address(write)+i,write)});return;
}
// Without BMI1/LZCNT, the canonical F3 count encodings execute BSF/BSR.
if(rep&&!(rep===0xf3&&(ext===0xbc||ext===0xbd)))throw Error('Unsupported REP extended opcode');
if(ext===0xae){
 if(override||rep)throw Error('Unsupported FX state prefix');
 const x=decode(1),sub=x.r;
 if(sub>3||!x.address)throw Error('Unsupported 0F AE operand');
 if((this.cr[0]&12)||(sub>=2&&!(this.cr[4]&512)))throw Error('SSE unavailable');
 if(sub<2&&(x.address(sub===0)&15))throw Error('Unaligned FX state');
 fxState(this,sub,8,(i,write)=>this.translate(x.address(write,i),write));return;
}if(ext===0xc7){const x=decode(8);if(x.r!==1||!x.address)throw Error('Invalid CMPXCHG8B operand');const linear=x.address(true);compare8(this,Array.from({length:8},(_,i)=>this.translate(linear+i,true)));return;}if(ext>=0x40&&ext<=0x4f){const x=decode(),value=x.get();if(condition(this,ext))put(x.r,value);return;}if(ext===0xaf){const x=decode();signedMultiply(x.r,reg(x.r),x.get());return;}if(ext===0){
 const operand=decode(2);
 if(![2,3].includes(operand.r)||(this.cs&3)!==0)throw Error('Unsupported protected descriptor operation');
 const value=operand.get();
 if(operand.r===2){
  if(value&0xfffc)throw Error('Loading a non-null LDT is not implemented');
  this.ldtr=0;
  return;
 }
 const offset=value&0xfff8,table=this.gdtr;
 if(!table||!offset||(value&4)||offset+7>table.limit)throw Error('Invalid TSS selector');
 const addr=table.base+offset;
 const bytes=Buffer.alloc(8);
 for(let i=0;i<8;i++)bytes[i]=this.linearRead(addr+i,1,false,false);
 const access=bytes[5];
 if((access&0x1f)!==9||!(access&0x80))throw Error('TSS descriptor must be present and available (32-bit)');
 const base=(bytes.readUInt16LE(2)|(bytes[4]<<16)|(bytes[7]<<24))>>>0;
 let limit=bytes.readUInt16LE(0)|((bytes[6]&15)<<16);
 if(bytes[6]&0x80)limit=limit*4096+4095;
 // Software task switching is not implemented. Retain TR's visible and hidden state.
 this.linearWrite(addr+5,1,access|2,false);
 this.taskRegister={selector:value,base,limit};
 return;
}if(ext===1){
 const cursor=this.ip,m=fetch();this.ip=cursor;
 const operand=decode(((m>>>3)&7)===7?1:6);
 if(operand.r===7){
  if(!operand.address)throw Object.assign(Error('INVLPG requires a memory operand'),{guestSimd:6});
  if(this.cs&3)throw Object.assign(Error('INVLPG requires CPL 0'),{guestSimd:13,errorCode:0});
  operand.address(false); // Validate segmentation without touching the addressed page.
  // The page walker performs a fresh translation on every access; no TLB to evict.
  return;
 }
 if(![2,3].includes(operand.r)||(this.cs&3)!==0||!operand.address)throw Error('Unsupported protected table load');
 const p=operand.address(false),limit=this.linearRead(p,2);
 const base=n===2?(this.linearRead(p+2,4)&0x00ffffff):this.linearRead(p+2,4)>>>0;
 this[operand.r===2?'gdtr':'idtr']={base,limit};
 return;
}
if(ext>=0x90&&ext<=0x9f){
 const flags=[!!this.of,!!this.cf,!!this.z,!!(this.cf||this.z),!!this.sf,!!this.pf,!!this.sf!==!!this.of,!!this.z||!!this.sf!==!!this.of];
 const x=decode(1);
 x.set(+(flags[(ext&15)>>1]!==!!(ext&1)));
 return;
}if([0xa4,0xa5,0xac,0xad].includes(ext)){
 const x=decode(),count=(ext&1?this.get8(1):imm(1))&31,width=n*8;
 if(!count)return;
 if(count>width)throw Error('Undefined protected double-shift count');
 const a=BigInt(x.get()),b=BigInt(reg(x.r)),bits=BigInt(width),shift=BigInt(count),right=!!(ext&8);
 const full=right?(a>>shift)|(b<<(bits-shift)):(a<<shift)|(b>>(bits-shift));
 const v=Number(BigInt.asUintN(width,full));
 this.cf=!!((a>>(right?shift-1n:bits-shift))&1n);
 this.z=v===0;this.sf=!!(v&(n===4?0x80000000:0x8000));
 if(count===1)this.of=!!((Number(a)^v)&(n===4?0x80000000:0x8000));
 let q=v&255;q^=q>>4;q^=q>>2;q^=q>>1;this.pf=!(q&1);
 x.set(v);
 return;
}
if(ext===0xb0||ext===0xb1){
 const width=ext===0xb0?1:n,x=decode(width);
 if(locked&&!x.address)throw Object.assign(Error('LOCK CMPXCHG requires memory'),{guestSimd:6});
 const acc=width===1?this.get8(0):reg(0),src=width===1?this.get8(x.r):reg(x.r);
 let dst,addresses;
 if(x.address){
  const a=x.address(true);
  addresses=Array.from({length:width},(_,i)=>this.translate(a+i,true));
  dst=0;for(let i=0;i<width;i++)dst|=this.mem[addresses[i]]<<(8*i);
  dst>>>=0;
 }else dst=x.get();
 if(acc===dst){
  if(addresses){for(let i=0;i<width;i++)this.mem[addresses[i]]=(src>>>(i*8))&255;}
  else x.set(src);
 }else if(width===1)this.set8(0,dst);else put(0,dst);
 alu(7,acc,dst,width);return;
}
if([0xa3,0xab,0xb3,0xbb,0xba].includes(ext)){
 const x=decode(),bits=n*8,group=ext===0xba?x.r:{0xa3:4,0xab:5,0xb3:6,0xbb:7}[ext];
 if(group<4||(locked&&(group===4||!x.address)))
  throw Object.assign(Error('Invalid protected bit-test encoding'),{guestSimd:6});
 const value=ext===0xba?imm(1):reg(x.r);
 const index=ext===0xba?value:n===4?value|0:(value<<16)>>16;
 const bit=index&(bits-1),flag=1<<bit,write=group!==4;
 const offset=ext===0xba?0:Math.floor(index/bits)*n;
 let operand,physical;
 if(x.address){
  const addr=x.address(write,offset);
  if(write){
   // A memory RMW checks every byte with write access first; a denied
   // operation cannot publish destination bytes or the previous bit in CF.
   physical=Array.from({length:n},(_,i)=>this.translate(addr+i,true));
   operand=0;for(let i=0;i<n;i++)operand|=this.mem[physical[i]]<<(8*i);
  }else operand=this.linearRead(addr,n);
 }else operand=x.get();
 if(write){
  const result=group===5?operand|flag:group===6?operand&~flag:operand^flag;
  if(physical){for(let i=0;i<n;i++)this.mem[physical[i]]=(result>>>(i*8))&255;}
  else x.set(n===4?result>>>0:result&65535);
 }
 this.cf=!!(operand&flag);return;
}
if(ext===0x21||ext===0x23){
 const m=fetch(),r=m&7;let d=(m>>>3)&7;
 if(m<0xc0||((d===4||d===5)&&(this.cr[4]&8)))
  throw Object.assign(Error('Invalid debug register move'),{guestSimd:6});
 if(this.cs&3)throw Object.assign(Error('Debug register move requires CPL 0'),{guestSimd:13,errorCode:0});
 if(d===4||d===5)d+=2;
 const dr=this.debugRegisters??=new Uint32Array([0,0,0,0,0,0,0xffff0ff0,0x400]);
 if(ext===0x21)this.wide[r]=dr[d];
 else{
  const v=this.wide[r];
  if(d===7&&(v&0x20ff))throw Error('Enabled hardware breakpoints and debug traps are not implemented');
  dr[d]=d===6?((v&0xf00f)|0xffff0ff0)>>>0:d===7?((v&0xffff0300)|0x400)>>>0:v;
 }
 return;
}
if(ext===0xa2){this.cpuid();return;}if(ext===0x31){if((this.cs&3)&&(this.cr[4]&4)){this.ip=start;this.protectedInterrupt(13,0);return;}[this.wide[0],this.wide[2]]=rdtsc(this);return;}if(ext===0xbc||ext===0xbd){
 const x=decode(),value=x.get()>>>0;
 this.z=value===0;
 if(!this.z)put(x.r,ext===0xbd?31-Math.clz32(value):31-Math.clz32((value&-value)>>>0));
 return;
}
if([0xb6,0xb7,0xbe,0xbf].includes(ext)){const w=(ext&1)?2:1,x=decode(w);let v=x.get();if(ext&8)v=(v<<(32-w*8))>>(32-w*8);put(x.r,v);return;}if(ext>=0x80&&ext<=0x8f){const v=imm(n),f=[!!this.of,!!this.cf,!!this.z,!!(this.cf||this.z),!!this.sf,!!this.pf,!!this.sf!==!!this.of,!!this.z||!!this.sf!==!!this.of];if(f[(ext&15)>>1]!==!!(ext&1))this.ip=n===4?(this.ip+v)>>>0:(this.ip+v)&65535;return;}if(ext===0x30||ext===0x32){msrOp(this,ext,start,32);return;}if(ext===0x20||ext===0x22){const m=fetch(),c=(m>>>3)&7,r=m&7;if(m<192||![0,2,3,4].includes(c))throw Error("Invalid control register operand");if(ext===0x20)this.wide[r]=this.cr[c];else{const v=this.wide[r];if(c===0&&!(v&1)){
 const cs=this.protectedCS;
 if((this.cs&3)||!cs||cs.wide||cs.long||this.iff||(this.cr[0]&0x80000000)||(v&0x80000000)||
    this.ip+4>cs.limit||this.linearRead(cs.base+this.ip,1,true)!==0xea)
  throw Error("Only an interrupt-disabled 16-bit far-jump return to real mode is supported");
 this.realModeJump={base:cs.base,limit:cs.limit};
}
this.cr[c]=v;}return;}throw Error("Unsupported protected system opcode "+ext.toString(16));}
if(op===0x88||op===0x8a||op===0xc6){const x=decode(1);if(op===0x88)x.set(this.get8(x.r));else if(op===0x8a)this.set8(x.r,x.get());else{if(x.r)throw Error("Invalid byte MOV group");x.set(imm(1));}return;}if(op>=0xb0&&op<=0xb7){this.set8(op&7,imm(1));return;}
if(op===0x69||op===0x6b){
 const x=decode(),raw=imm(op===0x69?n:1);
 signedMultiply(x.r,x.get(),raw,op===0x69?n*8:8);
 return;
}
if(op===0x86||op===0x87){
 const byte=op===0x86,x=decode(byte?1:n);
 const left=x.get(),right=byte?this.get8(x.r):reg(x.r);
 x.set(right);
 if(byte)this.set8(x.r,left);else put(x.r,left);
 return;
}
if(op===0x89||op===0x8b||op===0x8d||op===0xc7){const x=decode();if(op===0x89)x.set(reg(x.r));else if(op===0x8b)put(x.r,x.get());else if(op===0x8d){if(x.off===undefined)throw Error('Invalid LEA');put(x.r,x.off);}else{if(x.r)throw Error('Invalid MOV group');x.set(imm(n));}return;}
if(op<0x40&&[0,2,4].includes(op&7)){
 const k=op>>3;
 if((op&7)===4){const v=alu(k,this.get8(0),imm(1),1);if(k!==7)this.set8(0,v);}
 else{const x=decode(1),rev=!!(op&2),v=alu(k,rev?this.get8(x.r):x.get(),rev?x.get():this.get8(x.r),1);
 if(k!==7){if(rev)this.set8(x.r,v);else x.set(v);}}
 return;
}
if(op===0x80){const x=decode(1),value=imm(1),v=alu(x.r,x.get(),value,1);if(x.r!==7)x.set(v);return;}
if([0x01,0x03,0x09,0x0b,0x11,0x13,0x19,0x1b,0x21,0x23,0x29,0x2b,0x31,0x33,0x39,0x3b].includes(op)){const x=decode(),rev=!!(op&2),k=op>>>3,v=alu(k,rev?reg(x.r):x.get(),rev?x.get():reg(x.r));if(k!==7){if(rev)put(x.r,v);else x.set(v);}return;}
if([0xc0,0xc1,0xd0,0xd1,0xd2,0xd3].includes(op)){
 const width=op&1?n:1,x=decode(width),count=(op<=0xc1?imm(1):op<=0xd1?1:this.get8(1))&31;
 if(x.r===0||x.r===1){
  if(!count)return;
  const size=width*8,w=BigInt(size),k=BigInt(count%size),a=BigInt(x.get());
  const v=BigInt.asUintN(size,k===0n?a:x.r===0?(a<<k)|(a>>(w-k)):(a>>k)|(a<<(w-k)));
  x.set(Number(v));
  const msb=!!(v&(1n<<(w-1n)));
  this.cf=x.r===0?!!(v&1n):msb;
  if(count===1)this.of=x.r===0?msb!==this.cf:msb!==!!(v&(1n<<(w-2n)));
  return;
 }
 if(![4,5,7].includes(x.r))throw Error('Unsupported protected shift group');
 if(!count)return;
 const sign=width===4?0x80000000:width===2?0x8000:0x80,mask=width===4?0xffffffff:width===2?0xffff:0xff;
 const original=x.get();let v=original,carry=false;
 for(let i=0;i<count;i++){
  carry=!!(v&(x.r===4?sign:1));
  v=x.r===4?((v<<1)&mask)>>>0:(v>>>1)|(x.r===7?v&sign:0);
 }
 v>>>=0;
 x.set(v);
 this.cf=carry;
 if(count===1)this.of=x.r===4?!!(v&sign)!==carry:x.r===5?!!(original&sign):false;
 this.sf=!!(v&sign);this.z=v===0;
 let q=v&255;q^=q>>4;q^=q>>2;q^=q>>1;this.pf=!(q&1);
 return;
}
if(op===0x9b){const vector=x87env.waitVector(this);if(vector){this.ip=start;this.protectedInterrupt(vector);}return;}
 if([0xd8,0xd9,0xda,0xdb,0xdc,0xdd,0xde,0xdf].includes(op)){
 if(this.cr[0]&12){this.ip=start;this.protectedInterrupt(7);return;}
 const rewind=this.ip,modrm=fetch(),legacyKind=x87legacy.kind(op,modrm);
 if(!legacyKind&&!x87env.noWait(op,modrm)&&x87env.pending(this)){const vector=x87env.defer(this);this.ip=start;this.protectedInterrupt(vector);return;}
 if(op===0xdb&&modrm===0xe2){x87env.clear(this);return;}
 if(op===0xdb&&modrm===0xe3){x87env.reset(this);return;}
  if(op===0xdf&&modrm===0xe0){this.r[0]=x87env.word(this,false);return;}
 if(modrm>=192){
  if(x87Stack(this,op,modrm))return;
  throw Error('Unsupported protected x87 '+op.toString(16)+' operation');
 }
 this.ip=rewind;
 if(legacyKind){
  const wide=n===4,x=decode(x87legacy.size(wide,legacyKind));
  if((legacyKind&7)===4&&x87env.pending(this)){const vector=x87env.defer(this);this.ip=start;this.protectedInterrupt(vector);return;}
  x87legacy.run(this,legacyKind,wide,x87Bus(this,(i,w)=>this.translate(x.address(w)+i,w)));
  return;
 }
 const spec=x87Stack.memory(op,(modrm>>>3)&7),x=decode(spec?.width??2);
 if(spec&&x87Stack(this,op,modrm,x87Bus(this,(i,w)=>this.translate(x.address(w)+i,w))))return;
 if((op!==0xd9&&op!==0xdd)||x.r!==7)throw Error('Unsupported protected x87 '+op.toString(16)+' operation');
 x.set(x87env.word(this,op===0xd9));return;
}
if(op===0x98){
 const width=n===2?8:16;
 put(0,Number(BigInt.asIntN(width,BigInt(n===2?this.get8(0):this.r[0]))));
 return;
}
if(op===0x99){put(2,reg(0)&(n===4?0x80000000:0x8000)?-1:0);return;}
if(op===0xf6||op===0xf7){
 const width=op===0xf6?1:n,x=decode(width);
 if(x.r===0){const mask=imm(width);alu(4,x.get(),mask,width);}
 else if(x.r===2)x.set(~x.get());
 else if(x.r===3)x.set(alu(5,0,x.get(),width));
 else if(x.r===4||x.r===5){
  const size=width*8,bits=BigInt(size),signed=x.r===5;
  const input=width===1?this.get8(0):reg(0),src=x.get();
  const left=signed?BigInt.asIntN(size,BigInt(input)):BigInt(input);
  const right=signed?BigInt.asIntN(size,BigInt(src)):BigInt(src);
  const product=left*right;
  if(width===1)this.r[0]=Number(BigInt.asUintN(16,product));
  else{put(0,Number(BigInt.asUintN(size,product)));put(2,Number(BigInt.asUintN(size,product>>bits)));}
  this.cf=this.of=product!==(signed?BigInt.asIntN(size,product):BigInt.asUintN(size,product));
 }
 else if((x.r===6||x.r===7)&&width>=2){
  const bits=BigInt(width*8),signed=x.r===7,raw=(BigInt(reg(2))<<bits)|BigInt(reg(0));
  const operand=BigInt(x.get()),dividend=signed?BigInt.asIntN(width*16,raw):raw;
  const divisor=signed?BigInt.asIntN(width*8,operand):operand;
  if(!divisor){this.ip=start;this.protectedInterrupt(0);return;}
  const quotient=dividend/divisor;
  const normalized=signed?BigInt.asIntN(width*8,quotient):BigInt.asUintN(width*8,quotient);
  if(quotient!==normalized){this.ip=start;this.protectedInterrupt(0);return;}
  put(0,Number(quotient));put(2,Number(dividend%divisor));
 }
 else throw Error('Unsupported protected F6/F7 group');
 return;
}
if(op===0x84||op===0x85){const width=op===0x84?1:n,x=decode(width);alu(4,x.get(),width===1?this.get8(x.r):reg(x.r),width);return;}
if(op>=0x40&&op<=0x4f){const i=op&7,carry=this.cf;put(i,alu(op<0x48?0:5,reg(i),1));this.cf=carry;return;}
if(op===0xa8){alu(4,this.get8(0),imm(1),1);return;}
if([0x05,0x0d,0x15,0x1d,0x25,0x2d,0x35,0x3d,0xa9].includes(op)){const k=op===0xa9?4:op>>>3,v=alu(k,reg(0),imm(n));if(k!==7&&op!==0xa9)put(0,v);return;}
if(op===0x81||op===0x83){const x=decode();let b=imm(op===0x81?n:1);if(op===0x83)b=n===4?((b<<24)>>24)>>>0:((b<<24)>>24)&65535;const v=alu(x.r,x.get(),b);if(x.r!==7)x.set(v);return;}
if(op>=0x70&&op<=0x7f){const v=(imm(1)<<24)>>24,f=[!!this.of,!!this.cf,!!this.z,!!(this.cf||this.z),!!this.sf,!!this.pf,!!this.sf!==!!this.of,!!this.z||!!this.sf!==!!this.of];if(f[(op&15)>>1]!==!!(op&1))this.ip=(this.ip+v)>>>0;return;}
if(op===0xc9){
 const ss=this.protectedSegments?.ss,off=ss?.wide?this.wide[5]:this.r[5];
 if(!ss||!ss.writable||ss.expandDown||off+n-1>ss.limit)
  throw Object.assign(Error('LEAVE stack segment bounds'),{guestSimd:12,errorCode:0});
 const value=this.linearRead(ss.base+off,n);
 if(ss.wide)this.wide[4]=(off+n)>>>0;else this.r[4]=(off+n)&65535;
 put(5,value);return;
}
const stack=(pop,v)=>{const d=this.protectedSegments?.ss;if(!d)throw Error('Stack segment not loaded');const sp=d.wide?this.wide[4]:this.r[4];const off=pop?sp:d.wide?(sp-n)>>>0:(sp-n)&65535;const a=address('ss',off,n,!pop);if(pop)v=this.linearRead(a,n);else this.linearWrite(a,n,v);const next=pop?off+n:off;if(d.wide)this.wide[4]=next;else this.r[4]=next;return v};
if(op===0x9c||op===0x9d){
 if((this.cs&3)!==0)throw Error('Protected flags stack is implemented only at ring zero');
 if(op===0x9c)stack(false,this.irqFlags()|(n===4?(this.realEflagsHigh??0):0));
 else{
  const value=stack(true);this.restoreIRQFlags(value);
  if(n===4)this.realEflagsHigh=value&0x00240000;
 }
 return;
}
if(op===0x8e||op===0x8c){const m=fetch(),seg=['es',null,'ss','ds','fs','gs'][(m>>3)&7];if(m<192||!seg)throw Error('Unsupported segment move');if(op===0x8e){loadDataSegment(seg,this.r[m&7])}else put(m&7,this[seg]||0);return}
if(op===0x8f){
 const ss=this.protectedSegments?.ss,sp=this.wide[4];
 const next=ss?.wide?(sp+n)>>>0:((sp&0xffff0000)|((sp+n)&65535))>>>0;
 const x=decode(n,next);
 if(x.r!==0)throw Error('Unsupported protected POP group');
 const value=stack(true);
 try{x.set(value);}catch(error){this.wide[4]=sp;throw error;}
 return;
}
if(op>=0x50&&op<=0x57){stack(false,reg(op&7));return}if(op>=0x58&&op<=0x5f){put(op&7,stack(true));return}
if(op===0x68||op===0x6a){let v=imm(op===0x68?n:1);if(op===0x6a&&v&128)v=n===4?(v|0xffffff00)>>>0:v|0xff00;stack(false,v);return}
if(op===0xe8){const v=imm(n);stack(false,this.ip);this.ip=n===4?(this.ip+v)>>>0:(this.ip+v)&65535;return}if(op===0xc3||op===0xc2){const adjust=op===0xc2?imm(2):0;this.ip=stack(true);const d=this.protectedSegments.ss;if(d.wide)this.wide[4]+=adjust;else this.r[4]+=adjust;return}
if(op===0xfe){
 const x=decode(1);
 if(x.r>1)throw Error('Unsupported protected FE group');
 const original=x.get(),carry=this.cf;
 x.set((original+(x.r?-1:1))&0xff);
 alu(x.r?5:0,original,1,1);
 this.cf=carry;
 return;
}
if(op===0xff){const x=decode();if(x.r===2){const target=x.get();stack(false,this.ip);this.ip=target;}else if(x.r===4)this.ip=x.get();else if(x.r===6)stack(false,x.get());else if(x.r===0||x.r===1){const carry=this.cf;x.set(alu(x.r===0?0:5,x.get(),1));this.cf=carry;}else throw Error("Unsupported protected FF group");return;}
if(op>=0xa0&&op<=0xa3){
 const width=op&1?n:1,off=imm(addrWide?4:2),write=!!(op&2);
 const a=address(segOverride||'ds',off,width,write);
 if(write)this.linearWrite(a,width,width===1?this.get8(0):reg(0));
 else{const v=this.linearRead(a,width);if(width===1)this.set8(0,v);else put(0,v);}
 return;
}
if(op>=0xe0&&op<=0xe3){
 const disp=(imm(1)<<24)>>24;
 let count=addrWide?this.wide[1]:this.r[1];
 if(op!==0xe3){
  count=addrWide?(count-1)>>>0:(count-1)&65535;
  if(addrWide)this.wide[1]=count;else this.r[1]=count;
 }
 const taken=op===0xe3?count===0:count!==0&&(op===0xe2||!!this.z===(op===0xe1));
 if(taken)this.ip=this.protectedCS.wide?(this.ip+disp)>>>0:(this.ip+disp)&65535;
 return;
}
if(op>=0x91&&op<=0x97){const i=op&7,v=reg(i);put(i,reg(0));put(0,v);return;}
if(op>=0xb8&&op<=0xbf){const v=imm(n);if(n===4)this.wide[op-0xb8]=v;else this.r[op-0xb8]=v;return}if(op===0x90||op===0xfa)return;if(op===0xf4){this.halted=true;return}if(op===0xeb||op===0xe9){const k=op===0xeb?1:n,v=imm(k),shift=32-k*8;this.ip=(this.ip+((v<<shift)>>shift))>>>0;return}throw Error('Unsupported protected-mode opcode '+op.toString(16));};};
