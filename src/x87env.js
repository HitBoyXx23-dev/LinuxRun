// Shared minimal x87 reset/control/status representation with FXSAVE.
// FXSAVE stores logical ST(i) payloads but physical tags. Changing TOP
// must rotate all eight payloads, including bytes in empty registers.
exports.setTop=(legacy,next)=>{
 const sw=legacy.readUInt16LE(2),old=(sw>>>11)&7;
 const bytes=((next-old)&7)*16;
 if(bytes){
  const head=Buffer.from(legacy.subarray(32,32+bytes));
  legacy.copyWithin(32,32+bytes,160);head.copy(legacy,160-bytes);
 }
 legacy.writeUInt16LE((sw&~0x3800)|(next<<11),2);
};
exports.reset=cpu=>{
 const legacy=cpu.fxLegacy??=Buffer.alloc(160);
 exports.setTop(legacy,0);
 cpu.x87LegacyPointers=undefined;
 legacy.fill(0,0,24);legacy.writeUInt16LE(0x037f,0);
};
exports.word=(cpu,control)=>cpu.fxLegacy?.readUInt16LE(control?0:2)??(control?0x037f:0);

// Waiting instructions synchronize with an unmasked pending x87 exception.
exports.pending=cpu=>!!(exports.word(cpu,false)&~exports.word(cpu,true)&0x3f);
exports.defer=cpu=>{
 if(!(cpu.cr?.[0]&32))throw Error('Legacy x87 IRQ13 exception delivery is unsupported');
 return 16;
};
exports.waitVector=cpu=>{
 if((cpu.cr?.[0]&10)===10)return 7;
 return exports.pending(cpu)?exports.defer(cpu):0;
};
exports.noWait=(op,m)=>(op===0xdb&&(m===0xe2||m===0xe3))||
 (op===0xdf&&m===0xe0)||((op===0xd9||op===0xdd)&&m<192&&((m>>>3)&7)===7);
exports.clear=cpu=>{
 if(cpu.fxLegacy)cpu.fxLegacy.writeUInt16LE(exports.word(cpu,false)&~0x80ff,2);
};
// Stack faults are invalid-operation events carrying SF and the overflow
// direction in C1. The caller commits masked destinations or TOP only after
// any required operand access; unmasked faults remain pending until WAIT.
exports.stackFault=({fxLegacy},overflow)=>{
 const unmasked=!(fxLegacy.readUInt16LE(0)&1);
 const sw=(fxLegacy.readUInt16LE(2)&~0x200)|0x41|(overflow?0x200:0)|(unmasked?0x8080:0);
 fxLegacy.writeUInt16LE(sw,2);
 return unmasked;
};
// Initial deferred exception support is limited to pre-computation invalid
// and zero divide. No destination or pop is committed for either.
exports.record=({fxLegacy},flags)=>{
 const cw=fxLegacy.readUInt16LE(0),unmasked=flags&~cw&63;
 if(!unmasked)return false;
 if(unmasked&~5)throw Error('Unsupported unmasked x87 arithmetic exception');
 fxLegacy.writeUInt16LE((fxLegacy.readUInt16LE(2)&~0x200)|flags|0x8080,2);
 return true;
};
exports.loadControl=({fxLegacy},cw)=>{
 const sw=fxLegacy.readUInt16LE(2);
 fxLegacy.writeUInt16LE(cw,0);
 fxLegacy.writeUInt16LE((sw&~0x8080)|((sw&~cw&63)?0x8080:0),2);
};
