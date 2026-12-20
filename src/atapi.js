// Read-only primary-master ATAPI CD-ROM, polling PIO subset.
const fs=require('node:fs');
module.exports=CPU=>{
 const r=CPU.prototype.portRead,w=CPU.prototype.portWrite,rw=CPU.prototype.portReadWide,ww=CPU.prototype.portWriteWide;
 function state(c){return c.atapi??={regs:new Uint8Array(8),status:0x40,data:Buffer.alloc(0),pos:0,packet:null,sense:0,asc:0};}
 function signal(c,s){s.irq=true;if(!s.nien)c.raiseIRQ(14);}
 function fail(s,key=5,asc=0x20){s.status=0x41;s.regs[1]=key<<4;s.regs[2]=3;s.sense=key;s.asc=asc;s.read10=null;s.packet=null;s.data=Buffer.alloc(0);s.pos=0;}
 function reply(s,b){s.data=b;s.pos=0;s.packet=null;s.regs[2]=b.length?2:3;s.regs[4]=b.length&255;s.regs[5]=b.length>>8;s.status=b.length?0x48:0x40;}
 function nextReadPhase(c,s){
  const read=s.read10;
  if(!read?.left){s.read10=null;reply(s,Buffer.alloc(0));return;}
  const size=Math.min(read.left,s.phaseLimit);
  try{
   const data=Buffer.alloc(size);
   if(fs.readSync(c.fd,data,0,size,read.offset)!==size){fail(s,3,0x11);return;}
   read.left-=size;read.offset+=size;reply(s,data);
  }catch{fail(s,3,0x11);}
 }
 function packet(c,s,p){let b;switch(p[0]){case 0:if(c.fd===null)return fail(s,2,0x3a);return reply(s,Buffer.alloc(0));case 0x12:b=Buffer.alloc(36);b[0]=5;b[1]=128;b[2]=5;b[3]=2;b[4]=31;b.write('LINUXRUN',8);b.write('VIRTUAL CD-ROM  ',16);return reply(s,b.subarray(0,p[4]));case 3:b=Buffer.alloc(18);b[0]=0x70;b[2]=s.sense;b[7]=10;b[12]=s.asc;s.sense=s.asc=0;return reply(s,b.subarray(0,p[4]));case 0x25:case 0x28:if(c.fd===null)return fail(s,2,0x3a);try{const blocks=Math.floor(fs.fstatSync(c.fd).size/2048);if(p[0]===0x25){b=Buffer.alloc(8);b.writeUInt32BE(Math.max(0,blocks-1));b.writeUInt32BE(2048,4);return reply(s,b)}const lba=p.readUInt32BE(2),count=p.readUInt16BE(7);if(lba+count>blocks)return fail(s,5,0x21);if(!s.dmaRequested){
 const bytes=count*2048;
 s.read10={offset:lba*2048,left:bytes};nextReadPhase(c,s);return;
 }
 if(count>31)return fail(s,5,0x24);b=Buffer.alloc(count*2048);if(fs.readSync(c.fd,b,0,b.length,lba*2048)!==b.length)return fail(s,3,0x11);return reply(s,b)}catch{return fail(s,3,0x11)}default:return fail(s);}}
 CPU.prototype.portRead=function(p){if(p===0x3f6)return state(this).status;if(p>=0x1f1&&p<=0x1f7){const s=state(this);if(p===0x1f7)s.irq=false;return s.regs[6]&16?0:p===0x1f7?s.status:s.regs[p-0x1f0]}return r.call(this,p)};
 CPU.prototype.portWrite=function(p,v){if(p===0x3f6){const s=state(this);s.nien=!!(v&2);if(v&4){s.status=0x80;s.reset=true;s.read10=null;s.packet=null;s.data=Buffer.alloc(0);s.pos=0}else if(s.reset){s.reset=false;s.features=0;s.status=0x40;s.regs[1]=1;s.regs[2]=1;s.regs[3]=1;s.regs[4]=0x14;s.regs[5]=0xeb}return}if(p>=0x1f1&&p<=0x1f7){const s=state(this);v&=255;if(p!==0x1f7){if(p===0x1f1)s.features=v;s.regs[p-0x1f0]=v;return}if(s.regs[6]&16)return;if(v===0xa0){s.dmaRequested=!!(s.features&1);s.read10=null;s.data=Buffer.alloc(0);s.pos=0;
 const limit=s.regs[4]|(s.regs[5]<<8);
 // Preserve legacy 0-as-default behavior, never produce an odd-size
 // READ(10) phase or zero-progress phase.
 s.phaseLimit=Math.max(2,(limit||0xfffe)&0xfffe);
 s.packet=[];s.status=0x48;s.regs[2]=1;return}if(v===0xa1){const b=Buffer.alloc(512);b.writeUInt16LE(0x8580);reply(s,b);signal(this,s);return}fail(s);signal(this,s);return}return w.call(this,p,v)};
 CPU.prototype.portReadWide=function(p,n){if(p===0x1f0&&n===4){
 const s=state(this),left=s.data.length-s.pos;
 const low=this.portReadWide(p,2);return (low|(left>2?this.portReadWide(p,2)<<16:0))>>>0;
 }if(p!==0x1f0||n!==2)return rw.call(this,p,n);const s=state(this);if(!(s.status&8)||s.packet||s.pos>=s.data.length)return 0;const v=s.data[s.pos++]|((s.data[s.pos++]??0)<<8);if(s.pos>=s.data.length){if(s.read10)nextReadPhase(this,s);else{s.status=0x40;s.regs[2]=3;}signal(this,s)}return v};
 CPU.prototype.portWriteWide=function(p,n,v){if(p===0x1f0&&n===4){this.portWriteWide(p,2,v&65535);this.portWriteWide(p,2,v>>>16);return}if(p!==0x1f0||n!==2)return ww.call(this,p,n,v);const s=state(this);if(!s.packet)return fail(s);s.packet.push(v&255,v>>>8&255);if(s.packet.length===12){packet(this,s,Buffer.from(s.packet));if(s.dmaRequested&&s.data.length&&(s.status&8)&&this.queueCDDMA){this.queueCDDMA(s);return}signal(this,s);}};
};
