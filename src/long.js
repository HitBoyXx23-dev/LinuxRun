// IA-32e paging and EFER state.
module.exports=CPU=>{
const msrFault=message=>Object.assign(Error(message),{msrFault:true});
const stored=new Set([0xc0000081,0xc0000082,0xc0000083,0xc0000084,0xc0000100,0xc0000101,0xc0000102]);
CPU.prototype.readMSR=function(index){if(stored.has(index))return this.msrState?.get(index)??0n;if(index!==0xc0000080)throw msrFault('Unsupported MSR');return (this.efer||0n)|(this.longActive()?0x400n:0n)};
CPU.prototype.longActive=function(){return !!((this.efer||0n)&0x100n)&&!!(this.cr?.[0]&0x80000000)&&!!(this.cr?.[4]&32)};
CPU.prototype.writeMSR=function(index,value){if(stored.has(index)){value=BigInt.asUintN(64,value);if([0xc0000082,0xc0000083,0xc0000100,0xc0000101,0xc0000102].includes(index)&&BigInt.asUintN(64,BigInt.asIntN(48,value))!==value)throw msrFault("Noncanonical MSR address");if(index===0xc0000084)value&=0xffffffffn;(this.msrState??=new Map()).set(index,value);return;}if(index!==0xc0000080||value&~0xd00n)throw msrFault('Unsupported MSR value');if(this.cr?.[0]&0x80000000 && ((value^(this.efer||0n))&0x100n))throw msrFault('Cannot change LME with paging enabled');this.efer=value&0x900n};
// 4-level IA-32e paging, without SMEP, SMAP, protection keys or LA57.
CPU.prototype.translate64=function(address,write=false,execute=false,user=(this.cs&3)===3){
 const nxe=!!((this.efer??0n)&0x800n),nx=1n<<63n;
 const a=BigInt.asUintN(64,BigInt(address));
 if(BigInt.asUintN(64,BigInt.asIntN(48,a))!==a)
  throw Object.assign(Error('General protection fault: noncanonical address'),{guestSimd:13,errorCode:0});
 const access=(write?2:0)|(user?4:0)|(execute&&nxe?16:0);
 const fault=(reason,status=0)=>{
  this.cr[2]=Number(a&0xffffffffn);this.cr2Full=a;
  throw Object.assign(Error('Page fault: '+reason),{guestPageFault:true,errorCode:access|status});
 };
 let base=BigInt(this.cr[3]>>>0)&~4095n;
 const entries=[];
 let physical,readWrite=true,allowUser=true,noExecute=false;
 for(const shift of [39n,30n,21n,12n]){
  const pos=Number(base+((a>>shift)&511n)*8n);
  if(pos+8>this.mem.length)fault('table outside RAM');
  const e=this.mem.readBigUInt64LE(pos);
  if(!(e&1n))fault('not present');
  if((e&~(nxe?nx:0n))>>52n)fault('reserved bits',9);
  noExecute ||= !!(e&nx);
  readWrite &&= !!(e&2n);
  allowUser &&= !!(e&4n);
  entries.push([pos,e]);
  base=e&0x000ffffffffff000n;
  if(shift===39n&&(e&128n))fault('reserved large page',9);
  if(shift===12n||((shift===30n||shift===21n)&&(e&128n))){
   const mask=(1n<<shift)-1n;
   if(shift!==12n&&(base&mask&~4096n))fault('reserved large page bits',9);
   physical=(base&~mask)|(a&mask);
   break;
  }
 }
 // Entry validity is established before checking accumulated permissions.
 if(user&&!allowUser)fault('supervisor page',1);
 if(write&&!readWrite&&(user||this.cr[0]&0x10000))fault('write protected',1);
 if(execute&&noExecute)fault('execute disabled',1);
 if(physical>=BigInt(this.mem.length))fault('physical outside RAM');
 // No modeled A/D writes on denial. Real hardware may set A during a faulting walk.
 entries.forEach(([pos,e],i)=>this.mem.writeBigUInt64LE(e|32n|(write&&i===entries.length-1?64n:0n),pos));
 return Number(physical);
};
const old=CPU.prototype.translate;
CPU.prototype.translate=function(a,w=false,x=false,user){
 return this.longActive()?this.translate64(a,w,x,user):old.call(this,a,w,x,user);
};

};
