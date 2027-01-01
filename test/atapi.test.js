const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');

class FakeCPU {
 constructor(fd){this.fd=fd;this.irqCount=0;}
 portRead(){return 0;}
 portWrite(){}
 portReadWide(){return 0;}
 portWriteWide(){}
 raiseIRQ(vector){this.irqCount++;this.lastIRQ=vector;}
}

require('../src/atapi')(FakeCPU);

function sendPacket(cpu,bytes){
 for(let i=0;i<bytes.length;i+=2)
  cpu.portWriteWide(0x1f0,2,bytes[i]|((bytes[i+1]??0)<<8));
}
function readPhase(cpu){
 const count=cpu.atapi.regs[4]|(cpu.atapi.regs[5]<<8);
 assert.ok(count>0,'PIO data phase must make progress');
 const bytes=[];
 for(let i=0;i<count;i+=2){
  const value=cpu.portReadWide(0x1f0,2);
  bytes.push(value&255,(value>>>8)&255);
 }
 return Buffer.from(bytes);
}

test('READ(10) streams a multi-sector image through bounded PIO phases',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'linuxrun-atapi-'));
 const image=path.join(dir,'disc.iso');
 const expected=Buffer.concat([Buffer.alloc(2048,0x11),Buffer.alloc(2048,0x22)]);
 fs.writeFileSync(image,expected);
 const fd=fs.openSync(image,'r');
 try{
  const cpu=new FakeCPU(fd);
  cpu.portWrite(0x1f4,0x00);
  cpu.portWrite(0x1f5,0x04); // 1024-byte maximum per PIO phase.
  cpu.portWrite(0x1f7,0xa0); // PACKET.
  sendPacket(cpu,Buffer.from([0x28,0,0,0,0,0,0,0,2,0,0,0]));

  const actual=[];
  const phaseSizes=[];
  while(cpu.portRead(0x1f7)&8){
   phaseSizes.push(cpu.atapi.regs[4]|(cpu.atapi.regs[5]<<8));
   actual.push(readPhase(cpu));
  }
  assert.deepEqual(phaseSizes,[1024,1024,1024,1024]);
  assert.deepEqual(Buffer.concat(actual),expected);
  assert.equal(cpu.portRead(0x1f7)&8,0);
  assert.equal(cpu.lastIRQ,14);
 }finally{
  fs.closeSync(fd);
  fs.rmSync(dir,{recursive:true,force:true});
 }
});

test('INQUIRY and READ CAPACITY return consistent CD-ROM identity and geometry',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'linuxrun-atapi-'));
 const image=path.join(dir,'disc.iso');
 fs.writeFileSync(image,Buffer.alloc(4096));
 const fd=fs.openSync(image,'r');
 try{
  const cpu=new FakeCPU(fd);
  cpu.portWrite(0x1f7,0xa0);
  sendPacket(cpu,Buffer.from([0x12,0,0,0,36,0,0,0,0,0,0,0]));
  const inquiry=readPhase(cpu);
  assert.equal(inquiry.length,36);
  assert.equal(inquiry[0],5);
  assert.equal(inquiry.subarray(8,16).toString(),'LINUXRUN');

  cpu.portWrite(0x1f7,0xa0);
  sendPacket(cpu,Buffer.from([0x25,0,0,0,0,0,0,0,0,0,0,0]));
  const capacity=readPhase(cpu);
  assert.equal(capacity.readUInt32BE(0),1);
  assert.equal(capacity.readUInt32BE(4),2048);
 }finally{
  fs.closeSync(fd);
  fs.rmSync(dir,{recursive:true,force:true});
 }
});

test('READ(10) reports an out-of-range LBA as a check condition',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'linuxrun-atapi-'));
 const image=path.join(dir,'disc.iso');
 fs.writeFileSync(image,Buffer.alloc(2048));
 const fd=fs.openSync(image,'r');
 try{
  const cpu=new FakeCPU(fd);
  cpu.portWrite(0x1f7,0xa0);
  sendPacket(cpu,Buffer.from([0x28,0,0,0,0,1,0,0,1,0,0,0]));
  assert.equal(cpu.portRead(0x1f7)&1,1);
  cpu.portWrite(0x1f7,0xa0);
  sendPacket(cpu,Buffer.from([0x03,0,0,0,18,0,0,0,0,0,0,0]));
  const sense=readPhase(cpu);
  assert.equal(sense.length,18);
  assert.equal(sense[2],5);
  assert.equal(sense[12],0x21);
 }finally{
  fs.closeSync(fd);
  fs.rmSync(dir,{recursive:true,force:true});
 }
});
