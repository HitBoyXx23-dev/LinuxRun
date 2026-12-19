const fs=require('node:fs');
const biosEntry=require('./biosentry');
class CPU{
 constructor(fd=null,ramMiB=1){if(!Number.isInteger(ramMiB)||ramMiB<1||ramMiB>2048)throw Error("RAM must be 1–2048 MiB");this.fd=fd;this.mem=Buffer.alloc(ramMiB*1048576);this.cf=false;this.df=false;this.wide=new Uint32Array(8);this.r=new Proxy(new Uint16Array(8),{get:(t,k)=>typeof k==="string"&&/^[0-7]$/.test(k)?this.wide[k]&65535:Reflect.get(t,k,t),set:(t,k,v)=>{if(typeof k==="string"&&/^[0-7]$/.test(k)){this.wide[k]=(this.wide[k]&0xffff0000)|(v&65535);return true}return Reflect.set(t,k,v,t)}});this.r[4]=0x7c00;this.cs=0;this.ds=0;this.ss=0;this.es=0;this.ip=0x7c00;this.z=false;this.halted=false;}
 addr(s,o){return ((s<<4)+(o&65535))&0xfffff} byte(){const v=this.mem[this.addr(this.cs,this.ip)];this.ip=(this.ip+1)&65535;return v} word(){return this.byte()|(this.byte()<<8)} get8(i){return (this.r[i&3]>>(i>=4?8:0))&255} set8(i,v){let k=i&3,s=i>=4?8:0;this.r[k]=(this.r[k]&~(255<<s))|((v&255)<<s)} rel(v){this.ip=(this.ip+(v<128?v:v-256))&65535} push(v){this.r[4]-=2;this.mem.writeUInt16LE(v,this.addr(this.ss,this.r[4]))} pop(){let v=this.mem.readUInt16LE(this.addr(this.ss,this.r[4]));this.r[4]+=2;return v}
 step(){const at=this.ip,o=this.byte();if(o>=0xb8&&o<=0xbf)this.r[o-0xb8]=this.word();else if(o>=0xb0&&o<=0xb7)this.set8(o-0xb0,this.byte());else if(o>=0x50&&o<=0x57)this.push(this.r[o-0x50]);else if(o>=0x58&&o<=0x5f)this.r[o-0x58]=this.pop();else switch(o){case 0x90:case 0xfa:case 0xfb:break;case 0xfc:this.df=false;break;case 0xfd:this.df=true;break;case 0xf8:this.cf=false;break;case 0xf9:this.cf=true;break;case 0xea:{let ip=this.word();this.cs=this.word();this.ip=ip;break}case 0xe8:{let v=this.word();this.push(this.ip);this.ip=(this.ip+v)&65535;break}case 0xc3:this.ip=this.pop();break;case 0xe2:{let v=this.byte();this.r[1]--;if(this.r[1])this.rel(v);break}case 0x72:case 0x73:{let v=this.byte();if(this.cf===(o===0x72))this.rel(v);break}case 0x8e:case 0x8c:{let m=this.byte();if(m<192)throw Error("Memory segment move unsupported");let seg=["es","cs","ss","ds"][(m>>3)&7];if(!seg)throw Error("Invalid segment");if(o===0x8e){if(seg==="cs")throw Error("Invalid CS move");this[seg]=this.r[m&7]}else this.r[m&7]=this[seg];break}case 0xf4:this.halted=true;break;case 0xeb:{const v=this.byte();this.rel(v);break}case 0xe9:{let v=this.word();this.ip=(this.ip+v)&65535;break}case 0x74:case 0x75:{let v=this.byte();if(this.z===(o===0x74))this.rel(v);break}case 0x3c:this.z=this.get8(0)===this.byte();break;case 0xac:this.set8(0,this.mem[this.addr(this.ds,this.r[6])]);this.r[6]+=this.df?-1:1;break;case 0x31:{let m=this.byte();if(m<192)throw Error('Memory XOR not implemented');let d=m&7;this.r[d]^=this.r[(m>>3)&7];this.z=this.r[d]===0;break}case 0xcd:{let n=this.byte();if(n===0x10&&this.get8(4)===14)process.stdout.write(String.fromCharCode(this.get8(0)));else if(n===0x13)this.disk();else if(n===0x12)this.r[0]=640;else throw Error('Unsupported BIOS interrupt '+n.toString(16));break}default:throw Error('Unsupported opcode 0x'+o.toString(16)+' at '+this.cs.toString(16)+':'+at.toString(16));}}
 disk(){const fn=this.get8(4);const fail=()=>{this.cf=true;this.set8(4,1)};if(this.get8(2)!==0xe0||this.fd===null)return fail();if(fn===0){this.cf=false;this.set8(4,0);return}if(fn===0x41&&this.r[3]===0x55aa){this.r[3]=0xaa55;this.r[1]=1;this.set8(4,0x30);this.cf=false;return}if(fn!==0x42)return fail();const a=this.addr(this.ds,this.r[6]);if(a+16>this.mem.length||this.mem[a]!==16||this.mem[a+1]!==0)return fail();const count=this.mem.readUInt16LE(a+2),dest=this.addr(this.mem.readUInt16LE(a+6),this.mem.readUInt16LE(a+4)),lba=this.mem.readBigUInt64LE(a+8);if(!count||count>127||dest+count*2048>this.mem.length||lba>BigInt(Math.floor(Number.MAX_SAFE_INTEGER/2048)))return fail();try{read(this.fd,Number(lba)*2048,count*2048).copy(this.mem,dest);this.cf=false;this.set8(4,0)}catch{return fail()}}
 run(limit=1000000){for(let i=0;i<limit;i++){if(this.halted){console.log('\nGuest halted.');return}this.step()}throw Error('Instruction budget exhausted')}
}
function read(fd,offset,size){let b=Buffer.alloc(size);if(fs.readSync(fd,b,0,size,offset)!==size)throw Error('Truncated ISO');return b}
function boot(fd,ramMiB=1){
 // A hybrid ISO may list EFI (platform 0xef) before BIOS (platform 0x00).
 // Only execute an explicitly bootable x86 BIOS no-emulation image.
 const info=require('./iso').inspect(fd);
 const entries=info.entries.filter(e=>e.platform===0&&e.bootable&&e.media===0);
 if(!entries.length)throw Error('No bootable x86 BIOS no-emulation entry in El Torito catalog (EFI-only images are not supported)');
 const e=entries[0];
 if(!e.sectors||e.sectors>2048)throw Error('Invalid BIOS boot image sector count');
 const offset=e.lba*2048,bytes=e.sectors*512;
 if(!Number.isSafeInteger(offset)||offset<0||offset+bytes>info.size)throw Error('BIOS boot image extends beyond ISO');
 // Use the load segment from the same catalog entry selected by inspect().
 // Avoid a second, independently parsed catalog traversal.
 const selected=e.loadSegment;
 if(!Number.isInteger(selected)||selected<0||selected*16+bytes>1048576)
  throw Error('Invalid BIOS boot load segment');
 const cpu=new CPU(fd,ramMiB);
 read(fd,offset,bytes).copy(cpu.mem,selected*16);
 cpu.isoBootEntry=e;
 biosEntry.install(cpu);
 cpu.cs=selected;cpu.ip=0;cpu.r[2]=0xe0;
 return cpu;
}
require("./extend")(CPU);
require("./firmware")(CPU);
require("./wide")(CPU);
require("./system")(CPU);
require("./paging")(CPU);
require("./protected")(CPU);
require("./long")(CPU);
require("./exec64")(CPU);
require("./devices")(CPU);
require("./realio")(CPU);
require("./realcx8")(CPU);
require("./timers")(CPU);
require("./bootops")(CPU);
require("./interrupts")(CPU);
require("./protectedirq")(CPU);
require("./longirq")(CPU);
require("./wake")(CPU);
require("./pci")(CPU);
require("./atapi")(CPU);
require("./cascade")(CPU);
require("./disk")(CPU);
require("./biosdisk")(CPU);
require("./dma")(CPU);
require("./exceptions")(CPU);
require("./pagefault")(CPU);
// Account for every guest instruction, regardless of CPU execution mode.
// Count attempted instructions as well, including instructions that fault.
const originalStep=CPU.prototype.step;
CPU.prototype.step=function(){
 this.tsc=(this.tsc??0n)+1n;
 if(this.realModeJump){
  const {base,limit}=this.realModeJump,ip=this.ip;
  if(ip+4>limit||this.linearRead(base+ip,1)!==0xea)throw Error('Invalid real-mode far-jump trampoline');
  const offset=this.linearRead(base+ip+1,2),segment=this.linearRead(base+ip+3,2);
  this.cs=segment;this.ip=offset;this.protectedCS=null;this.protectedSegments=undefined;this.realModeJump=undefined;
  return;
 }
 if(biosEntry.handle(this))return;
 return originalStep.call(this);
};
module.exports={CPU,boot};
