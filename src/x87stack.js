// Restricted x87 stack and scalar arithmetic; unsupported encodings are explicit.
const {INT,SIGN,MASK,normalize,classify,QUIET,binary,fromIEEE,toIEEE,toInteger,compare,unary,remainder}=require('./x87format');
const x87env=require('./x87env');
const INDEFINITE=(0xffffn<<64n)|INT|QUIET;
// Positive ext80 constants. RC down and toward-zero select the lower
// significand; RC up selects the upper. PC is deliberately not consulted.
const constants=[
 [0x3fff,INT,0,0],                       // FLD1
 [0x4000,0xd49a784bcd1b8afen,0,1],      // FLDL2T
 [0x3fff,0xb8aa3b295c17f0bbn,1,1],      // FLDL2E
 [0x4000,0xc90fdaa22168c234n,1,1],      // FLDPI
 [0x3ffd,0x9a209a84fbcff798n,1,1],      // FLDLG2
 [0x3ffe,0xb17217f7d1cf79abn,1,1],      // FLDLN2
 [0,0n,0,0]                             // FLDZ
];
const denormalIEEE=(raw,width)=>(raw&(width===4?0x7f800000n:0x7ff0000000000000n))===0n &&
 (raw&(width===4?0x7fffffn:0xfffffffffffffn))!==0n;
