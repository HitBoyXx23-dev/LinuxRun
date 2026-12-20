// Protected-format legacy FNSAVE/FRSTOR. TOP indexes logical payloads;
// the two-bit legacy tag word instead indexes physical registers.
const env=require('./x87env');
const map94={size:94,reg:14,sw:2,tw:4,ip:6,cs:8,dp:10,ds:12};
const map108={size:108,reg:28,sw:4,tw:8,ip:12,cs:16,op:18,dp:20,ds:24};
exports.kind=(op,m)=>(op===0xdd||op===0xd9)&&m<192&&[4,6].includes((m>>>3)&7)?((m>>>3)&7)+(op===0xd9?16:0):0;
exports.size=(wide,kind)=>kind&16?(wide?28:14):wide?108:94;
function fullTag(b,physical,top){
 if(!b||!(b[4]&(1<<physical)))return 3;
 const at=32+16*((physical-top)&7);
 const exp=b.readUInt16LE(at+8)&0x7fff,sig=b.readBigUInt64LE(at);
 if(!exp&&sig===0n)return 1;
 return exp!==0&&exp!==0x7fff&&(sig>>63n)?0:2;
}
exports.run=(cpu,kind,wide,bus,real=false)=>{
 const layout=wide?map108:map94;
 const {reg,sw,tw,ip,cs,op,dp,ds}=layout;
 const envOnly=!!(kind&16),size=exports.size(wide,kind);
 if((kind&7)===6){
  const b=cpu.fxLegacy,image=Buffer.alloc(size),status=env.word(cpu,false);
  if(wide)for(const o of real?[2,6,10]:[2,6,10,26])image.writeUInt16LE(0xffff,o);
  image.writeUInt16LE(env.word(cpu,true),0);image.writeUInt16LE(status,sw);
  let tags=0;
  for(let n=0;n<8;n++){
   tags|=fullTag(b,n,(status>>>11)&7)<<(2*n);
   if(!envOnly)b?.copy(image,reg+10*n,32+16*n,42+16*n);
  }
  image.writeUInt16LE(tags,tw);
  // Round-trip the pointers from FRSTOR. Live x87 FIP/FDP/FOP tracking
  // and FX/legacy pointer format conversion are not modeled here.
  const pointers=cpu.x87LegacyPointers??{};
  if(real){
   image.writeUInt16LE((pointers.ip??0)&65535,ip);
   image.writeUInt16LE((pointers.dp??0)&65535,dp);
   const i=((((pointers.ip??0)>>>16)<<12)|((pointers.op??0)&0x7ff))>>>0;
   const d=(((pointers.dp??0)>>>16)<<12)>>>0;
   if(wide){image.writeUInt32LE(i,cs);image.writeUInt32LE(d,ds);}
   else{image.writeUInt16LE(i&65535,cs);image.writeUInt16LE(d&65535,ds);}
  }else if(wide){
   image.writeUInt32LE(pointers.ip??0,ip);image.writeUInt32LE(pointers.dp??0,dp);
   image.writeUInt16LE(pointers.op??0,op);
  }else{
   image.writeUInt16LE((pointers.ip??0)&0xffff,ip);
   image.writeUInt16LE((pointers.dp??0)&0xffff,dp);
  }
  if(!real){image.writeUInt16LE(pointers.cs??0,cs);image.writeUInt16LE(pointers.ds??0,ds);}
  bus.storeBytes(image);
  if(envOnly){if(!cpu.fxLegacy)env.reset(cpu);env.loadControl(cpu,env.word(cpu,true)|63);}
  else env.reset(cpu);
  return;
 }
 const image=bus.loadBytes(size),next=envOnly&&cpu.fxLegacy?Buffer.from(cpu.fxLegacy):Buffer.alloc(160);
 const cw=(image.readUInt16LE(0)&0x1f3f)|0x40;
 const status=image.readUInt16LE(sw)&~0x8080,tags=image.readUInt16LE(tw);
 if(envOnly){env.setTop(next,(status>>>11)&7);next[4]=0;}
 next.writeUInt16LE(cw,0);
 next.writeUInt16LE(status|((status&~cw&0x3f)?0x8080:0),2);
 for(let n=0;n<8;n++){
  // Hardware treats all nonempty tag encodings as occupied and later
  // regenerates their finite/zero/special class from the actual bits.
  if(((tags>>>(2*n))&3)!==3)next[4]|=1<<n;
  if(!envOnly)image.copy(next,32+16*n,reg+10*n,reg+10*(n+1));
 }
 const pointers={ip:wide?image.readUInt32LE(ip):image.readUInt16LE(ip),
  dp:wide?image.readUInt32LE(dp):image.readUInt16LE(dp),cs:image.readUInt16LE(cs),
  ds:image.readUInt16LE(ds),op:wide?(image.readUInt16LE(op)&0x7ff):0};
 if(real){
  const i=wide?image.readUInt32LE(cs):image.readUInt16LE(cs),d=wide?image.readUInt32LE(ds):image.readUInt16LE(ds);
  pointers.ip=(image.readUInt16LE(ip)|((i>>>12)<<16))>>>0;
  pointers.dp=(image.readUInt16LE(dp)|((d>>>12)<<16))>>>0;
  pointers.op=i&0x7ff;pointers.cs=0;pointers.ds=0;
 }
 cpu.fxLegacy=next;cpu.x87LegacyPointers=pointers;
};
