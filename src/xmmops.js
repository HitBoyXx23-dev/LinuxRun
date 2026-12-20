const mmx=require('./mmxstate');
const floatOp=require('./ssefloat');
const estimate=require('./sse-estimate');
const packedInt=require('./sseint');
const bits=BigInt.asUintN;
const packed=new Set([0x6f,0x7f,0xef,0xdb,0xeb,0xfc,0xfd,0xfe,0xd4,0xf8,0xf9,0xfa,0xfb,0x74,0x75,0x76,0x64,0x65,0x66,0xdf,0xda,0xde,0xea,0xee]);
const arithmetic=new Set([0x51,0x58,0x59,0x5c,0x5d,0x5e,0x5f]);
const minmax=ext=>ext===0x5d||ext===0x5f;
const base=new Set([0x10,0x11,0x28,0x29,0x54,0x55,0x56,0x57]);
const toInteger=ext=>ext===0x2c||ext===0x2d;
const comparison=ext=>ext===0x2e||ext===0x2f;
const maskComparison=ext=>ext===0xc2;
const gprMove=(ext,rep,override)=>override&&!rep&&(ext===0x6e||ext===0x7e);
const qwordLoad=(ext,rep,override)=>ext===0x7e&&rep===0xf3&&!override;
const qwordStore=(ext,rep,override)=>ext===0xd6&&!rep&&override;
const bridge=(ext,rep,override)=>ext===0xd6&&!override&&(rep===0xf2||rep===0xf3);
const packedIntFromMmx=ext=>ext===0x2a;
const packedIntToMmx=ext=>toInteger(ext);
const mmxLanes=(ext,rep,override)=>!rep&&!override&&[0x70,0xc4,0xc5,0xd7].includes(ext);
const signMask=(ext,rep,override)=>!rep&&(ext===0x50||(ext===0xd7&&override));
const wordMove=ext=>ext===0xc4||ext===0xc5;
const nonTemporal=ext=>ext===0x2b||ext===0xe7;
const isFence=m=>m===0xe8||m===0xf0||m===0xf8;
function checkFence(override,rep,locked){
 if(override||rep||locked)throw Object.assign(Error('Invalid fence prefix'),{guestSimd:6});
 // Synchronous single-vCPU memory has no pending stores or speculative loads.
}
const laneMove=ext=>ext===0x12||ext===0x13||ext===0x16||ext===0x17;
const laneStore=ext=>ext===0x13||ext===0x17;
const floatInterleave=ext=>ext===0x14||ext===0x15;
function checkLanePrefixes(ext,locked,rep=false,override=false){
 if(ext===0xe6&&(locked||override===!!rep))throw Object.assign(Error('Invalid packed conversion prefix'),{guestSimd:6});
 if(locked&&!rep&&(packedIntFromMmx(ext)||packedIntToMmx(ext)||mmxLanes(ext,rep,override)))throw Object.assign(Error('Invalid LOCK prefix for SIMD/MMX'),{guestSimd:6});
 if(ext===0xd6&&(locked||(!override&&!rep)||(override&&rep)))throw Object.assign(Error('Invalid MMX/SSE bridge prefix'),{guestSimd:6});
 if(estimate.has(ext)&&(locked||override||(rep&&rep!==0xf3)))throw Object.assign(Error('Invalid SSE estimate prefix'),{guestSimd:6});
 if((locked&&(laneMove(ext)||floatInterleave(ext)||nonTemporal(ext)||wordMove(ext)||minmax(ext)))||(rep&&(wordMove(ext)||ext===0xe7)))
  throw Object.assign(Error('Invalid SIMD register or store prefix'),{guestSimd:6});
}
const isStore=(ext,rep,override)=>[0x11,0x29,0x7f].includes(ext)||
 (ext===0x7e&&gprMove(ext,rep,override))||qwordStore(ext,rep,override)||(!rep&&(laneStore(ext)||nonTemporal(ext)));