const arithmetic=['add','multiply',null,null,'subtract','reverseSubtract','divide','reverseDivide'];
function memory(op,group){
 const intWidth=op===0xdb?4:op===0xdd?8:op===0xdf?2:0;
 if(intWidth&&group===1)return {width:intWidth,kind:'storeInt',pop:true,truncate:true};
 if((op===0xdb||op===0xdf)&&(group===2||group===3))return {width:intWidth,kind:'storeInt',pop:group===3};
 if(op===0xdf&&group===7)return {width:8,kind:'storeInt',pop:true};
 if(op===0xd9&&group===5)return {width:2,kind:'ldcw'};
 if(op===0xd9||op===0xdd){
  const width=op===0xd9?4:8;
  if(group===0)return {width,kind:'load'};
  if(group===2||group===3)return {width,kind:group===2?'store':'storePop'};
 }
 if(op===0xdb&&(group===5||group===7))return {width:10,kind:group===5?'load':'storePop'};
 if(op===0xdb&&group===0)return {width:4,kind:'loadInt'};
 if(op===0xdf&&(group===0||group===5))return {width:group===0?2:8,kind:'loadInt'};
 if([0xd8,0xda,0xdc,0xde].includes(op)&&(group===2||group===3))
  return {width:op===0xdc?8:op===0xde?2:4,kind:'compare',ordered:true,pops:group===3?1:0,integer:op===0xda||op===0xde};
 if(arithmetic[group]&&[0xd8,0xdc,0xda,0xde].includes(op))
  return {width:op===0xdc?8:op===0xde?2:4,kind:'arithmetic',operation:arithmetic[group],integer:op===0xda||op===0xde};
 return null;
}
function compareRegister(op,modrm){
 if(modrm<192)return null;
 const group=(modrm>>>3)&7;
 if((op===0xde&&modrm===0xd9)||(op===0xda&&modrm===0xe9))
   return {ordered:op===0xde,pops:2};
 if(op===0xd9&&modrm===0xe4)return {ordered:true,pops:0,zero:true};
 if([0xd8,0xdc].includes(op)&&(group===2||group===3))
   return {ordered:true,pops:group===3?1:0};
 if(op===0xde&&group===2)return {ordered:true,pops:1};
 if(op===0xdd&&(group===4||group===5))return {ordered:false,pops:group===5?1:0};
 if((op===0xdb||op===0xdf)&&(group===5||group===6))
   return {ordered:group===6,pops:op===0xdf?1:0,eflags:true};
 return null;
}
function stack(cpu,op,modrm,mem){
 const spec=modrm<192&&mem?memory(op,(modrm>>>3)&7):null;
 const group=(modrm>>>3)&7;
 const registerArithmetic=modrm>=192&&[0xd8,0xdc,0xde].includes(op)&&arithmetic[group];
 const regCompare=compareRegister(op,modrm);
 const conditionalMove=(op===0xda||op===0xdb)&&modrm>=0xc0&&modrm<=0xdf;
 const examine=op===0xd9&&modrm===0xe5;
 if(!spec&&!regCompare&&!registerArithmetic&&!conditionalMove&&!examine&&!((op===0xd9&&((modrm>=0xc0&&modrm<=0xcf)||(modrm>=0xe8&&modrm<=0xee)||[0xd0,0xe0,0xe1,0xf5,0xf6,0xf7,0xf8,0xfa,0xfc].includes(modrm)))||
      (op===0xdd&&((modrm>=0xc0&&modrm<=0xc7)||(modrm>=0xd0&&modrm<=0xdf)))))return false;
 // FNOP is a waiting opcode: the decoder already handled #NM/#MF.
 if(op===0xd9&&modrm===0xd0)return true;
 if(!cpu.fxLegacy)x87env.reset(cpu);
 const b=cpu.fxLegacy,i=modrm&7,flags=b.readUInt16LE(2),top=(flags>>>11)&7;
 const at=n=>32+n*16,tag=n=>1<<((top+n)&7),empty=n=>!(b[4]&tag(n));
 const raw=n=>b.readBigUInt64LE(at(n))|(BigInt(b.readUInt16LE(at(n)+8))<<64n);
 const read=n=>{
  if(empty(n))throw Error('Unsupported x87 stack underflow');
  return raw(n);
 };
 const write=(n,value)=>{b.writeBigUInt64LE(value&MASK,at(n));b.writeUInt16LE(Number((value>>64n)&0xffffn),at(n)+8);};
 const clearC1=()=>b.writeUInt16LE(b.readUInt16LE(2)&~0x200,2);
 const pushRaw=value=>{
  const next=(top+7)&7;
  x87env.setTop(b,next);b[4]|=1<<next;write(0,value);
 };
 const push=value=>{
  if(!empty(-1)){if(x87env.stackFault(cpu,true))return;value=INDEFINITE;}
  else clearC1();
  pushRaw(value);
 };
 const pop=(count=1)=>{
  for(let n=0;n<count;n++)b[4]&=~tag(n);
  x87env.setTop(b,(top+count)&7);
 };
 const arithmeticUnderflow=(dest,popping=false)=>{
  if(x87env.stackFault(cpu,false))return;
  write(dest,INDEFINITE);b[4]|=tag(dest);
  if(popping)pop();
 };
 if(conditionalMove){
  // Resolve both tags before evaluating flags, even if the move is not taken.
  if(empty(0)||empty(i)){arithmeticUnderflow(0);return true;}
  const condition=Boolean([cpu.cf,cpu.z,cpu.cf||cpu.z,cpu.pf][group&3]);
  if(condition===(op===0xda))write(0,raw(i));
  return true;
 }
 if(examine){
  const a=raw(0),mant=a&MASK,exponent=Number((a>>64n)&0x7fffn);
  const cls=empty(0)?0x4100:exponent===0?(mant?0x4400:0x4000):
   !(mant&INT)?0:exponent===0x7fff?(mant===INT?0x0500:0x0100):0x0400;
  b.writeUInt16LE((flags&~0x4700)|cls|(a&SIGN?0x0200:0),2);
  return true;
 }
 const compareUnderflow=spec=>{
  const pending=x87env.stackFault(cpu,false);
  // Empty-stack comparisons report unordered even if invalid is unmasked;
  // unlike a masked fault, the pending unmasked path does not pop.
  if(spec.eflags){cpu.z=cpu.pf=cpu.cf=true;cpu.of=cpu.sf=cpu.af=false;}
  else b.writeUInt16LE(b.readUInt16LE(2)|0x4500,2);
  if(!pending&&spec.pops)pop(spec.pops);
 };
 const compareWith=(source,spec,denormal=false)=>{
  const {relation,flags:priority}=compare(read(0),source,spec.ordered);
  const exceptions=priority||(denormal?2:0),cw=b.readUInt16LE(0);
  const deferredDenormal=denormal&&exceptions===2&&!(cw&2);
  if(!deferredDenormal&&x87env.record(cpu,exceptions)){
   if(spec.eflags)cpu.of=cpu.sf=cpu.af=false;
   return;
  }
  const unordered=relation==='unordered',z=unordered||relation==='equal',cf=unordered||relation==='less';
  let sw=(flags&~0x200)|exceptions;
  if(spec.eflags){
   cpu.z=z;cpu.pf=unordered;cpu.cf=cf;cpu.of=cpu.sf=cpu.af=false;
  }else sw=(sw&~0x4500)|(z?0x4000:0)|(unordered?0x400:0)|(cf?0x100:0);
  b.writeUInt16LE(sw|(deferredDenormal?0x8080:0),2);
  if(spec.pops&&!deferredDenormal)pop(spec.pops);
 };
 if(regCompare){
  if(empty(0)||(!regCompare.zero&&empty(i)))compareUnderflow(regCompare);
  else compareWith(regCompare.zero?0n:read(i),regCompare);
  return true;
 }
 const operate=(dest,lhs,rhs,kind)=>{
  const cw=b.readUInt16LE(0),result=binary(lhs,rhs,kind,cw);
  if(x87env.record(cpu,result.flags))return false;
  write(dest,result.raw);
  b.writeUInt16LE((flags&~0x200)|result.flags|(result.increment?0x200:0),2);
  return true;
 };
 if(spec){
  const {width,kind}=spec;
  if(kind==='ldcw'){x87env.loadControl(cpu,Number(mem.load(width)));return true;}
  if(kind==='load'){
   const raw=mem.load(width);
   if(!empty(-1)){push(INDEFINITE);return true;}
   const value=width===10?raw:fromIEEE(raw,width);
   const kind=classify(value);
   if(width!==10&&kind==='snan'){
    if(x87env.record(cpu,1))return true;
    push(value|QUIET);b.writeUInt16LE(b.readUInt16LE(2)|1,2);
   }else {
    push(value);
    if(width!==10&&denormalIEEE(raw,width)){
     const cw=b.readUInt16LE(0);
     b.writeUInt16LE(b.readUInt16LE(2)|2|(cw&2?0:0x8080),2);
    }
   }
   return true;
  }
  if(kind==='loadInt'){push(normalize(BigInt.asIntN(width*8,mem.load(width)),0));return true;}
  if(kind==='arithmetic'||kind==='compare'){
   const raw=mem.load(width);
   if(empty(0)){
    if(kind==='compare')compareUnderflow(spec);
    else arithmeticUnderflow(0);
    return true;
   }
   const denormal=!spec.integer&&denormalIEEE(raw,width);
   const source=spec.integer?normalize(BigInt.asIntN(width*8,raw),0):fromIEEE(raw,width);
   if(kind==='compare')compareWith(source,spec,denormal);
   else if(denormal){
    const lhs=read(0),state=classify(lhs),cw=b.readUInt16LE(0);
    // NaNs and a denormal divided by signed zero take precedence over DE.
    if(state==='qnan'||state==='snan'||(state==='zero'&&spec.operation==='reverseDivide'))
     operate(0,lhs,source,spec.operation);
    else if(!(cw&2))
     b.writeUInt16LE((flags&~0x200)|0x8082,2);
    else {
     const result=binary(lhs,source,spec.operation,cw);
     write(0,result.raw);
     b.writeUInt16LE((flags&~0x200)|2|result.flags|
      (result.increment?0x200:0)|(result.flags&~cw?0x8080:0),2);
    }
   }else operate(0,read(0),source,spec.operation);
   return true;
  }
  const cw=b.readUInt16LE(0);
  if(empty(0)&&(kind==='store'||kind==='storePop'||kind==='storeInt')){
   if(cw&1){
    const maskedValue=kind==='storeInt'?(1n<<BigInt(width*8-1)):
      width===10?INDEFINITE:width===8?0xfff8000000000000n:0xffc00000n;
    mem.store(width,maskedValue);
   }
   if(!x87env.stackFault(cpu,false)&&(kind==='storePop'||spec.pop))pop();
   return true;
  }
  const value=read(0);
  const result=kind==='storeInt'?toInteger(value,width,spec.truncate?3:(cw>>>10)&3):
    width===10?{raw:value,flags:0,increment:false}:toIEEE(value,width,(cw>>>10)&3);
  const unmasked=result.flags&~cw;
  // Only these IEEE float stores implement deferred precision/range traps.
  const ieeeStore=kind!=='storeInt'&&width!==10;
  const rangeTrap=ieeeStore?(unmasked&8?8:result.tiny&&!(cw&16)?16:0):0;
  if(rangeTrap){
   mem.checkStore(width);
   b.writeUInt16LE((flags&~0x200)|rangeTrap|0x8080,2);
   return true;
  }
  if(unmasked&~(ieeeStore?32:0))throw Error('Unsupported unmasked x87 store exception');
  mem.store(width,result.raw);
  b.writeUInt16LE((flags&~0x200)|result.flags|(result.increment?0x200:0)|(unmasked?0x8080:0),2);
  if(kind==='storePop'||spec.pop)pop();
  return true;
 }
 if(op===0xd9){
  if(modrm===0xf6||modrm===0xf7){
   clearC1();x87env.setTop(b,(top+(modrm===0xf7?1:7))&7);
  }else if(modrm===0xf5||modrm===0xf8){
   if(empty(0)||empty(1)){arithmeticUnderflow(0);return true;}
   const r=remainder(read(0),read(1),modrm===0xf5);
   if(x87env.record(cpu,r.flags))return true;
   write(0,r.raw);
   let status=flags|r.flags;
   if(r.partial)status|=0x400;
   else if(r.quotient!==undefined)status=(status&~0x4700)|((r.quotient&4)?0x100:0)|((r.quotient&2)?0x4000:0)|((r.quotient&1)?0x200:0);
   b.writeUInt16LE(status,2);
  }else if(modrm===0xfa||modrm===0xfc){
   if(empty(0)){arithmeticUnderflow(0);return true;}
   const result=unary(read(0),modrm===0xfa?'sqrt':'round',b.readUInt16LE(0));
   if(x87env.record(cpu,result.flags))return true;
   write(0,result.raw);
   b.writeUInt16LE((flags&~0x200)|result.flags|(result.increment?0x200:0),2);
  }else if(modrm>=0xe8&&modrm<=0xee){
   const [exponent,lower,nearest,upper]=constants[modrm-0xe8],rc=(b.readUInt16LE(0)>>>10)&3;
   push((BigInt(exponent)<<64n)|(lower+BigInt(rc===0?nearest:rc===2?upper:0)));
  }else if(modrm===0xe0||modrm===0xe1){
   if(empty(0)){arithmeticUnderflow(0);return true;}
   const a=read(0);clearC1();write(0,modrm===0xe0?a^SIGN:a&~SIGN);
  }
  else if(modrm<0xc8){
   // Empty source is detected before an occupied push destination.
   if(empty(i)){if(!x87env.stackFault(cpu,false))pushRaw(INDEFINITE);}
   else push(read(i));
  }else{
   const a=empty(0),v=empty(i);
   if(a||v){if(x87env.stackFault(cpu,false))return true;}
   else clearC1();
   const lhs=a?INDEFINITE:read(0),rhs=v?INDEFINITE:read(i);
   write(0,rhs);write(i,lhs);b[4]|=tag(0)|tag(i);
  }
 }else if(op===0xdd){
  if(modrm<=0xc7){clearC1();b[4]&=~tag(i);}
  else{
   if(empty(0)){arithmeticUnderflow(i,modrm>=0xd8);return true;}
   clearC1();
   const v=read(0);write(i,v);b[4]|=tag(i);
   if(modrm>=0xd8)pop();
  }
 }else{
  const dest=op===0xd8?0:i,source=op===0xd8?i:0;
  const operation=arithmetic[op!==0xd8&&group>=4?group^1:group];
  if(empty(dest)||empty(source)){arithmeticUnderflow(dest,op===0xde);return true;}
  if(operate(dest,read(dest),read(source),operation)&&op===0xde)pop();
 }
 return true;
}
module.exports=stack;
module.exports.memory=memory;
