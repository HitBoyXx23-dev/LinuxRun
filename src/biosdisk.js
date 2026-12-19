const fs=require('node:fs');
module.exports=CPU=>{const old=CPU.prototype.disk;CPU.prototype.disk=function(){
 const entry=this.isoBootEntry;
 // El Torito 1.0 §5.3, §6.2, fig. 9: status-only query for the boot CD.
 if(this.get8(2)===0xe0&&this.r[0]===0x4b01&&this.fd!==null&&entry){
  const offset=this.r[6],seg=this.ds,done=status=>{this.cf=!!status;this.set8(4,status);};
  if(offset+19>65536)return done(1);
  const addresses=Array.from({length:19},(_,i)=>this.addr(seg,offset+i));
  if(addresses.some(a=>a>=this.mem.length)||this.mem[addresses[0]]<19)return done(1);
  const packet=Buffer.alloc(19);
  packet[0]=19;packet[1]=entry.media;packet[2]=0xe0;
  packet.writeUInt32LE(entry.lba,4);
  packet.writeUInt16LE(entry.loadSegment,12);
  packet.writeUInt16LE(entry.sectors,14);
  addresses.forEach((a,i)=>{this.mem[a]=packet[i];});
  return done(0);
 }
 if(this.get8(2)!==0x80)return old.call(this);const d=this.hdd,fn=this.get8(4);const done=(status=0)=>{this.cf=!!status;this.set8(4,status)};if(!d)return done(1);if(fn===0)return done();if(fn===0x41&&this.r[3]===0x55aa){this.r[3]=0xaa55;this.r[1]=1;this.set8(4,0x30);this.cf=false;return}if(fn!==0x42&&fn!==0x43)return done(1);const a=this.addr(this.ds,this.r[6]);if(a+16>this.mem.length||this.mem[a]!==16||this.mem[a+1])return done(1);const n=this.mem.readUInt16LE(a+2),off=this.mem.readUInt16LE(a+4),dest=this.addr(this.mem.readUInt16LE(a+6),off),lba=this.mem.readBigUInt64LE(a+8);if(!n||n>127||off+n*512>65536||dest+n*512>this.mem.length||lba+BigInt(n)>BigInt(d.blocks))return done(4);try{const transfer=fn===0x42?fs.readSync:fs.writeSync;if(transfer(d.fd,this.mem,dest,n*512,Number(lba)*512)!==n*512)return done(0x20);if(fn===0x43&&(this.get8(0)&1)){const check=Buffer.alloc(n*512);if(fs.readSync(d.fd,check,0,check.length,Number(lba)*512)!==check.length||!check.equals(this.mem.subarray(dest,dest+check.length)))return done(0x10)}done()}catch{done(0x20)}}};
