// Legacy 32-bit and PAE translation. Implicit descriptor accesses can
// override the normal CPL-derived user qualifier.
module.exports=CPU=>{
 CPU.prototype.translate=function(linear,write=false,execute=false,user=(this.cs&3)===3){
  linear>>>=0;if(!(this.cr?.[0]&0x80000000))return linear;
  if(this.cr[4]&32)return this.translatePAE(linear,write,execute,user);
  const fault=(reason,flags=0)=>{
   this.cr[2]=linear;
   throw Object.assign(Error('Page fault: '+reason+' at '+linear.toString(16)),{guestPageFault:true,errorCode:(write?2:0)|(user?4:0)|flags});
  };
  const entry=a=>{if(a+4>this.mem.length)fault('table outside RAM');return this.mem.readUInt32LE(a);};
  const da=((this.cr[3]&0xfffff000)>>>0)+(linear>>>22)*4,d=entry(da);
  if(!(d&1))fault('directory not present');
  const large=!!(d&128);let ta,t,p;
  if(large){
   if(!(this.cr[4]&16)||(d&0x003fe000))fault('reserved large page bits',9);
   p=((d&0xffc00000)>>>0)+(linear&0x003fffff);
  }else{
   ta=((d&0xfffff000)>>>0)+((linear>>>12)&1023)*4;t=entry(ta);
   if(!(t&1))fault('page not present');
   p=((t&0xfffff000)>>>0)+(linear&4095);
  }
  if(user&&(!(d&4)||(!large&&!(t&4))))fault('supervisor page',1);
  if(write&&(user||this.cr[0]&0x10000)&&(!(d&2)||(!large&&!(t&2))))fault('write protected',1);
  if(p>=this.mem.length)fault('physical address outside RAM');
  this.mem.writeUInt32LE((d|32|(large&&write?64:0))>>>0,da);
  if(!large)this.mem.writeUInt32LE((t|32|(write?64:0))>>>0,ta);
  return p;
 };
 CPU.prototype.translatePAE=function(linear,write=false,execute=false,user=(this.cs&3)===3){
 const nxe=!!((this.efer??0n)&0x800n),nx=1n<<63n;
 const fault=(reason,status=0)=>{this.cr[2]=linear;throw Object.assign(Error('Page fault: '+reason+' at '+linear.toString(16)),{guestPageFault:true,errorCode:(write?2:0)|(user?4:0)|(execute&&nxe?16:0)|status})};
 const entry=a=>{if(a+8>this.mem.length)fault('table outside RAM');const v=this.mem.readBigUInt64LE(a);if(!(v&1n))fault('not present');return v};
 const base=v=>Number(v&0x000ffffffffff000n);
 const pdp=entry(((this.cr[3]&0xffffffe0)>>>0)+(linear>>>30)*8);
 const da=base(pdp)+((linear>>>21)&511)*8,d=entry(da);
 if(pdp>>52n)fault('reserved PDPTE bits',9);
 const valid=e=>{if((e&~(nxe?nx:0n))>>52n)fault('reserved bits',9);};
 valid(d);const large=!!(d&128n);let ta,t,p;
 if(large){if(d&0x1fe000n)fault('reserved large page bits',9);p=Number(d&0x000fffffffe00000n)+(linear&0x1fffff);}
 else{ta=base(d)+((linear>>>12)&511)*8;t=entry(ta);valid(t);p=base(t)+(linear&4095);}
 if(user&&(!(d&4n)||(!large&&!(t&4n))))fault('supervisor page',1);
 if(execute&&nxe&&((d|(t??0n))&nx))fault('execute disabled',1);
 if(write&&(user||this.cr[0]&0x10000)&&(!(d&2n)||(!large&&!(t&2n))))fault('write protected',1);
 if(p>=this.mem.length)fault('physical address outside RAM');
 this.mem.writeBigUInt64LE(d|32n|(large&&write?64n:0n),da);
 if(!large)this.mem.writeBigUInt64LE(t|32n|(write?64n:0n),ta);
 return p;
 };
 // The non-paged address is already the physical address. Keep the
 // byte-wise, translate-before-write path for paging and boundary wrapping.
 CPU.prototype.linearRead=function(a,n,execute=false,user){
  if(!(this.cr?.[0]&0x80000000)){
   const p=a>>>0;
   if(p+n<=this.mem.length){
    if(n===1)return this.mem[p];
    if(n===2)return this.mem.readUInt16LE(p);
    if(n===4)return this.mem.readUInt32LE(p);
   }
  }
  let v=0;for(let i=0;i<n;i++){const p=this.translate(a+i,false,execute,user);if(p>=this.mem.length)throw Error('Read outside RAM');v|=this.mem[p]<<(8*i);}
  return v>>>0;
 };
 CPU.prototype.linearWrite=function(a,n,v,user){
  if(!(this.cr?.[0]&0x80000000)){
   const p=a>>>0;
   if(p+n<=this.mem.length){
    if(n===1){this.mem[p]=v;return;}
    if(n===2){this.mem.writeUInt16LE(v&65535,p);return;}
    if(n===4){this.mem.writeUInt32LE(v>>>0,p);return;}
   }
  }
  const ps=Array.from({length:n},(_,i)=>this.translate(a+i,true,false,user));
  if(ps.some(p=>p>=this.mem.length))throw Error('Write outside RAM');
  ps.forEach((p,i)=>this.mem[p]=(v>>>(8*i))&255);
 };
};