function checkOperand(ext,rep,override,mem){
 if(mem&&mmxLanes(ext,rep,override)&&(ext===0xc5||ext===0xd7))throw Object.assign(Error('Register-only MMX source'),{guestSimd:6});
 if(bridge(ext,rep,override)&&mem)throw Object.assign(Error('MMX/SSE bridge requires registers'),{guestSimd:6});
 if((nonTemporal(ext)&&!mem)||(ext===0xc5&&override&&mem))throw Object.assign(Error('Invalid SIMD operand form'),{guestSimd:6});
 if(!rep&&!mem&&(laneStore(ext)||(override&&laneMove(ext))))
  throw Object.assign(Error('This SIMD lane move requires memory'),{guestSimd:6});
 if(mem&&signMask(ext,rep,override))throw Object.assign(Error('Register-only SIMD mask'),{guestSimd:6});
}
const shuffle=ext=>ext===0xc6||ext===0x70;
const immediate=ext=>maskComparison(ext)||shuffle(ext)||wordMove(ext);
const widthConversion=ext=>ext===0x5a;
const variableShift={0xd1:[16,'r'],0xd2:[32,'r'],0xd3:[64,'r'],0xe1:[16,'a'],0xe2:[32,'a'],0xf1:[16,'l'],0xf2:[32,'l'],0xf3:[64,'l']};
const immediateShift=ext=>ext>=0x71&&ext<=0x73;
function shiftedLanes(a,n,op,count){
 const w=BigInt(n),mask=(1n<<w)-1n;
 if(count>=w&&op!=='a')return 0n;
 const shift=count>=w?w-1n:count;
 let out=0n;
 for(let i=0n;i<128n;i+=w){
  const lane=(a>>i)&mask;
  const v=op==='a'?BigInt.asIntN(n,lane)>>shift:op==='r'?lane>>shift:lane<<shift;
  out|=(v&mask)<<i;
 }
 return out;
}
function requireSse(cpu){
 if(cpu.cr?.[0]&4||!(cpu.cr?.[4]&512))throw Object.assign(Error('SSE unavailable'),{guestSimd:6});
 if(cpu.cr?.[0]&8)throw Object.assign(Error('SSE device not available'),{guestSimd:7});
}
function runImmediateShift(cpu,ext,modrm,highRegister,fetch){
 const sub=(modrm>>3)&7;
 const byteShift=ext===0x73&&(sub===3||sub===7);
 const op=sub===2?'r':sub===6?'l':sub===4&&ext!==0x73?'a':null;
 if(modrm<0xc0||(!byteShift&&!op))throw Object.assign(Error('Invalid immediate SSE2 shift operand'),{guestSimd:6});
 const count=BigInt(fetch());
 requireSse(cpu);
 const reg=(modrm&7)+(highRegister?8:0),xmm=cpu.xmm??=Array(16).fill(0n),a=xmm[reg];
 xmm[reg]=byteShift?(count>=16n?0n:sub===3?a>>(count*8n):bits(128,a<<(count*8n))):shiftedLanes(a,16<<(ext-0x71),op,count);
}
function checkShiftPrefixes(rep,locked){
 if(rep||locked)throw Object.assign(Error('Invalid immediate SSE shift prefix'),{guestSimd:6});
}
// 66 0F legacy SSE2 forms only; MMX variants have separate state.
const interleaves={0x60:[8,0],0x61:[16,0],0x62:[32,0],0x6c:[64,0],
                   0x68:[8,1],0x69:[16,1],0x6a:[32,1],0x6d:[64,1]};
