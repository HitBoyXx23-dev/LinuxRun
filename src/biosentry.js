// Callable entry points for the BIOS services used by the loader.
const {e820}=require('./firmware');
const pciBios=require('./pcibios');
const segment=0xf000,offsets={16:0x0100,18:0x0120,19:0x0130,21:0x0150,22:0x0160,26:0x01a0};
function service(cpu,vector){
 if(vector===0x1a)return pciBios(cpu);
 if(vector===0x12){cpu.r[0]=640;return;}
 if(vector===0x13){cpu.disk();return {carry:cpu.cf};}
 if(vector===0x15){
  const ah=cpu.get8(4);
  if(cpu.wide[0]===0xe820)e820.call(cpu);
  else if(ah===0x88){cpu.r[0]=Math.min(65535,(cpu.mem.length-1048576)/1024);cpu.cf=false;}
  else{cpu.set8(4,0x86);cpu.cf=true;}
  return {carry:cpu.cf};
 }
 if(vector===0x16){
  const selector=cpu.get8(4);
  if(selector===1||selector===0x11){cpu.z=true;return {zero:true};}
  if(selector===2){cpu.set8(0,0);return;}
  if(selector===0x12){cpu.r[0]=0;return;}
  throw Error('Unsupported BIOS keyboard function '+selector.toString(16));
 }
 const ah=cpu.get8(4),al=cpu.get8(0);
 // The headless text adapter has no VBE controller or graphics modes.
 // Report a failed controller query without pretending to fill its buffer.
 if(ah===0x4f&&al===0){cpu.r[0]=0x014f;return;}
 if(ah===0x0f){
  cpu.set8(0,cpu.videoBios.mode);cpu.set8(4,80);cpu.set8(7,cpu.videoBios.page);
 }else if(ah===0&&((al&127)===3)){
  cpu.videoBios.mode=3;cpu.videoBios.page=0;cpu.videoBios.cursors.fill(0);
 }else if(ah===1){
  cpu.videoBios.shape=cpu.r[1];
 }else if(ah===2||ah===3){
  const page=cpu.get8(7);
  if(page>=cpu.videoBios.cursors.length)throw Error('Invalid BIOS text page');
  if(ah===2)cpu.videoBios.cursors[page]=cpu.r[2];
  else{cpu.r[1]=cpu.videoBios.shape;cpu.r[2]=cpu.videoBios.cursors[page];}
 }else if(ah===6||ah===7){
  const top=cpu.get8(5),left=cpu.get8(1),bottom=Math.min(cpu.get8(6),24),right=Math.min(cpu.get8(2),79);
  if(top>bottom||left>right)return;
  const lines=Math.min(al||bottom-top+1,bottom-top+1);
  const base=0xb8000+cpu.videoBios.page*0x1000,attr=cpu.get8(7),bytes=(right-left+1)*2;
  for(let i=0;i<=bottom-top;i++){
   const row=ah===6?top+i:bottom-i,source=ah===6?row+lines:row-lines;
   const dst=base+(row*80+left)*2;
   if(source>=top&&source<=bottom){
    const src=base+(source*80+left)*2;cpu.mem.copyWithin(dst,src,src+bytes);
   }else{
    for(let x=0;x<bytes;x+=2){cpu.mem[dst+x]=32;cpu.mem[dst+x+1]=attr;}
   }
  }
 }else if(ah===9||ah===0x0a){
  const page=cpu.get8(7),attribute=cpu.get8(3);
  if(page>=cpu.videoBios.cursors.length)throw Error('Invalid BIOS text page');
  const cursor=cpu.videoBios.cursors[page],start=(cursor>>>8)*80+(cursor&255);
  const end=Math.min(start+cpu.r[1],80*25),base=0xb8000+page*0x1000;
  for(let i=start;i<end;i++){
   cpu.mem[base+i*2]=al;
   if(ah===9)cpu.mem[base+i*2+1]=attribute;
  }
 }else if(ah===0x0e){
  (cpu.biosTextOutput??(byte=>process.stdout.write(String.fromCharCode(byte))))(al);
 }else throw Error('Unsupported BIOS video function '+ah.toString(16)+' AL='+al.toString(16));
}
function install(cpu){
 // Publish only the COM1 base backed by the emulated UART.
 cpu.mem.writeUInt16LE(0x3f8,0x400);
 cpu.videoBios={mode:3,page:0,cursors:new Uint16Array(8),shape:0x0607};
 for(const [vector,offset] of Object.entries(offsets)){
  cpu.mem.writeUInt16LE(offset,vector*4);
  cpu.mem.writeUInt16LE(segment,vector*4+2);
 }
}
function handle(cpu){
 if(!cpu.videoBios||(cpu.cr?.[0]&1))return false;
 if(cpu.iff&&!cpu.irqShadow&&cpu.pic?.pending())return false;
 if(cpu.cs===segment){
  const vector=Object.keys(offsets).find(v=>offsets[v]===cpu.ip);
  if(vector!==undefined){
   // A caller may use the IVT's far pointer rather than an INT instruction.
   const status=service(cpu,Number(vector));
   cpu.ip=cpu.pop();cpu.cs=cpu.pop();const flags=cpu.pop();
   let merged=flags;
   if(status&&Object.hasOwn(status,'carry'))merged=(merged&~1)|Number(status.carry);
   if(status&&Object.hasOwn(status,'zero'))merged=(merged&~64)|(status.zero?64:0);
   cpu.restoreIRQFlags(merged);
   return true;
  }
 }
 if(cpu.mem[cpu.addr(cpu.cs,cpu.ip)]===0xcd){
  const vector=cpu.mem[cpu.addr(cpu.cs,cpu.ip+1)];
  if(vector===0x15&&cpu.wide[0]!==0xe820&&cpu.get8(4)!==0x88)return false;
  if(Object.hasOwn(offsets,vector)&&cpu.mem.readUInt16LE(vector*4)===offsets[vector]&&cpu.mem.readUInt16LE(vector*4+2)===segment){
   cpu.ip=(cpu.ip+2)&65535;
   service(cpu,vector);
   return true;
  }
 }
 return false;
}
module.exports={install,handle};
