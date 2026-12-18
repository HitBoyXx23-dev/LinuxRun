// Legacy 32-bit, supervisor-only, 4 KiB page translation.
module.exports=CPU=>{
 CPU.prototype.translate=function(linear,write=false){linear>>>=0;if(!(this.cr?.[0]&0x80000000))return linear;if(this.cr[4]&32)return this.translatePAE(linear,write);const fault=reason=>{this.cr[2]=linear;throw Object.assign(Error('Page fault: '+reason+' at '+linear.toString(16)),{guestPageFault:true,errorCode:(write?2:0)|(reason.includes('write protected')?1:reason.includes('reserved')?9:0)})};const entry=a=>{if(a+4>this.mem.length)fault('table outside RAM');return this.mem.readUInt32LE(a)};const da=((this.cr[3]&0xfffff000)>>>0)+(linear>>>22)*4,d=entry(da);if(!(d&1))fault('directory not present');if(d&128)throw Error('Large pages unsupported');const ta=((d&0xfffff000)>>>0)+((linear>>>12)&1023)*4,t=entry(ta);if(!(t&1))fault('page not present');if(write&&(this.cr[0]&0x10000)&&(!(d&2)||!(t&2)))fault('write protected');const p=((t&0xfffff000)>>>0)+(linear&4095);if(p>=this.mem.length)fault('physical address outside RAM');this.mem.writeUInt32LE((d|32)>>>0,da);this.mem.writeUInt32LE((t|32|(write?64:0))>>>0,ta);return p;};
 CPU.prototype.translatePAE=function(linear,write=false){
 const fault=reason=>{this.cr[2]=linear;throw Object.assign(Error('Page fault: '+reason+' at '+linear.toString(16)),{guestPageFault:true,errorCode:(write?2:0)|(reason.includes('write protected')?1:reason.includes('reserved')?9:0)})};
 const entry=a=>{if(a+8>this.mem.length)fault('table outside RAM');const v=this.mem.readBigUInt64LE(a);if(v>>52n)fault('reserved bits');if(!(v&1n))fault('not present');return v};
 const base=v=>Number(v&0x000ffffffffff000n);
 const pdp=entry(((this.cr[3]&0xffffffe0)>>>0)+(linear>>>30)*8);
 const da=base(pdp)+((linear>>>21)&511)*8,d=entry(da);
 const large=!!(d&128n);let ta,t,p;
 if(large){if(d&0x1fe000n)fault('reserved large page bits');p=Number(d&0x000fffffffe00000n)+(linear&0x1fffff);}
 else{ta=base(d)+((linear>>>12)&511)*8;t=entry(ta);p=base(t)+(linear&4095);}
 if(write&&(this.cr[0]&0x10000)&&(!(d&2n)||(!large&&!(t&2n))))fault('write protected');
 if(p>=this.mem.length)fault('physical address outside RAM');
 this.mem.writeBigUInt64LE(d|32n|(large&&write?64n:0n),da);
 if(!large)this.mem.writeBigUInt64LE(t|32n|(write?64n:0n),ta);
 return p;
 };
 CPU.prototype.linearRead=function(a,n){let v=0;for(let i=0;i<n;i++){const p=this.translate(a+i);if(p>=this.mem.length)throw Error('Read outside RAM');v|=this.mem[p]<<(8*i)}return v>>>0};
 CPU.prototype.linearWrite=function(a,n,v){const ps=Array.from({length:n},(_,i)=>this.translate(a+i,true));if(ps.some(p=>p>=this.mem.length))throw Error('Write outside RAM');ps.forEach((p,i)=>this.mem[p]=(v>>>(8*i))&255)};
};
