const test=require('node:test');
const assert=require('node:assert/strict');
const {CPU}=require('../src/pc');

function machine(){return new CPU(null,2);}

test('slave PIC IRQs are delivered through the master IRQ2 cascade',()=>{
 const cpu=machine();
 cpu.portWrite(0x21,0xfb); // unmask master cascade IRQ2
 cpu.raiseIRQ(8);
 assert.equal(cpu.pic.pending(),1<<2);
 assert.equal(cpu.pic.acknowledge(),0x70);
 assert.equal(cpu.slavePIC.isr,1);
 cpu.portWrite(0xa0,0x20);
 cpu.portWrite(0x20,0x20);
 assert.equal(cpu.slavePIC.isr,0);
 assert.equal(cpu.pic.isr,0);
});

test('slave PIC masks suppress delivery until unmasked',()=>{
 const cpu=machine();
 cpu.portWrite(0x21,0xfb); // unmask master cascade IRQ2
 cpu.portWrite(0xa1,0xff);
 cpu.raiseIRQ(12);
 assert.equal(cpu.pic.pending(),0);
 cpu.portWrite(0xa1,0xef);
 assert.equal(cpu.pic.pending(),1<<2);
 assert.equal(cpu.pic.acknowledge(),0x74);
});

test('master IRQ2 masking blocks slave delivery without losing the request',()=>{
 const cpu=machine();
 cpu.portWrite(0x21,0xff);
 cpu.raiseIRQ(10);
 assert.equal(cpu.pic.pending(),0);
 cpu.portWrite(0x21,0xfb);
 assert.equal(cpu.pic.pending(),1<<2);
 assert.equal(cpu.pic.acknowledge(),0x72);
});

test('PIT channel zero raises IRQ0 after the programmed interval',()=>{
 const cpu=machine();
 cpu.portWrite(0x21,0xfe); // unmask PIT IRQ0
 cpu.portWrite(0x43,0x34); // channel 0, low/high, rate generator
 cpu.portWrite(0x40,4);
 cpu.portWrite(0x40,0);
 assert.equal(cpu.pic.pending(),0);
 cpu.pit.tick(3);
 assert.equal(cpu.pic.pending(),0);
 cpu.pit.tick(1);
 assert.equal(cpu.pic.pending(),1);
 assert.equal(cpu.pic.acknowledge(),8);
});
