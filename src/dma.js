// Secondary IDE bus-master DMA, synchronous raw-image transfers.
const fs=require('node:fs');
module.exports=CPU=>{
 const r=CPU.prototype.portRead,w=CPU.prototype.portWrite,rw=CPU.prototype.portReadWide,ww=CPU.prototype.portWriteWide;
 const state=c=>c.ideDMA??={bar:0xc001,command:0,status:0,prdt:0,pending:null};
 function transfer(c){const s=state(c),d=c.hdd;if(!(s.command&1)||!s.pending)return;const read=s.pending===0xc8;s.pending=null;s.status|=1;try{
 if(!d||!(d.regs[6]&64)||(d.regs[6]&16)||!!(s.command&8)!==read||!(c.pciCommands?.[9]&4))throw Error('DMA configuration');
 const lba=(d.regs[6]&15)*16777216+d.regs[5]*65536+d.regs[4]*256+d.regs[3],size=(d.regs[2]||256)*512;if(lba+size/512>d.blocks)throw Error('disk bounds');
 const spans=[];let total=0;for(let i=0;i<8192;i++){const p=s.prdt+i*8;if(p+8>c.mem.length)throw Error('PRDT bounds');const a=c.mem.readUInt32LE(p),n=c.mem.readUInt16LE(p+4)||65536;if(a+n>c.mem.length||(a&65535)+n>65536||total+n>size)throw Error('DMA span');spans.push([a,n]);total+=n;if(c.mem.readUInt16LE(p+6)&0x8000)break;if(i===8191)throw Error('PRDT limit');}if(total!==size)throw Error('DMA length');
 const b=Buffer.alloc(size);let pos=0;if(read&&fs.readSync(d.fd,b,0,size,lba*512)!==size)throw Error('short read');for(const [a,n] of spans){if(read)b.copy(c.mem,a,pos,pos+n);else c.mem.copy(b,pos,a,a+n);pos+=n;}if(!read&&fs.writeSync(d.fd,b,0,size,lba*512)!==size)throw Error('short write');d.status=0x40;d.regs[1]=0;
 }catch(e){ s.error=e.message; s.status|=2;if(d){d.status=0x41;d.regs[1]=4}}finally{s.status=(s.status&~1)|4;if(d){d.irq=true;if(!d.nien)c.raiseIRQ(15)}}}
 function primary(c){return c.cdDMA??={command:0,status:0,prdt:0,pending:null};}
 function cdTransfer(c){const b=primary(c),s=b.pending;if(!s||!(b.command&1))return;b.pending=null;b.status|=1;try{
 if(!(b.command&8)||!(c.pciCommands?.[9]&4))throw Error('CD DMA configuration');
 const spans=[];let total=0;for(let i=0;i<8192;i++){const p=b.prdt+i*8;if(p+8>c.mem.length)throw Error('PRDT bounds');const a=c.mem.readUInt32LE(p),n=c.mem.readUInt16LE(p+4)||65536;if(a+n>c.mem.length||(a&65535)+n>65536||total+n>s.data.length)throw Error('DMA span');spans.push([a,n]);total+=n;if(c.mem.readUInt16LE(p+6)&0x8000)break;if(i===8191)throw Error('PRDT limit');}if(total!==s.data.length)throw Error('DMA length');let pos=0;for(const [a,n] of spans){s.data.copy(c.mem,a,pos,pos+n);pos+=n;}s.pos=pos;s.status=0x40;s.regs[1]=0;
 }catch(e){b.error=e.message;b.status|=2;s.status=0x41;s.regs[1]=4;}finally{s.regs[2]=3;b.status=(b.status&~1)|4;s.irq=true;if(!s.nien)c.raiseIRQ(14);}}
 CPU.prototype.queueCDDMA=function(s){primary(this).pending=s;s.status=0x80;cdTransfer(this);};
 function cfg(c,p){return ((c.pciAddress&0xfffffffc)>>>0)===0x80000920&&p>=0xcfc&&p<=0xcff;}
 CPU.prototype.portRead=function(p){const s=state(this);if(cfg(this,p))return s.bar>>>((p-0xcfc)*8)&255;const o=p-(s.bar&0xfff0);if(o>=0&&o<16){if(o<8){const b=primary(this);if(o===0)return b.command;if(o===2)return b.status;if(o>=4)return b.prdt>>>((o-4)*8)&255;return 0}if(o===8)return s.command;if(o===10)return s.status;if(o>=12)return s.prdt>>>((o-12)*8)&255;return 0}return r.call(this,p)};
 CPU.prototype.portWrite=function(p,v){const s=state(this);if(cfg(this,p)){const sh=(p-0xcfc)*8;s.bar=(((s.bar&~(255<<sh))|((v&255)<<sh))&0xfff0)|1;return}const o=p-(s.bar&0xfff0);if(o>=0&&o<16){if(o<8){const b=primary(this);if(o===0){b.command=v&9;cdTransfer(this)}else if(o===2)b.status&=~(v&6);else if(o>=4){const sh=(o-4)*8;b.prdt=(((b.prdt&~(255<<sh))|((v&255)<<sh))&~3)>>>0}return}if(o===8){s.command=v&9;transfer(this)}else if(o===10)s.status&=~(v&6);else if(o>=12){const sh=(o-12)*8;s.prdt=(((s.prdt&~(255<<sh))|((v&255)<<sh))&~3)>>>0}return}if(p===0x3f6&&(v&4))primary(this).pending=null;if(p===0x177&&[0xc8,0xca].includes(v)&&this.hdd&&!(this.hdd.regs[6]&16)){s.pending=v;this.hdd.status=0x80;this.hdd.data=null;transfer(this);return}return w.call(this,p,v)};
 CPU.prototype.portReadWide=function(p,n){const o=p-(state(this).bar&0xfff0);if(o>=0&&o+n<=16){let v=0;for(let i=0;i<n;i++)v|=this.portRead(p+i)<<(8*i);return v>>>0}return rw.call(this,p,n)};
 CPU.prototype.portWriteWide=function(p,n,v){const o=p-(state(this).bar&0xfff0);if(o>=0&&o+n<=16){for(let i=0;i<n;i++)this.portWrite(p+i,v>>>(8*i)&255);return}return ww.call(this,p,n,v)};
};