const packs={0x63:[8,true],0x67:[8,false],0x6b:[16,true]};
const dataPack=ext=>Object.hasOwn(interleaves,ext)||Object.hasOwn(packs,ext);
function checkDataPackPrefixes(ext,override,rep,locked){
 if(packedInt.has(ext)&&(rep||locked))throw Object.assign(Error('Invalid packed SSE2 integer prefix'),{guestSimd:6});
 if(dataPack(ext)&&(rep||locked||(!override&&(ext===0x6c||ext===0x6d))))
  throw Object.assign(Error('Invalid SSE2 pack/unpack prefix'),{guestSimd:6});
}
function interleave(a,b,width,high){
 const w=BigInt(width),off=high?64n:0n;
 let out=0n;
 for(let i=0n;i<64n;i+=w){
  out|=bits(width,a>>(off+i))<<(2n*i);
  out|=bits(width,b>>(off+i))<<(2n*i+w);
 }
 return out;
}
function saturatingPack(a,b,width,signed){
 const w=BigInt(width),bound=1n<<(signed?w-1n:w),lo=signed?-bound:0n,hi=bound-1n;
 let out=0n,j=0n;
 for(const x of [a,b])for(let i=0n;i<128n;i+=2n*w){
  const v=BigInt.asIntN(2*width,x>>i);
  out|=bits(width,v<lo?lo:v>hi?hi:v)<<j;
  j+=w;
 }
 return out;
}
const packedConversion=ext=>ext===0x5b;
function supported(ext,override,rep){
 if(ext===0xe6)return override!==!!rep;
 if(!rep&&(packedIntFromMmx(ext)||packedIntToMmx(ext)||mmxLanes(ext,rep,override)))return true;
 if(estimate.has(ext))return !override&&(!rep||rep===0xf3);
 if(ext===0xe7)return !rep;
 if(wordMove(ext))return override&&!rep;
 if(ext===0x2b)return !rep;
 if(laneMove(ext)||floatInterleave(ext))return !rep;
 if(dataPack(ext)||packedInt.has(ext))return override&&!rep;
 if(shuffle(ext))return ext===0xc6?!rep:rep?!override:override;
 if(gprMove(ext,rep,override)||qwordLoad(ext,rep,override)||qwordStore(ext,rep,override)||bridge(ext,rep,override)||signMask(ext,rep,override))return true;
 if(widthConversion(ext))return !rep||!override;
 if(packedConversion(ext))return !rep||(!override&&rep===0xf3);
 if(rep)return !override&&(ext===0x2a||toInteger(ext)||maskComparison(ext)||arithmetic.has(ext)||ext===0x10||ext===0x11||(rep!==0xf2&&(ext===0x6f||ext===0x7f)));
 return maskComparison(ext)||comparison(ext)||arithmetic.has(ext)||base.has(ext)||(override&&(packed.has(ext)||Object.hasOwn(variableShift,ext)));
}
function size(ext,rep,override,intBits=32){
 if(ext===0xe6)return rep===0xf3?8:16;
 if(packedIntFromMmx(ext)&&!rep)return 8;
 if(packedIntToMmx(ext)&&!rep)return override?16:8;
 if(mmxLanes(ext,rep,override))return ext===0xc4?2:8;
 if(ext===0xe7&&!override&&!rep)return 8;
 if(ext===0xc4&&override&&!rep)return 2;
 if(!rep&&laneMove(ext))return 8;
 if(gprMove(ext,rep,override))return intBits/8;
 if(qwordLoad(ext,rep,override)||qwordStore(ext,rep,override)||bridge(ext,rep,override))return 8;
 if(widthConversion(ext))return override?16:rep===0xf3?4:8;
 if(rep&&ext===0x2a)return intBits/8;
 if(comparison(ext))return override?8:4;
 if(estimate.has(ext)&&rep===0xf3)return 4;
 return rep&&(maskComparison(ext)||toInteger(ext)||arithmetic.has(ext)||ext===0x10||ext===0x11)?(rep===0xf2?8:4):16;
}
function run(cpu,{ext,override,rep,reg,rm,mem,linear,location,control=0,intBits=32,readInt=i=>BigInt(cpu.wide[i]),writeInt=(i,v)=>{cpu.wide[i]=Number(v);}}){
 checkOperand(ext,rep,override,mem);
 const loadBytes=n=>{
  let value=0n;
  for(let i=0;i<n;i++)value|=BigInt(cpu.mem[location(i,false)])<<BigInt(i*8);
  return value;
 };
 if(ext===0xe7&&!override&&!rep){
  mmx.checkSseBridge(cpu);
  const data=mmx.peek(cpu,reg);
  const places=Array.from({length:8},(_,i)=>location(i,true));
  places.forEach((p,i)=>{cpu.mem[p]=Number((data>>BigInt(i*8))&255n);});
  mmx.enter(cpu);
  return;
 }
 if(mmxLanes(ext,rep,override)){
  // The packed MMX integer forms do not depend on CR4.OSFXSR.
  mmx.checkSseBridge(cpu);
  const i=Number(control)&3,shift=BigInt(i*16);
  let out;
  if(ext===0xc4){
   const value=mem?loadBytes(2):bits(16,readInt(rm,32));
   out=(mmx.peek(cpu,reg)&~(0xffffn<<shift))|(value<<shift);
  }else{
   const b=mem?loadBytes(8):mmx.peek(cpu,rm);
   if(ext===0x70){
    out=0n;
    for(let j=0;j<4;j++)out|=bits(16,b>>BigInt(16*((Number(control)>>(2*j))&3)))<<BigInt(16*j);
   }else if(ext===0xc5)out=bits(16,b>>shift);
   else{
    out=0n;
    for(let j=0n;j<8n;j++)out|=((b>>(j*8n+7n))&1n)<<j;
   }
  }
  mmx.enter(cpu);
  if(ext===0xc5||ext===0xd7)writeInt(reg,out,32);
  else mmx.writePhysical(cpu,reg,out);
  return;
 }
 requireSse(cpu);
 if(packedIntToMmx(ext)&&!rep){
  mmx.checkSseBridge(cpu);
  if(mem&&override&&(BigInt(linear)&15n))throw Object.assign(Error('Unaligned packed double-to-MMX operand'),{guestSimd:13,errorCode:0});
  const mx=cpu.mxcsr??0x1f80,width=override?64:32;
  const operand=mem?loadBytes(override?16:8):cpu.xmm?.[rm]??0n;
  const lo=floatOp.toInteger(bits(width,operand),width,32,ext===0x2c,mx),
        hi=floatOp.toInteger(bits(width,operand>>BigInt(width)),width,32,ext===0x2c,mx);
  // Native mixed conversion enters MMX even when #XM suppresses its result.
  mmx.enter(cpu);
  let flags=lo.flags|hi.flags;
  if(flags&1&&!(mx&0x80))flags&=~32;
  commitExceptions(cpu,mx,flags);
  mmx.writePhysical(cpu,reg,lo.raw|(hi.raw<<32n));
  return;
 }
 if(bridge(ext,rep,override)){mmx.bridge(cpu,rep,reg,rm);return;}
 if(packedIntFromMmx(ext)&&!rep){
  let operand=0n;
  if(mem){
   // Exactly 8 bytes; unaligned and split-page operands are permitted,
   // but neither XMM nor MXCSR may change until the entire load succeeds.
   for(let i=0;i<8;i++)operand|=BigInt(cpu.mem[location(i,false)])<<BigInt(i*8);
  }else operand=mmx.readForSseConversion(cpu,rm);
  const mx=cpu.mxcsr??0x1f80,width=override?64:32;
  const lo=floatOp.fromInteger(operand,32,width,mx),
        hi=floatOp.fromInteger(operand>>32n,32,width,mx);
  // Native CVTPI2PS commits the register-side MMX transition even on #XM;
  // precision sticky state is reported but XMM is not written until here.
  commitExceptions(cpu,mx,lo.flags|hi.flags);
  const xmm=cpu.xmm??=Array(16).fill(0n);
  const top=override?0n:xmm[reg]&~0xffffffffffffffffn;
  xmm[reg]=top|lo.raw|(hi.raw<<BigInt(width));return;
 }
 const xmm=cpu.xmm??=Array(16).fill(0n),store=isStore(ext,rep,override);
 const bytes=size(ext,rep,override,intBits),scalar=bytes<16,low=(1n<<BigInt(8*bytes))-1n;
 const unaligned=(ext===0xc4&&override&&!rep)||(!rep&&laneMove(ext))||gprMove(ext,rep,override)||qwordLoad(ext,rep,override)||qwordStore(ext,rep,override);
 const align=ext===0xe6?rep!==0xf3:unaligned?false:widthConversion(ext)?override:shuffle(ext)||packedConversion(ext)||!(rep||ext===0x10||ext===0x11||comparison(ext));
 if(mem&&align&&(BigInt(linear)&15n)){
  if(ext===0x6f||ext===0x7f)throw Error('Unaligned MOVDQA');
  if(ext===0xe6||packedConversion(ext)||widthConversion(ext)||shuffle(ext)||variableShift[ext]||dataPack(ext)||packedInt.has(ext)||nonTemporal(ext)||minmax(ext)||estimate.has(ext)||floatInterleave(ext))throw Object.assign(Error('Unaligned packed SIMD operand'),{guestSimd:13,errorCode:0});
  throw Error('Unaligned packed operand');
 }
 if(wordMove(ext)){
  const shift=BigInt((Number(control)&7)*16);
  if(ext===0xc5){writeInt(reg,bits(16,xmm[rm]>>shift),32);return;}
  const val=mem?BigInt(cpu.mem[location(0,false)])|(BigInt(cpu.mem[location(1,false)])<<8n):bits(16,readInt(rm,32));
  const mask=0xffffn<<shift;
  xmm[reg]=(xmm[reg]&~mask)|(val<<shift);return;
 }
 if(store){
  if(!mem&&gprMove(ext,rep,override)){writeInt(rm,xmm[reg]&low,intBits);return;}
  if(!mem&&qwordStore(ext,rep,override)){xmm[rm]=xmm[reg]&low;return;}
  if(!mem)xmm[rm]=scalar?(xmm[rm]&~low)|(xmm[reg]&low):xmm[reg];
  else {
   const physical=Array.from({length:bytes},(_,i)=>location(i,true));
   const v=ext===0x17?xmm[reg]>>64n:xmm[reg];
   physical.forEach((p,i)=>{cpu.mem[p]=Number((v>>BigInt(i*8))&255n);});
  }
  return;
 }
 let b=mem?0n:(ext===0x2a||gprMove(ext,rep,override))?readInt(rm,intBits):xmm[rm];
 if(mem)for(let i=0;i<bytes;i++)b|=BigInt(cpu.mem[location(i,false)])<<BigInt(i*8);
 if(gprMove(ext,rep,override)||qwordLoad(ext,rep,override)){xmm[reg]=b&low;return;}
 if(signMask(ext,rep,override)){
  const w=BigInt(ext===0xd7?8:override?64:32);
  let mask=0n;
  for(let i=0n;i<128n/w;i++)mask|=((b>>(i*w+w-1n))&1n)<<i;
  writeInt(reg,mask,32);return;
 }
 if(toInteger(ext)){
  const mx=cpu.mxcsr??0x1f80;
  const {raw,flags}=floatOp.toInteger(b&low,bytes*8,intBits,ext===0x2c,mx);
  commitExceptions(cpu,mx,flags);
  writeInt(reg,raw);return;
 }
 const a=xmm[reg];
 if(estimate.has(ext)){
  let out=scalar?a&~0xffffffffn:0n;
  for(let i=0n;i<(scalar?32n:128n);i+=32n)out|=estimate.lane(b>>i,ext)<<i;
  xmm[reg]=out;return;
 }
 if(packedInt.has(ext)){xmm[reg]=packedInt.run(ext,a,b);return;}
 if(laneMove(ext)){
  // Legacy MOV[HL]PS register names encode opposite halves. The 66
  // MOV[HL]PD forms were required to address memory in checkOperand.
  xmm[reg]=ext===0x12?((a&~low)|(mem?b:b>>64n)):((a&low)|((b&low)<<64n));
  return;
 }
 if(floatInterleave(ext)){xmm[reg]=interleave(a,b,override?64:32,ext===0x15);return;}
 if(interleaves[ext]){xmm[reg]=interleave(a,b,...interleaves[ext]);return;}
 if(packs[ext]){xmm[reg]=saturatingPack(a,b,...packs[ext]);return;}
 if(shuffle(ext)){
  const ctl=Number(control)&255;
  const lane=(x,k,w)=>bits(w,x>>BigInt(k*w));
  if(ext===0xc6&&override){
   xmm[reg]=lane(a,ctl&1,64)|(lane(b,(ctl>>1)&1,64)<<64n);return;
  }
  const w=rep?16:32,off=rep===0xf3?4:0;
  let out=rep===0xf3?bits(64,b):rep===0xf2?(b>>64n)<<64n:0n;
  for(let i=0;i<4;i++){
   const x=ext===0xc6&&i<2?a:b;
   out|=lane(x,off+((ctl>>(i*2))&3),w)<<BigInt((off+i)*w);
  }
  xmm[reg]=out;return;
 }
 if(widthConversion(ext)){
  const src=(override||rep===0xf2)?64:32,dst=96-src,n=rep?1:2,mx=cpu.mxcsr??0x1f80;
  const srcMask=(1n<<BigInt(src))-1n,dstMask=(1n<<BigInt(dst))-1n;
  let out=rep?a&~dstMask:0n,flags=0;
  for(let i=0;i<n;i++){
   const v=floatOp.convertWidth((b>>BigInt(src*i))&srcMask,src,dst,mx);
   out|=v.raw<<BigInt(dst*i);flags|=v.flags;
  }
  if((flags&3)&~(mx>>>7))flags&=3;
  commitExceptions(cpu,mx,flags);
  xmm[reg]=out;return;
 }
 if(variableShift[ext]){
  const [n,op]=variableShift[ext];
  xmm[reg]=shiftedLanes(a,n,op,bits(64,b));return;
 }
 if(ext===0xe6){
  const mx=cpu.mxcsr??0x1f80,expand=rep===0xf3,src=expand?32:64,dst=expand?64:32;
  let out=0n,flags=0;
  for(let i=0;i<2;i++){
   const lane=bits(src,b>>BigInt(i*src));
   const v=expand?floatOp.fromInteger(lane,32,64,mx):floatOp.toInteger(lane,64,32,override,mx);
   out|=v.raw<<BigInt(i*dst);flags|=v.flags;
  }
  if((flags&1)&&!(mx&0x80))flags&=~32;
  commitExceptions(cpu,mx,flags);
  xmm[reg]=out;return;
 }
 if(packedConversion(ext)){
  const mx=cpu.mxcsr??0x1f80,mask=0xffffffffn;
  let out=0n,flags=0;
  for(let i=0n;i<128n;i+=32n){
   const lane=(b>>i)&mask;
   const result=(rep||override)?floatOp.toInteger(lane,32,32,rep===0xf3,mx):floatOp.fromInteger(lane,32,32,mx);
   out|=result.raw<<i;flags|=result.flags;
  }
  // An unmasked invalid operation prevents the precision stage of this
  // packed conversion, even when the inexact value is in another lane.
  if((flags&1)&&!(mx&0x80))flags&=~32;
  commitExceptions(cpu,mx,flags);
  xmm[reg]=out;return;
 }
 if(ext===0x2a){
  const mx=cpu.mxcsr??0x1f80,width=rep===0xf2?64:32;
  const {raw,flags}=floatOp.fromInteger(b,intBits,width,mx);
  commitExceptions(cpu,mx,flags);
  xmm[reg]=(a&~((1n<<BigInt(width))-1n))|raw;return;
 }
 if(scalar&&ext===0x10){xmm[reg]=(mem?0n:a&~low)|(b&low);return;}
 if(comparison(ext)){
  const mx=cpu.mxcsr??0x1f80;
  const {eflags,flags}=floatOp.compare(a&low,b&low,bytes*8,ext===0x2f,mx);
  commitExceptions(cpu,mx,flags);
  cpu.z=!!(eflags&64);cpu.pf=!!(eflags&4);cpu.cf=!!(eflags&1);
  cpu.af=cpu.of=cpu.sf=false;return;
 }
 if(maskComparison(ext)){
  // Legacy compare uses only the low three imm8 bits.
  const predicate=Number(control)&7,signal=(predicate&3)===1||(predicate&3)===2;
  const width=(override||rep===0xf2)?64:32,w=BigInt(width),mask=(1n<<w)-1n,mx=cpu.mxcsr??0x1f80;
  let out=scalar?a&~mask:0n,flags=0;
  for(let i=0n;i<(scalar?w:128n);i+=w){
   const result=floatOp.compare((a>>i)&mask,(b>>i)&mask,width,signal,mx);
   const equal=result.eflags===0x40,less=result.eflags===1,unordered=result.eflags===0x45;
   if([equal,less,equal||less,unordered,!equal,!less,!(equal||less),!unordered][predicate])out|=mask<<i;
   flags|=result.flags;
  }
  commitExceptions(cpu,mx,flags);
  xmm[reg]=out;return;
 }
 if(arithmetic.has(ext)){
  const width=(override||rep===0xf2)?64:32,w=BigInt(width),mask=(1n<<w)-1n,mx=cpu.mxcsr??0x1f80;
  let out=scalar?a&~mask:0n,flags=0;
  for(let i=0n;i<(scalar?w:128n);i+=w){
   const result=floatOp((a>>i)&mask,(b>>i)&mask,width,ext,mx);out|=result.raw<<i;flags|=result.flags;
  }
  commitExceptions(cpu,mx,flags);
  xmm[reg]=out;return;
 }
 const dst=({0x6f:()=>b,0x10:()=>b,0x28:()=>b,0xef:()=>a^b,0x57:()=>a^b,0xdb:()=>a&b,0x54:()=>a&b,0xeb:()=>a|b,0x56:()=>a|b,0xdf:()=>~a&b,0x55:()=>~a&b})[ext];
 if(dst){xmm[reg]=bits(128,dst());return;}
 const width=({0xfc:8,0xfd:16,0xfe:32,0xd4:64,0xf8:8,0xf9:16,0xfa:32,0xfb:64,
  0x74:8,0x75:16,0x76:32,0x64:8,0x65:16,0x66:32,0xda:8,0xde:8,0xea:16,0xee:16})[ext];
 if(!width)throw Error('Unsupported packed XMM operation');
 const w=BigInt(width),mask=(1n<<w)-1n;let out=0n;
 for(let i=0n;i<128n;i+=w){
  const x=(a>>i)&mask,y=(b>>i)&mask;
  let r;
  if(ext>=0x74&&ext<=0x76)r=x===y?mask:0n;
  else if(ext>=0x64&&ext<=0x66)r=BigInt.asIntN(width,x)>BigInt.asIntN(width,y)?mask:0n;
  else if([0xda,0xde,0xea,0xee].includes(ext)){
   const [u,v]=width===16?[BigInt.asIntN(16,x),BigInt.asIntN(16,y)]:[x,y];
   r=((ext===0xda||ext===0xea)?u<v:u>v)?x:y;
  }else r=ext>=0xf8&&ext<=0xfb?x-y:x+y;
  out|=(r&mask)<<i;
 }
 xmm[reg]=out;
}
function commitExceptions(cpu,mx,flags){
 const unmasked=flags&~(mx>>>7)&63;
 if(unmasked){
  if(cpu.cr[4]&1024){cpu.mxcsr=mx|flags;throw Object.assign(Error('Unmasked SSE arithmetic exception'),{guestSimd:19});}
  throw Object.assign(Error('OS has not enabled SIMD exception delivery'),{guestSimd:6});
 }
 cpu.mxcsr=mx|flags;
}
module.exports={supported,size,run,isStore,checkOperand,gprMove,immediate,immediateShift,checkShiftPrefixes,runImmediateShift,checkDataPackPrefixes,checkLanePrefixes,isFence,checkFence,requireSse};
