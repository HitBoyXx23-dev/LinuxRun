const assert=require('node:assert/strict'),{CPU}=require('../src/pc');
const rows=require('node:fs').readFileSync(0,'utf8').trim().split('\n');
assert.equal(rows.length,640);
const bits=v=>BigInt('0x'+Buffer.from(v,'hex').reverse().toString('hex'));
const pc=0x7c00,p16=0x609,nt=0x620,flat={base:0,limit:0xffffffff,wide:true,writable:true};
const r=new CPU(),c=new CPU(),l=new CPU();
r.cr=new Uint32Array([32,0,0,0,512]);c.cr=new Uint32Array([33,0,0,0,512]);
c.protectedCS={...flat,code:true};c.protectedSegments={ds:flat};
l.cr=new Uint32Array([0x80010021,0,0,0x2000,544]);l.efer=256n;
for(const [a,v] of [[0x2000,0x3003n],[0x3000,0x4003n],[0x4000,0x83n]])l.mem.writeBigUInt64LE(v,a);
l.enter64(pc,8,{...flat,code:true,wide:false,long:true});
let count=0;const seen=new Set();
for(const row of rows){
 const [form,i,j,a,b,cval]=row.split(' '),which=+i,k=form==='W'?which:+j;
 const identity=form+':'+which+':'+k;assert(!seen.has(identity),row);seen.add(identity);
 const cpu=[r,c,l][k%3],real=cpu===r,long=cpu===l;
 const dst=long?10:2,src=long?13:5;
 const stepAt=code=>{
  cpu.mem.set(code,pc);
  if(long)cpu.rip=BigInt(pc);else cpu.ip=pc;
  cpu.step();
  assert.equal(long?Number(cpu.rip):cpu.ip,pc+code.length,row);
 };
 const codeAt=(prefix,ext,reg,addr,tail=[])=>{
  const code=[...prefix,0x0f,ext,(reg&7)*8+(real?6:5)];
  const base=long?addr-(pc+code.length+4+tail.length):addr;
  code.push(base&255,(base>>>8)&255,...(real?[]:[(base>>>16)&255,(base>>>24)&255]),...tail);
  return code;
 };
 cpu.xmm=Array(16).fill(0x5040ffeeddn);cpu.mxcsr=0x5fc0;
 cpu.cf=true;cpu.z=false;cpu.of=true;cpu.pf=true;cpu.sf=false;cpu.af=true;
 if(form==='W'){
  assert(Number.isInteger(which)&&which>=0&&which<256,row);
  const value=Number.parseInt(j,16),want=bits(b);
  const code=[0x66,...(long?[0x4d]:[]),0x0f,0xc4,0xd5,which];
  cpu.xmm[dst]=bits(a);const keep=cpu.xmm.slice();
  const put=(i,v)=>{if(long)cpu.reg64[i]=v;else cpu.wide[i]=Number(BigInt.asUintN(32,v));};
  const get=i=>long?cpu.reg64[i]:BigInt(cpu.wide[i]);
  put(src,(long?0x1000000000000000n:0n)|BigInt(value));
  if(k%2===1)stepAt(code);
  else{
   cpu.mem.writeUInt16LE(value&65535,p16);
   stepAt(codeAt([0x66,...(long?[0x4c]:[])],0xc4,dst,p16,[which]));
  }
  keep[dst]=want;assert.deepEqual(cpu.xmm,keep,row);
  cpu.xmm[src]=bits(a);keep[src]=bits(a);put(dst,0xffffffffffffffffn);
  stepAt([0x66,...(long?[0x4d]:[]),0x0f,0xc5,0xd5,which]);
  assert.equal(get(dst),BigInt('0x'+cval),row);assert.deepEqual(cpu.xmm,keep,row);
  count+=2;
 }else{
  assert(form==='N'&&Number.isInteger(which)&&which>=0&&which<3&&Number.isInteger(k)&&k>=0&&k<128,row);
  cpu.xmm[dst]=bits(a);const keep=cpu.xmm.slice();
  cpu.mem.fill(0x5a,nt-1,nt+17);
  stepAt(codeAt([...(which?[0x66]:[]),...(long?[0x44]:[])],which===2?0xe7:0x2b,dst,nt));
  for(const byte of [0xe8,0xf0,0xf8])stepAt([0x0f,0xae,byte]);
  assert.equal(cpu.mem.subarray(nt-1,nt+17).toString('hex'),b,row);
  assert.deepEqual(cpu.xmm,keep,row);count++;
 }
 assert.equal(cpu.mxcsr,0x5fc0,row);
 assert.deepEqual([cpu.cf,cpu.z,cpu.of,cpu.pf,cpu.sf,cpu.af],[true,false,true,true,false,true],row);
}
assert.equal(count,896);
console.log('All 896 native SSE word-lane and non-temporal store results passed');
