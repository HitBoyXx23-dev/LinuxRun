// Minimal real-mode A20 and serial port devices. Unsupported ports fail explicitly.
module.exports=CPU=>{
 const oldAddr=CPU.prototype.addr, oldStep=CPU.prototype.step;
 CPU.prototype.addr=function(s,o){return this.a20?((s<<4)+(o&65535)):oldAddr.call(this,s,o)};
 // Bounded polling receive path. Host bytes are queued explicitly; no UART IRQ yet.
 CPU.prototype.queueSerialByte=function(v){
  if(!Number.isInteger(v)||v<0||v>255)throw Error('Invalid serial byte');
  const queue=this.serialReceive??=[];
  if(queue.length>=16)return false;
  queue.push(v);return true;
 };
 CPU.prototype.portRead=function(p){
  if(p===0x92)return this.a20?2:0;
  if(p===0x3fd)return 0x60|(this.serialReceive?.length?1:0);
  if(p>=0x3f8&&p<=0x3ff){
   const r=this.uart??=new Uint8Array(8),offset=p-0x3f8;
   if(offset<2&&(r[3]&128))return this.serialDivisor?.[offset]??0;
   if(offset===0)return this.serialReceive?.shift()??0;
   return r[offset];
  }
  throw Error('Unsupported input port '+p.toString(16));
 };
 CPU.prototype.portWrite=function(p,v){
  v&=255;if(p===0x80){this.postCode=v;return;}
  if(p===0x92){if(v&1)throw Error('Guest reset not implemented');this.a20=!!(v&2);return;}
  if(p>=0x3f8&&p<=0x3ff){
   const r=this.uart??=new Uint8Array(8),offset=p-0x3f8;
   if(offset<2&&(r[3]&128))(this.serialDivisor??=new Uint8Array(2))[offset]=v;
   else if(offset===0)(this.serialOutput??=byte=>process.stdout.write(String.fromCharCode(byte)))(v);
   else r[offset]=v;
   return;
  }
  throw Error('Unsupported output port '+p.toString(16));
 };
 CPU.prototype.step=function(){if(this.cr?.[0]&1)return oldStep.call(this);const start=this.ip,op=this.byte();if([0xe4,0xe6,0xec,0xee].includes(op)){const p=op===0xe4||op===0xe6?this.byte():this.r[2];if(op===0xe4||op===0xec)this.set8(0,this.portRead(p));else this.portWrite(p,this.get8(0));return}if(op===0xcd&&this.byte()===0x15&&this.get8(4)===0x24){const f=this.get8(0);if(f===0||f===1)this.a20=!!f;else if(f===2)this.set8(0,+!!this.a20);else if(f===3)this.r[3]=2;else{this.cf=true;this.set8(4,0x86);return}this.set8(4,0);this.cf=false;return}this.ip=start;return oldStep.call(this)};
};
