const msrOp=require('./msrop');
// Initial system instruction decoding, still real mode only.
const {cpuid,rdtsc}=require('./cpuinfo');
module.exports=CPU=>{CPU.prototype.cpuid=function(){this.wide.set(cpuid(this.wide[0]),0);};const old=CPU.prototype.step;CPU.prototype.step=function(){const start=this.ip;if(this.byte()!==15){this.ip=start;return old.call(this)}const op=this.byte();this.cr??=new Uint32Array(5);this.cr[0] ||= 0x10;
if(op===1){const m=this.byte(),mode=m>>6,r=(m>>3)&7,i=m&7;if(mode===3||![0,1,2,3].includes(r))throw Error('Unsupported descriptor table operand');let off=[this.r[3]+this.r[6],this.r[3]+this.r[7],this.r[5]+this.r[6],this.r[5]+this.r[7],this.r[6],this.r[7],this.r[5],this.r[3]][i],ss=[2,3,6].includes(i);if(mode===0&&i===6){off=this.word();ss=false}else if(mode===1){const d=this.byte();off+=d<128?d:d-256}else if(mode===2)off+=this.word();const a=this.addr(ss?this.ss:this.ds,off);if(a+6>this.mem.length)throw Error('Descriptor operand crosses memory boundary');const key=r%2?'idtr':'gdtr';this[key]??={limit:r%2?1023:0,base:0};if(r>=2)this[key]={limit:this.mem.readUInt16LE(a),base:this.mem.readUIntLE(a+2,3)};else{this.mem.writeUInt16LE(this[key].limit,a);this.mem.writeUInt32LE(this[key].base,a+2)}return;}
if(op===0x20||op===0x22){const m=this.byte(),c=(m>>3)&7,r=m&7;if(m<192||![0,2,3,4].includes(c))throw Error('Invalid control register operand');if(op===0x20)this.wide[r]=this.cr[c];else{const v=this.wide[r];if(c===0&&(v&0x80000000))throw Error('Paging not implemented');if(c===0&&(v&1)&&!this.gdtr)throw Error('Protected mode requires GDT in this prototype');this.cr[c]=v;}return;}
if(op>=0x40&&op<=0x4f){this.ip=start;return old.call(this);}
if(op===0xa2){this.cpuid();return;}
if(op===0x30||op===0x32){msrOp(this,op,start,16);return;}
if(op===0x31){[this.wide[0],this.wide[2]]=rdtsc(this);return;}
throw Error('Unsupported system opcode 0F '+op.toString(16));};};
