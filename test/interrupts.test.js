const test=require('node:test');
const assert=require('node:assert/strict');
const {CPU}=require('../src/pc');

function machine(){return new CPU(null,2);}

test('slave PIC IRQs are delivered through the master IRQ2 cascade',()=>{
 const cpu=machine();
 cpu.raiseIRQ(8);
 cpu.pic.mask=0xfb; // unmask master cascade IRQ2
 cpu.slavePIC.mask=0xfe; // unmask slave IRQ0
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
 cpu.raiseIRQ(12);
 cpu.pic.mask=0xfb; // unmask master cascade IRQ2
 cpu.slavePIC.mask=0xff;
 assert.equal(cpu.pic.pending(),0);
 cpu.slavePIC.mask=0xef;
 assert.equal(cpu.pic.pending(),1<<2);
 assert.equal(cpu.pic.acknowledge(),0x74);
});

test('master IRQ2 masking blocks slave delivery without losing the request',()=>{
 const cpu=machine();
 cpu.raiseIRQ(10);
 cpu.slavePIC.mask=0xfb;
 cpu.pic.mask=0xff;
 assert.equal(cpu.pic.pending(),0);
 cpu.pic.mask=0xfb;
 assert.equal(cpu.pic.pending(),1<<2);
 assert.equal(cpu.pic.acknowledge(),0x72);
});

test('PIT channel zero raises IRQ0 after the programmed interval',()=>{
 const cpu=machine();
 cpu.portRead(0x40); // initialize the PIT/PIC model
 cpu.pic.mask=0xfe; // unmask PIT IRQ0
 cpu.pit.control(0x34); // channel 0, low/high, rate generator
 cpu.pit.write(4);
 cpu.pit.write(0);
 assert.equal(cpu.pic.pending(),0);
 cpu.pit.tick(3);
 assert.equal(cpu.pic.pending(),0);
 cpu.pit.tick(1);
 assert.equal(cpu.pic.pending(),1);
 assert.equal(cpu.pic.acknowledge(),8);
});

test('PIC mask register is writable and readable through port I/O',()=>{
 const cpu=machine();
 assert.equal(cpu.portRead(0x21),0xff);
 cpu.portWrite(0x21,0xfb);
 assert.equal(cpu.portRead(0x21),0xfb);
 cpu.portWrite(0xa1,0xfe);
 assert.equal(cpu.portRead(0xa1),0xfe);
});

test('PIT channel zero can be programmed through port I/O',()=>{
 const cpu=machine();
 cpu.portRead(0x40); // initialize timer and PIC devices
 cpu.portWrite(0x21,0xfe); // unmask IRQ0
 cpu.portWrite(0x43,0x34);
 cpu.portWrite(0x40,4);
 cpu.portWrite(0x40,0);
 assert.equal(cpu.pit.reload,4);
 cpu.pit.tick(4);
 assert.equal(cpu.pic.pending(),1);
});
