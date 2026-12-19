const xmmOps=require('./xmmops');
const stream=require('./sse-stream');
const mmx=require('./mmxstate'),x87Bus=require('./x87bus');
const fxState=require('./fxstate');
const compare8=require('./cmpxchg8'),{decode32,check32}=require('./realaddr');
// Dedicated real-mode 0F C7 /1 wrapper; all other instructions fall through.
module.exports=CPU=>{
 const prior=CPU.prototype.step,segments={38:'es',46:'cs',54:'ss',62:'ds',100:'fs',101:'gs'};
 CPU.prototype.step=function(){
  if(this.cr?.[0]&1)return prior.call(this);
  const start=this.ip;
  let op=this.byte(),addressWide=false,locked=false,override=false,rep=0,seg,n=0;
  while(op===0xf0||op===0x67||op===0x66||op===0xf2||op===0xf3||segments[op]){
   if(++n>=15)throw Error('Too many prefixes');
   if(op===0x67)addressWide=true;else if(op===0xf0)locked=true;else if(op===0x66)override=true;else if(op===0xf2||op===0xf3)rep=op;else if(segments[op])seg=segments[op];
   op=this.byte();
  }
  const ext=op===0x0f?this.byte():-1;
  if(ext===0xf7&&(override||rep||locked)){
   const m=this.byte();stream.maskForm(override,rep,locked,m);
   const off=addressWide?this.wide[7]:this.r[7],segment=this[seg||'ds']??0;
   stream.maskmov(this,(m>>>3)&7,m&7,i=>{
    if(off>0xfff0)stream.fault(seg==='ss'?12:13,'MASKMOVDQU real segment limit');
    return this.addr(segment,off+i);
   });return;
  }
  xmmOps.checkDataPackPrefixes(ext,override,rep,locked);
  if(ext===0xae){
   const ip=this.ip,m=this.byte();
   if(xmmOps.isFence(m)){xmmOps.checkFence(override,rep,locked);return;}
   this.ip=ip;
  }
  xmmOps.checkLanePrefixes(ext,locked,rep,override);
  if(override&&xmmOps.immediateShift(ext)){
   xmmOps.checkShiftPrefixes(rep,locked);
   return xmmOps.runImmediateShift(this,ext,this.byte(),false,()=>this.byte());
  }
  const mm=!override&&!rep&&mmx.supported(ext);
  if(mm&&ext===0x77){
   const vector=mmx.vector(this,locked);
   if(vector){this.ip=start;this.realInterrupt(vector);return;}
   mmx.run(this,ext);return;
  }
  const simd=xmmOps.supported(ext,override,rep);
  const movnti=ext===0xc3;
  if(!movnti&&!simd&&!mm&&((ext!==0xc7&&ext!==0xae)||override||rep)){this.ip=start;return prior.call(this);}
  const m=this.byte(),mode=m>>>6,rm=m&7,sub=(m>>>3)&7;
  if(simd&&locked)throw Object.assign(Error('LOCK is invalid for SSE'),{guestSimd:6});
  if(!movnti&&!simd&&!mm&&(mode===3||(ext===0xc7?sub!==1:sub>3||locked)))throw Error('Invalid real-mode 0F '+ext.toString(16)+' operand');
  let ea;
  if(mode===3)ea=null;
  else if(addressWide)ea=decode32(this,m,seg);
  else{
   const r=this.r,usesStack=[2,3,6].includes(rm)&&!(mode===0&&rm===6);
   let off=[r[3]+r[6],r[3]+r[7],r[5]+r[6],r[5]+r[7],r[6],r[7],r[5],r[3]][rm];
   if(mode===0&&rm===6)off=this.word();else if(mode===1)off+=(this.byte()<<24)>>24;else if(mode===2)off+=this.word();
   ea={off:off&65535,seg:this[seg||(usesStack?'ss':'ds')]??0};
  }
  if(movnti){
   stream.movntiForm(override,rep,locked,!!ea);
   if(ea.off>0xfffc)stream.fault(seg==='ss'?12:13,'MOVNTI real segment limit');
   stream.movnti(this,4,BigInt(this.wide[sub]),i=>this.addr(ea.seg,ea.off+i));
   return;
  }
  if(mm){
   const vector=mmx.vector(this,locked);
   if(vector){this.ip=start;this.realInterrupt(vector);return;}
   if(ea)check32(ea.off,8);
   mmx.run(this,ext,sub,rm,ea?x87Bus(this,i=>this.addr(ea.seg,ea.off+i)):null);return;
  }
  if(simd){
   const size=xmmOps.size(ext,rep,override);
   const control=xmmOps.immediate(ext)?this.byte():0;
   xmmOps.checkOperand(ext,rep,override,mode!==3);
   if(ea)check32(ea.off,size);
   xmmOps.run(this,{ext,override,rep,control,reg:sub,rm,mem:!!ea,linear:ea?this.addr(ea.seg,ea.off):0,
    location:i=>this.addr(ea.seg,ea.off+i)});
   return;
  }
  if(ext===0xae){
   if((this.cr?.[0]&12)||(sub>=2&&!(this.cr?.[4]&512)))throw Error('SSE unavailable');
   if(sub<2&&(this.addr(ea.seg,ea.off)&15))throw Error('Unaligned FX state');
   fxState(this,sub,8,i=>{
    check32(ea.off+i,1);const address=this.addr(ea.seg,ea.off+i);
    if(address>=this.mem.length)throw Error('FX state outside RAM');
    return address;
   });return;
  }
  check32(ea.off,8);
  const addresses=Array.from({length:8},(_,i)=>this.addr(ea.seg,ea.off+i));
  if(addresses.some(a=>a>=this.mem.length))throw Error('CMPXCHG8B operand outside RAM');
  // LOCK needs no extra synchronization in this single-vCPU emulator.
  compare8(this,addresses);
 };
};
