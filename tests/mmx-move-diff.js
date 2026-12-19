const assert=require('node:assert/strict'),{CPU}=require('../src/pc');
const rows=require('node:fs').readFileSync(0,'utf8').trim().split('\n');
assert.equal(rows.length,48);
const seen=new Set();
function guest(mode){
 const c=new CPU();
 const d={base:0,limit:0xffffffff,wide:true,writable:true};
 if(mode==='long'){
  c.cr=new Uint32Array([0x80010021,0,0,0x2000,32]);c.efer=256n;
  for(const [p,v] of [[0x2000,0x3003n],[0x3000,0x4003n],[0x4000,0x83n]])c.mem.writeBigUInt64LE(v,p);
  c.enter64(0x7c00,8,{...d,code:true,wide:false,long:true});
 }else if(mode==='protected'){
  c.cr=new Uint32Array([0x21,0,0,0,0]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 }else c.cr=new Uint32Array([32,0,0,0,0]);
 return c;
}
for(const line of rows){
 const [a,b,sw,f,dst,raw]=line.split(' '),top=Number(a),op=Number(b);
 assert(Number.isInteger(top)&&top>=0&&top<8&&Number.isInteger(op)&&op>=0&&op<6,line);
 const key=top*6+op;assert(!seen.has(key),line);seen.add(key);
 for(const mode of ['real','protected','long']){
  const c=guest(mode),source=0x603,target=0x613;
  c.fxLegacy=Buffer.alloc(160);
  c.mem.writeBigUInt64LE(0x1122334455667788n,source);
  c.mem.fill(0x5a,target-1,target+9);
  const state=c.fxLegacy;
  state.writeUInt16LE(0x37f,0);state.writeUInt16LE(0x4520|(top<<11),2);
  state[4]=(1<<top)|(1<<((top+1)&7));
  for(let n=0;n<8;n++){
   const p=(n+top)&7;
   state.writeBigUInt64LE(0x8000aba0c0d0e000n+BigInt(p),32+16*n);
   state.writeUInt16LE(0x3ff8+p,40+16*n);
  }
  const abs=where=>mode==='real'?[0x3e,where&255,where>>>8]:
   mode==='protected'?[0x3d,where&255,where>>>8,0,0]:[0x3c,0x25,where&255,where>>>8,0,0];
  const moves=[
   [0x0f,0x6f,0xc7],[0x0f,0x7f,0xc7],[0x0f,0x6f,...abs(source)],
   [0x0f,0x7f,...abs(target)],[0x0f,0x77],[0x0f,0x6f,0xc7,0x0f,0x77]
  ];
  // REX extends address registers but cannot name another MMX register bank.
  const code=mode==='long'&&op<2?[0x4d,...moves[op]]:moves[op];
  c.mem.set(code,0x7c00);
  c.z=true;c.of=true;c.cf=true;
  c.step();if(op===5)c.step();
  assert.equal(state.readUInt16LE(2),parseInt(sw,16),line);
  assert.equal(state[4],Number(f),line);
  assert.equal(c.mem.readBigUInt64LE(target),BigInt('0x'+dst),line);
  assert.equal(c.mem[target-1],0x5a,line);assert.equal(c.mem[target+8],0x5a,line);
  assert(c.z&&c.of&&c.cf,line);
  const actual=Array.from({length:8},(_,n)=>state.subarray(32+n*16,42+n*16).toString('hex')).join('');
  assert.equal(actual,raw,mode+' '+line);
 }
}
console.log('All 48 native MMX MOVQ/EMMS states match real, protected and long decoders (144 comparisons)');
