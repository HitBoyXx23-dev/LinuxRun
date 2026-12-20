// Bare MMX MOVQ and EMMS, sharing the physical x87 register file.
const env=require('./x87env');
const packed=require('./sseint');
exports.supported=op=>op===0x6f||op===0x7f||op===0x77||packed.hasMmx(op);
exports.vector=(cpu,locked)=>{
 const cr0=cpu.cr?.[0]??0;
 if(locked||(cr0&4))return 6;
 if(cr0&8)return 7;
 return env.pending(cpu)?env.defer(cpu):0;
};
exports.run=(cpu,op,reg,rm,bus)=>{
 const old=cpu.fxLegacy,top=old?(old.readUInt16LE(2)>>>11)&7:0;
 const read=physical=>old?.readBigUInt64LE(32+16*((physical-top)&7))??0n;
 let dest,value;
 // Translate and read/write every byte before publishing the MMX state.
 if(op===0x6f){dest=reg;value=bus?bus.load(8):read(rm);}
 if(op===0x7f){value=read(reg);if(bus)bus.store(8,value);else dest=rm;}
 if(packed.hasMmx(op)){dest=reg;value=packed.runMmx(op,read(reg),bus?bus.load(8):read(rm));}
 if(!old)env.reset(cpu);
 const state=cpu.fxLegacy;
 env.setTop(state,0);state[4]=op===0x77?0:0xff;
 if(dest!==undefined){
  const at=32+16*dest;
  state.writeBigUInt64LE(value,at);state.writeUInt16LE(0xffff,at+8);
 }
};
exports.bridge=(cpu,rep,reg,rm)=>{
 const vector=exports.vector(cpu,false);
 if(vector)throw Object.assign(Error('MMX/SSE bridge unavailable or pending x87 fault'),{guestSimd:vector});
 const old=cpu.fxLegacy,top=old?(old.readUInt16LE(2)>>>11)&7:0;
 const xmm=cpu.xmm??=Array(16).fill(0n);
 const raw=rep===0xf2?BigInt.asUintN(64,xmm[rm]):old?.readBigUInt64LE(32+16*(((rm&7)-top)&7))??0n;
 if(!old)env.reset(cpu);
 const state=cpu.fxLegacy;env.setTop(state,0);state[4]=0xff;
 if(rep===0xf2){const at=32+16*(reg&7);state.writeBigUInt64LE(raw,at);state.writeUInt16LE(0xffff,at+8);}
 else xmm[reg]=raw;
};

// Register-source CVTPI2PS/PD enters MMX mode on its read side. The
// caller subsequently may raise a SIMD exception without undoing that
// transition; memory-source CVTPI2PS/PD never calls this helper.
exports.checkSseBridge=cpu=>{
 const vector=exports.vector(cpu,false);
 if(vector)throw Object.assign(Error('MMX/SSE operation unavailable or pending x87 fault'),{guestSimd:vector});
};
exports.peek=(cpu,reg)=>{
 const old=cpu.fxLegacy,top=old?(old.readUInt16LE(2)>>>11)&7:0;
 return old?.readBigUInt64LE(32+16*(((reg&7)-top)&7))??0n;
};
exports.enter=cpu=>{
 if(!cpu.fxLegacy)env.reset(cpu);
 env.setTop(cpu.fxLegacy,0);cpu.fxLegacy[4]=0xff;
};
exports.writePhysical=(cpu,reg,value)=>{
 const at=32+16*(reg&7);
 cpu.fxLegacy.writeBigUInt64LE(value,at);cpu.fxLegacy.writeUInt16LE(0xffff,at+8);
};
exports.readForSseConversion=(cpu,reg)=>{
 exports.checkSseBridge(cpu);
 const value=exports.peek(cpu,reg);
 exports.enter(cpu);
 return value;
};
