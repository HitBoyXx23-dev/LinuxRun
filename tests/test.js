const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');const {boot}=require('../src/pc');const b=Buffer.alloc(24*2048);let d=16*2048;b[d]=0;b.write('CD001',d+1);b.write('EL TORITO SPECIFICATION',d+7);b.writeUInt32LE(20,d+71);b[17*2048]=255;b.write('CD001',17*2048+1);let c=20*2048;b[c]=1;b[c+30]=85;b[c+31]=170;let sum=0;for(let i=0;i<32;i+=2)sum=(sum+b.readUInt16LE(c+i))&65535;b.writeUInt16LE((-sum)&65535,c+28);b[c+32]=136;b.writeUInt16LE(1,c+38);b.writeUInt32LE(21,c+40);Buffer.from([0xb8,0x41,0x0e,0xcd,0x10,0xf4]).copy(b,21*2048);let dir=fs.mkdtempSync(path.join(os.tmpdir(),'linuxrun-'));let p=path.join(dir,'test.iso');fs.writeFileSync(p,b);let fd=fs.openSync(p,'r');try{let cpu=boot(fd);cpu.run();assert.equal(cpu.get8(0),65);assert(cpu.halted);console.log('Synthetic ISO boot test passed')}finally{fs.closeSync(fd);fs.rmSync(dir,{recursive:true})}
const {CPU}=require('../src/pc');const cpu=new CPU();cpu.mem.set([0xe8,0x01,0x00,0xf4,0xb8,0x34,0x12,0xc3],0x7c00);cpu.run();assert.equal(cpu.r[0],0x1234);assert.equal(cpu.r[4],0x7c00);console.log('CALL/RET test passed');
const dir2=fs.mkdtempSync(path.join(os.tmpdir(),'linuxrun-disk-'));const p2=path.join(dir2,'disk.iso');fs.writeFileSync(p2,Buffer.alloc(4096,0x5a));const fd2=fs.openSync(p2,'r');try{const c=new CPU(fd2);c.r[2]=0xe0;c.r[6]=0x500;c.r[0]=0x4200;c.mem[0x500]=16;c.mem.writeUInt16LE(1,0x502);c.mem.writeUInt16LE(0x800,0x504);c.mem.writeBigUInt64LE(1n,0x508);c.disk();assert.equal(c.cf,false);assert.equal(c.mem[0x800],0x5a);c.mem.writeBigUInt64LE(9n,0x508);c.r[0]=0x4200;c.disk();assert.equal(c.cf,true);console.log('BIOS extended disk read and error tests passed')}finally{fs.closeSync(fd2);fs.rmSync(dir2,{recursive:true})}
const t=new CPU();t.mem.set([0xbb,0x00,0x05,0xbe,0x02,0x00,0xc7,0x40,0x04,0x34,0x12,0x8b,0x40,0x04,0x83,0xc0,0x01,0x3d,0x35,0x12,0x75,0x01,0xf4,0x90],0x7c00);t.run();assert.equal(t.r[0],0x1235);assert.equal(t.mem.readUInt16LE(0x506),0x1234);console.log('ModR/M memory and arithmetic test passed');
const u=new CPU();u.mem.set([0xb8,0xff,0x7f,0x40,0xf4],0x7c00);u.run();assert.equal(u.r[0],0x8000);assert(u.of);assert(u.sf);console.log('Signed overflow test passed');
const f=new CPU();f.mem.set([0xf9,0x9c,0xf8,0x9d,0xf4],0x7c00);f.run();assert(f.cf);console.log('FLAGS stack roundtrip passed');
const img=Buffer.alloc(24*2048);for(let i=16;i<=17;i++)img.write('CD001',i*2048+1);img.write('EL TORITO SPECIFICATION',16*2048+7);img.writeUInt32LE(20,16*2048+71);img[17*2048]=255;b.copy(img,20*2048,20*2048,21*2048);img[20*2048+64]=0x91;img[20*2048+65]=0xef;img.writeUInt16LE(1,20*2048+66);img[20*2048+96]=0x88;img.writeUInt32LE(22,20*2048+104);const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'linuxrun-catalog-'));try{const p=path.join(tmp,'a.iso');fs.writeFileSync(p,img);const fd=fs.openSync(p,'r');try{const info=require('../src/iso').inspect(fd);assert.equal(info.entries.length,2);assert.equal(info.entries[1].platform,239);console.log('BIOS and EFI catalog inspection passed');}finally{fs.closeSync(fd)}}finally{fs.rmSync(tmp,{recursive:true})}
const j=new CPU();j.mem.set([0xeb,0x02,0x00,0x00,0xf4],0x7c00);j.run();assert.equal(j.ip,0x7c05);console.log('Short jump regression passed');
const w=new CPU();w.mem.set([0x66,0xb8,0xff,0xff,0xff,0x7f,0x66,0x05,1,0,0,0,0x66,0x50,0x66,0x5b,0xb8,0x34,0x12,0xf4],0x7c00);w.run();assert.equal(w.wide[0],0x80001234);assert.equal(w.wide[3],0x80000000);assert(w.of);assert.equal(w.r[4],0x7c00);console.log('32-bit operand arithmetic, stack and low-word preservation passed');
const sys=new CPU();sys.mem.set([0x0f,0x20,0xc0,0x66,0xb8,0x20,0,0,0,0x0f,0x22,0xd8,0x0f,0x20,0xdb,0xf4],0x7c00);sys.run();assert.equal(sys.wide[3],32);assert.equal(sys.cr[3],32);console.log('Control register read/write passed');
const cp=new CPU();cp.mem.set([0x0f,0xa2,0xf4],0x7c00);cp.run();assert.equal(cp.wide[0],1);assert.equal(cp.wide[3],0x756e694c);console.log('Conservative CPUID passed');
const pe=new CPU();pe.mem.set([0xb8,0x11,0,0x0f,0x22,0xc0],0x7c00);assert.throws(()=>pe.run(),/Protected mode/);console.log('Unsupported mode transition fails explicitly');
const dt=new CPU();dt.mem.writeUInt16LE(0x17,0x500);dt.mem.writeUInt32LE(0x123456,0x502);dt.mem.set([0x0f,1,0x16,0,5,0x0f,1,0x06,0x10,5,0x0f,1,0x1e,0,5,0x0f,1,0x0e,0x20,5,0xf4],0x7c00);dt.run();assert.deepEqual(dt.gdtr,{limit:23,base:0x123456});assert.deepEqual(dt.idtr,dt.gdtr);assert.equal(dt.mem.readUInt32LE(0x512),0x123456);assert.equal(dt.mem.readUInt32LE(0x522),0x123456);console.log('Descriptor table load/store passed');
const pm=new CPU();pm.mem.writeUInt16LE(15,0x500);pm.mem.writeUInt32LE(0x600,0x502);pm.mem.set([0xff,0xff,0,0,0,0x9a,0xcf,0],0x608);pm.mem.set([0x0f,1,0x16,0,5,0xb8,0x11,0,0x0f,0x22,0xc0,0xea,0,0x80,8,0],0x7c00);pm.mem.set([0xb8,0x78,0x56,0x34,0x12,0xf4],0x8000);pm.run();assert.equal(pm.wide[0],0x12345678);assert.equal(pm.cs,8);assert(pm.protectedCS.wide);console.log('Protected mode far jump and 32-bit instruction passed');
const ps=new CPU();ps.cr=new Uint32Array([17,0,0,0,0]);ps.gdtr={base:0x600,limit:23};ps.mem.set([255,255,0,0,0,0x9a,0xcf,0],0x608);ps.mem.set([255,255,0,0,0,0x92,0xcf,0],0x610);ps.protectedCS=ps.descriptor(8);ps.cs=8;ps.ip=0x8000;ps.mem.set([0xb8,16,0,0,0,0x8e,0xd8,0x8e,0xd0,0xbc,0,0x90,0,0,0xb8,0x78,0x56,0x34,0x12,0xa3,0,0x70,0,0,0x50,0x5b,0xe8,1,0,0,0,0xf4,0xa1,0,0x70,0,0,0xc3],0x8000);ps.run();assert.equal(ps.wide[0],0x12345678);assert.equal(ps.wide[3],0x12345678);assert.equal(ps.wide[4],0x9000);assert.equal(ps.mem.readUInt32LE(0x7000),0x12345678);console.log('Protected data and stack segments, memory and CALL/RET passed');
const sib=new CPU();sib.cr=new Uint32Array([17,0,0,0,0]);sib.gdtr={base:0x600,limit:23};sib.mem.set([255,255,0,0,0,0x9a,0xcf,0],0x608);sib.mem.set([255,255,0,0,0,0x92,0xcf,0],0x610);sib.protectedCS=sib.descriptor(8);sib.protectedSegments={ds:sib.descriptor(16),ss:sib.descriptor(16)};sib.ip=0x8000;sib.wide[3]=0x7000;sib.wide[1]=3;sib.mem.set([0xc7,0x44,0x8b,4,42,0,0,0,0x8b,0x44,0x8b,4,0x83,0xc0,1,0x83,0xf8,43,0x75,1,0xf4,0x90],0x8000);sib.run();assert.equal(sib.wide[0],43);assert.equal(sib.mem.readUInt32LE(0x7010),42);assert(sib.z);console.log('Protected SIB, arithmetic and conditional jump passed');
const pg=new CPU();pg.cr=new Uint32Array([0x80010011,0,0x1000,0x2000,0]);pg.mem.writeUInt32LE(0x3003,0x2000);pg.mem.writeUInt32LE(0x5003,0x3000+4*4);pg.mem.writeUInt32LE(0x7003,0x3000+5*4);pg.linearWrite(0x4ffe,4,0x12345678);assert.equal(pg.linearRead(0x4ffe,4),0x12345678);assert.equal(pg.mem.readUInt16LE(0x5ffe),0x5678);assert.equal(pg.mem.readUInt16LE(0x7000),0x1234);assert.equal(pg.mem.readUInt32LE(0x3010)&96,96);assert.throws(()=>pg.linearRead(0x6000,1),/Page fault/);assert.equal(pg.cr[2],0x6000);pg.mem.writeUInt32LE(0x5001,0x3010);assert.throws(()=>pg.linearWrite(0x4000,1,1),/write protected/);console.log('Legacy paging cross-page access and faults passed');
const ex=new CPU();ex.cr=new Uint32Array([17,0,0,0x2000,0]);ex.protectedCS={base:0,limit:0xffffffff,wide:true};ex.ip=0x8000;ex.mem.writeUInt32LE(0x3003,0x2000);ex.mem.writeUInt32LE(0x9003,0x3020);ex.mem.set([0xb8,0x11,0,0,0x80,0x0f,0x22,0xc0],0x8000);ex.mem.set([0xbb,42,0,0,0,0xf4],0x9008);ex.run();assert.equal(ex.wide[3],42);console.log('Protected control register paging transition and mapped instruction fetch passed');
const pae=new CPU();pae.cr=new Uint32Array([0x80010011,0,0,0x2000,32]);pae.mem.writeBigUInt64LE(0x3001n,0x2000);pae.mem.writeBigUInt64LE(0x4003n,0x3000);pae.mem.writeBigUInt64LE(0x5003n,0x4020);pae.mem.writeBigUInt64LE(0x7003n,0x4028);pae.linearWrite(0x4ffe,4,0xabcdef12);assert.equal(pae.linearRead(0x4ffe,4),0xabcdef12);assert.equal(pae.mem.readUInt16LE(0x5ffe),0xef12);assert.equal(pae.mem.readBigUInt64LE(0x4020)&96n,96n);assert.throws(()=>pae.linearRead(0x6000,1),/Page fault/);assert.equal(pae.cr[2],0x6000);pae.mem.writeBigUInt64LE(0x5001n,0x4020);assert.throws(()=>pae.linearWrite(0x4000,1,1),/write protected/);console.log('PAE cross-page translation and protection passed');
pae.mem.writeBigUInt64LE(0x83n,0x3000);pae.linearWrite(0x1234,2,0xbeef);assert.equal(pae.mem.readUInt16LE(0x1234),0xbeef);assert.equal(pae.mem.readBigUInt64LE(0x3000)&96n,96n);console.log('PAE 2 MiB page translation passed');
const pe2=new CPU();pe2.cr=new Uint32Array([17,0,0,0,0]);pe2.protectedCS={base:0,limit:0xffffffff,wide:true};pe2.mem.set([0xb8,32,0,0,0,0x0f,0x22,0xe0,0xf4],0x7c00);pe2.run();assert.equal(pe2.cr[4],32);console.log('Protected CR4 PAE enable passed');
const lm=new CPU();lm.cr=new Uint32Array([17,0,0,0x2000,32]);lm.protectedCS={base:0,limit:0xffffffff,wide:true};lm.mem.set([0xb9,0x80,0,0,0xc0,0xb8,0,1,0,0,0xba,0,0,0,0,0x0f,0x30,0x0f,0x32,0xf4],0x7c00);lm.run();assert.equal(lm.wide[0],256);assert.equal(lm.readMSR(0xc0000080),256n);console.log('EFER MSR instructions passed');
lm.cr[0]=0x80010011;assert.equal(lm.readMSR(0xc0000080),0x500n);for(const [p,v] of [[0x2800,0x3003n],[0x3000,0x4003n],[0x4000,0x5003n],[0x5008,0x6003n]])lm.mem.writeBigUInt64LE(v,p);assert.equal(lm.translate64(0xffff800000001234n,true),0x6234);assert.equal(lm.mem.readBigUInt64LE(0x5008)&96n,96n);assert.throws(()=>lm.translate64(0x800000000000n),/Noncanonical/);assert.throws(()=>lm.translate64(0xffff800000002000n),/Page fault/);assert.equal(lm.cr2Full,0xffff800000002000n);assert.throws(()=>lm.writeMSR(0xc0000080,0n),/Cannot change/);console.log('Four-level high-half paging and EFER activation passed');
const x64=new CPU();x64.cr=new Uint32Array([0x80010011,0,0,0x2000,32]);x64.efer=256n;x64.protectedCS={base:0,limit:0xffffffff,wide:true};x64.gdtr={base:0x600,limit:15};x64.mem.set([255,255,0,0,0,0x9a,0xaf,0],0x608);for(const [p,v] of [[0x2000,0x3003n],[0x3000,0x4003n],[0x4000,0x83n]])x64.mem.writeBigUInt64LE(v,p);x64.ip=0x8000;x64.mem.set([0xea,0,0x90,0,0,8,0],0x8000);x64.mem.set([0x48,0xbc,0,0xa0,0,0,0,0,0,0,0x49,0xb8,0xff,0xff,0xff,0xff,0,0,0,0,0x49,0xb9,1,0,0,0,0,0,0,0,0x4d,0x01,0xc8,0x41,0x50,0x41,0x5a,0xf4],0x9000);x64.run();assert.equal(x64.reg64[8],0x100000000n);assert.equal(x64.reg64[10],0x100000000n);assert.equal(x64.reg64[4],0xa000n);console.log('Long mode far jump, REX registers, arithmetic and stack passed');
x64.halted=false;x64.rip=0x9100n;x64.reg64[3]=0xb000n;x64.reg64[1]=2n;x64.mem.set([0x48,0xc7,0x44,0xcb,0x08,0xff,0xff,0xff,0xff,0x48,0x8b,0x44,0xcb,0x08,0x48,0x83,0xc0,2,0x48,0x83,0xf8,1,0x75,0x08,0x48,0x8d,0x15,0x10,0,0,0,0xf4,0x90,0xcc],0x9100);x64.run();assert.equal(x64.mem.readBigUInt64LE(0xb018),0xffffffffffffffffn);assert.equal(x64.reg64[0],1n);assert.equal(x64.reg64[2],0x912fn);console.log('64-bit SIB, sign-extended immediate, conditional branch and RIP-relative LEA passed');
const ram=new CPU(null,32);assert.equal(ram.mem.length,32*1048576);ram.linearWrite(0x1000000,4,0x12345678);assert.equal(ram.linearRead(0x1000000,4),0x12345678);assert.throws(()=>new CPU(null,0),/RAM/);console.log('Configurable RAM and high physical memory passed');
ram.mem.set([0xcd,0x15],0x7c00);for(let i=0;i<3;i++){ram.ip=0x7c00;ram.wide[0]=0xe820;ram.wide[2]=0x534d4150;ram.wide[1]=20;ram.r[7]=0x500;ram.step();assert(!ram.cf);assert.equal(ram.wide[0],0x534d4150);assert.equal(ram.wide[3],i===2?0:i+1);}assert.equal(ram.mem.readBigUInt64LE(0x500),1048576n);assert.equal(ram.mem.readBigUInt64LE(0x508),31n*1048576n);console.log('BIOS E820 memory map enumeration passed');
const a20=new CPU(null,2);assert.equal(a20.addr(0xffff,0x10),0);a20.mem.set([0xb0,2,0xe6,0x92,0xe4,0x92,0xf4],0x7c00);a20.run();assert.equal(a20.addr(0xffff,0x10),0x100000);assert.equal(a20.get8(0),2);console.log('A20 port and address wrapping passed');
const aBIOS=new CPU(null,2);aBIOS.mem.set([0xb8,1,0x24,0xcd,0x15,0xb8,2,0x24,0xcd,0x15,0xf4],0x7c00);aBIOS.run();assert.equal(aBIOS.get8(0),1);assert(!aBIOS.cf);console.log('BIOS A20 enable and query passed');
const serial=new CPU();let output='';serial.serialOutput=v=>output+=String.fromCharCode(v);serial.mem.set([0xba,0xf8,3,0xb0,65,0xee,0xba,0xfd,3,0xec,0xf4],0x7c00);serial.run();assert.equal(output,'A');assert.equal(serial.get8(0),0x60);assert.throws(()=>serial.portRead(0x123),/Unsupported/);console.log('Serial output and status passed');
const io32=new CPU();io32.cr=new Uint32Array([17,0,0,0,0]);io32.protectedCS={base:0,limit:0xffffffff,wide:true};io32.wide[0]=0x12345641;io32.wide[2]=0x3f8;let out32='';io32.serialOutput=v=>out32+=String.fromCharCode(v);io32.mem.set([0xee,0xba,0xfd,3,0,0,0xec,0xf4],0x7c00);io32.run();assert.equal(out32,'A');assert.equal(io32.wide[0],0x12345660);console.log('Protected-mode serial I/O passed');
x64.halted=false;x64.rip=0x9200n;x64.reg64[0]=0x123456789abcde42n;x64.reg64[2]=0x3f8n;let out64='';x64.serialOutput=v=>out64+=String.fromCharCode(v);x64.mem.set([0xee,0xba,0xfd,3,0,0,0xec,0xf4],0x9200);x64.run();assert.equal(out64,'B');assert.equal(x64.reg64[0],0x123456789abcde60n);console.log('Long-mode serial I/O passed');
const timer=new CPU();for(const [p,v] of [[0x20,0x11],[0x21,0x20],[0x21,4],[0x21,1],[0x21,0xfe],[0x43,0x34],[0x40,4],[0x40,0]])timer.portWrite(p,v);timer.pit.tick(3);assert.equal(timer.pic.pending(),0);timer.pit.tick();assert.equal(timer.pic.pending(),1);assert.equal(timer.pic.acknowledge(),0x20);timer.portWrite(0x20,0x0b);assert.equal(timer.portRead(0x20),1);timer.portWrite(0x20,0x20);assert.equal(timer.portRead(0x20),0);console.log('PIC initialization, masking, acknowledge and EOI passed');
timer.pit.tick(2);timer.portWrite(0x43,0);timer.pit.tick();assert.equal(timer.portRead(0x40),2);assert.equal(timer.portRead(0x40),0);timer.pit.tick();assert.equal(timer.pic.pending(),1);console.log('PIT periodic tick and latched counter passed');
const irq=new CPU();irq.portWrite(0x21,0xfe);irq.mem.writeUInt16LE(0x9000,8*4);irq.mem.writeUInt16LE(0,8*4+2);irq.mem.set([0xfb,0x90,0xf4],0x7c00);irq.mem.set([0xb0,0x20,0xe6,0x20,0xcf],0x9000);irq.pic.raise(0);irq.cf=true;irq.step();irq.step();assert.equal(irq.ip,0x7c02);irq.step();assert.equal(irq.ip,0x9000);assert.equal(irq.r[4],0x7bfa);assert(!irq.iff);irq.step();irq.step();irq.step();assert.equal(irq.ip,0x7c02);assert.equal(irq.r[4],0x7c00);assert(irq.iff&&irq.cf);irq.step();assert(irq.halted);console.log('Real-mode IRQ delivery, STI shadow, EOI and IRET passed');
const priority=new CPU();priority.portWrite(0x21,0);priority.pic.raise(3);assert.equal(priority.pic.acknowledge(),11);priority.pic.raise(4);assert.equal(priority.pic.pending(),0);priority.pic.raise(1);assert.equal(priority.pic.acknowledge(),9);console.log('PIC fixed priority nesting passed');
const pi=new CPU();pi.cr=new Uint32Array([17,0,0,0,0]);pi.gdtr={base:0x600,limit:23};pi.mem.set([255,255,0,0,0,0x9a,0xcf,0],0x608);pi.mem.set([255,255,0,0,0,0x92,0xcf,0],0x610);pi.cs=8;pi.protectedCS=pi.descriptor(8);pi.protectedSegments={ss:pi.descriptor(16)};pi.wide[4]=0xa000;pi.idtr={base:0x1000,limit:0x7ff};pi.mem.set([0,0x90,8,0,0,0x8e,0,0],0x1040);pi.mem.set([0xfb,0x90,0xf4],0x7c00);pi.mem[0x9000]=0xcf;pi.portWrite(0x21,0xfe);pi.pic.raise(0);pi.cf=true;pi.step();pi.step();pi.step();assert.equal(pi.ip,0x9000);assert.equal(pi.wide[4],0x9ff4);assert(!pi.iff);pi.step();assert.equal(pi.ip,0x7c02);assert.equal(pi.wide[4],0xa000);assert(pi.iff&&pi.cf);pi.step();assert(pi.halted);console.log('Protected-mode IRQ gate, STI shadow and IRET passed');
const li=new CPU();li.cr=new Uint32Array([0x80010011,0,0,0x2000,32]);li.efer=256n;li.gdtr={base:0x600,limit:15};li.mem.set([255,255,0,0,0,0x9a,0xaf,0],0x608);for(const [p,v] of [[0x2000,0x3003n],[0x3000,0x4003n],[0x4000,0x83n]])li.mem.writeBigUInt64LE(v,p);li.enter64(0x8000,8,li.descriptor(8));li.reg64[4]=0xa008n;li.idtr={base:0x1000,limit:0xfff};li.mem.set([0,0x90,8,0,0,0x8e,0,0,0,0,0,0,0,0,0,0],0x1080);li.mem.set([0xfb,0x90,0xf4],0x8000);li.mem.set([0x48,0xcf],0x9000);li.portWrite(0x21,0xfe);li.pic.raise(0);li.cf=true;li.step();li.step();li.step();assert.equal(li.rip,0x9000n);assert.equal(li.reg64[4],0x9fd8n);assert(!li.iff);assert.equal(li.mem.readBigUInt64LE(0x9ff0),0xa008n);li.step();assert.equal(li.rip,0x8002n);assert.equal(li.reg64[4],0xa008n);assert(li.iff&&li.cf);li.step();assert(li.halted);console.log('Long-mode IRQ gate, aligned stack, STI shadow and IRETQ passed');
const wake=new CPU();wake.portWrite(0x21,0xfe);wake.portWrite(0x43,0x30);wake.portWrite(0x40,20);wake.portWrite(0x40,0);wake.mem.writeUInt16LE(0x9000,32);wake.mem.set([0xfb,0xf4,0xfa,0xf4],0x7c00);wake.mem.set([0xb0,0x20,0xe6,0x20,0xcf],0x9000);wake.run(30);assert(wake.halted&&!wake.iff);assert.equal(wake.ip,0x7c04);assert.equal(wake.pic.isr,0);assert.equal(wake.r[4],0x7c00);console.log('HLT timer wakeup and interrupt return passed');
const masked=new CPU();masked.portWrite(0x21,255);masked.mem.set([0xfb,0xf4],0x7c00);masked.pic.raise(0);masked.run(10);assert(masked.halted);assert.equal(masked.ip,0x7c02);console.log('Masked IRQ does not wake halted CPU passed');
const pci=new CPU();pci.portWriteWide(0xcf8,4,0x80000000);assert.equal(pci.portReadWide(0xcfc,4),0x12378086);pci.portWriteWide(0xcf8,4,0x80000800);assert.equal(pci.portReadWide(0xcfc,4),0x70008086);pci.portWriteWide(0xcf8,4,0x80001000);assert.equal(pci.portReadWide(0xcfc,4),0xffffffff);pci.portWriteWide(0xcf8,4,0);assert.equal(pci.portReadWide(0xcfc,4),0xffffffff);assert.throws(()=>pci.portReadWide(0x123,4),/Wide/);console.log('PCI configuration enumeration and absent devices passed');
const pci32=new CPU();pci32.cr=new Uint32Array([17,0,0,0,0]);pci32.protectedCS={base:0,limit:0xffffffff,wide:true};pci32.mem.set([0xba,0xf8,0x0c,0,0,0xb8,0,0,0,0x80,0xef,0xba,0xfc,0x0c,0,0,0xed,0xf4],0x7c00);pci32.run();assert.equal(pci32.wide[0],0x12378086);console.log('Protected-mode PCI dword IN/OUT passed');
const cd=new CPU();function sendPacket(c,p){c.portWrite(0x1f7,0xa0);assert.equal(c.portRead(0x1f7),0x48);for(let i=0;i<12;i+=2)c.portWriteWide(0x1f0,2,p[i]|p[i+1]<<8)}function readPacket(c,n){const b=Buffer.alloc(n);for(let i=0;i<n;i+=2)b.writeUInt16LE(c.portReadWide(0x1f0,2),i);return b}let pkt=Buffer.alloc(12);pkt[0]=0x12;pkt[4]=36;sendPacket(cd,pkt);assert.equal(readPacket(cd,36).toString('ascii',8,16),'LINUXRUN');assert.equal(cd.portRead(0x1f7),0x40);console.log('ATAPI inquiry and PIO data passed');
const afs=require('node:fs'),aos=require('node:os'),apath=require('node:path');const ad=afs.mkdtempSync(apath.join(aos.tmpdir(),'linuxrun-cd-'));try{const f=apath.join(ad,'disc');afs.writeFileSync(f,Buffer.concat([Buffer.alloc(2048),Buffer.alloc(2048,0x5a)]));cd.fd=afs.openSync(f,'r');try{pkt.fill(0);pkt[0]=0x25;sendPacket(cd,pkt);assert.equal(readPacket(cd,8).readUInt32BE(0),1);pkt[0]=0x28;pkt.writeUInt32BE(1,2);pkt.writeUInt16BE(1,7);sendPacket(cd,pkt);assert.deepEqual(readPacket(cd,2048),Buffer.alloc(2048,0x5a));pkt.writeUInt32BE(2,2);sendPacket(cd,pkt);assert.equal(cd.portRead(0x1f7),0x41);console.log('ATAPI capacity, sector read and bounds passed')}finally{afs.closeSync(cd.fd)}}finally{afs.rmSync(ad,{recursive:true,force:true})}
const ide=new CPU();ide.portWriteWide(0xcf8,4,0x80000900);assert.equal(ide.portReadWide(0xcfc,4),0x70108086);assert.equal(ide.portReadWide(0xcfc+0,2),0x8086);ide.portWriteWide(0xcf8,4,0x8000080c);assert.equal(ide.portRead(0xcfe),0x80);console.log('PCI multifunction IDE discovery passed');
ide.portWrite(0x3f6,4);assert.equal(ide.portRead(0x3f6),0x80);ide.portWrite(0x3f6,0);assert.equal(ide.portRead(0x1f4),0x14);assert.equal(ide.portRead(0x1f5),0xeb);ide.portWrite(0x1f7,0xa0);ide.portWriteWide(0x1f0,4,0x12);ide.portWriteWide(0x1f0,4,36);ide.portWriteWide(0x1f0,4,0);const inquiry=Buffer.alloc(36);for(let i=0;i<36;i+=4)inquiry.writeUInt32LE(ide.portReadWide(0x1f0,4),i);assert.equal(inquiry.toString('ascii',8,16),'LINUXRUN');assert.equal(ide.portRead(0x1f7),0x40);console.log('ATAPI reset signature and dword packet transfer passed');
const cfg=new CPU();cfg.portWriteWide(0xcf8,4,0x80000904);assert.equal(cfg.portReadWide(0xcfc,2),1);cfg.portWriteWide(0xcfc,2,0xffff);assert.equal(cfg.portReadWide(0xcfc,2),7);cfg.portWriteWide(0xcf8,4,0x80000900);cfg.portWriteWide(0xcfc,4,0);assert.equal(cfg.portReadWide(0xcfc,4),0x70108086);cfg.portWriteWide(0xcf8,4,0x80001004);cfg.portWriteWide(0xcfc,2,0);assert.equal(cfg.portReadWide(0xcfc,2),65535);console.log('PCI command register masks and read-only identity passed');
const casc=new CPU();casc.portWrite(0x21,0xfb);casc.portWrite(0xa1,0xbf);casc.raiseIRQ(14);assert.equal(casc.pic.acknowledge(),0x76);assert.equal(casc.pic.isr,4);assert.equal(casc.slavePIC.isr,64);casc.portWrite(0xa0,0x20);casc.portWrite(0x20,0x20);assert.equal(casc.pic.pending(),0);console.log('Cascaded IRQ14 acknowledgment and dual EOI passed');
const cdIRQ=new CPU();cdIRQ.portWrite(0x21,0xfb);cdIRQ.portWrite(0xa1,0xbf);cdIRQ.portWrite(0x1f7,0xa1);assert.equal(cdIRQ.pic.acknowledge(),0x76);assert(cdIRQ.atapi.irq);cdIRQ.portRead(0x3f6);assert(cdIRQ.atapi.irq);cdIRQ.portRead(0x1f7);assert(!cdIRQ.atapi.irq);const quiet=new CPU();quiet.portWrite(0x21,0xfb);quiet.portWrite(0xa1,0xbf);quiet.portWrite(0x3f6,2);quiet.portWrite(0x1f7,0xa1);assert.equal(quiet.pic.pending(),0);console.log('ATAPI IRQ14, alternate status and nIEN passed');
const bulk=new CPU();bulk.cr=new Uint32Array([17,0,0,0,0]);bulk.gdtr={base:0x600,limit:23};bulk.mem.set([255,255,0,0,0,0x9a,0xcf,0],0x608);bulk.mem.set([255,255,0,0,0,0x92,0xcf,0],0x610);bulk.cs=8;bulk.protectedCS=bulk.descriptor(8);bulk.protectedSegments={ds:bulk.descriptor(16),es:bulk.descriptor(16)};bulk.wide[2]=0x1f0;bulk.wide[7]=0x5000;bulk.wide[1]=18;sendPacket(bulk,Buffer.from([0x12,0,0,0,36,0,0,0,0,0,0,0]));bulk.mem.set([0xfc,0xf3,0x66,0x6d,0xf4],0x7c00);bulk.run(25);assert.equal(bulk.mem.toString('ascii',0x5008,0x5010),'LINUXRUN');assert.equal(bulk.wide[1],0);assert.equal(bulk.wide[7],0x5024);console.log('Protected REP INSW reads ATAPI inquiry passed');
li.halted=false;li.iff=false;li.rip=0x8000n;li.reg64[2]=0x1f0n;li.reg64[6]=0x5000n;li.reg64[1]=3n;li.mem.set([0x12,0,0,0,36,0,0,0,0,0,0,0],0x5000);li.portWrite(0x1f7,0xa0);li.mem.set([0xfc,0xf3,0x6f,0xf4],0x8000);li.run(8);assert.equal(li.reg64[1],0n);assert.equal(li.reg64[6],0x500cn);assert.equal(readPacket(li,36).toString('ascii',8,16),'LINUXRUN');console.log('Long mode REP OUTSD sends ATAPI packet passed');
const realBulk=new CPU();realBulk.r[2]=0x1f0;realBulk.r[7]=0x5000;realBulk.wide[1]=0x12340012;sendPacket(realBulk,Buffer.from([0x12,0,0,0,36,0,0,0,0,0,0,0]));realBulk.mem.set([0xf3,0x6d,0xf4],0x7c00);realBulk.run(25);assert.equal(realBulk.mem.toString('ascii',0x5008,0x5010),'LINUXRUN');assert.equal(realBulk.wide[1],0x12340000);assert.equal(realBulk.r[7],0x5024);console.log('Real-mode REP INSW and upper count preservation passed');
const realOut=new CPU();realOut.r[2]=0x1f0;realOut.r[6]=0x5000;realOut.r[1]=3;realOut.mem.set([0x12,0,0,0,36,0,0,0,0,0,0,0],0x5000);realOut.portWrite(0x1f7,0xa0);realOut.mem.set([0xf3,0x66,0x6f,0xf4],0x7c00);realOut.run(8);assert.equal(realOut.r[6],0x500c);assert.equal(readPacket(realOut,36).toString('ascii',8,16),'LINUXRUN');console.log('Real-mode REP OUTSD passed');
const realPCI=new CPU();realPCI.mem.set([0xba,0xf8,0x0c,0x66,0xb8,0,0,0,0x80,0x66,0xef,0xba,0xfc,0x0c,0x66,0xed,0xf4],0x7c00);realPCI.run();assert.equal(realPCI.wide[0],0x12378086);console.log('Real-mode dword PCI I/O passed');
const overrideIO=new CPU(null,4);overrideIO.a20=true;overrideIO.wide[2]=0x1f0;overrideIO.wide[7]=0x120000;overrideIO.wide[1]=18;sendPacket(overrideIO,Buffer.from([0x12,0,0,0,36,0,0,0,0,0,0,0]));overrideIO.mem.set([0x67,0xf3,0x6d,0xf4],0x7c00);overrideIO.run(25);assert.equal(overrideIO.mem.toString('ascii',0x120008,0x120010),'LINUXRUN');assert.equal(overrideIO.wide[7],0x120024);assert.equal(overrideIO.wide[1],0);console.log('Real-mode address override passed');
const segIO=new CPU();segIO.r[2]=0x1f0;segIO.r[6]=0x100;segIO.r[1]=3;segIO.es=0x500;segIO.mem.set([0x12,0,0,0,36,0,0,0,0,0,0,0],0x5100);segIO.portWrite(0x1f7,0xa0);segIO.mem.set([0x26,0xf3,0x66,0x6f,0xf4],0x7c00);segIO.run(8);assert.equal(readPacket(segIO,36).toString('ascii',8,16),'LINUXRUN');console.log('Real-mode OUTS segment override passed');
{
const f=require('node:fs'),o=require('node:os'),p=require('node:path');const dir=f.mkdtempSync(p.join(o.tmpdir(),'linuxrun-'));const path=p.join(dir,'disk.img');f.writeFileSync(path,Buffer.alloc(1024));const c=new CPU();try{c.attachDisk(path);for(const [port,v] of [[0x176,0xe0],[0x172,1],[0x173,1],[0x177,0x30]])c.portWrite(port,v);for(let i=0;i<256;i++)c.portWriteWide(0x170,2,i);assert.equal(c.portRead(0x177),0x40);c.closeDisk();c.attachDisk(path);for(const [port,v] of [[0x176,0xe0],[0x172,1],[0x173,1],[0x177,0x20]])c.portWrite(port,v);for(let i=0;i<256;i++)assert.equal(c.portReadWide(0x170,2),i);console.log('ATA persistent sector write and reopen passed');c.portWrite(0x173,2);c.portWrite(0x177,0x20);assert.equal(c.portRead(0x177),0x41);console.log('ATA out-of-range sector rejection passed');}finally{c.closeDisk();f.rmSync(dir,{recursive:true,force:true})}}
{
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');const dir=fs.mkdtempSync(path.join(os.tmpdir(),'linuxrun-irq-'));const image=path.join(dir,'disk.img');fs.writeFileSync(image,Buffer.alloc(512));const c=new CPU();try{c.attachDisk(image);c.portWrite(0x21,0xfb);c.portWrite(0xa1,0x7f);c.portWrite(0x177,0xec);assert.equal(c.pic.acknowledge(),0x77);assert(c.hdd.irq);c.portRead(0x376);assert(c.hdd.irq);c.portRead(0x177);assert(!c.hdd.irq);c.portWrite(0xa0,0x20);c.portWrite(0x20,0x20);c.portWrite(0x376,2);c.portWrite(0x177,0xec);assert.equal(c.pic.pending(),0);console.log('ATA IRQ15 and nIEN passed');c.portWrite(0x376,0);for(const [p,v] of [[0x176,0xe0],[0x172,1],[0x173,0],[0x177,0x30]])c.portWrite(p,v);assert.equal(c.pic.pending(),0);for(let i=0;i<256;i++)c.portWriteWide(0x170,2,i);assert.equal(c.pic.acknowledge(),0x77);assert.equal(c.portRead(0x177),0x40);console.log('ATA write completion IRQ passed');}finally{c.closeDisk();fs.rmSync(dir,{recursive:true,force:true})}}
{
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');const dir=fs.mkdtempSync(path.join(os.tmpdir(),'linuxrun-bios-'));const image=path.join(dir,'disk.img');fs.writeFileSync(image,Buffer.alloc(1024));const c=new CPU();try{c.attachDisk(image);c.r[2]=0x80;c.r[0]=0x4100;c.r[3]=0x55aa;c.disk();assert(!c.cf);assert.equal(c.r[3],0xaa55);c.r[6]=0x600;c.mem.set([16,0,1,0,0,0x50,0,0,1,0,0,0,0,0,0,0],0x600);c.mem.fill(0x77,0x5000,0x5200);c.r[0]=0x4301;c.disk();assert(!c.cf);c.mem.fill(0,0x5000,0x5200);c.r[0]=0x4200;c.disk();assert(!c.cf);assert.deepEqual(c.mem.subarray(0x5000,0x5200),Buffer.alloc(512,0x77));c.mem[0x608]=2;c.r[0]=0x4200;c.disk();assert(c.cf);console.log('BIOS fixed disk EDD read, verified write and bounds passed')}finally{c.closeDisk();fs.rmSync(dir,{recursive:true,force:true})}}
{
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');const dir=fs.mkdtempSync(path.join(os.tmpdir(),'linuxrun-dma-'));const image=path.join(dir,'disk.img');fs.writeFileSync(image,Buffer.alloc(1024,0x59));const c=new CPU();try{c.attachDisk(image);c.portWriteWide(0xcf8,4,0x80000904);c.portWrite(0xcfc,5);c.mem.writeUInt32LE(0x5000,0x4000);c.mem.writeUInt16LE(512,0x4004);c.mem.writeUInt16LE(0x8000,0x4006);c.portWriteWide(0xc00c,4,0x4000);for(const [p,v] of [[0x176,0xe0],[0x172,1],[0x173,0],[0x174,0],[0x175,0],[0x177,0xc8],[0xc008,9]])c.portWrite(p,v);assert.deepEqual(c.mem.subarray(0x5000,0x5200),Buffer.alloc(512,0x59),JSON.stringify(c.ideDMA));assert.equal(c.portRead(0xc00a),4);c.portWrite(0xc008,0);c.portWrite(0xc00a,6);c.mem.fill(0x71,0x5000,0x5200);c.portWrite(0x177,0xca);c.portWrite(0xc008,1);assert.deepEqual(fs.readFileSync(image).subarray(0,512),Buffer.alloc(512,0x71));console.log('Secondary IDE DMA read and write passed');c.portWrite(0xc008,0);c.portWrite(0xc00a,6);c.mem.writeUInt32LE(0xfffffff0,0x4000);c.portWrite(0x177,0xc8);c.portWrite(0xc008,9);assert.equal(c.portRead(0xc00a),6);assert.equal(c.hdd.status,0x41);console.log('DMA invalid physical span rejected')}finally{c.closeDisk();fs.rmSync(dir,{recursive:true,force:true})}}
{
const c=new CPU();c.portWriteWide(0xcf8,4,0x80000904);c.portWrite(0xcfc,5);c.mem.writeUInt32LE(0x5000,0x4000);c.mem.writeUInt16LE(36,0x4004);c.mem.writeUInt16LE(0x8000,0x4006);c.portWriteWide(0xc004,4,0x4000);c.portWrite(0x1f1,1);sendPacket(c,Buffer.from([0x12,0,0,0,36,0,0,0,0,0,0,0]));assert.equal(c.atapi.status,0x80);c.portWrite(0xc000,9);assert.equal(c.mem.toString('ascii',0x5008,0x5010),'LINUXRUN',JSON.stringify(c.cdDMA));assert.equal(c.portRead(0xc002),4);assert.equal(c.atapi.status,0x40);console.log('Primary ATAPI DMA inquiry passed');c.portWrite(0xc000,0);c.portWrite(0xc002,6);c.mem.writeUInt32LE(0xffffffff,0x4000);c.portWrite(0x1f1,1);sendPacket(c,Buffer.from([0x12,0,0,0,36,0,0,0,0,0,0,0]));c.portWrite(0xc000,9);assert.equal(c.portRead(0xc002),6);assert.equal(c.atapi.status,0x41);console.log('ATAPI DMA invalid span rejected');}
{
const c=new CPU();c.mem.writeUInt16LE(0x9000,24);c.mem.set([0x0f,0x0b],0x7c00);c.mem[0x9000]=0xcf;c.step();assert.equal(c.ip,0x9000);assert.equal(c.mem.readUInt16LE(c.r[4]),0x7c00);c.step();assert.equal(c.ip,0x7c00);c.mem.writeUInt16LE(0x9000,12);c.mem[0x7c00]=0xcc;c.step();c.step();assert.equal(c.ip,0x7c01);console.log('Real-mode UD2 fault and INT3 trap return addresses passed');
}
{
pi.halted=false;pi.iff=false;pi.ip=0x7c00;pi.mem.set([0,0x90,8,0,0,0x8e,0,0],0x1030);pi.mem.set([0x0f,0x0b],0x7c00);pi.step();assert.equal(pi.ip,0x9000);assert.equal(pi.mem.readUInt32LE(pi.wide[4]),0x7c00);pi.step();assert.equal(pi.ip,0x7c00);console.log('Protected-mode UD2 fault and IRET passed');
li.halted=false;li.iff=false;li.rip=0x8000n;li.mem.set([0,0x90,8,0,0,0x8e,0,0,0,0,0,0,0,0,0,0],0x1030);li.mem[0x8000]=0xcc;li.step();assert.equal(li.rip,0x9000n);li.step();assert.equal(li.rip,0x8001n);console.log('Long-mode INT3 trap and IRETQ passed');
}
{
pi.ip=0x7c00;pi.wide[4]=0xa000;pi.mem.set([0,0x90,8,0,0,0x8e,0,0],0x1070);pi.protectedInterrupt(14,3);assert.equal(pi.wide[4],0x9ff0);assert.equal(pi.mem.readUInt32LE(0x9ff0),3);assert.equal(pi.mem.readUInt32LE(0x9ff4),0x7c00);pi.wide[4]+=4;pi.step();assert.equal(pi.ip,0x7c00);assert.equal(pi.wide[4],0xa000);console.log('Protected exception error-code frame and return passed');
li.rip=0x8000n;li.reg64[4]=0xa008n;li.mem.set([0,0x90,8,0,0,0x8e,0,0,0,0,0,0,0,0,0,0],0x10e0);li.longInterrupt(14,2);assert.equal(li.reg64[4],0x9fd0n);assert.equal(li.mem.readBigUInt64LE(0x9fd0),2n);assert.equal(li.mem.readBigUInt64LE(0x9fd8),0x8000n);li.reg64[4]+=8n;li.step();assert.equal(li.rip,0x8000n);assert.equal(li.reg64[4],0xa008n);console.log('Long exception error-code frame and return passed');
}
{
// Unmapped instruction fetch, with mapped IDT, handler and stack.
const c=new CPU();c.cr=new Uint32Array([0x80010011,0,0,0x2000,0]);c.gdtr={base:0x600,limit:23};c.mem.set([255,255,0,0,0,0x9a,0xcf,0],0x608);c.mem.set([255,255,0,0,0,0x92,0xcf,0],0x610);c.mem.writeUInt32LE(0x3003,0x2000);for(let i=0;i<16;i++)c.mem.writeUInt32LE(i*4096|3,0x3000+i*4);c.cs=8;c.protectedCS=c.descriptor(8);c.protectedSegments={ss:c.descriptor(16)};c.wide[4]=0xa000;c.idtr={base:0x1000,limit:0x7ff};c.mem.set([0,0x90,8,0,0,0x8e,0,0],0x1070);c.ip=0x10000;c.step();assert.equal(c.ip,0x9000);assert.equal(c.cr[2],0x10000);assert.equal(c.mem.readUInt32LE(0x9ff0),0);assert.equal(c.mem.readUInt32LE(0x9ff4),0x10000);console.log('Automatic protected page fault on unmapped fetch passed');
}
{const c=new CPU();c.wide[0]=0xdeadbeef;c.cf=c.of=true;c.mem.set([0x66,0x31,0xc0,0xf4],0x7c00);c.run();assert.equal(c.wide[0],0);assert(c.z&&c.pf&&!c.cf&&!c.of&&!c.sf);console.log('Real-mode XOR EAX,EAX boot regression passed');}
{const c=new CPU();c.wide[0]=0xffffffff;c.mem.writeUInt32LE(0x12345678,0x500);c.mem.set([0x66,0x31,0x06,0,5,0x66,0x8b,0x1e,0,5,0x66,0x33,0x1e,0,5,0xf4],0x7c00);c.run();assert.equal(c.mem.readUInt32LE(0x500),0xedcba987);assert.equal(c.wide[3],0);assert(c.z);console.log('Real-mode dword memory XOR and MOV passed');}
const copyBoot=new CPU();copyBoot.r[6]=0x500;copyBoot.r[7]=0x600;copyBoot.r[1]=2;copyBoot.mem.set([1,2,3,4,5,6,7,8],0x500);copyBoot.mem.set([0xf3,0x66,0xa5,0x6a,0xff,0x58,0xf4],0x7c00);copyBoot.run();assert.deepEqual([...copyBoot.mem.subarray(0x600,0x608)],[1,2,3,4,5,6,7,8]);assert.equal(copyBoot.r[0],65535);assert.equal(copyBoot.r[1],0);console.log('Bootloader REP MOVSD and immediate push passed');
{const c=new CPU();c.ds=0x100;c.es=0x200;c.mem.set([0x2e,0x8c,0x1e,0,5,0x26,0x8e,0x1e,0,5,0xf4],0x7c00);c.mem.writeUInt16LE(0x345,0x2500);c.run();assert.equal(c.mem.readUInt16LE(0x500),0x100);assert.equal(c.ds,0x345);console.log('Segment-prefixed MOV segment memory store and load passed');}
{const c=new CPU();c.es=0x200;c.wide[0]=0x12345678;c.mem.set([0x26,0x66,0x89,0x06,0,5,0x66,0x26,0x8b,0x1e,0,5,0xf4],0x7c00);c.run();assert.equal(c.mem.readUInt32LE(0x2500),0x12345678);assert.equal(c.wide[3],0x12345678);console.log('Combined segment and operand prefixes in both orders passed');}
{const c=new CPU();c.es=0x1234;c.ds=0x5678;c.mem.set([0x06,0x1f,0x1e,0x07,0x0e,0x1f,0xf4],0x7c00);c.run();assert.equal(c.es,0x1234);assert.equal(c.ds,0);assert.equal(c.r[4],0x7c00);console.log('Real-mode segment PUSH/POP boot regression passed');}
{const c=new CPU();c.ss=0x100;c.r[4]=0x200;c.fs=0x1234;c.mem.set([0x66,0x0f,0xa0,0x66,0x0f,0xa9,0x16,0x17,0xf4],0x7c00);c.step();assert.equal(c.r[4],0x1fc);assert.equal(c.mem.readUInt32LE(0x11fc),0x1234);c.step();assert.equal(c.gs,0x1234);c.step();c.step();assert(c.irqShadow);assert.equal(c.r[4],0x200);console.log('Wide FS/GS stack slots and POP SS shadow passed');}
{const c=new CPU();c.r[0]=0x1234;c.r[3]=0x5678;c.mem.set([0x93,0xff,0xf0,0x8f,0xc1,0xfe,0xc1,0xf4],0x7c00);c.run();assert.equal(c.r[0],0x5678);assert.equal(c.r[3],0x1234);assert.equal(c.r[1],0x5679);assert.equal(c.r[4],0x7c00);console.log('Real-mode exchange, indirect push/pop and byte increment passed');}
{const c=new CPU();c.mem.set([0x9a,0,0,0,9,0xf4],0x7c00);c.mem[0x9000]=0xcb;c.run();assert.equal(c.cs,0);assert.equal(c.r[4],0x7c00);assert.equal(c.ip,0x7c06);console.log('Real-mode far call and return passed');}
{const c=new CPU();c.r[0]=0x80;c.mem.set([0x98,0x99,0xff,0xd3,0xf4],0x7c00);c.r[3]=0x9000;c.mem[0x9000]=0xc3;c.run();assert.equal(c.r[0],0xff80);assert.equal(c.r[2],0xffff);assert.equal(c.r[4],0x7c00);console.log('Real-mode sign extension and indirect call passed');}
{const c=new CPU();c.r[0]=0x8001;c.mem.set([0xd1,0xe0,0xf4],0x7c00);c.run();assert.equal(c.r[0],2);assert(c.cf&&c.of&&!c.z);console.log('Real-mode SHL carry and overflow passed');}
{const c=new CPU();c.r[0]=0x81;c.mem.set([0xc0,0xc0,1,0xd0,0xf8,0xa8,0x80,0xf4],0x7c00);c.run();assert.equal(c.get8(0),1);assert(c.z);console.log('Real-mode rotate, arithmetic shift and TEST passed');}
{const c=new CPU();c.r[1]=2;c.z=true;c.mem.set([0xe1,0xfe,0xe3,2,0xb0,99,0xf4],0x7c00);c.run();assert.equal(c.r[1],0);assert.equal(c.get8(0),0);console.log('LOOPE and JCXZ passed');}
{const c=new CPU();c.r[0]=0xfffe;c.r[3]=3;c.mem.set([0xf7,0xeb,0xf7,0xfb,0xf4],0x7c00);c.step();assert.equal(c.r[0],0xfffa);assert.equal(c.r[2],0xffff);assert(!c.cf);c.step();assert.equal(c.r[0],0xfffe);assert.equal(c.r[2],0);console.log('Signed word multiply and divide passed');}
{const c=new CPU();c.r[0]=0x80;c.mem.set([0xf6,0xd8,0xf6,0xd0,0xf6,0xc0,0x7f,0xf4],0x7c00);c.step();assert(c.of&&c.cf);c.step();assert.equal(c.get8(0),0x7f);c.step();assert(!c.z);console.log('Byte NEG NOT TEST passed');}
{const c=new CPU();c.mem.writeUInt16LE(0x9000,0);c.mem.set([0xf7,0xf3],0x7c00);c.step();assert.equal(c.ip,0x9000);assert.equal(c.mem.readUInt16LE(c.r[4]),0x7c00);console.log('Divide by zero fault return address passed');}
{const c=new CPU();c.wide[0]=0xffffffff;c.wide[3]=0xffffffff;c.mem.set([0x66,0xf7,0xe3,0x66,0xf7,0xf3,0xf4],0x7c00);c.step();assert.equal(c.wide[0],1);assert.equal(c.wide[2],0xfffffffe);assert(c.cf);c.step();assert.equal(c.wide[0],0xffffffff);assert.equal(c.wide[2],0);console.log('Dword unsigned multiply and divide passed');}
{const c=new CPU();c.wide[0]=0xfffffffe;c.wide[3]=3;c.mem.set([0x66,0xf7,0xeb,0x66,0xf7,0xfb],0x7c00);c.step();assert.equal(c.wide[0],0xfffffffa);assert.equal(c.wide[2],0xffffffff);assert(!c.cf);c.step();assert.equal(c.wide[0],0xfffffffe);assert.equal(c.wide[2],0);console.log('Dword signed multiply and divide passed');}
{const c=new CPU();c.mem.writeUInt16LE(0x9000,0);c.wide[2]=1;c.wide[3]=1;c.mem.set([0x66,0xf7,0xf3],0x7c00);c.step();assert.equal(c.ip,0x9000);assert.equal(c.mem.readUInt16LE(c.r[4]),0x7c00);assert.equal(c.wide[2],1);console.log('Dword division overflow fault passed');}
{const c=new CPU();c.es=0x100;c.mem.writeUInt32LE(0x80000000,0x1500);c.mem.set([0x26,0x66,0xf7,0x1e,0,5,0x26,0x66,0xf7,0x16,0,5],0x7c00);c.step();assert(c.of&&c.cf);c.step();assert.equal(c.mem.readUInt32LE(0x1500),0x7fffffff);console.log('Dword segment memory NEG and NOT passed');}
{const c=new CPU();c.wide[0]=0x80000001;c.mem.set([0x66,0xd1,0xe0,0x66,0xc1,0xc8,1],0x7c00);c.step();assert.equal(c.wide[0],2);assert(c.cf&&c.of);c.step();assert.equal(c.wide[0],1);assert(!c.cf);console.log('Dword shift and rotate passed');}
{const c=new CPU();c.wide[0]=0x80000001;c.wide[1]=1;c.mem.set([0x66,0xd3,0xf8,0x66,0xc1,0xe0,32],0x7c00);c.step();assert.equal(c.wide[0],0xc0000000);assert(c.cf&&c.sf&&!c.of);c.step();assert.equal(c.wide[0],0xc0000000);assert(c.cf);console.log('Dword SAR and zero masked count passed');}
{const c=new CPU();c.es=0x100;c.mem.writeUInt32LE(0x80000000,0x1500);c.cf=true;c.mem.set([0x26,0x66,0xd1,0x16,0,5],0x7c00);c.step();assert.equal(c.mem.readUInt32LE(0x1500),1);assert(c.cf&&c.of);console.log('Dword memory RCL passed');}
{const c=new CPU();c.wide[0]=0x7fffffff;c.wide[3]=1;c.mem.set([0x66,0x01,0xd8,0x66,0x29,0xd8,0x66,0x39,0xd8],0x7c00);c.step();assert.equal(c.wide[0],0x80000000);assert(c.of&&!c.cf);c.step();assert.equal(c.wide[0],0x7fffffff);assert(c.of);c.step();assert.equal(c.wide[0],0x7fffffff);assert(!c.z);console.log('Dword register ADD SUB CMP passed');}
{const c=new CPU();c.es=0x100;c.mem.set([0x26,0x66,0xc7,6,0,5,0xff,0xff,0xff,0xff,0x26,0x66,0x83,6,0,5,1,0x26,0x66,0x83,0x16,0,5,0],0x7c00);c.step();assert.equal(c.mem.readUInt32LE(0x1500),0xffffffff);c.step();assert(c.cf&&c.z);c.step();assert.equal(c.mem.readUInt32LE(0x1500),1);assert(!c.cf);console.log('Dword memory immediate MOV ADD ADC passed');}
{const c=new CPU();c.cr=new Uint32Array([1,0,0,0,0]);c.protectedCS={base:0,limit:0xfffff,wide:true};c.wide[0]=0xffffffff;c.wide[3]=0;c.cf=true;c.mem.set([0x11,0xd8,0x40,0x48,0x19,0xd8,0x85,0xc0],0x7c00);c.step();assert.equal(c.wide[0],0);assert(c.cf&&c.z);c.step();assert.equal(c.wide[0],1);assert(c.cf);c.step();assert.equal(c.wide[0],0);assert(c.cf);c.step();assert.equal(c.wide[0],0xffffffff);assert(c.cf);c.step();assert(!c.cf&&c.sf&&!c.z);console.log('Protected ADC SBB INC DEC TEST passed');}
{const c=new CPU();c.cr=new Uint32Array([1,0,0,0,0]);c.protectedCS={base:0,limit:0xfffff,wide:true};c.wide[0]=0x1234ffff;c.mem.set([0x66,0x05,1,0,0x66,0xa9,0xff,0xff],0x7c00);c.step();assert.equal(c.wide[0],0x12340000);assert(c.cf&&c.z);c.step();assert(c.z&&!c.cf);console.log('Protected operand override accumulator arithmetic passed');}
{const c=new CPU();c.cr=new Uint32Array([1,0,0,0,0]);c.protectedCS={base:0,limit:0xfffff,wide:true};c.z=true;c.mem.set([0x0f,0x84,2,0,0,0,0x90,0x90,0xf4],0x7c00);c.step();assert.equal(c.ip,0x7c08);console.log('Protected near conditional branch passed');}
{const c=new CPU();c.cr=new Uint32Array([1,0,0,0,0]);c.protectedCS={base:0,limit:0xfffff,wide:true};c.protectedSegments={ss:{base:0,limit:0xfffff,wide:true,writable:true}};c.wide[4]=0x6000;c.wide[0]=0x7c10;c.mem.set([0xff,0xd0],0x7c00);c.mem.set([0xc2,4,0],0x7c10);c.step();assert.equal(c.ip,0x7c10);assert.equal(c.wide[4],0x5ffc);c.step();assert.equal(c.ip,0x7c02);assert.equal(c.wide[4],0x6004);console.log('Protected indirect CALL and RET immediate passed');}
{const c=new CPU();c.cr=new Uint32Array([1,0,0,0,0]);c.protectedCS={base:0,limit:0xfffff,wide:true};c.wide[0]=0x12345678;c.mem.set([0xb4,0x80,0x0f,0xbe,0xdc,0x0f,0xb6,0xcc,0x88,0xe2],0x7c00);c.step();assert.equal(c.wide[0],0x12348078);c.step();assert.equal(c.wide[3],0xffffff80);c.step();assert.equal(c.wide[1],128);c.step();assert.equal(c.get8(2),128);console.log('Protected byte MOV and sign/zero extension passed');}
{const c=new CPU();c.cr=new Uint32Array([1,0,0,0,0]);c.protectedCS={base:0,limit:0xfffff,wide:true};c.protectedSegments={ds:{base:0,limit:0xfffff,writable:true}};c.mem.set([0xc6,5,0,5,0,0,0xfe,0x0f,0xbe,5,0,5,0,0],0x7c00);c.step();assert.equal(c.mem[0x500],254);c.step();assert.equal(c.wide[0],0xfffffffe);console.log('Protected byte memory MOV and MOVSX passed');}
{const c=new CPU();c.cr=new Uint32Array([1,0,0,0,0]);c.protectedCS={base:0,limit:0xfffff,wide:true};c.protectedSegments={ss:{base:0x1000,limit:0xffff,writable:true},ds:{base:0,limit:0xffff,writable:true},fs:{base:0x2000,limit:0xffff,writable:true}};c.wide[5]=0x100;c.wide[6]=0x20;c.mem.writeUInt32LE(0x12345678,0x1120);c.mem.writeUInt32LE(0xabcdef01,0x2120);c.mem.set([0x67,0x8b,2,0x64,0x67,0x8b,2],0x7c00);c.step();assert.equal(c.wide[0],0x12345678);c.step();assert.equal(c.wide[0],0xabcdef01);console.log('Protected 16-bit addressing and FS override passed');}
{const c=new CPU();c.cr=new Uint32Array([1,0,0,0,0]);c.protectedCS={base:0,limit:0xfffff,wide:false};c.protectedSegments={ds:{base:0,limit:0xfffff,writable:true}};c.wide[3]=0x10000;c.mem.writeUInt16LE(0xbeef,0x10004);c.mem.set([0x67,0x8b,0x43,4],0x7c00);c.step();assert.equal(c.r[0],0xbeef);console.log('Protected 16-bit code with 32-bit address override passed');}
{const c=new CPU();c.cr=new Uint32Array([1,0,0,0,0]);c.protectedCS={base:0,limit:0xfffff,wide:true,code:true,writable:true};c.protectedSegments={es:{base:0x1000,limit:0xffff,writable:true}};c.wide[6]=0xaaaa0500;c.wide[7]=0xbbbb0600;c.wide[1]=0xcccc0002;c.mem.set([1,2,3,4],0x500);c.mem.set([0x2e,0x67,0x66,0xf3,0xa5],0x7c00);c.step();c.step();assert.deepEqual([...c.mem.subarray(0x1600,0x1604)],[1,2,3,4]);assert.equal(c.wide[1],0xcccc0000);assert.equal(c.wide[6],0xaaaa0504);console.log('Protected REP MOVSW with CS and address override passed');}
{const c=new CPU();c.cr=new Uint32Array([1,0,0,0,0]);c.protectedCS={base:0,limit:0xfffff,wide:true};c.protectedSegments={es:{base:0,limit:0xffff,writable:true}};c.wide[7]=0x500;c.wide[1]=3;c.set8(0,7);c.mem.set([1,7,3],0x500);c.mem.set([0xf2,0xae],0x7c00);c.step();c.step();assert(c.z);assert.equal(c.wide[1],1);assert.equal(c.ip,0x7c02);console.log('Protected REPNE SCASB early termination passed');}
{x64.halted=false;x64.rip=0x9400n;x64.reg64[0]=0xffffffffffffffffn;x64.reg64[3]=0n;x64.cf=true;x64.mem.set([0x48,0x11,0xd8,0x48,0x19,0xd8,0x48,0x81,0xe0,0xff,0,0,0,0x48,0x09,0xd8],0x9400);x64.step();assert.equal(x64.reg64[0],0n);assert(x64.cf&&x64.z);x64.step();assert.equal(x64.reg64[0],0xffffffffffffffffn);assert(x64.cf);x64.step();assert.equal(x64.reg64[0],255n);assert(!x64.cf);x64.reg64[3]=256n;x64.step();assert.equal(x64.reg64[0],511n);console.log('Long mode ADC SBB AND immediate and OR passed');}
{x64.rip=0x9500n;x64.reg64[0]=0x1234567800000000n;x64.mem.set([0x81,0xc8,0,0,0,0x80,0x48,0x81,0xc0,0xff,0xff,0xff,0xff],0x9500);x64.step();assert.equal(x64.reg64[0],0x80000000n);x64.step();assert.equal(x64.reg64[0],0x7fffffffn);console.log('Long mode dword zero extension and sign extended immediate passed');}
{x64.rip=0x9600n;x64.reg64[0]=0xffffffffffffffffn;x64.reg64[3]=2n;x64.mem.set([0x48,0xf7,0xe3,0x48,0xf7,0xf3],0x9600);x64.step();assert.equal(x64.reg64[2],1n);assert(x64.cf);x64.step();assert.equal(x64.reg64[0],0xffffffffffffffffn);assert.equal(x64.reg64[2],0n);console.log('Long unsigned multiply and divide passed');}
{x64.rip=0x9700n;x64.reg64[0]=0xfffffffffffffffen;x64.reg64[3]=3n;x64.mem.set([0x48,0xf7,0xeb,0x48,0xf7,0xfb],0x9700);x64.step();assert.equal(x64.reg64[2],0xffffffffffffffffn);assert(!x64.cf);x64.step();assert.equal(x64.reg64[0],0xfffffffffffffffen);console.log('Long signed multiply and divide passed');}
{x64.rip=0x9800n;x64.reg64[0]=0x8000000000000001n;x64.mem.set([0x48,0xd1,0xe0,0x48,0xc1,0xc8,1,0x48,0xc1,0xe0,64],0x9800);x64.step();assert.equal(x64.reg64[0],2n);assert(x64.cf&&x64.of);x64.step();assert.equal(x64.reg64[0],1n);assert(!x64.cf);x64.step();assert.equal(x64.reg64[0],1n);assert(!x64.cf);console.log('Long shifts, rotate and masked zero count passed');}
{x64.rip=0x9900n;x64.reg64[0]=0x8000000000000001n;x64.reg64[1]=1n;x64.mem.set([0x48,0xd3,0xf8,0x48,0xd1,0xd0],0x9900);x64.step();assert.equal(x64.reg64[0],0xc000000000000000n);assert(x64.cf&&x64.sf&&!x64.of);x64.step();assert.equal(x64.reg64[0],0x8000000000000001n);assert(x64.cf&&!x64.of);console.log('Long SAR and carry rotate passed');}
{x64.rip=0x9a00n;x64.mem.set([0x48,0xc1,0x25,8,0,0,0,1],0x9a00);x64.mem.writeBigUInt64LE(3n,0x9a10);x64.step();assert.equal(x64.mem.readBigUInt64LE(0x9a10),6n);console.log('Long RIP-relative memory shift passed');}
{x64.rip=0x9b00n;x64.reg64[0]=0x80000000n;x64.mem.set([0x0f,0xa2,0x0f,0xa2],0x9b00);x64.step();assert.equal(x64.reg64[0],0x80000001n);x64.step();assert.equal(x64.reg64[2],0x20000000n);console.log('Long CPUID extended leaves passed');}
{x64.rip=0x9c00n;x64.reg64[1]=0xc0000080n;x64.mem.set([0x0f,0x32,0x0f,0x30,0x0f,0x31],0x9c00);x64.step();assert.equal(x64.reg64[0],0x500n);x64.step();assert(x64.longActive());x64.step();assert(x64.reg64[0]<=0xffffffffn&&x64.reg64[2]<=0xffffffffn);console.log('Long EFER MSR round trip and timestamp passed');}
{x64.rip=0x9d00n;x64.reg64[9]=0x123456789abcdef0n;x64.mem.set([0x41,0x0f,0x22,0xd1,0x41,0x0f,0x20,0xd2,0x0f,0x20,0xd8],0x9d00);x64.step();x64.step();assert.equal(x64.reg64[10],0x123456789abcdef0n);x64.step();assert.equal(x64.reg64[0],0x2000n);console.log('Long CR2 full width and CR3 read passed');}
{x64.rip=0x9e00n;x64.reg64[0]=7n;x64.mem.set([0x44,0x0f,0x22,0xc0,0x44,0x0f,0x20,0xc3],0x9e00);x64.step();x64.step();assert.equal(x64.reg64[3],7n);console.log('Long CR8 register round trip passed');}
{x64.rip=0x9f00n;x64.reg64[1]=0xc0000082n;x64.reg64[0]=0x12345678n;x64.reg64[2]=0xffff8000n;x64.mem.set([0x0f,0x30,0x0f,0x32],0x9f00);x64.step();x64.reg64[0]=0n;x64.reg64[2]=0n;x64.step();assert.equal(x64.reg64[0],0x12345678n);assert.equal(x64.reg64[2],0xffff8000n);console.log('Long LSTAR MSR round trip passed');}
{const c=new CPU();c.writeMSR(0xc0000100,0x1234n);assert.equal(c.readMSR(0xc0000100),0x1234n);assert.equal(new CPU().readMSR(0xc0000100),0n);assert.throws(()=>c.writeMSR(0xc0000101,0x800000000000n),/Noncanonical/);assert.throws(()=>c.readMSR(0xdead),/Unsupported/);console.log('MSR isolation and canonical address validation passed');}
{x64.rip=0x9f80n;x64.cs=8;x64.writeMSR(0xc0000101,0x100n);x64.writeMSR(0xc0000102,0x200n);x64.mem.set([0x0f,0x01,0xf8,0x0f,0x01,0xf8],0x9f80);x64.step();assert.equal(x64.readMSR(0xc0000101),0x200n);x64.step();assert.equal(x64.readMSR(0xc0000101),0x100n);console.log('Long SWAPGS round trip passed');}
{x64.rip=0x9fa0n;x64.writeMSR(0xc0000100,0x1000n);x64.reg64[3]=0x500n;x64.mem.writeBigUInt64LE(0x12345678n,0x1500);x64.mem.set([0x64,0x48,0x8b,3,0x64,0x48,0x8d,3],0x9fa0);x64.step();assert.equal(x64.reg64[0],0x12345678n);x64.step();assert.equal(x64.reg64[0],0x500n);console.log('Long FS memory base and LEA exclusion passed');}
{x64.rip=0xa000n;x64.reg64[4]=0x9000n;x64.cf=true;x64.iff=false;x64.mem.set([0x9c,0x6a,0xff,0x58,0x9d],0xa000);x64.step();x64.step();x64.step();assert.equal(x64.reg64[0],0xffffffffffffffffn);x64.cf=false;x64.step();assert(x64.cf);assert.equal(x64.reg64[4],0x9000n);console.log('Long PUSHFQ POPFQ and signed immediate push passed');}
{x64.rip=0xa020n;x64.reg64[0]=0x80000000n;x64.mem.set([0x48,0x98,0x48,0x99,0x68,0x40,0xa0,0,0,0xc2,8,0],0xa020);x64.step();assert.equal(x64.reg64[0],0xffffffff80000000n);x64.step();assert.equal(x64.reg64[2],0xffffffffffffffffn);x64.step();x64.step();assert.equal(x64.rip,0xa040n);assert.equal(x64.reg64[4],0x9008n);console.log('Long CDQE CQO and RET immediate passed');}
{x64.rip=0xa100n;x64.reg64[0]=0x8000n;x64.mem.set([0x0f,0xb6,0xcc,0x48,0x0f,0xbe,0xd4,0x48,0x0f,0xbf,0xd8],0xa100);x64.step();assert.equal(x64.reg64[1],128n);x64.reg64[4]=0x80n;x64.step();assert.equal(x64.reg64[2],0xffffffffffffff80n);x64.step();assert.equal(x64.reg64[3],0xffffffffffff8000n);console.log('Long MOVZX MOVSX high byte and REX byte passed');}
{x64.rip=0xa120n;x64.reg64[0]=3n;x64.reg64[3]=7n;x64.z=true;x64.mem.set([0x48,0x0f,0x44,0xc3,0x48,0x0f,0xaf,0xc3,0x48,0x0f,0x45,0xc3],0xa120);x64.step();assert.equal(x64.reg64[0],7n);x64.step();assert.equal(x64.reg64[0],49n);assert(!x64.cf&&!x64.of);x64.step();assert.equal(x64.reg64[0],49n);console.log('Long CMOV and two operand IMUL passed');}
{x64.rip=0xa140n;x64.reg64[4]=0x9000n;x64.reg64[0]=0xa150n;x64.mem.set([0xff,0xd0,0xff,0xe0],0xa140);x64.mem[0xa150]=0xc3;x64.step();assert.equal(x64.rip,0xa150n);assert.equal(x64.reg64[4],0x8ff8n);x64.step();assert.equal(x64.rip,0xa142n);x64.step();assert.equal(x64.rip,0xa150n);console.log('Long indirect CALL JMP RET passed');}
{x64.rip=0xa160n;x64.reg64[0]=0x7fffffffffffffffn;x64.cf=true;x64.mem.set([0x48,0xff,0xc0,0x48,0xff,0xc8,0x48,0x63,0xc8,0xff,0xf0],0xa160);x64.step();assert(x64.of&&x64.cf);x64.step();assert(x64.of&&x64.cf);x64.step();assert.equal(x64.reg64[1],0xffffffffffffffffn);x64.step();assert.equal(x64.mem.readBigUInt64LE(0x8ff8),0x7fffffffffffffffn);console.log('Long INC DEC MOVSXD PUSH passed');}
{x64.rip=0xa180n;x64.reg64[0]=0x12345678n;x64.reg64[4]=0x9000n;x64.mem.set([0xb4,0xab,0x40,0xb4,0xcd,0x88,0xe1,0x40,0x8a,0xcc],0xa180);x64.step();assert.equal(x64.reg64[0],0x1234ab78n);x64.step();assert.equal(x64.reg64[4],0x90cdn);x64.step();assert.equal(x64.reg64[1]&255n,0xabn);x64.step();assert.equal(x64.reg64[1]&255n,0xcdn);console.log('Long byte MOV high and REX registers passed');}
{x64.rip=0xa1a0n;x64.z=true;x64.mem.set([0xc6,5,25,0,0,0,0x77,0x0f,0x94,5,19,0,0,0,0x0f,0x95,0xc0],0xa1a0);x64.step();assert.equal(x64.mem[0xa1c0],0x77);x64.step();assert.equal(x64.mem[0xa1c1],1);x64.step();assert.equal(x64.reg64[0]&255n,0n);console.log('Long RIP-relative byte MOV and SETcc passed');}
{x64.rip=0xa200n;x64.reg64[0]=0x12347fn;x64.reg64[3]=1n;x64.mem.set([0x00,0xd8,0x80,0xe8,1,0x38,0xd8,0x84,0xc0],0xa200);x64.step();assert.equal(x64.reg64[0],0x123480n);assert(x64.of&&x64.sf&&!x64.cf);x64.step();assert.equal(x64.reg64[0],0x12347fn);assert(x64.of);x64.step();assert.equal(x64.reg64[0],0x12347fn);x64.step();assert(!x64.z&&!x64.cf);console.log('Long byte arithmetic and nonwriting CMP TEST passed');}
{x64.rip=0xa220n;x64.mem.set([0x80,0x15,9,0,0,0,0,0x80,0x1d,2,0,0,0,0],0xa220);x64.mem[0xa230]=255;x64.cf=true;x64.step();assert.equal(x64.mem[0xa230],0);assert(x64.cf&&x64.z);x64.step();assert.equal(x64.mem[0xa230],255);assert(x64.cf&&x64.sf);console.log('Long byte RIP-relative ADC SBB passed');}
{x64.rip=0xa240n;x64.reg64[0]=0x12347fn;x64.mem.set([4,1,0x2c,1,0x3c,0x7f,0xa8,0x80],0xa240);x64.step();assert.equal(x64.reg64[0],0x123480n);assert(x64.of&&x64.sf);x64.step();assert.equal(x64.reg64[0],0x12347fn);x64.step();assert(x64.z);x64.step();assert(x64.z);assert.equal(x64.reg64[0],0x12347fn);console.log('Accumulator byte arithmetic CMP TEST passed');}
{x64.rip=0xa260n;x64.reg64[0]=1n;x64.mem.set([0x48,5,255,255,255,255,0x48,0x15,0,0,0,0,0x35,1,0,0,0],0xa260);x64.step();assert.equal(x64.reg64[0],0n);assert(x64.cf);x64.step();assert.equal(x64.reg64[0],1n);x64.step();assert.equal(x64.reg64[0],0n);assert(x64.z);console.log('Accumulator REX.W sign extension ADC and dword XOR passed');}
{x64.rip=0xa280n;x64.reg64[0]=0x123456789abcdef0n;x64.mem.set([0x48,0x0f,0xc8,0x0f,0xc8],0xa280);x64.step();assert.equal(x64.reg64[0],0xf0debc9a78563412n);x64.step();assert.equal(x64.reg64[0],0x12345678n);console.log('Long BSWAP 64 and 32 passed');}
{x64.rip=0xa2a0n;x64.reg64[0]=0x8000000000000010n;x64.mem.set([0x48,0x0f,0xbc,0xc8,0x48,0x0f,0xbd,0xd0,0x48,0x0f,0xbc,0xc8],0xa2a0);x64.step();assert.equal(x64.reg64[1],4n);assert(!x64.z);x64.step();assert.equal(x64.reg64[2],63n);x64.reg64[0]=0n;x64.step();assert(x64.z);assert.equal(x64.reg64[1],4n);console.log('Long BSF BSR and zero input passed');}
{x64.rip=0xa300n;x64.reg64[0]=0n;x64.reg64[1]=65n;x64.mem.set([0x48,0x0f,0xab,0xc8,0x48,0x0f,0xa3,0xc8,0x48,0x0f,0xbb,0xc8,0x48,0x0f,0xba,0xe8,63,0x48,0x0f,0xba,0xf0,63],0xa300);x64.step();assert.equal(x64.reg64[0],2n);assert(!x64.cf);x64.step();assert(x64.cf);x64.step();assert.equal(x64.reg64[0],0n);assert(x64.cf);x64.step();assert.equal(x64.reg64[0],1n<<63n);x64.step();assert.equal(x64.reg64[0],0n);assert(x64.cf);console.log('Long register BT BTS BTR BTC passed');}
{x64.rip=0xa340n;x64.reg64[3]=0xa400n;x64.reg64[1]=0xffffffffffffffffn;x64.mem.writeBigUInt64LE(0n,0xa3f8);x64.mem.set([0x48,0x0f,0xab,0x0b,0x48,0x0f,0xa3,0x0b],0xa340);x64.step();assert.equal(x64.mem.readBigUInt64LE(0xa3f8),1n<<63n);assert(!x64.cf);x64.step();assert(x64.cf);console.log('Long memory bit string negative index passed');}
{x64.rip=0xa380n;x64.reg64[0]=0x1234567800000001n;x64.reg64[3]=2n;x64.mem.set([0x48,0x93,0x87,0xd8,0x86,0xe0],0xa380);x64.step();assert.equal(x64.reg64[0],2n);assert.equal(x64.reg64[3],0x1234567800000001n);x64.step();assert.equal(x64.reg64[0],1n);assert.equal(x64.reg64[3],2n);x64.step();assert.equal(x64.reg64[0],256n);console.log('Long XCHG accumulator and register passed');}
{x64.rip=0xa3a0n;x64.reg64[0]=42n;x64.mem.writeBigUInt64LE(99n,0xa3c0);x64.mem.set([0x48,0x87,5,25,0,0,0],0xa3a0);x64.cf=true;x64.step();assert.equal(x64.reg64[0],99n);assert.equal(x64.mem.readBigUInt64LE(0xa3c0),42n);assert(x64.cf);console.log('Long XCHG memory and flags passed');}
{x64.rip=0xa500n;x64.reg64[0]=0xffffffffffffffffn;x64.reg64[3]=1n;x64.mem.set([0x48,0x0f,0xc1,0xd8],0xa500);x64.step();assert.equal(x64.reg64[0],0n);assert.equal(x64.reg64[3],0xffffffffffffffffn);assert(x64.cf&&x64.z);console.log('Long XADD register and flags passed');}
{x64.rip=0xa520n;x64.reg64[0]=7n;x64.reg64[3]=9n;x64.mem.writeBigUInt64LE(7n,0xa540);x64.mem.set([0x48,0x0f,0xb1,0x1d,24,0,0,0,0x48,0x0f,0xb1,0x1d,16,0,0,0],0xa520);x64.step();assert(x64.z);assert.equal(x64.mem.readBigUInt64LE(0xa540),9n);x64.step();assert(!x64.z);assert.equal(x64.reg64[0],9n);console.log('Long CMPXCHG memory success and failure passed');}
{x64.rip=0xa560n;x64.reg64[0]=0x12340000n;x64.sf=true;x64.z=false;x64.af=true;x64.pf=false;x64.cf=true;x64.of=true;x64.mem.set([0x9f,0xf8,0x9e,0xf5,0xf9],0xa560);x64.step();assert.equal(x64.reg64[0],0x12349300n);x64.step();assert(!x64.cf);x64.step();assert(x64.cf&&x64.sf&&x64.af&&x64.of);x64.step();assert(!x64.cf);x64.step();assert(x64.cf);console.log('Long LAHF SAHF and carry controls passed');}
{x64.rip=0xa580n;x64.mem.set([0xfd,0xfc],0xa580);x64.step();assert(x64.df);x64.step();assert(!x64.df);console.log('Long direction flag controls passed');}
{x64.rip=0xa600n;x64.reg64[3]=0xa680n;x64.reg64[0]=2n;x64.mem.writeBigUInt64LE(5n,0xa680);x64.mem.set([0xf0,0x48,0x01,3,0xf0,0x48,0x0f,0xc1,3],0xa600);x64.step();assert.equal(x64.mem.readBigUInt64LE(0xa680),7n);x64.step();assert.equal(x64.mem.readBigUInt64LE(0xa680),9n);assert.equal(x64.reg64[0],7n);console.log('Long LOCK memory ADD and XADD passed');}
{for(const bytes of [[0xf0,0x90],[0xf0,0x01,0xc0],[0xf0,0x83,0x3b,0],[0xf0,0x0f,0xa3,3]]){x64.rip=0xa620n;x64.mem.set(bytes,0xa620);assert.throws(()=>x64.step(),/LOCK/);}console.log('Long invalid LOCK forms rejected');}
{x64.rip=0xa700n;x64.reg64[0]=0x123456789abcdef0n;x64.mem.set([0x66,0xb8,0xff,0x7f,0x66,0x83,0xc0,1,0x66,0x89,0xc3],0xa700);x64.reg64[3]=0xabcdef0000000000n;x64.step();assert.equal(x64.reg64[0],0x123456789abc7fffn);x64.step();assert.equal(x64.reg64[0],0x123456789abc8000n);assert(x64.of&&x64.sf);x64.step();assert.equal(x64.reg64[3],0xabcdef0000008000n);console.log('Long word register MOV ADD and preservation passed');}
{x64.rip=0xa740n;x64.reg64[3]=0xa780n;x64.mem.writeUInt32LE(0xdead0000,0xa780);x64.mem.set([0x66,0xc7,3,0xff,0xff,0x66,0x81,3,1,0,0x66,0x8b,3],0xa740);x64.step();assert.equal(x64.mem.readUInt32LE(0xa780),0xdeadffff);x64.step();assert.equal(x64.mem.readUInt32LE(0xa780),0xdead0000);assert(x64.cf&&x64.z);x64.step();assert.equal(x64.reg64[0],0x123456789abc0000n);console.log('Long word memory MOV ADD and immediate length passed');}
{x64.rip=0xa800n;x64.reg64[0]=0x123456789abc7fffn;x64.mem.set([0x66,5,1,0,0x66,0x3d,0,0x80,0x66,0xa9,0,0x80],0xa800);x64.step();assert.equal(x64.reg64[0],0x123456789abc8000n);assert(x64.of);x64.step();assert(x64.z);x64.step();assert(x64.sf&&!x64.z);assert.equal(x64.rip,0xa80cn);console.log('Long word accumulator immediate arithmetic passed');}
{x64.rip=0xa840n;x64.reg64[0]=0x123456789abc0080n;x64.reg64[2]=0xabcdef1234560000n;x64.mem.set([0x66,0x98,0x66,0x99],0xa840);x64.step();assert.equal(x64.reg64[0],0x123456789abcff80n);x64.step();assert.equal(x64.reg64[2],0xabcdef123456ffffn);console.log('Long CBW CWD preservation passed');}
{x64.cr[0]&=~12;x64.cr[4]|=512;x64.rip=0xa880n;x64.reg64[3]=0xa900n;x64.mem.fill(0x5a,0xa900,0xa910);x64.mem.set([0x66,0x0f,0x6f,3,0x66,0x0f,0x6f,0xc8,0x66,0x0f,0xef,0xc1,0x66,0x0f,0x7f,3],0xa880);x64.step();assert.equal(x64.xmm[0],BigInt('0x'+'5a'.repeat(16)));x64.step();assert.equal(x64.xmm[1],x64.xmm[0]);x64.step();assert.equal(x64.xmm[0],0n);x64.step();assert(x64.mem.subarray(0xa900,0xa910).every(v=>v===0));console.log('SSE2 MOVDQA and PXOR passed');}
{x64.rip=0xa8c0n;x64.reg64[3]=0xa901n;x64.mem.set([0x66,0x0f,0x6f,3],0xa8c0);assert.throws(()=>x64.step(),/Unaligned/);console.log('SSE2 alignment rejection passed');}
{x64.rip=0xaa00n;x64.reg64[3]=0xaa81n;x64.mem.fill(0x37,0xaa81,0xaa91);x64.mem.set([0xf3,0x0f,0x6f,3,0xf3,0x44,0x0f,0x6f,0xc0,0xf3,0x44,0x0f,0x7f,3],0xaa00);x64.step();assert.equal(x64.xmm[0],BigInt('0x'+'37'.repeat(16)));x64.step();assert.equal(x64.xmm[8],x64.xmm[0]);x64.mem.fill(0,0xaa81,0xaa91);x64.step();assert(x64.mem.subarray(0xaa81,0xaa91).every(v=>v===0x37));console.log('SSE2 MOVDQU unaligned and extended registers passed');}
{x64.rip=0xaa40n;x64.mem.set([0xf3,0x0f,0xa2],0xaa40);assert.throws(()=>x64.step(),/Unsupported 64-bit prefix/);console.log('Unsupported F3 extended opcode rejected');}
{x64.rip=0xab00n;x64.reg64[3]=0xab80n;x64.mem.set([0x0f,0xae,0x1b,0x0f,0xae,0x13,0x0f,0xae,0x5b,4],0xab00);x64.step();assert.equal(x64.mem.readUInt32LE(0xab80),0x1f80);x64.mem.writeUInt32LE(0x3f80,0xab80);x64.step();assert.equal(x64.mxcsr,0x3f80);x64.step();assert.equal(x64.mem.readUInt32LE(0xab84),0x3f80);console.log('MXCSR default load and store passed');}
{x64.rip=0xab40n;x64.mem.set([0x0f,0xae,0x13],0xab40);x64.mem.writeUInt32LE(0x10000,0xab80);assert.throws(()=>x64.step(),/reserved bits/);assert.equal(x64.mxcsr,0x3f80);console.log('MXCSR reserved bits rejected without state change');}
{x64.rip=0xac00n;x64.reg64[3]=0xb000n;x64.xmm[15]=0x123456789abcdef0123456789abcdef0n;x64.mxcsr=0x3f80;x64.mem.set([0x48,0x0f,0xae,3,0x48,0x0f,0xae,0x0b],0xac00);x64.step();assert.equal(x64.mem.readUInt16LE(0xb000),0x37f);assert.equal(x64.mem.readUInt32LE(0xb018),0x3f80);x64.xmm[15]=0n;x64.mxcsr=0;x64.step();assert.equal(x64.xmm[15],0x123456789abcdef0123456789abcdef0n);assert.equal(x64.mxcsr,0x3f80);console.log('FX state SSE save restore round trip passed');}
{x64.rip=0xac40n;x64.reg64[3]=0xb001n;x64.mem.set([0x0f,0xae,3],0xac40);assert.throws(()=>x64.step(),/Unaligned FX/);x64.rip=0xac40n;x64.reg64[3]=0xb000n;x64.mem.set([0x0f,0xae,0x0b],0xac40);x64.mem.writeUInt32LE(0x10000,0xb018);assert.throws(()=>x64.step(),/reserved bits/);assert.equal(x64.mxcsr,0x3f80);console.log('FX alignment and invalid restore rejection passed');}
{x64.rip=0xad00n;x64.xmm[0]=0xffffn;x64.xmm[1]=0x0101n;x64.mem.set([0x66,0x0f,0xfc,0xc1,0x66,0x0f,0xf8,0xc1],0xad00);x64.cf=true;x64.step();assert.equal(x64.xmm[0],0n);x64.step();assert.equal(x64.xmm[0],0xffffn);assert(x64.cf);console.log('SSE2 packed byte add subtract lane wrapping passed');}
{x64.rip=0xad40n;x64.xmm[0]=0xffffffffffffffffn;x64.reg64[3]=0xae00n;x64.mem.fill(0,0xae00,0xae10);x64.mem[0xae00]=1;x64.mem.set([0x66,0x0f,0xd4,3,0x66,0x0f,0xfb,3],0xad40);x64.step();assert.equal(x64.xmm[0],0n);x64.step();assert.equal(x64.xmm[0],0xffffffffffffffffn);console.log('SSE2 packed qword memory add subtract passed');}
{x64.rip=0xad00n;x64.xmm[0]=0x807f01n;x64.xmm[1]=0x807f02n;x64.mem.set([0x66,0x0f,0x74,0xc1],0xad00);x64.cf=true;x64.step();assert.equal(x64.xmm[0],((1n<<128n)-1n)^255n);assert(x64.cf);console.log('SSE2 PCMPEQB lane masks passed');}
{x64.rip=0xad40n;x64.xmm[0]=0x80007fffn;x64.reg64[3]=0xae00n;x64.mem.fill(0,0xae00,0xae10);x64.mem.set([0x66,0x0f,0x65,3],0xad40);x64.step();assert.equal(x64.xmm[0],65535n);console.log('SSE2 PCMPGTW signed memory lanes passed');}
{x64.rip=0xad00n;x64.xmm[0]=0xff00n;x64.xmm[1]=0xffffn;x64.mem.set([0x66,0x0f,0xdf,0xc1],0xad00);x64.step();assert.equal(x64.xmm[0],255n);console.log('SSE2 PANDN passed');}
{x64.rip=0xad00n;x64.xmm[0]=0x80ffn;x64.xmm[1]=0xff01n;x64.mem.set([0x66,0x0f,0xda,0xc1,0x66,0x0f,0xde,0xc1],0xad00);x64.step();assert.equal(x64.xmm[0],0x8001n);x64.step();assert.equal(x64.xmm[0],0xff01n);console.log('SSE2 unsigned byte min max passed');}
{x64.rip=0xad00n;x64.xmm[0]=0x80007fffn;x64.xmm[1]=0x7fff8000n;x64.mem.set([0x66,0x0f,0xea,0xc1,0x66,0x0f,0xee,0xc1],0xad00);x64.step();assert.equal(x64.xmm[0],0x80008000n);x64.step();assert.equal(x64.xmm[0],0x7fff8000n);console.log('SSE2 signed word min max passed');}

// RDTSC is a guest instruction clock, never host wall-clock time.
{const c=x64;c.rip=0xb800n;c.mem.set([0x0f,0x31,0x90,0x0f,0x31],0xb800);c.step();const first=(c.reg64[2]<<32n)|c.reg64[0];c.step();c.step();const second=(c.reg64[2]<<32n)|c.reg64[0];assert.equal(second-first,2n);console.log('RDTSC deterministic guest clock passed');}

// Cross-mode guest clock and boot trace diagnostics.
{const c=new CPU();c.mem.set([0x90,0x90,0xf4],0x7c00);assert.equal(c.tsc??0n,0n);c.step();c.step();assert.equal(c.tsc,2n);c.step();assert.equal(c.tsc,3n);console.log('Cross-mode real-mode instruction clock passed');}
{const {formatState,runTraced}=require('../src/trace');const c=new CPU();c.mem.set([0x90,0xf4],0x7c00);const lines=[];assert.equal(runTraced(c,{budget:10,traceEvery:1,write:s=>lines.push(s)}),2);assert(lines.some(s=>s.includes('real16')));assert(lines.some(s=>s.includes('Guest halted')));assert(formatState(c).includes('"tsc":"2"'));console.log('Boot trace state and halt diagnostics passed');}
{const {runTraced}=require('../src/trace');const c=new CPU();c.mem.fill(0x90,0x7c00,0x7c10);assert.throws(()=>runTraced(c,{budget:2,traceEvery:1,write:()=>{}}),/budget exhausted/);console.log('Boot trace instruction budget enforcement passed');}
// Hybrid El Torito catalog: default EFI entry and BIOS entry in a section.
{
 const iso=Buffer.alloc(26*2048),v=16*2048,cat=20*2048;
 iso[v]=0;iso.write('CD001',v+1);iso.write('EL TORITO SPECIFICATION',v+7);iso.writeUInt32LE(20,v+71);
 iso[17*2048]=255;iso.write('CD001',17*2048+1);
 iso[cat]=1;iso[cat+1]=0xef;iso[cat+30]=85;iso[cat+31]=170;
 let sum=0;for(let i=0;i<32;i+=2)sum=(sum+iso.readUInt16LE(cat+i))&65535;
 iso.writeUInt16LE((-sum)&65535,cat+28);
 iso[cat+32]=0x88;iso.writeUInt16LE(1,cat+38);iso.writeUInt32LE(22,cat+40);
 iso[cat+64]=0x91;iso[cat+65]=0;iso.writeUInt16LE(1,cat+66);
 iso[cat+96]=0x88;iso.writeUInt16LE(0x800,cat+98);iso.writeUInt16LE(1,cat+102);iso.writeUInt32LE(23,cat+104);
 iso.set([0xb8,0x41,0x0e,0xcd,0x10,0xf4],23*2048);
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'linuxrun-hybrid-')),file=path.join(dir,'hybrid.iso');fs.writeFileSync(file,iso);
 const fd=fs.openSync(file,'r');try{const cpu=boot(fd);assert.equal(cpu.cs,0x800);cpu.run();assert(cpu.halted);assert.equal(cpu.get8(0),65);}finally{fs.closeSync(fd);fs.rmSync(dir,{recursive:true});}
 console.log('Hybrid EFI/BIOS ISO selects x86 BIOS boot entry passed');
}

// Verify that the selected catalog entry's load segment is respected.
const segISO=Buffer.from(b);segISO.writeUInt16LE(0x900,20*2048+34);
const segDir=fs.mkdtempSync(path.join(os.tmpdir(),'linuxrun-segment-'));
try{const name=path.join(segDir,'segment.iso');fs.writeFileSync(name,segISO);const fd=fs.openSync(name,'r');try{const info=require('../src/iso').inspect(fd);assert.equal(info.entries[0].loadSegment,0x900);const cpu=boot(fd);assert.equal(cpu.cs,0x900);assert.equal(cpu.mem[0x9000],0xb8);cpu.run();assert(cpu.halted);console.log('Catalog load-segment regression passed');}finally{fs.closeSync(fd)}}finally{fs.rmSync(segDir,{recursive:true,force:true})}

{
 const {runTraced}=require('../src/trace');
 function timerGuest(){
  const cpu=new CPU();
  cpu.portWrite(0x21,0xfe);
  cpu.portWrite(0x43,0x30);
  cpu.portWrite(0x40,20);
  cpu.portWrite(0x40,0);
  cpu.mem.writeUInt16LE(0x9000,0x20);
  cpu.mem.set([0xfb,0xf4,0xfa,0xf4],0x7c00);
  cpu.mem.set([0xb0,0x20,0xe6,0x20,0xcf],0x9000);
  return cpu;
 }
 const normal=timerGuest(),traced=timerGuest(),lines=[];
 normal.run(30);
 runTraced(traced,{budget:30,traceEvery:1,write:line=>lines.push(line)});
 assert.equal(normal.ip,0x7c04);
 assert.equal(traced.ip,normal.ip);
 assert.equal(traced.tsc,normal.tsc);
 assert.equal(traced.pic.isr,0);
 assert(traced.halted&&!traced.iff);
 assert(lines.some(line=>line.includes('"ip":"0x9000"')));
 console.log('Boot trace preserves timer IRQ wakeup passed');
}

{
 const cpu=new CPU();
 cpu.ds=0x0100;
 cpu.fs=0x0200;
 cpu.wide[0]=0x89abcdef;
 cpu.cf=true;
 cpu.mem.writeUInt32LE(0x76543210,0x2050);
 cpu.mem.set([0x66,0xa3,0x40,0x00,0x64,0x66,0xa1,0x50,0x00,0xf4],0x7c00);
 cpu.step();
 assert.equal(cpu.mem.readUInt32LE(0x1040),0x89abcdef);
 assert.equal(cpu.ip,0x7c04);
 cpu.step();
 assert.equal(cpu.wide[0],0x76543210);
 assert.equal(cpu.ip,0x7c09);
 assert(cpu.cf);
 console.log('Real-mode dword memory-offset MOV passed');
}

{
 const cpu=new CPU();
 cpu.wide.set([0x12345678,0xabcdef12,0x55667788,0x98fedcba,0xa5a57c00,6,7,8]);
 cpu.cf=true;cpu.df=true;cpu.iff=true;
 cpu.mem.set([0x66,0x9c,0x66,0x9d,0x66,0x60,0x66,0x61,0xf4],0x7c00);
 const original=[...cpu.wide];
 cpu.step();
 assert.equal(cpu.wide[4],0xa5a57bfc);
 assert.equal(cpu.mem.readUInt32LE(0x7bfc),0x603);
 cpu.mem.writeUInt32LE(0x240603,0x7bfc);
 cpu.cf=false;cpu.df=false;
 cpu.step();
 assert(cpu.cf&&cpu.df&&cpu.iff);
 assert.equal(cpu.realEflagsHigh,0x240000);
 assert.equal(cpu.wide[4],original[4]);
 cpu.step();
 assert.equal(cpu.wide[4],0xa5a57be0);
 assert.equal(cpu.mem.readUInt32LE(0x7bec),original[4]);
 cpu.mem.writeUInt32LE(1,0x7bec);
 for(const i of [0,1,2,3,5,6,7])cpu.wide[i]=0;
 cpu.step();
 assert.deepEqual([...cpu.wide],original);
 console.log('Real-mode PUSHFD/POPFD and PUSHAD/POPAD passed');
}

{
 const cpu=new CPU();
 cpu.cf=true;
 cpu.sf=false;cpu.of=true;
 cpu.fs=0x100;
 cpu.wide[0]=0x12345678;
 cpu.mem.set([0x0f,0x92,0xc4,0x64,0x0f,0x9d,0x06,0x00,0x08],0x7c00);
 cpu.mem[0x1800]=9;
 cpu.step();
 assert.equal(cpu.wide[0],0x12340178);
 cpu.step();
 assert.equal(cpu.mem[0x1800],0);
 assert(cpu.cf&&cpu.of&&!cpu.sf);
 console.log('Real-mode SETcc register and segment-addressed memory passed');
}

{
 const cpu=new CPU();
 cpu.cf=true;
 cpu.mem.set([0x0f,0x82,0xfc,0xff],0x7c00);
 cpu.step();
 assert.equal(cpu.ip,0x7c00);
 cpu.cf=false;
 cpu.step();
 assert.equal(cpu.ip,0x7c04);
 assert(!cpu.cf);
 console.log('Real-mode near Jcc signed displacement passed');
}

{
 const cpu=new CPU();
 cpu.ds=0x100;
 cpu.es=0x200;
 cpu.r[1]=3;cpu.r[6]=0x30;cpu.r[7]=0x40;
 cpu.mem.set([1,0,2,0,3,0],0x1030);
 cpu.mem.set([1,0,9,0,3,0],0x2040);
 cpu.mem.set([0xf3,0xa7,0xf2,0xa7,0xf3,0xa7],0x7c00);
 cpu.step();assert(cpu.z);assert.equal(cpu.ip,0x7c00);
 cpu.step();assert(!cpu.z&&cpu.cf);assert.equal(cpu.ip,0x7c02);assert.equal(cpu.r[1],1);
 assert.equal(cpu.r[6],0x34);assert.equal(cpu.r[7],0x44);
 cpu.df=true;cpu.r[1]=2;
 cpu.step();assert(cpu.z);assert.equal(cpu.ip,0x7c04);assert.equal(cpu.r[1],1);
 assert.equal(cpu.r[6],0x32);assert.equal(cpu.r[7],0x42);
 cpu.r[1]=0;
 cpu.step();assert(cpu.z);assert.equal(cpu.ip,0x7c06);assert.equal(cpu.r[6],0x32);
 console.log('Real-mode REPE/REPNE CMPSW stopping and direction passed');
}

{
 const cpu=new CPU();
 cpu.wide.set([0x11110001,0x22220002,0x33330003,0x44440004,0x55557c00,0x66660006,0x77770007,0x88880008]);
 const original=[...cpu.wide];
 cpu.mem.set([0x60,0x61],0x7c00);
 cpu.step();
 assert.equal(cpu.wide[4],0x55557bf0);
 assert.equal(cpu.mem.readUInt16LE(0x7bf6),0x7c00);
 cpu.mem.writeUInt16LE(0xabcd,0x7bf6);
 for(const i of [0,1,2,3,5,6,7])cpu.r[i]=0;
 cpu.step();
 assert.deepEqual([...cpu.wide],original);
 console.log('Real-mode PUSHA/POPA preserves upper words and skips saved SP passed');
}

{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'linuxrun-boot-status-'));
 const file=path.join(dir,'boot.iso');
 fs.writeFileSync(file,b);
 const fd=fs.openSync(file,'r');
 try{
  const cpu=boot(fd);
  cpu.cs=0;cpu.ip=0x0900;
  cpu.mem.set([0xcd,0x13],0x0900);
  cpu.ds=0x100;cpu.r[6]=0x50;
  const a=0x1050;
  cpu.mem.fill(0xaa,a-1,a+20);
  cpu.mem[a]=19;cpu.r[0]=0x4b01;
  cpu.step();
  assert(!cpu.cf);assert.equal(cpu.get8(4),0);
  assert.equal(cpu.mem[a],19);assert.equal(cpu.mem[a+1],0);assert.equal(cpu.mem[a+2],0xe0);
  assert.equal(cpu.mem.readUInt32LE(a+4),21);
  assert.equal(cpu.mem.readUInt16LE(a+12),0x7c0);
  assert.equal(cpu.mem.readUInt16LE(a+14),1);
  assert.equal(cpu.mem[a-1],0xaa);assert.equal(cpu.mem[a+19],0xaa);
  for(const [drive, length] of [[0xe0,18],[0xe1,19]]){
   cpu.ip=0x0900;cpu.r[0]=0x4b01;cpu.r[2]=drive;
   cpu.mem.fill(0xaa,a,a+19);cpu.mem[a]=length;
   cpu.step();assert(cpu.cf);
   assert.deepEqual([...cpu.mem.subarray(a,a+19)],[length,...Array(18).fill(0xaa)]);
  }
  console.log('El Torito BIOS status packet and bounds rejection passed');
 }finally{fs.closeSync(fd);fs.rmSync(dir,{recursive:true,force:true});}
}

{
 const cpu=new CPU();
 cpu.wide[0]=0x7fffffff;cpu.cf=true;
 cpu.mem.set([0x66,0x40,0x66,0x48],0x7c00);
 cpu.step();
 assert.equal(cpu.wide[0],0x80000000);
 assert(cpu.of&&cpu.af&&cpu.sf&&cpu.pf&&cpu.cf&&!cpu.z);
 cpu.step();
 assert.equal(cpu.wide[0],0x7fffffff);
 assert(cpu.of&&cpu.af&&cpu.pf&&cpu.cf&&!cpu.sf&&!cpu.z);
 console.log('Real-mode dword INC/DEC flags and carry preservation passed');
}

{
 const cpu=new CPU();
 cpu.ss=0x100;
 cpu.r[5]=0x80;
 cpu.wide[0]=0x1234ff78;
 cpu.cf=true;
 cpu.mem.writeUInt16LE(0xfffe,0x107e);
 cpu.mem.set([0x66,0x0f,0xb7,0x46,0xfe,0x66,0x0f,0xbe,0xc4],0x7c00);
 cpu.step();assert.equal(cpu.wide[0],0xfffe);
 cpu.step();assert.equal(cpu.wide[0],0xffffffff);
 assert(cpu.cf);assert.equal(cpu.ip,0x7c09);
 console.log('Real-mode dword MOVZX/MOVSX width and address decoding passed');
}

{
 const cpu=new CPU();
 cpu.mem.set([0x66,0x68,0x78,0x56,0x34,0x12,0x66,0x6a,0x80],0x7c00);
 cpu.step();assert.equal(cpu.mem.readUInt32LE(0x7bfc),0x12345678);
 cpu.step();assert.equal(cpu.mem.readUInt32LE(0x7bf8),0xffffff80);
 assert.equal(cpu.r[4],0x7bf8);assert.equal(cpu.ip,0x7c09);
 console.log('Real-mode dword PUSH full and sign-extended immediates passed');
}

{
 const cpu=new CPU();
 cpu.cf=true;cpu.mem.set([0xb0,0x41,0xe6,0x80,0xf4],0x7c00);
 cpu.run();
 assert.equal(cpu.postCode,0x41);
 assert(cpu.cf&&cpu.halted);
 console.log('Real-mode byte output to diagnostic POST port passed');
}

{
 const cpu=new CPU(),data={base:0,limit:0xffff,wide:true,writable:true};
 cpu.cr=new Uint32Array([0x11,0,0,0,0]);
 cpu.protectedCS={base:0,limit:0xffff,wide:true,code:true};
 cpu.protectedSegments={fs:data,ss:data};
 cpu.fs=16;cpu.ss=16;
 cpu.mem.set([0x8e,0xe0,0x64,0x8a,0x00,0x8e,0xd0],0x7c00);
 cpu.step();assert.equal(cpu.fs,0);assert.equal(cpu.protectedSegments.fs,null);
 assert.throws(()=>cpu.step(),/Invalid protected fs access/);
 cpu.ip=0x7c05;
 assert.throws(()=>cpu.step(),/Invalid GDT selector/);
 assert.equal(cpu.ss,16);assert.equal(cpu.protectedSegments.ss,data);
 console.log('Protected null data segment remains unusable; null SS rejected passed');
}

{
 const cpu=new CPU();
 cpu.cr=new Uint32Array([0x11,0,0,0,0]);
 cpu.cs=8;cpu.protectedCS={base:0,limit:0xffff,wide:true,code:true};
 cpu.ldtr=24;cpu.mem.set([0x0f,0x00,0xd0,0x0f,0x00,0xd0,0x0f,0x00,0xd0],0x7c00);
 cpu.step();assert.equal(cpu.ldtr,0);
 cpu.r[0]=16;
 assert.throws(()=>cpu.step(),/non-null LDT/);
 assert.equal(cpu.ldtr,0);
 cpu.cs=11;cpu.r[0]=0;
 assert.throws(()=>cpu.step(),/Unsupported protected descriptor operation/);
 console.log('Ring-zero null LLDT and unsupported selector/privilege rejection passed');
}

{
 function taskCpu(access=0x89){
  const c=new CPU();
  c.cr=new Uint32Array([0x11,0,0,0,0]);
  c.cs=0x20;c.protectedCS={base:0,limit:0xffff,wide:true,code:true};
  c.gdtr={base:0x0600,limit:15};
  c.mem.set([0x67,0x00,0x80,0x05,0x00,access,0x00,0x00],0x608);
  c.mem.set([0x0f,0x00,0xd8],0x7c00);c.r[0]=8;c.cf=true;
  return c;
 }
 const cpu=taskCpu();
 cpu.step();
 assert.deepEqual(cpu.taskRegister,{selector:8,base:0x580,limit:0x67});
 assert.equal(cpu.mem[0x60d],0x8b);assert(cpu.cf);
 cpu.ip=0x7c00;assert.throws(()=>cpu.step(),/present and available/);
 for(const [access,sel,cs,message] of [[0x09,8,0x20,/present and available/],[0x99,8,0x20,/present and available/],[0x89,0,0x20,/Invalid TSS selector/],[0x89,12,0x20,/Invalid TSS selector/],[0x89,16,0x20,/Invalid TSS selector/],[0x89,8,0x23,/Unsupported protected descriptor operation/]]){
  const c=taskCpu(access);c.r[0]=sel;c.cs=cs;
  assert.throws(()=>c.step(),message);
  assert.equal(c.taskRegister,undefined);assert.equal(c.mem[0x60d],access);
 }
 console.log('Protected LTR caches an available TSS and rejects invalid loads passed');
}

{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x11,0,0,0,0]);c.protectedCS={...d,code:true};
 c.protectedSegments={ss:d};c.wide[5]=0x800;
 c.mem[0x829]=0x82;c.cf=true;c.of=true;
 c.mem.set([0xf6,0x45,0x29,0x82,0xf6,0x45,0x29,0x01],0x7c00);
 c.step();assert(c.pf&&c.sf&&!c.z&&!c.cf&&!c.of);
 c.step();assert(c.pf&&c.z&&!c.sf);
 assert.equal(c.mem[0x829],0x82);
 console.log('Protected byte TEST immediate flags without memory writes passed');
}

{
 const c=new CPU();
 c.cr=new Uint32Array([0x11,0,0,0,0]);c.protectedCS={base:0,limit:0xffff,wide:true,code:true};
 c.wide[0]=0x1234007f;
 c.mem.set([0x04,0x01,0x3c,0x80,0x80,0xc0,0x80,0x88,0xc4,0x00,0xc4],0x7c00);
 c.step();assert.equal(c.wide[0],0x12340080);assert(c.sf&&c.of&&!c.cf);
 c.step();assert(c.z&&!c.cf);assert.equal(c.wide[0],0x12340080);
 c.step();assert(c.z&&c.cf&&c.of);assert.equal(c.wide[0],0x12340000);
 c.set8(0,0x23);
 c.step(); c.step(); assert.equal(c.wide[0],0x12344623);
 console.log('Protected byte ALU accumulator, ModR/M and group immediate passed');
}

{
 const c=new CPU();
 c.cr=new Uint32Array([0x11,0,0,0,0]);c.protectedCS={base:0,limit:0xffff,wide:true,code:true};
 c.wide[1]=0x80000002;
 c.mem.set([0xc1,0xe9,2,0x66,0xd1,0xf8,0xc1,0xe1,32],0x7c00);
 c.step();assert.equal(c.wide[1],0x20000000);assert(c.cf&&c.pf&&!c.sf&&!c.z);
 c.wide[0]=0x12348001;
 c.step();assert.equal(c.wide[0],0x1234c000);assert(c.cf&&c.sf&&!c.of);
 c.step();assert.equal(c.wide[1],0x20000000);assert(c.cf&&c.sf&&!c.of);
 console.log('Protected integer shifts, operand width and masked-zero count passed');
}

{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x11,0,0,0,0]);c.protectedCS={...d,code:true};
 c.protectedSegments={ds:d};c.wide[0]=0x700;c.wide[1]=0x12345678;c.cf=true;
 c.mem.writeUInt32LE(0x89abcdef,0x700);
 c.mem.set([0x87,0x08,0x86,0xe1],0x7c00);
 c.step();assert.equal(c.wide[1],0x89abcdef);assert.equal(c.mem.readUInt32LE(0x700),0x12345678);
 c.step();assert.equal(c.wide[0],0xef00);assert.equal(c.wide[1],0x89abcd07);assert(c.cf);
 console.log('Protected XCHG memory and high byte registers preserves flags passed');
}

{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x11,0,0,0,0]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 c.wide[0]=0x700;c.wide[1]=0xabcdefaa;c.cf=true;
 c.mem[0x700]=255;c.mem.set([0x0f,0x95,0xc1,0x0f,0x94,0x00],0x7c00);
 c.step();c.step();
 assert.equal(c.wide[1],0xabcdef01);assert.equal(c.mem[0x700],0);assert(c.cf&&!c.z);
 console.log('Protected SETcc writes exactly one register or memory byte passed');
}

{
 const c=new CPU();
 c.cr=new Uint32Array([0x11,0,0,0,0]);c.protectedCS={base:0,limit:0xffff,wide:true,code:true};
 c.wide[0]=0x80000000;
 c.mem.set([0xf7,0xd8,0xf7,0xd0,0xf7,0xc0,0x00,0x00,0x00,0x80],0x7c00);
 c.step();assert.equal(c.wide[0],0x80000000);assert(c.cf&&c.of&&c.sf&&!c.z);
 c.step();assert.equal(c.wide[0],0x7fffffff);assert(c.cf&&c.of);
 c.step();assert(c.z&&!c.cf&&!c.of);assert.equal(c.wide[0],0x7fffffff);
 console.log('Protected dword NEG, NOT and TEST flag behavior passed');
}

{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x11,0,0,0,0]);c.protectedCS={...d,code:true};
 c.protectedSegments={ss:d,ds:{...d,writable:false}};c.wide[4]=0x900;
 c.mem.writeUInt32LE(0x11223344,0x900);
 c.mem.writeUInt32LE(0x55667788,0x904);
 c.mem.set([0x8f,0x04,0x24,0x8f,0x05,0,8,0,0,0x8f,0xc4],0x7c00);
 c.step();assert.equal(c.wide[4],0x904);assert.equal(c.mem.readUInt32LE(0x904),0x11223344);
 assert.throws(()=>c.step(),/Invalid protected ds access/);
 assert.equal(c.wide[4],0x904);
 c.step();assert.equal(c.wide[4],0x11223344);
 console.log('Protected POP r/m uses post-increment ESP and restores it on write failure passed');
}

{
 const c=new CPU(),data={base:0,limit:0xffff,writable:true,wide:false};
 c.cr=new Uint32Array([0x11,0,0,0,0]);c.cs=16;c.protectedCS={...data,code:true};c.protectedSegments={ds:data};
 c.mem.writeUInt16LE(0x4321,0x800);c.mem.writeUInt32LE(0xefabcdef,0x802);
 c.mem.set([0x0f,0x01,0x1e,0x00,0x08,0x66,0x0f,0x01,0x16,0x00,0x08,0x0f,0x01,0x1e,0xfc,0xff],0x7c00);
 c.step();assert.deepEqual(c.idtr,{limit:0x4321,base:0xabcdef});
 c.step();assert.deepEqual(c.gdtr,{limit:0x4321,base:0xefabcdef});
 assert.throws(()=>c.step(),/Invalid protected ds access/);
 assert.deepEqual(c.idtr,{limit:0x4321,base:0xabcdef});
 console.log('Protected LIDT/LGDT bounds and operand-size-specific base passed');
}

{
 function make(iff=false){
  const c=new CPU();
  c.cr=new Uint32Array([0x11,0,0,0,0]);c.cs=16;c.ip=0x0400;
  c.protectedCS={base:0x2000,limit:0xffff,wide:false,code:true};
  c.iff=iff;c.wide[0]=0x10;
  c.mem.set([0x0f,0x22,0xc0,0xea,0,1,0,4],0x2400);
  c.mem.set([0xb0,0x65,0xf4],0x4100);
  return c;
 }
 const c=make();
 c.step();assert.equal(c.cr[0],0x10);assert.equal(c.cs,16);assert.equal(c.ip,0x403);
 c.step();assert.equal(c.cs,0x400);assert.equal(c.ip,0x100);assert.equal(c.protectedCS,null);
 c.step();assert.equal(c.get8(0),0x65);
 c.step();assert(c.halted);
 const blocked=make(true);
 assert.throws(()=>blocked.step(),/interrupt-disabled/);assert.equal(blocked.cr[0],0x11);assert(!blocked.realModeJump);
 console.log('Protected-to-real transition uses cached CS for the far jump passed');
}

{
 const c=new CPU();
 c.cs=0x100;c.ip=0x600;c.ds=0;c.wide[4]=0xdead1234;c.cf=true;
 c.mem.writeUInt16LE(0x8765,0x1800);c.mem.writeUInt16LE(0x400,0x1802);
 c.mem.set([0x2e,0x0f,0xb2,0x26,0,8],0x1600);
 c.step();
 assert.equal(c.ss,0x400);assert.equal(c.wide[4],0xdead8765);
 assert(c.cf&&c.irqShadow);
 console.log('Real-mode LSS loads segment and offset from the overridden source passed');
}

{
 const c=new CPU();
 c.cr=new Uint32Array([0x11,0,0,0,0]);c.protectedCS={base:0,limit:0xffff,wide:true,code:true};
 c.wide[1]=0x40000000;
 c.mem.set([0x69,0xc1,0xfe,0xff,0xff,0xff,0x6b,0xc1,5,0x66,0x6b,0xc0,0xfd],0x7c00);
 c.step();assert.equal(c.wide[0],0x80000000);assert(!c.cf&&!c.of);
 c.step();assert.equal(c.wide[0],0x40000000);assert(c.cf&&c.of);
 c.wide[0]=0x12340002;
 c.step();assert.equal(c.wide[0],0x1234fffa);assert(!c.cf&&!c.of);
 console.log('Protected IMUL immediate signed product and overflow passed');
}

{
 const c=new CPU(),data={base:0,limit:0xffff,writable:true,wide:true};
 c.cr=new Uint32Array([0x11,0,0,0,0]);c.protectedCS={...data,code:true};c.protectedSegments={ds:data,fs:{...data,base:0x100}};
 c.wide[0]=0x11223344;c.cf=true;
 c.mem[0x900]=0xab;c.mem[0x801]=0x99;
 c.mem.set([0x64,0x67,0xa0,0,8,0xa2,0,8,0,0],0x7c00);
 c.step();assert.equal(c.wide[0],0x112233ab);
 c.step();assert.equal(c.mem[0x800],0xab);assert.equal(c.mem[0x801],0x99);assert(c.cf);
 console.log('Protected byte moffs honors address size, segment, and write width passed');
}

{
 const c=new CPU();
 c.cr=new Uint32Array([0x11,0,0,0,0]);c.protectedCS={base:0,limit:0xffff,wide:true,code:true};
 c.wide[0]=0xff000280;c.cf=true;c.of=true;
 c.mem.set([0x84,0xe0,0x84,0xc0],0x7c00);
 c.step();assert(c.z&&!c.cf&&!c.of&&c.pf);
 c.step();assert(!c.z&&c.sf&&!c.pf);assert.equal(c.wide[0],0xff000280);
 console.log('Protected byte register TEST updates flags without changing sources passed');
}

{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x11,0,0,0,0]);c.cs=8;c.protectedCS={...d,code:true};
 c.protectedSegments={ss:d};c.wide[4]=0x900;c.df=true;c.cf=true;c.realEflagsHigh=0x200000;
 c.mem.set([0x9c,0x9d,0x66,0x9c,0x66,0x9d],0x7c00);
 c.step();assert.equal(c.mem.readUInt32LE(0x8fc),0x200403);
 c.mem.writeUInt32LE(0x40042,0x8fc);c.step();
 assert(c.z&&!c.cf&&!c.df);assert.equal(c.realEflagsHigh,0x40000);
 c.step();assert.equal(c.mem.readUInt16LE(0x8fe),0x42);
 c.step();assert.equal(c.wide[4],0x900);assert.equal(c.realEflagsHigh,0x40000);
 console.log('Protected PUSHF/POPF stack width and represented flags passed');
}

{
 const c=new CPU();
 c.wide[0]=0x12345680;c.mem.set([0x66,0x3c,0x01,0x90],0x7c00);
 c.step();
 assert.equal(c.wide[0],0x12345680);assert(c.of&&!c.cf&&!c.z&&!c.sf);
 assert.equal(c.ip,0x7c03);
 console.log('Real-mode operand override leaves CMP AL immediate byte-sized passed');
}

{
 const c=new CPU();
 require('../src/biosentry').install(c);
 c.cf=true;c.iff=true;c.r[0]=0x0f00;
 c.mem.set([0xcd,0x10],0x7c00);
 c.step();assert.equal(c.r[0],0x5003);assert.equal(c.get8(7),0);
 assert(c.cf&&c.iff);assert.equal(c.ip,0x7c02);
 c.r[0]=0x0f00;c.push(c.irqFlags());c.push(0x123);c.push(0x456);
 c.ip=c.mem.readUInt16LE(0x40);c.cs=c.mem.readUInt16LE(0x42);
 c.iff=false;
 c.step();assert.equal(c.r[0],0x5003);
 assert.equal(c.cs,0x123);assert.equal(c.ip,0x456);assert.equal(c.r[4],0x7c00);
 assert(c.cf&&c.iff);
 console.log('BIOS text mode query works via INT 10 and callable IVT far entry passed');
}

{
 const c=new CPU();
 require('../src/biosentry').install(c);
 c.push(c.irqFlags());c.push(0x0000);c.push(0x7000);
 c.ip=c.mem.readUInt16LE(0x48);c.cs=c.mem.readUInt16LE(0x4a);
 c.step();
 assert.equal(c.r[0],640);assert.equal(c.ip,0x7000);assert.equal(c.cs,0);
 assert.equal(c.r[4],0x7c00);
 console.log('BIOS conventional-memory query works via the INT 12 IVT entry passed');
}

{
 const c=new CPU(null,4);
 require('../src/biosentry').install(c);
 c.wide[0]=0xe820;c.wide[1]=24;c.wide[2]=0x534d4150;c.r[7]=0x500;c.iff=true;c.cf=true;
 function call(){
  c.push(c.irqFlags());c.push(0);c.push(0x7000);
  c.ip=c.mem.readUInt16LE(0x54);c.cs=c.mem.readUInt16LE(0x56);
  c.step();assert.equal(c.cs,0);assert.equal(c.ip,0x7000);assert(c.iff);
 }
 call();
 assert(!c.cf);assert.equal(c.wide[0],0x534d4150);
 assert.equal(c.wide[1],20);assert.equal(c.wide[3],1);
 assert.equal(c.mem.readBigUInt64LE(0x508),0x9fc00n);
 c.wide[0]=0xe820;c.wide[3]=42;call();assert(c.cf);
 console.log('Callable E820 reports BIOS memory ranges and returns carry through IRET passed');
}

{
 const c=new CPU();
 require('../src/biosentry').install(c);
 function call(ax){
  c.r[0]=ax;c.z=false;c.cf=true;
  c.push(c.irqFlags());c.push(0);c.push(0x7000);
  c.ip=c.mem.readUInt16LE(0x58);c.cs=c.mem.readUInt16LE(0x5a);
  c.step();assert.equal(c.ip,0x7000);assert(c.cf);
 }
 call(0x0100);assert(c.z);
 call(0x02ff);assert.equal(c.get8(0),0);assert(!c.z);
 console.log('Callable BIOS no-key status and modifier query passed');
}

{
 const c=new CPU();
 c.cr=new Uint32Array([0x11,0,0,0,0]);c.protectedCS={base:0,limit:0xffff,wide:true,code:true};
 c.wide[0]=0x12345680;c.mem.set([0xa8,0x80],0x7c00);
 c.step();assert(c.sf&&!c.z&&!c.pf);assert.equal(c.wide[0],0x12345680);assert.equal(c.ip,0x7c02);
 console.log('Protected TEST AL immediate remains byte-sized passed');
}

{
 const c=new CPU();
 c.cr=new Uint32Array([0x11,0,0,0,0]);c.protectedCS={base:0,limit:0xffff,wide:true,code:true};
 c.wide[0]=0x200000;c.z=true;
 c.mem.set([0x0f,0xba,0xe0,53,0x0f,0xba,0xe0,1,0x0f,0xa2],0x7c00);
 c.step();assert(c.cf&&c.z);c.step();assert(!c.cf&&c.z);assert.equal(c.wide[0],0x200000);
 c.wide[0]=0;c.step();assert.equal(c.wide[0],1);assert.equal(c.wide[3],0x756e694c);
 console.log('Protected immediate BT and shared conservative CPUID passed');
}

{
 const c=new CPU(),data={base:0,limit:0xffff,writable:true,wide:true};
 c.cr=new Uint32Array([0x11,0,0,0,0]);c.protectedCS={...data,code:true};c.protectedSegments={ds:data};
 c.wide[0]=0x800;c.wide[1]=0xffffffff;
 c.mem.writeUInt32LE(0x80000000,0x7fc);
 c.mem.writeUInt32LE(2,0x804);
 c.mem.set([0x0f,0xa3,0x08,0x0f,0xa3,0x08],0x7c00);
 c.step();assert(c.cf);
 c.wide[1]=33;c.step();assert(c.cf);
 assert.equal(c.mem.readUInt32LE(0x804),2);
 console.log('Protected BT with signed memory bit-string offsets passed');
}

{
 const c=new CPU();
 require('../src/biosentry').install(c);
 c.mem.set([0xcd,0x10,0xcd,0x10,0xcd,0x10],0x7c00);
 c.r[0]=0x0200;c.r[3]=0x0300;c.r[2]=0x0412;c.step();
 c.r[0]=0x0300;c.r[2]=0;c.step();
 assert.equal(c.r[1],0x0607);assert.equal(c.r[2],0x0412);
 c.r[3]=0;c.step();assert.equal(c.r[2],0);
 console.log('Minimal BIOS cursor query tracks position separately per text page passed');
}

{
 const c=new CPU();require('../src/biosentry').install(c);
 c.mem.set([0xcd,0x10,0xcd,0x10],0x7c00);
 c.videoBios.cursors[0]=0x0101;c.r[0]=0x0941;c.r[1]=2;c.r[3]=0x1f;
 c.step();
 assert.deepEqual([...c.mem.subarray(0xb80a2,0xb80a6)],[65,31,65,31]);
 assert.equal(c.videoBios.cursors[0],0x0101);
 c.r[0]=0x0a42;c.r[1]=1;c.step();
 assert.deepEqual([...c.mem.subarray(0xb80a2,0xb80a6)],[66,31,65,31]);
 console.log('BIOS repeated text writes preserves cursor and optional attributes passed');
}

{
 const c=new CPU();
 c.cr=new Uint32Array([0x11,0,0,0,0]);c.protectedCS={base:0,limit:0xffff,wide:true,code:true};
 c.wide[0]=0x80000020;c.wide[1]=0xabcdef00;
 c.mem.set([0x0f,0xbd,0xc8,0x66,0x0f,0xbc,0xc8,0x0f,0xbd,0xc8],0x7c00);
 c.step();assert.equal(c.wide[1],31);assert(!c.z);
 c.wide[1]=0x12340000;c.step();assert.equal(c.wide[1],0x12340005);assert(!c.z);
 c.wide[0]=0;c.step();assert(c.z);assert.equal(c.wide[1],0x12340005);
 console.log('Protected forward and reverse bit scan, including zero input passed');
}

{
 const c=new CPU();
 c.cr=new Uint32Array([0x11,0,0,0,0]);c.protectedCS={base:0,limit:0xffff,wide:true,code:true};
 c.wide[0]=0x40000000;c.wide[1]=0xfffffffe;
 c.mem.set([0x0f,0xaf,0xc1,0x0f,0xaf,0xc1],0x7c00);
 c.step();assert.equal(c.wide[0],0x80000000);assert(!c.cf&&!c.of);
 c.step();assert.equal(c.wide[0],0);assert(c.cf&&c.of);
 console.log('Protected two-operand IMUL signed product and overflow passed');
}

{
 const c=new CPU();
 c.cr=new Uint32Array([0x11,0,0,0,0]);c.protectedCS={base:0,limit:0xffff,wide:true,code:true};
 c.wide[0]=0x80000000;c.wide[1]=1;c.wide[2]=0x80000001;
 c.mem.set([0x0f,0xa5,0xd0,0x0f,0xac,0xd0,1,0x0f,0xa4,0xd0,32],0x7c00);
 c.step();assert.equal(c.wide[0],1);assert(c.cf&&c.of&&!c.sf);
 c.step();assert.equal(c.wide[0],0x80000000);assert(c.cf&&c.of&&c.sf);
 c.step();assert.equal(c.wide[0],0x80000000);assert(c.cf&&c.of&&c.sf);
 console.log('Protected SHLD/SHRD transfer bits and preserve flags at masked count zero passed');
}

{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'linuxrun-ivt-cd-')),file=path.join(dir,'media.iso');
 fs.writeFileSync(file,b);
 const fd=fs.openSync(file,'r');
 try{
  const c=boot(fd);c.cs=0;c.ip=0x7000;c.r[0]=0x4200;c.r[6]=0x500;
  c.mem[0x500]=16;c.mem.writeUInt16LE(1,0x502);c.mem.writeUInt16LE(0x2000,0x504);
  c.mem.writeBigUInt64LE(21n,0x508);
  c.cf=true;c.push(c.irqFlags());c.push(0);c.push(0x7000);
  c.ip=c.mem.readUInt16LE(0x4c);c.cs=c.mem.readUInt16LE(0x4e);
  c.step();assert(!c.cf);assert.equal(c.cs,0);assert.equal(c.ip,0x7000);
  assert.deepEqual(c.mem.subarray(0x2000,0x2006),b.subarray(21*2048,21*2048+6));
  console.log('Callable BIOS extended disk read transfers the requested ISO sector passed');
 }finally{fs.closeSync(fd);fs.rmSync(dir,{recursive:true,force:true});}
}

{
 const c=new CPU();
 c.cr=new Uint32Array([0x11,0,0,0,0]);c.protectedCS={base:0,limit:0xffff,wide:true,code:true};
 c.wide[0]=2;c.wide[2]=1;c.wide[7]=3;
 c.mem.set([0xf7,0xf7,0xf7,0xf7,0xf7,0xf7],0x7c00);
 c.step();assert.equal(c.wide[0],1431655766);assert.equal(c.wide[2],0);
 const exceptions=[];c.protectedInterrupt=(v)=>exceptions.push([v,c.ip,c.wide[0],c.wide[2]]);
 c.wide[7]=0;c.step();assert.deepEqual(exceptions,[[0,0x7c02,1431655766,0]]);
 c.ip=0x7c04;c.wide[2]=1;c.wide[7]=1;c.step();
 assert.deepEqual(exceptions[1],[0,0x7c04,1431655766,1]);
 console.log('Protected unsigned dword DIV and restartable divide faults passed');
}

{
 const c=new CPU();
 c.cr=new Uint32Array([0x11,0,0,0,0]);c.protectedCS={base:0,limit:0xffff,wide:true,code:true};
 c.wide[0]=0xffffffff;c.wide[3]=0xffffffff;
 c.mem.set([0xf7,0xe3,0xf7,0xe3],0x7c00);
 c.step();assert.equal(c.wide[0],1);assert.equal(c.wide[2],0xfffffffe);assert(c.cf&&c.of);
 c.step();assert.equal(c.wide[0],0xffffffff);assert.equal(c.wide[2],0);assert(!c.cf&&!c.of);
 console.log('Protected unsigned dword MUL preserves the complete double-width result passed');
}

{
 const c=new CPU();
 c.cr=new Uint32Array([0x11,0,0,0,0]);c.protectedCS={base:0,limit:0xffff,wide:true,code:true};
 c.wide[0]=0xfffffff9;c.wide[3]=3;c.cf=true;
 c.mem.set([0x99,0xf7,0xfb,0x66,0x98,0x66,0x99],0x7c00);
 c.step();assert.equal(c.wide[2],0xffffffff);assert(c.cf);
 c.step();assert.equal(c.wide[0],0xfffffffe);assert.equal(c.wide[2],0xffffffff);
 c.wide[0]=0x11220081;c.wide[2]=0x33440000;
 c.step();assert.equal(c.wide[0],0x1122ff81);
 c.step();assert.equal(c.wide[2],0x3344ffff);
 console.log('Protected sign extension and signed division preserve operand width passed');
}

{
 const c=new CPU(),data={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x11,0,0,0,0]);c.protectedCS={...data,code:true};c.protectedSegments={ds:data,ss:data};
 c.wide[0]=0x12347f99;c.wide[4]=0x800;c.mem[0x804]=0;
 c.mem.set([0xfe,0xc4,0xfe,0x4c,0x24,4,0xfe,0xd0],0x7c00);
 c.cf=true;c.step();
 assert.equal(c.wide[0],0x12348099);assert(c.cf&&c.of&&c.af&&c.sf&&!c.z&&!c.pf);
 c.cf=false;c.step();
 assert.equal(c.mem[0x804],255);assert(!c.cf&&!c.of&&c.af&&c.sf&&!c.z&&c.pf);
 assert.throws(()=>c.step(),/Unsupported protected FE group/);
 assert.equal(c.wide[0],0x12348099);
 c.mem.set([0xfe,0x4c,0x24,4],0x7c10);c.ip=0x7c10;
 c.protectedSegments.ss={...data,writable:false};
 const flags=c.irqFlags();
 assert.throws(()=>c.step(),/Invalid protected ss access/);
 assert.equal(c.mem[0x804],255);assert.equal(c.irqFlags(),flags);
 console.log('Protected byte INC and DEC support high registers and stack memory, preserving flags on failed write passed');
}

{
 const c=new CPU();
 c.cr=new Uint32Array([0x11,0,0,0,0]);c.protectedCS={base:0,limit:0xffff,wide:true,code:true};
 c.wide[0]=0x12345678;c.wide[2]=0xcafe1234;c.wide[3]=0x33445566;
 c.cf=true;c.of=true;c.z=true;
 c.mem.set([0x92,0x66,0x93],0x7c00);
 c.step();assert.equal(c.wide[0],0xcafe1234);assert.equal(c.wide[2],0x12345678);
 c.step();assert.equal(c.wide[0],0xcafe5566);assert.equal(c.wide[3],0x33441234);
 assert(c.cf&&c.of&&c.z);
 console.log('Protected accumulator XCHG handles word and dword operands without touching flags passed');
}

{
 const c=new CPU(),data={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x11,0,0,0,0]);c.protectedCS={...data,code:true};c.protectedSegments={ds:data};
 c.wide[0]=0x1234802f;c.wide[2]=0x900;c.mem[0x900]=0x80;
 c.mem.set([0xc0,0xe8,4,0xd0,0xec,0xd2,0x3a,0xd2,0x3a],0x7c00);
 c.step();assert.equal(c.wide[0],0x12348002);assert(c.cf&&!c.sf&&!c.z&&!c.pf);
 c.step();assert.equal(c.wide[0],0x12344002);assert(!c.cf&&c.of);
 c.wide[1]=1;c.step();assert.equal(c.mem[0x900],0xc0);assert(!c.cf&&!c.of&&c.sf&&c.pf);
 c.wide[1]=32;c.step();assert.equal(c.mem[0x900],0xc0);assert(!c.cf&&!c.of&&c.sf&&c.pf);
 console.log('Protected byte SHL/SHR/SAR decoding, flags and masked count passed');
}

{
 const c=new CPU();require('../src/biosentry').install(c);
 c.mem.set([0xcd,0x16,0xcd,0x16],0x7c00);
 c.wide[0]=0x123412ff;c.z=false;c.cf=true;
 c.step();assert.equal(c.wide[0],0x12340000);assert(!c.z&&c.cf);
 c.r[0]=0x1100;c.step();assert(c.z&&c.cf);
 console.log('BIOS enhanced keyboard shift status and nonblocking empty queue passed');
}

{
 const c=new CPU();
 c.linearWrite(3,4,0xfedcba98);assert.equal(c.linearRead(3,4),0xfedcba98);
 c.linearWrite(4,2,-1);assert.equal(c.linearRead(3,4),0xfeffff98);
 c.linearWrite(5,1,0x105);assert.equal(c.linearRead(5,1),5);
 const last=c.mem.length-1;c.mem[last]=0x5a;
 assert.throws(()=>c.linearWrite(last,2,0xffff),/Write outside RAM/);
 assert.throws(()=>c.linearRead(last,2),/Read outside RAM/);
 assert.equal(c.mem[last],0x5a);
 console.log('Nonpaged unaligned memory fast path preserves widths and rejects partial writes at RAM boundary passed');
}

{
 const c=new CPU();require('../src/biosentry').install(c);
 const com=c.mem.readUInt16LE(0x400);
 assert.equal(com,0x3f8);assert.equal(c.mem.readUInt16LE(0x402),0);
 let text='';c.serialOutput=n=>{text+=String.fromCharCode(n);};
 c.portWrite(com+3,0x83);c.portWrite(com,1);c.portWrite(com+1,0);
 c.portWrite(com+3,3);c.portWrite(com,65);
 assert.equal(c.portRead(com+5),0x60);assert.equal(text,'A');
 assert.throws(()=>c.portWrite(3,0x83),/Unsupported output port 3/);
 console.log('BIOS serial port table directs guest COM1 init and transmit to real UART model passed');
}

{
 const c=new CPU(),data={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x13,0,0,0,0]);c.protectedCS={...data,code:true};c.protectedSegments={ss:data};
 c.wide[4]=0x900;c.fxLegacy=Buffer.alloc(160,0xff);c.mxcsr=0x1f80;c.cf=true;
 c.mem.set([0xdb,0xe3,0xdd,0x3c,0x24,0xd9,0x7c,0x24,2,0xd9,0xe5],0x7c00);
 c.step();assert.equal(c.fxLegacy.readUInt16LE(0),0x037f);assert.equal(c.fxLegacy[4],0);
 assert.equal(c.fxLegacy[32],0xff);assert.equal(c.mxcsr,0x1f80);assert(c.cf);
 c.step();c.step();assert.equal(c.mem.readUInt32LE(0x900),0x037f0000);
 assert.throws(()=>c.step(),/Unsupported protected x87 d9 operation/);
 c.ip=0x7c00;c.cr[0]|=8;c.fxLegacy[4]=0xff;let fault;
 c.protectedInterrupt=vector=>{fault=[vector,c.ip];};c.step();
 assert.deepEqual(fault,[7,0x7c00]);assert.equal(c.fxLegacy[4],0xff);
 console.log('Protected x87 init and word stores reset environment, preserve SSE, and deliver disabled-device fault passed');
}

{
 const c=new CPU();require('../src/biosentry').install(c);
 c.r[0]=0x4f00;c.r[7]=0x800;c.mem.fill(0x5a,0x800,0xa00);
 c.mem.set([0xcd,0x10],0x7c00);c.step();
 assert.equal(c.r[0],0x014f);
 assert(c.mem.subarray(0x800,0xa00).every(b=>b===0x5a));
 console.log('Headless firmware reports VBE controller query failed without furnishing a fake display passed');
}

{
 const c=new CPU();require('../src/biosentry').install(c);
 const int=()=>{c.cs=0;c.ip=0x7c00;c.mem.set([0xcd,0x1a],0x7c00);c.step();};
 c.r[0]=0xb101;c.cf=true;int();
 assert.equal(c.r[0],1);assert.equal(c.r[3],0x210);assert.equal(c.get8(1),0);
 assert.equal(c.wide[2],0x20494350);assert(!c.cf);
 c.pciAddress=0x8000000c;
 c.r[0]=0xb102;c.r[2]=0x8086;c.r[1]=0x7010;int();assert.equal(c.r[3],9);assert(!c.cf);
 c.r[0]=0xb103;c.wide[1]=0x010100;int();assert.equal(c.r[3],9);assert(!c.cf);
 c.r[0]=0xb10a;c.r[7]=0;int();assert.equal(c.wide[1],0x70108086);assert(!c.cf);
 c.r[0]=0xb109;c.r[7]=1;int();assert(c.cf);assert.equal(c.get8(4),0x87);
 c.r[0]=0xb10b;c.r[7]=4;c.r[1]=7;int();assert(!c.cf);
 c.portWriteWide(0xcf8,4,0x80000904);assert.equal(c.portRead(0xcfc),7);
 c.r[0]=0xb108;c.r[3]=0xff;c.r[7]=0;
 c.push(0x203);c.push(0);c.push(0x7200);c.cs=0xf000;c.ip=0x1a0;c.step();
 assert.equal(c.get8(1),255);assert.equal(c.cs,0);assert.equal(c.ip,0x7200);assert(!c.cf&&c.iff);
 assert.equal(c.pciAddress,0x80000904);
 console.log('PCI BIOS direct and IVT calls enumerate and configure the same modeled PCI bus passed');
}

{
 const c=new CPU();require('../src/biosentry').install(c);
 const pos=(row,col)=>0xb8000+(row*80+col)*2;
 for(const [row,ch] of [[0,65],[1,66],[2,67]])for(let col=1;col<=3;col++)c.mem.writeUInt16LE(0x700|ch,pos(row,col));
 c.mem.set([0xcd,0x10,0xcd,0x10,0xcd,0x10],0x7c00);
 c.r[0]=0x0601;c.r[3]=0x5500;c.r[1]=0x0001;c.r[2]=0x0202;c.step();
 assert.deepEqual([0,1,2].map(row=>c.mem.readUInt16LE(pos(row,1))),[0x742,0x743,0x5520]);
 assert.equal(c.mem.readUInt16LE(pos(0,3)),0x741);
 c.r[0]=0x0701;c.step();
 assert.deepEqual([0,1,2].map(row=>c.mem.readUInt16LE(pos(row,2))),[0x5520,0x742,0x743]);
 c.r[0]=0x0600;c.step();
 assert.deepEqual([0,1,2].map(row=>c.mem.readUInt16LE(pos(row,1))),[0x5520,0x5520,0x5520]);
 console.log('BIOS text-window scroll and clear respect row order and column boundaries passed');
}

{
 const c=new CPU();let text='';c.serialOutput=byte=>text+=String.fromCharCode(byte);
 c.portWrite(0x3f9,0x0f);c.portWrite(0x3fb,0x83);
 c.portWrite(0x3f8,1);c.portWrite(0x3f9,2);
 assert(c.queueSerialByte(13));assert.equal(c.portRead(0x3fd),0x61);
 assert.equal(c.portRead(0x3f8),1);assert.equal(c.portRead(0x3f9),2);
 c.portWrite(0x3fb,3);
 assert.equal(c.portRead(0x3f9),0x0f);assert.equal(c.portRead(0x3f8),13);assert.equal(c.portRead(0x3fd),0x60);
 c.portWrite(0x3f8,65);assert.equal(text,'A');
 for(let i=0;i<16;i++)assert(c.queueSerialByte(i));
 assert(!c.queueSerialByte(16));
 for(let i=0;i<16;i++)assert.equal(c.portRead(0x3f8),i);
 console.log('Polling COM1 receive FIFO and transmit preserve the divisor latch passed');
}

{
 const c=new CPU();
 c.cr=new Uint32Array([0x11,0,0,0,0]);c.protectedCS={base:0,limit:0xffff,wide:true,code:true};
 c.wide[1]=0x12340000;c.z=true;c.cf=true;
 c.mem.set([0xe3,2,0x67,0xe3,1,0xf4,0x67,0xe1,0xfc,0xe0,0xfe],0x7c00);
 c.step();assert.equal(c.ip,0x7c02);assert.equal(c.wide[1],0x12340000);
 c.step();assert.equal(c.ip,0x7c06);assert.equal(c.wide[1],0x12340000);
 c.step();assert.equal(c.ip,0x7c05);assert.equal(c.wide[1],0x1234ffff);
 c.ip=0x7c09;c.step();assert.equal(c.ip,0x7c0b);assert.equal(c.wide[1],0x1234fffe);assert(c.z&&c.cf);
 console.log('Protected LOOP family and JCXZ/JECXZ use address-size count without changing flags passed');
}

{
 const c=new CPU();c.ss=0x100;c.wide[4]=0xdead0100;
 c.mem.set([0x66,0xe8,2,0,0,0,0x90,0xf4,0x66,0xc2,2,0],0x7c00);
 c.step();assert.equal(c.ip,0x7c08);assert.equal(c.wide[4],0xdead00fc);
 assert.equal(c.mem.readUInt32LE(0x10fc),0x7c06);
 c.step();assert.equal(c.ip,0x7c06);assert.equal(c.wide[4],0xdead0102);
 c.ip=0x7c10;c.mem.set([0x66,0xe9,0xf0,0xff,0xff,0xff,0x66,0xe8,0,0,1,0],0x7c10);
 c.step();assert.equal(c.ip,0x7c06);
 c.ip=0x7c16;let fault;c.realInterrupt=vector=>{fault=[vector,c.ip,c.wide[4]];};
 c.step();assert.deepEqual(fault,[13,0x7c16,0xdead0102]);
 console.log('Real-mode 32-bit CALL, RET and JMP preserve 16-bit stack addressing, and reject targets beyond CS passed');
}

{
 const c=new CPU();c.ds=0x200;c.ss=0x100;c.wide[4]=0x900;c.wide[1]=3;
 c.mem.writeUInt32LE(0x87654321,0x190e);c.mem.writeUInt16LE(0xabcd,0x1902);c.mem.writeUInt16LE(0x5678,0x2004);
 c.mem.set([0x67,0x66,0x8b,0x44,0x8c,2,0x67,0x8b,0x54,0x24,2,0x67,0x8b,0x1d,4,0,0,0,
  0x67,0x66,0x8d,0x7c,0x24,8,0x67,0x66,0x8b,0x05,0xff,0xff,0,0],0x7c00);
 c.step();assert.equal(c.wide[0],0x87654321);
 c.step();assert.equal(c.r[2],0xabcd);
 c.step();assert.equal(c.r[3],0x5678);
 c.step();assert.equal(c.wide[7],0x908);
 assert.throws(()=>c.step(),/address exceeds segment limit/);
 console.log('Real-mode 32-bit SIB addressing selects SS or DS, supports LEA, and checks data segment bounds passed');
}

{
 const c=new CPU();c.ss=0x100;c.wide[4]=0x800;c.cr=new Uint32Array([0x12,0,0,0,0]);
 c.mxcsr=0x9fc0;c.cf=true;
 c.mem.set([0xdb,0xe3,0x67,0xdd,0x7c,0x24,2,0x67,0xd9,0x3c,0x24,0x66,0x0f,0xba,0x2e,0x00,0x06,0x1f,
  0x66,0x0f,0xba,0x36,0x00,0x06,0x1f],0x7c00);
 c.step();c.step();c.step();assert.equal(c.mem.readUInt32LE(0x1800),0x037f);
 assert.equal(c.mxcsr,0x9fc0);assert(c.cf);
 c.step();assert.equal(c.mem.readUInt32LE(0x600),0x80000000);assert(!c.cf);
 c.step();assert.equal(c.mem.readUInt32LE(0x600),0);assert(c.cf);
 console.log('Real-mode CPU setup can initialize x87, read x87 words and record capability bits passed');
}

{
 const c=new CPU();c.wide[4]=0x900;c.wide[0]=0x7c10;c.wide[2]=0xffffffff;
 c.mem.set([0x66,0xff,0xd0,0x66,0x6b,0xc2,0xff],0x7c00);
 c.mem.set([0x66,0xc3],0x7c10);c.cf=true;
 c.step();assert.equal(c.ip,0x7c10);assert.equal(c.mem.readUInt32LE(0x8fc),0x7c03);
 c.step();assert.equal(c.ip,0x7c03);assert.equal(c.r[4],0x900);
 c.step();assert.equal(c.wide[0],1);assert(!c.cf&&!c.of);
 console.log('Real-mode indirect 32-bit CALL returns correctly and IMUL sign-extends its immediate passed');
}

{
 const c=new CPU();c.wide[0]=0;c.wide[1]=0;c.cf=true;
 c.mem.set([0x66,0x19,0xc0,0x66,0x11,0xc8,0x66,0x1b,0xc1],0x7c00);
 c.step();assert.equal(c.wide[0],0xffffffff);assert(c.cf&&c.sf&&c.af&&!c.z);
 c.step();assert.equal(c.wide[0],0);assert(c.cf&&c.z);
 c.step();assert.equal(c.wide[0],0xffffffff);assert(c.cf&&c.sf);
 console.log('Real-mode dword ADC and SBB propagate incoming carry across instruction direction forms passed');
}

{
 const c=new CPU(null,12);
 c.cr=new Uint32Array([0x80010011,0,0,0x1000,16]);
 c.mem.writeUInt32LE(0x00400083,0x1000);
 c.linearWrite(0x234567,1,0x5a);
 assert.equal(c.mem[0x634567],0x5a);
 assert.equal(c.mem.readUInt32LE(0x1000),0x004000e3);
 c.cr[4]=0;
 assert.throws(()=>c.linearRead(0x234567,1),error=>error.guestPageFault&&error.errorCode===9);
 c.cr[4]=16;c.mem.writeUInt32LE(0x00402083,0x1000);
 assert.throws(()=>c.translate(0x234567),error=>error.errorCode===9);
 c.mem.writeUInt32LE(0x00400081,0x1000);
 assert.throws(()=>c.linearWrite(0x234567,1,0),error=>error.errorCode===3);
 assert.equal(c.mem[0x634567],0x5a);
 console.log('Legacy PSE maps 4 MiB pages with A/D and proper reserved/write faults passed');
}

{
 const c=new CPU(),nx=1n<<63n;
 c.cr=new Uint32Array([0x80010011,0,0,0x1000,32]);
 for(const [at,entry] of [[0x1000,0x2001n],[0x2000,0x3003n],[0x3000,0x4003n|nx]])c.mem.writeBigUInt64LE(entry,at);
 c.mem[0x4000]=0x90;
 assert.throws(()=>c.translatePAE(0),error=>error.errorCode===9);
 c.writeMSR(0xc0000080,0x800n);assert.equal(c.readMSR(0xc0000080),0x800n);
 assert.equal(c.linearRead(0,1),0x90);
 c.cs=8;c.ip=0;c.protectedCS={base:0,limit:0xffff,code:true,wide:true};
 let fault;c.protectedInterrupt=(vector,errorCode)=>{fault=[vector,errorCode,c.ip,c.cr[2]];};
 c.step();assert.deepEqual(fault,[14,17,0,0]);
 c.mem.writeBigUInt64LE(0x4003n,0x3000);c.mem.writeBigUInt64LE(0x3003n|nx,0x2000);
 assert.throws(()=>c.translatePAE(0,false,true),error=>error.errorCode===17);
 console.log('PAE EFER.NXE distinguishes data access, execute fault, and reserved bits passed');
}

{
 const c=new CPU(),nx=1n<<63n;
 c.cr=new Uint32Array([0x11,0,0,0x1000,32]);
 c.writeMSR(0xc0000080,0x900n);c.cr[0]=0x80010011;
 for(const [at,entry] of [[0x1000,0x2003n],[0x2000,0x3003n|nx],[0x3000,0x4003n],[0x4000,0x5003n]])c.mem.writeBigUInt64LE(entry,at);
 c.mem[0x5000]=0xfa; // intercepted CLI must also obey instruction fetch permission
 c.enter64(0,8,{base:0,limit:0xffffffff,code:true,long:true,wide:false});
 c.iff=true;
 let fault;c.longInterrupt=(vector,errorCode)=>{fault=[vector,errorCode,c.rip,c.cr2Full];};
 assert.equal(c.translate64(0n),0x5000);
 c.step();assert.deepEqual(fault,[14,17,0n,0n]);assert(c.iff);
 assert.equal(c.readMSR(0xc0000080),0xd00n);
 c.mem.writeBigUInt64LE(0x3003n,0x2000);c.step();assert(!c.iff);assert.equal(c.rip,1n);
 c.writeMSR(0xc0000080,0x100n);c.mem.writeBigUInt64LE(0x5003n|nx,0x4000);
 assert.throws(()=>c.translate64(0n),error=>error.errorCode===9);
 console.log('IA-32e NX propagates from parent tables and faults before intercepted CLI passed');
}

{
 const c=new CPU();c.wide[0]=0x80000000;
 c.mem.set([0x0f,0xa2,0x0f,0xa2,0x0f,0x31],0x7c00);
 c.step();assert.equal(c.wide[0],0x80000001);
 c.step();assert.deepEqual([...c.wide.subarray(0,4)],[0,0,0x20000000,0]);
 c.tsc=0x00000001ffffffffn;c.step();assert.equal(c.wide[0],0);assert.equal(c.wide[2],2);
 c.cr[0]=0x11;c.protectedCS={base:0,limit:0xffff,wide:true,code:true};c.cs=8;
 c.mem.set([0x0f,0x31,0x0f,0xa2],0x7c06);
 c.step();assert.equal(c.wide[0],1);assert.equal(c.wide[2],2);
 c.wide[0]=0x80000001;c.step();assert.equal(c.wide[2],0x20000000);
 console.log('The real and protected boot CPUs share the existing long-mode CPUID leaf and timestamp counter passed');
}

{
 const c=new CPU();c.wide[0]=0x80000000;c.cf=c.of=true;
 c.mem.set([0x66,0xa9,0,0,0,0x80],0x7c00);c.step();
 assert.equal(c.wide[0],0x80000000);assert(c.sf&&c.pf&&!c.z&&!c.cf&&!c.of);
 console.log('Real-mode dword TEST EAX imm32 updates flags without modifying EAX passed');
}

{
 const c=new CPU();c.z=true;c.wide[0]=0x4444aaaa;c.wide[1]=0x5555bbbb;
 c.mem.set([0x0f,0x44,0xc1,0x66,0x0f,0x45,0xc1,0x66,0x0f,0x44,0xc1],0x7c00);
 c.step();assert.equal(c.wide[0],0x4444bbbb);
 c.step();assert.equal(c.wide[0],0x4444bbbb);
 c.step();assert.equal(c.wide[0],0x5555bbbb);
 c.cr=new Uint32Array([0x11,0,0,0,0]);
 c.protectedCS={base:0,limit:0xffff,wide:true,code:true};c.protectedSegments={ds:{base:0,limit:0xff,writable:true}};
 c.mem.set([0x0f,0x45,0x05,0,1,0,0],c.ip);
 assert.throws(()=>c.step(),/Invalid protected ds access/);assert(c.z);
 x64.rip=0xaa00n;x64.reg64[0]=0x12345678aaaa0000n;x64.reg64[1]=0xbbbbn;x64.z=true;
 x64.mem.set([0x66,0x0f,0x44,0xc1],0xaa00);x64.step();
 assert.equal(x64.reg64[0],0x12345678aaaabbbbn);assert(x64.z);
 console.log('CMOV supports real/protected and IA-32e word forms; false condition still reads source passed');
}

{
 const c=new CPU();c.wide[1]=0xc0000080;c.wide[0]=0x900;
 c.mem.set([0x0f,0x30,0x0f,0x32,0x0f,0x32],0x7c00);
 c.step();c.wide[0]=0;c.step();assert.equal(c.wide[0],0x900);
 c.wide[1]=0xfedcba98;let fault;c.realInterrupt=vector=>{fault=[vector,c.ip];};
 c.step();assert.deepEqual(fault,[13,0x7c04]);assert.equal(c.wide[0],0x900);
 c.cr[0]=0x11;c.protectedCS={base:0,limit:0xffff,wide:true,code:true};c.cs=3;
 c.wide[1]=0xc0000080;c.protectedInterrupt=(v,e)=>{fault=[v,e,c.ip];};
 c.step();assert.deepEqual(fault,[13,0,0x7c04]);assert.equal(c.wide[0],0x900);
 console.log('Architectural MSR read/write works from real mode and faults unsupported or unprivileged accesses passed');
}

{
 const c=new CPU();c.mem.writeBigUInt64LE(0x0222222233333333n,0x700);
 c.wide[0]=0x33333333;c.wide[2]=0x02222222;c.wide[3]=0xfedcba98;c.wide[1]=0x12345678;c.cf=true;
 c.mem.set([0xf0,0x0f,0xc7,0x0e,0x00,0x07,0x0f,0xc7,0x0e,0x00,0x07],0x7c00);
 c.step();assert(c.z&&c.cf);assert.equal(c.mem.readBigUInt64LE(0x700),0x12345678fedcba98n);
 c.step();assert(!c.z&&c.cf);assert.equal(c.wide[0],0xfedcba98);assert.equal(c.wide[2],0x12345678);
 c.ip=0x7c20;c.cs=8;c.cr=new Uint32Array([0x80010011,0,0,0x1000,0]);
 c.protectedCS={base:0,limit:0xffff,wide:true,code:true};c.protectedSegments={ds:{base:0,limit:0xffff,writable:true}};
 c.mem.writeUInt32LE(0x2003,0x1000);c.mem.writeUInt32LE(0x3003,0x2000+7*4);
 c.mem.writeUInt32LE(0x4003,0x2000+4*4);c.mem.writeUInt32LE(0x5001,0x2000+5*4);
 c.mem.set([0xf0,0x0f,0xc7,0x0d,0xfc,0x4f,0,0],0x3c20);
 c.mem.writeUInt32LE(1,0x4ffc);c.mem.writeUInt32LE(2,0x5000);
 let fault;c.protectedInterrupt=(vector,err)=>{fault=[vector,err,c.ip,c.cr[2]];};
 c.step();assert.deepEqual(fault,[14,3,0x7c20,0x5000]);assert.equal(c.mem.readUInt32LE(0x4ffc),1);
 assert.equal(c.wide[0],0xfedcba98);assert(!c.z);
 x64.rip=0x95c0n;x64.reg64[0]=0x0000000100000001n;x64.reg64[2]=0x0000000200000002n;
 x64.reg64[3]=0x0000000200000003n;x64.reg64[1]=0x0000000300000004n;
 x64.mem.writeBigUInt64LE(0x0000000200000001n,0x9800);
 x64.mem.set([0xf0,0x0f,0xc7,0x0d,0x38,0x02,0,0,0xf0,0x0f,0xc7,0x0d,0x30,0x02,0,0],0x95c0);
 x64.step();assert(x64.z);assert.equal(x64.mem.readBigUInt64LE(0x9800),0x0000000400000003n);
 x64.step();assert(!x64.z);assert.equal(x64.reg64[0],3n);assert.equal(x64.reg64[2],4n);
 console.log('Real and IA-32e CMPXCHG8B and protected cross-page write fault preserve register and memory semantics passed');
}

{
 const real=new CPU();
 real.fxLegacy=Buffer.alloc(160);real.fxLegacy.writeUInt16LE(0x037e,0);
 real.xmm=Array(16).fill(0n);real.xmm[0]=42n;real.xmm[9]=99n;
 real.mxcsr=0x1f81;real.mem.fill(0xa5,0x700,0x900);
 real.mem.set([0x0f,0xae,0x06,0x00,0x07,0x0f,0xae,0x0e,0x00,0x07],0x7c00);
 real.step();assert.equal(real.mem.readUInt16LE(0x700),0x037e);
 assert(real.mem.subarray(0x718,0x720).every(x=>x===0xa5));
 assert(real.mem.subarray(0x7a0,0x900).every(x=>x===0xa5));
 real.fxLegacy.writeUInt16LE(0,0);real.step();assert.equal(real.fxLegacy.readUInt16LE(0),0x037e);
 assert.equal(real.xmm[0],42n);assert.equal(real.mxcsr,0x1f81);
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x11,0,0,0,512]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 c.xmm=Array(16).fill(0n);c.xmm[0]=0xffeeddccbbaa99887766554433221100n;c.xmm[9]=99n;c.mxcsr=0x9fc0;
 c.mem.fill(0x5a,0x1000,0x1200);
 c.mem.set([0x0f,0xae,0x05,0,0x10,0,0,0x0f,0xae,0x0d,0,0x10,0,0],0x7c00);
 c.step();assert.equal(c.mem.readUInt32LE(0x1018),0x9fc0);
 assert.equal(c.mem.readBigUInt64LE(0x10a0),0x7766554433221100n);
 assert(c.mem.subarray(0x1120,0x1200).every(x=>x===0x5a));
 c.xmm[0]=0n;c.mxcsr=0;c.step();
 assert.equal(c.xmm[0],0xffeeddccbbaa99887766554433221100n);assert.equal(c.xmm[9],99n);assert.equal(c.mxcsr,0x9fc0);
 c.ip=0x7c07;c.mem.writeUInt32LE(0x10000,0x1018);
 assert.throws(()=>c.step(),/Invalid MXCSR reserved bits/);assert.equal(c.mxcsr,0x9fc0);
 console.log('Real and protected FX state restore modeled state and preserve upper XMM/software bytes passed');
}

{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x11,0,0,0,512]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 c.mem.set(Buffer.from([0xff,2,3,4,...Array(12).fill(0)]),0x900);
 c.mem.set(Buffer.from([2,3,4,5,...Array(12).fill(1)]),0x921);
 c.mem.set([0x0f,0x28,0x05,0x00,0x09,0,0,0xf3,0x0f,0x6f,0x0d,0x21,0x09,0,0,
  0x66,0x0f,0xfc,0xc1,0x0f,0x11,0x05,0x01,0x0a,0,0,0x66,0x0f,0x6f,0x05,0x21,0x09,0,0],0x7c00);
 c.cf=true;c.step();c.step();c.step();c.step();
 assert.deepEqual([...c.mem.subarray(0xa01,0xa11)],[1,5,7,9,...Array(12).fill(1)]);
 assert(c.cf);assert.throws(()=>c.step(),/Unaligned MOVDQA/);
 x64.rip=0x9b80n;x64.reg64[3]=0xa03n;
 x64.mem.set([0x0f,0x10,3,0x66,0x0f,0x57,0xc0],0x9b80);
 x64.mem.fill(0x7e,0xa03,0xa13);x64.step();assert.notEqual(x64.xmm[0],0n);x64.step();
 assert.equal(x64.xmm[0],0n);
 console.log('Protected and long-mode XMM instructions share aligned/unaligned transfer and packed arithmetic semantics passed');
}

{
 const c=new CPU();
 c.mem.set([0xdb,0xe3,0xd9,0xe8,0xd9,0xe8,0xd8,0xc1,0xd8,0xc8,0xdd,0xd9,0xd9,0xe0,0xd9,0xe1],0x7c00);
 c.step();c.step();c.step();assert.equal(c.fxLegacy.readUInt16LE(2)&0x3800,0x3000);
 c.step();assert.equal(c.fxLegacy.readUInt16LE(40),0x4000);
 c.step();assert.equal(c.fxLegacy.readUInt16LE(40),0x4001);
 c.step();assert.equal(c.fxLegacy.readUInt16LE(2)&0x3800,0x3800);
 assert.equal(c.fxLegacy[4],0x80);assert.equal(c.fxLegacy.readUInt16LE(40),0x4001);
 c.step();assert.equal(c.fxLegacy.readUInt16LE(40),0xc001);
 c.step();assert.equal(c.fxLegacy.readUInt16LE(40),0x4001);
 console.log('x87 finite extended-precision stack operations track TOP, tags, rounding and sign passed');
}

{
 const c=new CPU();
 c.mem.writeFloatLE(1.5,0x600);c.mem.writeDoubleLE(2.25,0x608);
 c.mem.set([0xd9,0x06,0x00,0x06,0xdc,0x06,0x08,0x06,0xdd,0x16,0x10,0x06,
  0xdb,0x3e,0x18,0x06,0xdb,0x2e,0x18,0x06,0xd9,0x1e,0x28,0x06],0x7c00);
 for(let i=0;i<6;i++)c.step();
 assert.equal(c.mem.readDoubleLE(0x610),3.75);
 assert.equal(c.mem.readBigUInt64LE(0x618),0xf000000000000000n);
 assert.equal(c.mem.readUInt16LE(0x620),0x4000);assert.equal(c.mem.readFloatLE(0x628),3.75);
 assert.equal(c.fxLegacy[4],0);
 console.log('Real-mode x87 loads, adds and stores binary32, binary64, and extended80 without losing exact values passed');
}

{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x11,0,0,0,512]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 c.mem.writeDoubleLE(1+2**-24,0x900);c.mem.writeUInt16LE(0x037f,0x910);c.mem.writeUInt16LE(0x0b7f,0x912);
 c.mem.set([0xdd,0x05,0,9,0,0,0xd9,0x2d,0x10,9,0,0,0xd9,0x15,0x20,9,0,0,
  0xd9,0x2d,0x12,9,0,0,0xd9,0x1d,0x24,9,0,0],0x7c00);
 for(let i=0;i<5;i++)c.step();
 assert.equal(c.mem.readFloatLE(0x920),1);assert.equal(c.mem.readFloatLE(0x924),1+2**-23);
 assert(c.fxLegacy.readUInt16LE(2)&0x20);assert.equal(c.fxLegacy[4],0);
 x64.rip=0xa080n;x64.reg64[3]=0x5400n;
 require('../src/x87env').reset(x64);
 x64.mem.writeBigInt64LE(-9n,0x5400);
 x64.mem.set([0xdf,0x2b,0xdd,0x5b,8],0xa080);x64.step();x64.step();
 assert.equal(x64.mem.readDoubleLE(0x5408),-9);assert.equal(x64.fxLegacy[4],0);
 console.log('x87 stores obey control-word rounding and long-mode FILD converts signed 64-bit integers passed');
}

{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x80010011,0,0,0x1000,0]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 c.mem.writeUInt32LE(0x2003,0x1000);c.mem.writeUInt32LE(0x3003,0x2000+7*4);
 c.mem.writeUInt32LE(0x4003,0x2000+4*4);c.mem.writeUInt32LE(0x5001,0x2000+5*4);
 c.mem.set([0xd9,0xe8,0xdd,0x1d,0xfc,0x4f,0,0],0x3c00);c.mem.writeUInt32LE(0x12345678,0x4ffc);
 c.step();assert.equal(c.fxLegacy[4],0x80);
 let fault;c.protectedInterrupt=(vector,errorCode)=>{fault=[vector,errorCode,c.ip,c.cr[2]];};
 c.step();assert.deepEqual(fault,[14,3,0x7c02,0x5000]);assert.equal(c.mem.readUInt32LE(0x4ffc),0x12345678);
 assert.equal(c.fxLegacy[4],0x80);
 console.log('Cross-page x87 FSTP write faults restart without popping ST(0) or writing partial data passed');
}

{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x11,0,0,0,512]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 c.xmm=Array(16).fill(0n);
 c.xmm[0]=0x112233445566778899aabbcc3f800000n;c.xmm[1]=0x33800000n;
 c.mem.set([0xf3,0x0f,0x58,0xc1,0xf3,0x0f,0x58,0xc1,
  0xf3,0x0f,0x11,0x05,0x00,0x06,0,0,0xf3,0x0f,0x10,0x05,0x00,0x06,0,0],0x7c00);
 c.mxcsr=0x1f80;c.cf=true;c.step();assert.equal(c.xmm[0],0x112233445566778899aabbcc3f800000n);
 assert.equal(c.mxcsr&0x3f,0x20);assert(c.cf);
 c.mxcsr=0x5f80;c.step();assert.equal(c.xmm[0],0x112233445566778899aabbcc3f800001n);
 c.mem.fill(0x5a,0x600,0x610);c.step();assert.equal(c.mem.readUInt32LE(0x600),0x3f800001);
 assert(c.mem.subarray(0x604,0x610).every(n=>n===0x5a));c.step();assert.equal(c.xmm[0],0x3f800001n);
 x64.rip=0xa000n;x64.cr[4]|=512;x64.mxcsr=0x1f80;
 x64.xmm[0]=0x11223344556677883ff0000000000000n;x64.xmm[1]=0x4008000000000000n;
 x64.mem.set([0xf2,0x0f,0x5e,0xc1],0xa000);x64.step();
 assert.equal(x64.xmm[0],0x11223344556677883fd5555555555555n);
 assert.equal(x64.mxcsr&0x3f,0x20);
 console.log('Protected scalar binary32 rounding/stores and long binary64 division preserve upper lanes and report inexact passed');
}

{
 const op=require('../src/ssefloat');
 assert.deepEqual(op(0x3f800000n,0x40000000n,32,0x5e,0x1f80),{raw:0x3f000000n,flags:0});
 assert.deepEqual(op(0x7f7fffffn,0x40000000n,32,0x59,0x1f80),{raw:0x7f800000n,flags:0x28});
 assert.deepEqual(op(0x7f7fffffn,0x40000000n,32,0x59,0x7f80),{raw:0x7f7fffffn,flags:0x28});
 assert.deepEqual(op(0x80000000n,0n,32,0x58,0x3f80),{raw:0x80000000n,flags:0});
 assert.deepEqual(op(0x3f800000n,0x80000000n,32,0x5e,0x1f80),{raw:0xff800000n,flags:4});
 assert.deepEqual(op(1n,0n,32,0x58,0x1fc0),{raw:0n,flags:0});
 assert.deepEqual(op(0x7fc00000n,0n,32,0x58,0x1f80),{raw:0x7fc00000n,flags:0});
 console.log('SSE floating-point overflow, exceptional finite inputs, signed zero and denormals-as-zero passed');
}

{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x11,0,0,0,512]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 c.xmm=Array(16).fill(0n);c.mxcsr=0x1f80;
 c.xmm[0]=0x40080000000000003ff8000000000000n;c.xmm[1]=0x40100000000000004000000000000000n;
 c.mem.set([0x66,0x0f,0x59,0xc1,0xf2,0x0f,0x5e,0xc2],0x7c00);
 c.step();assert.equal(c.xmm[0],0x40280000000000004008000000000000n);
 c.mxcsr=0x1d80; // divide-by-zero exception unmasked
 const value=c.xmm[0],ip=c.ip;let fault;
 c.cr[4]|=1024;c.protectedInterrupt=(vector,e)=>{fault=[vector,e,c.ip]};c.step();
 assert.deepEqual(fault,[19,undefined,ip]);assert.equal(c.xmm[0],value);assert(c.mxcsr&4);
 console.log('Packed binary64 multiplication and unmasked scalar exceptions leave the destination intact passed');
}

{
 const c=new CPU();c.cr=new Uint32Array([0x10,0,0,0,512]);
 c.mxcsr=0x1f80;c.xmm=Array(16).fill(0n);
 c.xmm[0]=0x3f800000n;c.xmm[1]=0x3f800000n;
 c.mem.set([0xf3,0x0f,0x58,0xc1,0xf3,0x0f,0x5e,0xc2,0xf3,0x0f,0x58,0xc1],0x7c00);
 c.step();assert.equal(c.xmm[0],0x40000000n);
 c.mxcsr=0x1d80;let intr;c.realInterrupt=v=>{intr=[v,c.ip];};
 c.step();assert.deepEqual(intr,[6,0x7c04]);assert.equal(c.xmm[0],0x40000000n);
 c.cr[4]|=1024;c.step();assert.deepEqual(intr,[19,0x7c04]);assert.equal(c.mxcsr&4,4);
 c.ip=0x7c08;c.cr[0]|=8;c.step();assert.deepEqual(intr,[7,0x7c08]);
 console.log('Real-mode SSE arithmetic produces matching results and restarts #UD, #XM and #NM passed');
}
{
 const op=require('../src/ssefloat');
 assert.deepEqual(op(0x7fc01234n,0x7f801111n,32,0x58,0x1f80),{raw:0x7fc01234n,flags:1});
 assert.deepEqual(op(0x7f800000n,0xff800000n,32,0x58,0x1f80),{raw:0xffc00000n,flags:1});
 assert.deepEqual(op(0x7f800000n,0x80000000n,32,0x5e,0x1f80),{raw:0xff800000n,flags:0});
 assert.deepEqual(op(0x00000001n,0x00000000n,32,0x5e,0x1f80),{raw:0x7f800000n,flags:4});
 assert.deepEqual(op(0x7ff0000000000011n,0n,64,0x58,0x1f80),{raw:0x7ff8000000000011n,flags:1});
 console.log('SSE NaN payloads, signed infinities, invalid values and exception priority passed');
}
{
 const sqrt=require('../src/ssefloat');
 const run=(v,w=32,mx=0x1f80)=>sqrt(0n,v,w,0x51,mx);
 assert.deepEqual(run(0x40000000n),{raw:0x3fb504f3n,flags:32});
 assert.deepEqual(run(0x40000000n,32,0x5f80),{raw:0x3fb504f4n,flags:32});
 assert.deepEqual(run(0x80000001n),{raw:0xffc00000n,flags:1});
 assert.deepEqual(run(0x80000001n,32,0x1fc0),{raw:0x80000000n,flags:0});
 assert.deepEqual(run(0x7f812345n),{raw:0x7fc12345n,flags:1});
 assert.deepEqual(run(0x4000000000000000n,64),{raw:0x3ff6a09e667f3bcdn,flags:32});
 assert.deepEqual(run(0x4000000000000000n,64,0x3f80),{raw:0x3ff6a09e667f3bccn,flags:32});
 assert.deepEqual(run(1n,64),{raw:0x1e60000000000000n,flags:2});
 console.log('SSE square root rounding, NaNs, and denormal priority passed');
}
{
 const oldRip=x64.rip;
 x64.cr[0]&=~12;x64.cr[4]|=512;
 x64.rip=0xad00n;x64.mxcsr=0x1f80;
 x64.xmm[0]=0x112233445566778899aabbccddeeff00n;
 x64.xmm[1]=0x40000000000000004010000000000000n;
 x64.mem.set([0xf2,0x0f,0x51,0xc1,0x66,0x0f,0x51,0xc1],0xad00);
 x64.step();assert.equal(x64.xmm[0],0x11223344556677884000000000000000n);
 x64.step();assert.equal(x64.xmm[0],0x3ff6a09e667f3bcd4000000000000000n);
 assert.equal(x64.mxcsr,0x1fa0);
 x64.rip=oldRip;console.log('SSE2 SQRTSD preserves upper bits; SQRTPD updates both lanes passed');
}
{
 const c=new CPU();c.cr=new Uint32Array([0x10,0,0,0,512]);c.mxcsr=0x1f80;
 c.xmm=Array(16).fill(0n);c.xmm[0]=0xabcdefff000000000000000000000000n;
 c.mem.set([0xf3,0x0f,0x51,0x06,0x00,0x06,0x0f,0x51,0x06,0x00,0x06],0x7c00);
 [0x40800000,0x41800000,0x80000000,0x7f800000].forEach((v,i)=>c.mem.writeUInt32LE(v,0x600+4*i));
 c.step();assert.equal(c.xmm[0],0xabcdefff000000000000000040000000n);
 c.step();assert.equal(c.xmm[0],0x7f800000800000004080000040000000n);
 assert.equal(c.mxcsr,0x1f80);
 console.log('Real-mode SQRTSS and SQRTPS memory forms and signed zeros passed');
}
{
 const c=new CPU();c.cr=new Uint32Array([0x10,0,0,0,512]);c.mxcsr=0x1f80;
 // Four-byte scalar access at the segment end, without requiring 16-byte alignment.
 c.xmm=Array(16).fill(0n);c.xmm[0]=0xabcdef00bf800000n;
 c.mem.set([0x0f,0x2e,0x06,0xfc,0xff],0x7c00);c.mem.writeUInt32LE(0,0xfffc);
 c.of=c.af=c.sf=true;c.step();
 assert.deepEqual([c.z,c.pf,c.cf,c.of,c.af,c.sf],[false,false,true,false,false,false]);
 assert.equal(c.xmm[0],0xabcdef00bf800000n);
 console.log('Real-mode UCOMISS uses scalar segment bounds and updates only defined flags passed');
}
{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x11,0,0,0,1536]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 c.xmm=Array(16).fill(0n);c.xmm[0]=0x7ff8123456789abcn;
 c.mem.set([0x66,0x0f,0x2e,0xc1,0x66,0x0f,0x2f,0xc1],0x7c00);
 c.mxcsr=0x1f00;
 c.step();assert.deepEqual([c.z,c.pf,c.cf,c.mxcsr&63],[true,true,true,0]);
 c.z=false;c.pf=false;c.cf=false;c.of=true;c.sf=true;c.af=true;
 let fault;c.protectedInterrupt=(vector,errorCode)=>{fault=[vector,errorCode,c.ip];};
 c.step();assert.deepEqual(fault,[19,undefined,0x7c04]);
 assert.deepEqual([c.z,c.pf,c.cf,c.of,c.sf,c.af],[false,false,false,true,true,true]);
 assert.equal(c.mxcsr&63,1);
 console.log('Protected UCOMISD compares quiet NaN; COMISD unmasked exception preserves EFLAGS passed');
}
{
 x64.cr[0]&=~12;x64.cr[4]|=512;x64.rip=0xad00n;x64.mxcsr=0x1f80;
 x64.xmm[8]=0x8000000000000000n;x64.reg64[3]=0xae03n;x64.mem.writeBigUInt64LE(0n,0xae03);
 x64.mem.set([0x66,0x44,0x0f,0x2f,0x03,0x0f,0x2f,0xc1],0xad00);
 x64.step();assert.deepEqual([x64.z,x64.pf,x64.cf],[true,false,false]);
 x64.xmm[0]=0x3f800000n;x64.xmm[1]=0xbf800000n;
 x64.step();assert.deepEqual([x64.z,x64.pf,x64.cf],[false,false,false]);
 console.log('Long-mode COMISD with REX.R and unaligned memory and COMISS greater relation passed');
}
{
 const c=new CPU();c.cr=new Uint32Array([0x10,0,0,0,512]);c.mxcsr=0x1f80;
 c.xmm=Array(16).fill(0n);c.xmm[1]=0x3fc00000n;
 c.mem.writeUInt32LE(0xbfc00000,0xfffc);c.cf=true;
 c.mem.set([0xf3,0x0f,0x2d,0xc1,0xf3,0x0f,0x2c,0x16,0xfc,0xff],0x7c00);
 c.step();assert.equal(c.wide[0],2);
 c.step();assert.equal(c.wide[2],0xffffffff);assert.equal(c.mxcsr&63,32);assert(c.cf);
 assert.equal(c.xmm[1],0x3fc00000n);
 console.log('Real-mode CVTSS2SI rounding and CVTTSS2SI scalar segment-end operand passed');
}
{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x11,0,0,0,1536]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 c.xmm=Array(16).fill(0n);c.xmm[1]=0x7ff8000000000000n;
 c.mem.set([0xf2,0x0f,0x2c,0xc1,0xf2,0x0f,0x2d,0xc1],0x7c00);
 c.mxcsr=0x1f80;c.step();assert.equal(c.wide[0],0x80000000);
 c.mxcsr=0x1f00;c.wide[0]=0xfeedbeef;
 let fault;c.protectedInterrupt=(vector,errorCode)=>{fault=[vector,errorCode,c.ip];};
 c.step();assert.deepEqual(fault,[19,undefined,0x7c04]);
 assert.equal(c.wide[0],0xfeedbeef);assert.equal(c.mxcsr&63,1);
 console.log('Protected NaN conversion returns integer indefinite when masked and preserves GPR when unmasked passed');
}
{
 x64.cr[0]&=~12;x64.cr[4]|=512;x64.rip=0xad00n;x64.mxcsr=0x1f80;
 x64.xmm[9]=0x4270000000000000n;x64.xmm[1]=0xbff8000000000000n;
 x64.reg64[0]=0xdeadbeef00000000n;
 x64.mem.set([0xf2,0x4d,0x0f,0x2d,0xc1,0xf2,0x0f,0x2c,0xc1],0xad00);
 x64.step();assert.equal(x64.reg64[8],1n<<40n);
 x64.step();assert.equal(x64.reg64[0],0xffffffffn);
 assert.equal(x64.wide[0],0xffffffff);
 console.log('Long-mode CVTSD2SI with REX.W/R/B and CVTTSD2SI dword zero-extension passed');
}
{
 const c=new CPU();c.cr=new Uint32Array([0x10,0,0,0,512]);c.mxcsr=0x1f80;
 c.xmm=Array(16).fill(0n);c.xmm[0]=0xaabbccddeeff01234567890123456789n;
 c.wide[1]=0x1000001;c.mem.writeUInt32LE(0xfffffffd,0xfffc);c.cf=true;
 c.mem.set([0xf3,0x0f,0x2a,0xc1,0xf2,0x0f,0x2a,0x06,0xfc,0xff],0x7c00);
 c.step();assert.equal(c.xmm[0],0xaabbccddeeff0123456789014b800000n);
 c.step();assert.equal(c.xmm[0],0xaabbccddeeff0123c008000000000000n);
 assert.equal(c.mxcsr&63,32);assert(c.cf);
 console.log('Real-mode CVTSI2SS and CVTSI2SD distinguish GPR from XMM and scalar memory width passed');
}
{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x11,0,0,0,1536]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 c.xmm=Array(16).fill(0n);c.xmm[0]=0xabcdef98765432n;c.wide[1]=0x1000001;
 c.mem.set([0xf3,0x0f,0x2a,0xc1],0x7c00);
 c.mxcsr=0xf80;let fault;c.protectedInterrupt=(vector,errorCode)=>{fault=[vector,errorCode,c.ip];};
 c.step();assert.deepEqual(fault,[19,undefined,0x7c00]);assert.equal(c.xmm[0],0xabcdef98765432n);
 assert.equal(c.mxcsr&63,32);c.mxcsr=0x5f80;
 c.step();assert.equal(c.xmm[0],0xabcdef4b800001n);
 console.log('Protected CVTSI2SS restarts on unmasked precision, then rounds up when masked passed');
}
{
 x64.cr[0]&=~12;x64.cr[4]|=512;x64.rip=0xad00n;x64.mxcsr=0x5f80;
 x64.xmm[8]=0x11223344556677880000000000000000n;x64.reg64[9]=0x20000000000001n;
 x64.reg64[3]=0xae01n;x64.mem.writeBigInt64LE(-3n,0xae01);
 x64.mem.set([0xf2,0x4d,0x0f,0x2a,0xc1,0xf3,0x4c,0x0f,0x2a,0x03],0xad00);
 x64.step();assert.equal(x64.xmm[8],0x11223344556677884340000000000001n);
 x64.step();assert.equal(x64.xmm[8],0x112233445566778843400000c0400000n);
 console.log('Long-mode CVTSI2SD and CVTSI2SS use REX.W inputs and preserve upper lanes passed');
}
{
 const c=new CPU();
 c.mem.writeFloatLE(7.5,0x600);c.mem.writeFloatLE(1.5,0x604);c.mem.writeFloatLE(24,0x608);
 c.mem.set([0xdb,0xe3,0xd9,0x06,0x00,0x06,0xd8,0x26,0x04,0x06,0xd8,0x3e,0x08,0x06,
   0xdd,0x1e,0x10,0x06],0x7c00);
 for(let i=0;i<5;i++)c.step();
 assert.equal(c.mem.readDoubleLE(0x610),4);assert.equal(c.fxLegacy[4],0);
 console.log('Real-mode x87 FSUB and FDIVR with binary32 memory operands passed');
}
{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x11,0,0,0,0]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 c.mem.writeFloatLE(8,0x600);c.mem.writeFloatLE(2,0x604);
 c.mem.set([0xdb,0xe3,0xd9,0x05,0,6,0,0,0xd9,0x05,4,6,0,0,0xdc,0xe9,0xde,0xf9,0xdd,0x1d,16,6,0,0],0x7c00);
 for(let i=0;i<3;i++)c.step();
 assert.equal(c.fxLegacy[4],192);c.step();assert.equal(c.fxLegacy[4],192);
 c.step();assert.equal(c.fxLegacy[4],128);c.step();
 assert.equal(c.fxLegacy[4],0);assert.equal(c.mem.readDoubleLE(0x610),3);
 console.log('Protected x87 FSUB to ST(1) and FDIVP operand order and TOP passed');
}
{
 x64.cr[0]&=~12;x64.rip=0xad00n;x64.reg64[3]=0xae01n;x64.mem.writeInt16LE(18,0xae01);
 x64.mem.set([0xdb,0xe3,0xd9,0xe8,0xde,0x3b,0xdd,0x5b,0x04],0xad00);
 for(let i=0;i<4;i++)x64.step();
 assert.equal(x64.mem.readDoubleLE(0xae05),18);assert.equal(x64.fxLegacy[4],0);
 console.log('Long-mode x87 FIDIVR reads signed integer memory and computes reverse quotient passed');
}
{
 const c=new CPU();c.mem.writeUInt16LE(0x0c7f,0x600);c.mem.writeFloatLE(3,0x602);
 c.mem.set([0xdb,0xe3,0xd9,0x2e,0x00,0x06,0xd9,0xe8,0xd8,0x36,0x02,0x06,0xdd,0x16,0x10,0x06],0x7c00);
 for(let i=0;i<4;i++)c.step();
 assert.equal(c.fxLegacy.readUInt16LE(2)&0x220,0x20);
 c.step();assert.equal(c.mem.readDoubleLE(0x610),0.3333333134651184);
 console.log('x87 single precision with truncation updates precision status before the store passed');
}
{
 const c=new CPU();c.mem.writeUInt32LE(0x80000000,0x600);
 c.mem.set([0xdb,0xe3,0xd9,0xe8,0xd8,0x36,0,6,0xd9,0x1e,4,6],0x7c00);
 for(let i=0;i<4;i++)c.step();
 assert.equal(c.mem.readUInt32LE(0x604),0xff800000);assert.equal(c.fxLegacy.readUInt16LE(2)&0x3f,4);
 assert.equal(c.fxLegacy[4],0);
 console.log('Real-mode masked x87 signed-zero division stores negative infinity and raises ZE passed');
}
{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x11,0,0,0,0]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 c.mem.writeBigUInt64LE(0x7ff0000000000000n,0x600);c.mem.writeFloatLE(0,0x610);
 c.mem.set([0xdb,0xe3,0xdd,0x05,0,6,0,0,0xd8,0x0d,16,6,0,0,0xdd,0x1d,32,6,0,0],0x7c00);
 for(let i=0;i<4;i++)c.step();
 assert.equal(c.mem.readBigUInt64LE(0x620),0xfff8000000000000n);
 assert.equal(c.fxLegacy.readUInt16LE(2)&0x3f,1);
 console.log('Protected x87 multiply infinity by zero stores masked invalid indefinite qNaN passed');
}
{
 x64.cr[0]&=~12;x64.rip=0xad00n;x64.reg64[3]=0xae01n;
 x64.mem.writeBigUInt64LE(0x8000000000000000n|(0x123n<<11n),0xae01);x64.mem.writeUInt16LE(0x7fff,0xae09);
 x64.mem.set([0xdb,0xe3,0xdb,0x2b,0xdd,0x5b,0x10],0xad00);
 x64.step();x64.step();assert.equal(x64.fxLegacy.readUInt16LE(2)&0x3f,0);
 x64.step();assert.equal(x64.mem.readBigUInt64LE(0xae11),0x7ff8000000000123n);
 assert.equal(x64.fxLegacy.readUInt16LE(2)&0x3f,1);
 console.log('Long-mode x87 extended80 loads signaling NaN unchanged and narrowing store quiets it passed');
}
{
 const c=new CPU();c.mem.writeUInt32LE(0x7f800123,0x600);
 c.mem.set([0xdb,0xe3,0xd9,0x06,0,6,0xd9,0x1e,4,6],0x7c00);
 c.step();c.step();assert.equal(c.fxLegacy.readUInt16LE(2)&0x3f,1);
 c.step();assert.equal(c.mem.readUInt32LE(0x604),0x7fc00123);
 console.log('x87 binary32 signaling NaN memory load quiets the value and preserves payload passed');
}
{
 const c=new CPU();c.mem.writeFloatLE(-2.5,0x600);c.mem.writeUInt16LE(0x077f,0x604);
 c.mem.set([0xdb,0xe3,0xd9,0x06,0,6,0xdf,0x16,0x10,6,0xd9,0x2e,4,6,0xdb,0x1e,0x14,6],0x7c00);
 c.step();c.step();c.step();assert.equal(c.mem.readInt16LE(0x610),-2);
 assert.equal(c.fxLegacy[4],128);
 c.step();c.step();assert.equal(c.mem.readInt32LE(0x614),-3);
 assert.equal(c.fxLegacy[4],0);assert.equal(c.fxLegacy.readUInt16LE(2)&0x220,0x220);
 console.log('Real-mode x87 FIST keeps ST(0); FISTP rounds down then pops passed');
}
{
 x64.cr[0]&=~12;x64.rip=0xad00n;x64.reg64[3]=0xae01n;
 x64.mem.writeDoubleLE(-3.9,0xae01);x64.mem.writeDoubleLE(Infinity,0xae11);
 x64.mem.set([0xdb,0xe3,0xdd,0x03,0xdd,0x4b,0x08,0xdd,0x43,0x10,0xdf,0x7b,0x18],0xad00);
 for(let i=0;i<5;i++)x64.step();
 assert.equal(x64.mem.readBigInt64LE(0xae09),-3n);
 assert.equal(x64.mem.readBigUInt64LE(0xae19),0x8000000000000000n);
 assert.equal(x64.fxLegacy[4],0);assert.equal(x64.fxLegacy.readUInt16LE(2)&0x3f,0x21);
 console.log('Long-mode x87 FISTTP truncates to qword; invalid FISTP stores integer indefinite passed');
}
{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x80010011,0,0,0x1000,0]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 c.mem.writeUInt32LE(0x2003,0x1000);c.mem.writeUInt32LE(0x3003,0x2000+7*4);
 c.mem.writeUInt32LE(0x4003,0x2000+4*4);c.mem.writeUInt32LE(0x5001,0x2000+5*4);
 c.mem.set([0xd9,0xe8,0xdf,0x3d,0xfc,0x4f,0,0],0x3c00);c.mem.writeUInt32LE(0x12345678,0x4ffc);
 c.step();const previous=Buffer.from(c.fxLegacy);
 let fault;c.protectedInterrupt=(vector,errorCode)=>{fault=[vector,errorCode,c.ip,c.cr[2]];};
 c.step();assert.deepEqual(fault,[14,3,0x7c02,0x5000]);
 assert.equal(c.mem.readUInt32LE(0x4ffc),0x12345678);assert.deepEqual(c.fxLegacy,previous);
 console.log('Cross-page x87 integer FISTP restarts without writing partial bytes or changing stack/status passed');
}
{
 const c=new CPU();c.wide[0]=0x11220000;c.mem.writeInt16LE(-2,0x600);
 c.mem.set([0xdb,0xe3,0xd9,0xee,0xde,0x16,0,6,0xdf,0xe0,0xd9,0xe4],0x7c00);
 c.step();c.step();c.step();assert.equal(c.fxLegacy.readUInt16LE(2)&0x4500,0);
 c.step();assert.equal(c.wide[0],0x11223800);
 c.step();assert.equal(c.fxLegacy.readUInt16LE(2)&0x4500,0x4000);
 console.log('Real-mode x87 signed FICOM, FTST, and FNSTSW AX alias preservation passed');
}
{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x11,0,0,0,0]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 c.mem.writeBigUInt64LE(0x7ff8000000000010n,0x600);
 c.mem.set([0xdb,0xe3,0xd9,0xe8,0xdd,0x05,0,6,0,0,0xda,0xe9],0x7c00);
 for(let i=0;i<4;i++)c.step();
 assert.equal(c.fxLegacy[4],0);assert.equal(c.fxLegacy.readUInt16LE(2),0x4500);
 console.log('Protected FUCOMPP quiet NaN reports unordered without invalid, popping twice passed');
}
{
 x64.cr[0]&=~12;x64.rip=0xad00n;x64.reg64[0]=0x123456789abcdef0n;
 x64.of=x64.sf=x64.af=true;
 x64.mem.set([0xdb,0xe3,0xd9,0xe8,0xd9,0xee,0xdf,0xf1,0xdf,0xe0],0xad00);
 for(let i=0;i<5;i++)x64.step();
 assert.deepEqual([x64.z,x64.pf,x64.cf,x64.of,x64.sf,x64.af],[false,false,true,false,false,false]);
 assert.equal(x64.reg64[0],0x123456789abc3800n);assert.equal(x64.fxLegacy[4],128);
 console.log('Long-mode FCOMIP updates EFLAGS and pops; FNSTSW AX preserves upper RAX passed');
}
{
 const c=new CPU();c.cr=new Uint32Array([0x30,0,0,0,0]);c.mem.writeUInt16LE(0x37b,0x600);
 c.mem.set([0xdb,0xe3,0xd9,0x2e,0,6,0xd9,0xe8,0xd9,0xee,0xde,0xf9,0xdf,0xe0,0x9b,0xdb,0xe2,0x9b],0x7c00);
 let observed;c.realInterrupt=vector=>{observed=[vector,c.ip];};
 for(let i=0;i<6;i++)c.step();
 assert.equal(c.r[0],0xb084);assert.equal(c.fxLegacy[4],192);assert.equal(observed,undefined);
 c.step();assert.deepEqual(observed,[16,0x7c0e]);assert.equal(c.fxLegacy[4],192);
 c.ip=0x7c0f;c.step();assert.equal(c.fxLegacy.readUInt16LE(2),0x3000);
 observed=undefined;c.step();assert.equal(c.ip,0x7c12);assert.equal(observed,undefined);
 console.log('Real x87 unmasked divide defers #MF to FWAIT; FNSTSW and FNCLEX bypass waiting passed');
}
{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x31,0,0,0,0]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 c.mem.writeUInt16LE(0x37e,0x600);c.mem.writeBigUInt64LE(0x7ff8000000000010n,0x610);
 c.mem.set([0xdb,0xe3,0xd9,0x2d,0,6,0,0,0xd9,0xe8,0xdd,0x05,16,6,0,0,0xdf,0xf1,0xd9,0xe8,0xdb,0xe3],0x7c00);
 let fault;c.protectedInterrupt=(vector,errorCode)=>{fault=[vector,errorCode,c.ip];};
 for(let i=0;i<4;i++)c.step();
 c.z=false;c.pf=true;c.cf=false;c.of=c.sf=c.af=true;
 c.step();assert.equal(c.fxLegacy.readUInt16LE(2),0xb081);assert.equal(c.fxLegacy[4],192);
 assert.deepEqual([c.z,c.pf,c.cf,c.of,c.sf,c.af],[false,true,false,false,false,false]);assert.equal(fault,undefined);
 c.step();assert.deepEqual(fault,[16,undefined,0x7c12]);assert.equal(c.fxLegacy[4],192);
 c.ip=0x7c14;c.step();assert.equal(c.fxLegacy.readUInt16LE(2),0);assert.equal(c.fxLegacy[4],0);
 console.log('Protected x87 invalid compare suppresses pop and defers #MF to next waiting instruction passed');
}
{
 const prior=x64.longInterrupt;x64.rip=0xad00n;x64.mem.set([0x9b,0x9b],0xad00);
 x64.cr[0]|=0x2a;let observed;x64.longInterrupt=v=>{observed=[v,x64.rip];};
 x64.step();assert.deepEqual(observed,[7,0xad00n]);
 x64.cr[0]&=~2;observed=undefined;x64.step();assert.equal(x64.rip,0xad01n);assert.equal(observed,undefined);
 x64.cr[0]&=~8;x64.longInterrupt=prior;
 console.log('Long-mode FWAIT delivers #NM only when CR0.MP and TS are both set passed');
}
{
 const c=new CPU();c.mem.writeFloatLE(2.25,0x600);
 c.mem.set([0xdb,0xe3,0xd9,0x06,0,6,0xd9,0xfa,0xdd,0x16,8,6,0xd9,0xfc,0xdd,0x1e,16,6],0x7c00);
 for(let i=0;i<6;i++)c.step();
 assert.equal(c.mem.readDoubleLE(0x608),1.5);assert.equal(c.mem.readDoubleLE(0x610),2);
 assert.equal(c.fxLegacy[4],0);assert.equal(c.fxLegacy.readUInt16LE(2)&0x3f,32);
 console.log('Real x87 FSQRT and nearest-even FRNDINT reach scalar stores, reporting inexact passed');
}
{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x31,0,0,0,0]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 c.mem.writeUInt16LE(0x37e,0x600);
 c.mem.set([0xdb,0xe3,0xd9,0x2d,0,6,0,0,0xd9,0xe8,0xd9,0xe0,0xd9,0xfa,0x9b],0x7c00);
 for(let i=0;i<4;i++)c.step();
 const saved=c.fxLegacy.subarray(32,42).toString('hex');
 let fault;c.protectedInterrupt=(vector,errorCode)=>{fault=[vector,errorCode,c.ip];};
 c.step();assert.equal(c.fxLegacy.subarray(32,42).toString('hex'),saved);
 assert.equal(c.fxLegacy.readUInt16LE(2),0xb881);assert.equal(fault,undefined);
 c.step();assert.deepEqual(fault,[16,undefined,0x7c0e]);
 console.log('Protected x87 negative square root defers unmasked #MF and preserves source passed');
}
{
 x64.cr[0]&=~12;x64.rip=0xad00n;x64.reg64[3]=0xae01n;
 x64.mem.writeUInt16LE(0x77f,0xae01);x64.mem.writeDoubleLE(-0.2,0xae05);x64.mem.writeDoubleLE(-0,0xae15);
 x64.mem.set([0xdb,0xe3,0xd9,0x2b,0xdd,0x43,4,0xd9,0xfc,0xdd,0x5b,12,
  0xdd,0x43,20,0xd9,0xfa,0xdd,0x5b,28],0xad00);
 for(let i=0;i<8;i++)x64.step();
 assert.equal(x64.mem.readDoubleLE(0xae0d),-1);
 assert.equal(x64.mem.readBigUInt64LE(0xae1d),0x8000000000000000n);
 console.log('Long-mode x87 round-down FRNDINT and signed negative zero FSQRT passed');
}
{
 const c=new CPU();c.cr=new Uint32Array([0x10,0,0,0,512]);c.mxcsr=0x1f80;
 c.xmm=Array(16).fill(0n);c.xmm[0]=0xabcdefff000000000000000080000000n;
 c.cf=c.z=true;c.mem.writeUInt32LE(0,0xfffc);
 c.mem.set([0xf3,0x0f,0xc2,0x06,0xfc,0xff,0xf8],0x7c00);
 c.step();assert.equal(c.ip,0x7c07);assert(c.cf&&c.z);
 assert.equal(c.xmm[0],0xabcdefff0000000000000000ffffffffn);
 console.log('Real-mode CMPSS ignores high predicate bits and reads exactly four bytes passed');
}
{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x11,0,0,0,1536]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 c.xmm=Array(16).fill(0n);c.xmm[0]=0x00000000000000017f8123453f800000n;
 c.mxcsr=0x1f00;c.cf=c.pf=c.of=true;
 c.mem.set([0x0f,0xc2,0xc1,7],0x7c00);
 let fault;c.protectedInterrupt=(v,e)=>{fault=[v,e,c.ip];};
 c.step();assert.deepEqual(fault,[19,undefined,0x7c00]);
 assert.equal(c.xmm[0],0x00000000000000017f8123453f800000n);
 assert(c.cf&&c.pf&&c.of);
 assert.equal(c.mxcsr&63,3);
 c.mxcsr=0x1f80;c.step();assert.equal(c.mxcsr&63,3);
 assert.equal(c.xmm[0],0xffffffffffffffff00000000ffffffffn);
 console.log('Protected CMPPS traps before any lane writes, then retries with both masked status flags passed');
}
{
 x64.cr[0]&=~12;x64.cr[4]|=512;x64.rip=0xad00n;x64.mxcsr=0x1f80;
 x64.xmm[8]=0x40000000000000003ff0000000000000n;
 x64.mem.writeBigUInt64LE(0x4000000000000000n,0xae00);
 x64.mem.writeBigUInt64LE(0x3ff0000000000000n,0xae08);
 // RIP-relative displacement is from after the last immediate byte.
 x64.mem.set([0x66,0x44,0x0f,0xc2,0x05,0xf6,0,0,0,1],0xad00);
 x64.step();assert.equal(x64.rip,0xad0an);
 assert.equal(x64.xmm[8],0xffffffffffffffffn);assert.equal(x64.mxcsr,0x1f80);
 console.log('Long CMPPD memory consumes the immediate before RIP-relative address calculation passed');
}
{
 x64.cr[0]&=~12;x64.cr[4]|=512;x64.rip=0xad00n;x64.mxcsr=0x1f80;
 x64.xmm[0]=0xaabbccddeeff01123ff0000000000000n;x64.xmm[1]=0x7ff8123456789abcn;
 x64.mem.set([0xf2,0x0f,0xc2,0xc1,3],0xad00);
 x64.step();
 assert.equal(x64.xmm[0],0xaabbccddeeff0112ffffffffffffffffn);
 assert.equal(x64.mxcsr,0x1f80);
 console.log('Long CMPSD unordered quiet NaN and upper-lane preservation passed');
}
{
 const c=new CPU();c.cr=new Uint32Array([0x10,0,0,0,512]);c.mxcsr=0x1f80;
 c.xmm=Array(16).fill(0n);c.xmm[0]=0xdeadbeefn;
 [0,0x01000001,0xfeffffff,0x80000000].forEach((v,i)=>c.mem.writeUInt32LE(v,0xfff0+4*i));
 c.mem.set([0x0f,0x5b,0x06,0xf0,0xff],0x7c00);
 c.z=c.cf=true;c.step();
 assert.equal(c.xmm[0],0xcf000000cb8000004b80000000000000n);
 assert.equal(c.mxcsr&63,32);assert(c.cf&&c.z);assert.equal(c.ip,0x7c05);
 console.log('Real CVTDQ2PS reads four signed lanes through segment end and raises precision passed');
}
{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x11,0,0,0,1536]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 const dst=0x13579bdfaabbccddabcd0123deadbeefn;
 c.xmm=Array(16).fill(0n);c.xmm[0]=0x3f8000003fc000007fc01234n;c.xmm[1]=dst;
 c.mem.set([0x66,0x0f,0x5b,0xc8],0x7c00);c.cf=c.of=true;
 let fault;c.protectedInterrupt=(v,e)=>{fault=[v,e,c.ip];};
 for(const [mx,flags] of [[0x1f00,1],[0x0f80,33],[0x0f00,1],[0x1f20,33]]){
  c.mxcsr=mx;c.step();assert.deepEqual(fault,[19,undefined,0x7c00]);
  assert.equal(c.mxcsr&63,flags);assert.equal(c.xmm[1],dst);assert(c.cf&&c.of);
 }
 c.mxcsr=0x1f80;c.step();assert.equal(c.xmm[1],0x000000010000000280000000n);
 assert.equal(c.mxcsr&63,33);
 console.log('Protected CVTPS2DQ prioritizes invalid, preserves existing sticky flags and retries atomically passed');
}
{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x11,0,0,0,1536]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 c.xmm=Array(16).fill(0n);c.xmm[1]=0x12345678n;c.mxcsr=0x1f80;
 c.mem.set([0xf3,0x0f,0x5b,0x0d,0x01,0x06,0x00,0x00],0x7c00);
 let fault;c.protectedInterrupt=(v,e)=>{fault=[v,e,c.ip];};
 c.step();assert.deepEqual(fault,[13,0,0x7c00]);assert.equal(c.xmm[1],0x12345678n);
 assert.equal(c.mxcsr,0x1f80);
 const xmm=require('../src/xmmops');
 assert.equal(xmm.supported(0x5b,false,0xf2),false);
 assert.equal(xmm.size(0x5b,0xf3,false),16);
 console.log('Protected CVTTPS2DQ treats F3 as packed and delivers #GP on misalignment passed');
}
{
 x64.cr[0]&=~12;x64.cr[4]|=512;x64.rip=0xad00n;x64.mxcsr=0x5f80;
 x64.xmm[9]=0x80000001n;
 [0x3fc00000,0xbfc00000,0x4f000000,0xcf000000].forEach((v,i)=>x64.mem.writeUInt32LE(v,0xae00+4*i));
 x64.mem.set([0xf3,0x44,0x0f,0x5b,0x0d,0xf7,0,0,0],0xad00);
 x64.step();assert.equal(x64.rip,0xad09n);assert.equal(x64.mxcsr&63,33);
 assert.equal(x64.xmm[9],0x8000000080000000ffffffff00000001n);
 console.log('Long CVTTPS2DQ truncates all four lanes independent of RC with REX and RIP-relative memory passed');
}
{
 const c=new CPU();c.cr=new Uint32Array([0x10,0,0,0,512]);c.mxcsr=0x1f80;
 c.xmm=Array(16).fill(0n);c.xmm[0]=0x5ecdeeffffffffffffffffffffffffffn;
 c.mem.writeFloatLE(-1.5,0xfff8);c.mem.writeFloatLE(3,0xfffc);
 c.mem.set([0x0f,0x5a,0x06,0xf8,0xff],0x7c00);
 c.cf=true;c.step();assert.equal(c.ip,0x7c05);assert(c.cf);
 assert.equal(c.xmm[0],0x4008000000000000bff8000000000000n);
 console.log('Real CVTPS2PD uses unaligned 64-bit memory through segment end passed');
}
{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x11,0,0,0,1536]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 c.xmm=Array(16).fill(0n);c.xmm[1]=0xFFFFFFFFFFFFFFFF0000000000000001n;
 c.xmm[0]=0x123456789abcdef0000000000000000n;c.mxcsr=0x1f00;
 c.xmm[2]=0x00000000000000017ff0000000000001n;
 c.mem.set([0x66,0x0f,0x5a,0xc2,0x66,0x0f,0xf3,0xc1],0x7c00);
 let fault;c.protectedInterrupt=(v,e)=>{fault=[v,e,c.ip];};
 const before=c.xmm[0];c.step();
 assert.deepEqual(fault,[19,undefined,0x7c00]);assert.equal(c.xmm[0],before);
 assert.equal(c.mxcsr&63,3);
 c.mxcsr=0x1f80;c.step();assert.equal(c.xmm[0],0x7fc00000n);
 c.step();assert.equal(c.xmm[0],0xff800000n);
 console.log('Protected CVTPD2PS zeroes high half; packed shift ignores count register high half passed');
}
{
 x64.cr[0]&=~12;x64.cr[4]|=512;x64.rip=0xad00n;x64.mxcsr=0x1f80;
 x64.xmm[8]=0x112233445566778899aabbccddeeff00n;x64.xmm[9]=0xbff8000000000000n;
 x64.mem.set([0xf2,0x45,0x0f,0x5a,0xc1,0x66,0x45,0x0f,0xe2,0xc1],0xad00);
 x64.step();assert.equal(x64.xmm[8],0x112233445566778899aabbccbfc00000n);
 x64.step();assert.equal(x64.xmm[8],0x0000000000000000ffffffffffffffffn);
 console.log('Long CVTSD2SS preserves upper 96 bits and PSRAD saturates large arithmetic count passed');
}
{
 x64.cr[0]&=~12;x64.cr[4]|=512;x64.rip=0xad00n;x64.mxcsr=0x1f80;
 x64.xmm[8]=0x5ecdeeffffffffffffffffffffffffffn;
 x64.reg64[3]=0xae03n;x64.mem.writeFloatLE(1.5,0xae03);
 x64.mem.set([0xf3,0x44,0x0f,0x5a,0x03,0x66,0x44,0x0f,0xd1,0x03],0xad00);
 x64.step();assert.equal(x64.xmm[8],0x5ecdeeffffffffff3ff8000000000000n);
 const old=x64.longInterrupt; let fault;x64.longInterrupt=(v,e)=>{fault=[v,e,x64.rip];};
 try{x64.step();assert.deepEqual(fault,[13,0,0xad05n]);assert.equal(x64.xmm[8],0x5ecdeeffffffffff3ff8000000000000n);}
 finally{x64.longInterrupt=old;}
 console.log('Long CVTSS2SD unaligned scalar memory and precise packed shift alignment #GP passed');
}
{
 const c=new CPU();c.cr=new Uint32Array([16,0,0,0,512]);c.mxcsr=0x1f00;
 c.xmm=Array(16).fill(0xffffffffffffffffffffffffffffffffn);c.wide[1]=0x89abcdef;c.of=true;
 c.mem.set([0x66,0x0f,0x6e,0xc1,0x66,0x0f,0x7e,0xc2,0x0f,0x50,0xc0,
  0x66,0x0f,0xd6,0x06,0xf8,0xff,0xf3,0x0f,0x7e,0x1e,0xf8,0xff],0x7c00);
 c.step();assert.equal(c.xmm[0],0x89abcdefn);
 c.step();assert.equal(c.wide[2],0x89abcdef);
 c.step();assert.equal(c.wide[0],1);
 c.step();assert.equal(c.mem.readBigUInt64LE(0xfff8),0x89abcdefn);
 c.step();assert.equal(c.xmm[3],0x89abcdefn);assert(c.of);assert.equal(c.mxcsr,0x1f00);
 console.log('Real MOVD/MOVQ routes mandatory prefix, full GPR, exact memory width, and MOVMSKPS passed');
}
{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x80010011,0,0,0x2000,512]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 c.mem.writeUInt32LE(0x3003,0x2000);
 c.mem.writeUInt32LE(0x9003,0x301c);c.mem.writeUInt32LE(0xb003,0x3010);c.mem.writeUInt32LE(0xc001,0x3014);
 c.mem.set([0x66,0x0f,0xd6,0x05,0xfc,0x4f,0,0],0x9c00);
 c.xmm=Array(16).fill(0n);c.xmm[0]=0x1122334455667788n;
 c.mem.writeUInt32LE(0xdadadada,0xbffc);c.mem.writeUInt32LE(0xcafecafe,0xc000);
 let fault;c.protectedInterrupt=(v,e)=>{fault=[v,e,c.ip];};
 c.step();assert.deepEqual(fault,[14,3,0x7c00]);
 assert.equal(c.mem.readUInt32LE(0xbffc),0xdadadada);assert.equal(c.mem.readUInt32LE(0xc000),0xcafecafe);
 c.mem.writeUInt32LE(0xc003,0x3014);c.step();
 assert.equal(c.mem.readUInt32LE(0xbffc),0x55667788);assert.equal(c.mem.readUInt32LE(0xc000),0x11223344);
 console.log('Protected MOVQ cross-page store preserves all data bytes on page fault and retries passed');
}
{
 x64.cr[0]&=~12;x64.cr[4]|=512;x64.rip=0xad00n;x64.mxcsr=0x1f00;
 x64.xmm[8]=0xffffffffffffffffffffffffffffffffn;x64.reg64[9]=0x12345678fffffedcn;
 x64.reg64[10]=0x5555555555555555n;x64.reg64[11]=0x123456789abcdef0n;
 x64.mem.set([0x66,0x45,0x0f,0x6e,0xc1,0x66,0x45,0x0f,0x7e,0xc2,0x66,0x4d,0x0f,0x6e,0xd3,
   0x66,0x45,0x0f,0xd6,0xc1,0xf3,0x45,0x0f,0x7e,0xd1],0xad00);
 x64.step();assert.equal(x64.xmm[8],0xfffffedcn);
 x64.step();assert.equal(x64.reg64[10],0xfffffedcn);
 x64.step();assert.equal(x64.xmm[10],0x123456789abcdef0n);
 x64.step();assert.equal(x64.xmm[9],0xfffffedcn);
 x64.step();assert.equal(x64.xmm[10],0xfffffedcn);
 console.log('Long MOVD/MOVQ distinguishes ModRM directions, REX.W width, and upper-bit clearing passed');
}
{
 x64.cr[0]&=~12;x64.cr[4]|=512;x64.rip=0xad00n;x64.mxcsr=0x1f00;
 x64.xmm[9]=0xfff01234808080807f80000100000080n;
 x64.reg64[8]=0xffffffffffffffffn;x64.cf=true;
 x64.mem.set([0x66,0x45,0x0f,0x50,0xc1,0x66,0x45,0x0f,0xd7,0xc1,0x66,0x44,0x0f,0x50,0x03],0xad00);
 x64.step();assert.equal(x64.reg64[8],2n);
 x64.step();assert.equal(x64.reg64[8],0xcf41n);
 assert(x64.cf);assert.equal(x64.mxcsr,0x1f00);x64.reg64[3]=0x800000000000n;
 const old=x64.longInterrupt;let fault;x64.longInterrupt=(v,e)=>{fault=[v,e,x64.rip];};
 try{x64.step();assert.deepEqual(fault,[6,undefined,0xad0an]);assert.equal(x64.reg64[8],0xcf41n);}
 finally{x64.longInterrupt=old;}
 console.log('Long MOVMSKPD and PMOVMSKB ignore NaN exceptions, overwrite full GPR, and reject memory passed');
}
{
 const c=new CPU();c.cr=new Uint32Array([16,0,0,0,512]);c.mxcsr=0x1f00;
 c.xmm=Array(16).fill(0n);
 for(let i=0;i<8;i++)c.mem.writeUInt16LE(0x100+i,0xfff0+2*i);
 c.mem.set([0xf2,0x0f,0x70,0x06,0xf0,0xff,0x1b,0xf3,0x0f,0x70,0xc8,0x1b],0x7c00);
 c.cf=c.of=true;c.step();
 assert.equal(c.xmm[0],0x01070106010501040100010101020103n);
 c.step();assert.equal(c.xmm[1],0x01040105010601070100010101020103n);
 assert.equal(c.ip,0x7c0c);assert(c.cf&&c.of);assert.equal(c.mxcsr,0x1f00);
 console.log('Real PSHUFLW reads full m128 at segment end; PSHUFHW copies untouched source half passed');
}
{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x11,0,0,0,512]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 c.xmm=Array(16).fill(0n);c.xmm[1]=0x44440000333300002222000011110000n;
 c.mem.set([0x66,0x0f,0x70,0xc9,0x1b,0xf3,0x0f,0x70,0x0d,0x01,0x06,0,0,0],0x7c00);
 c.step();assert.equal(c.xmm[1],0x11110000222200003333000044440000n);
 const dst=c.xmm[1];let fault;c.protectedInterrupt=(v,e)=>{fault=[v,e,c.ip];};
 c.step();assert.deepEqual(fault,[13,0,0x7c05]);assert.equal(c.xmm[1],dst);
 console.log('Protected PSHUFD in-place snapshots all lanes and PSHUFHW requires packed alignment passed');
}
{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x80010011,0,0,0x2000,512]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 c.mem.writeUInt32LE(0x3003,0x2000);c.mem.writeUInt32LE(0x9003,0x301c);
 c.mem.set([0x0f,0xc6,0x05,0,0x50,0,0,0x1b],0x9c00);
 c.xmm=Array(16).fill(0n);c.xmm[0]=0x00000004000000030000000200000001n;
 let fault;c.protectedInterrupt=(v,e)=>{fault=[v,e,c.ip];};
 c.step();assert.deepEqual(fault,[14,0,0x7c00]);assert.equal(c.xmm[0],0x00000004000000030000000200000001n);
 c.mem.writeUInt32LE(0xa003,0x3014);
 [101,102,103,104].forEach((x,i)=>c.mem.writeUInt32LE(x,0xa000+i*4));
 c.step();assert.equal(c.ip,0x7c08);assert.equal(c.xmm[0],0x00000065000000660000000300000004n);
 console.log('Protected SHUFPS mapped operand retry and old-destination low lanes passed');
}
{
 x64.cr[0]&=~12;x64.cr[4]|=512;x64.rip=0xad00n;x64.mxcsr=0x1f00;
 x64.xmm[8]=0x445566778899aabb0102030405060708n;
 x64.mem.writeBigUInt64LE(0x123456789abcdef0n,0xae00);
 x64.mem.writeBigUInt64LE(0x99abcdef01234567n,0xae08);
 x64.mem.set([0x66,0x44,0x0f,0xc6,0x05,0xf6,0,0,0,0xfd],0xad00);
 x64.step();assert.equal(x64.rip,0xad0an);
 assert.equal(x64.xmm[8],0x123456789abcdef0445566778899aabbn);assert.equal(x64.mxcsr,0x1f00);
 console.log('Long SHUFPD RIP-relative m128 uses post-immediate IP and ignores high selector bits passed');
}
{
 const c=new CPU();c.cr=new Uint32Array([16,0,0,0,512]);c.mxcsr=0x1f00;
 c.xmm=Array(16).fill(0xfeedn);c.xmm[1]=0x80007fffffff4000ffff0001abcd1234n;
 c.mem.set([0x66,0x0f,0x71,0xe1,0x80,0x66,0x0f,0x72,0xf1,0x20],0x7c00);
 c.cf=c.z=c.of=true;c.step();
 assert.equal(c.xmm[1],0xffff0000ffff0000ffff0000ffff0000n);
 assert.equal(c.xmm[4],0xfeedn);
 c.step();assert.equal(c.xmm[1],0n);assert.equal(c.ip,0x7c0a);
 assert(c.cf&&c.z&&c.of);assert.equal(c.mxcsr,0x1f00);
 console.log('Real immediate PSRAW sign-fills for unsigned imm8, PSLLD zeroes at width passed');
}
{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x11,0,0,0,512]);c.protectedCS={...d,code:true};c.protectedSegments={};
 c.xmm=Array(16).fill(0n);c.xmm[3]=0x110203040506070809101112131415ffn;
 c.mem.set([0x66,0x0f,0x73,0xdb,0x0f],0x7c00);
 c.step();assert.equal(c.xmm[3],0x11n);
 const invalid=[[0x66,0x0f,0x73,0x1d],[0x66,0x0f,0x73,0xe3],[0xf0,0x66,0x0f,0x73,0xfb],[0xf3,0x66,0x0f,0x73,0xfb]];
 let fault;c.protectedInterrupt=(v,e)=>{fault=[v,e,c.ip];};
 for(const code of invalid){
  c.ip=0x7c10;c.mem.set(code,c.ip);c.step();
  assert.deepEqual(fault,[6,undefined,0x7c10]);assert.equal(c.xmm[3],0x11n);
 }
 c.ip=0x7c20;c.mem.set([0x66,0x0f,0x73,0xfb,0x01],c.ip);c.cr[0]|=8;c.step();
 assert.deepEqual(fault,[7,undefined,0x7c20]);assert.equal(c.xmm[3],0x11n);
 c.cr[0]&=~8;c.step();assert.equal(c.xmm[3],0x1100n);
 console.log('Protected immediate shifts reject memory and invalid selectors or prefixes, and retry after #NM passed');
}
{
 x64.cr[0]&=~12;x64.cr[4]|=512;x64.rip=0xad00n;x64.mxcsr=0x1f00;
 x64.xmm[1]=0x5678n;x64.xmm[9]=0x110203040506070809101112131415ffn;
 x64.mem.set([0x66,0x45,0x0f,0x73,0xf9,0x0f,0x66,0x45,0x0f,0x73,0xd9,0xff],0xad00);
 x64.step();assert.equal(x64.xmm[9],0xff000000000000000000000000000000n);
 x64.step();assert.equal(x64.xmm[9],0n);assert.equal(x64.xmm[1],0x5678n);
 assert.equal(x64.rip,0xad0cn);assert.equal(x64.mxcsr,0x1f00);
 console.log('Long immediate PSLLDQ and PSRLDQ use REX.B for destination, ignore REX.R passed');
}
{
 const c=new CPU();c.cr=new Uint32Array([16,0,0,0,512]);c.mxcsr=0x1f00;
 c.xmm=Array(16).fill(0n);c.xmm[1]=0x80007fff010000ff00fe00010000ffffn;
 for(let i=0;i<8;i++)c.mem.writeUInt16LE(16+i,0xfff0+2*i);
 c.mem.set([0x66,0x0f,0x67,0x0e,0xf0,0xff],0x7c00);
 c.cf=c.of=c.z=true;c.step();
 assert.equal(c.xmm[1],0x171615141312111000fffffffe010000n);
 assert.equal(c.ip,0x7c06);assert(c.cf&&c.of&&c.z);assert.equal(c.mxcsr,0x1f00);
 console.log('Real PACKUSWB signed inputs saturate into unsigned bytes with m128 through segment end passed');
}
{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x80010011,0,0,0x2000,512]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 c.mem.writeUInt32LE(0x3003,0x2000);c.mem.writeUInt32LE(0x9003,0x301c);
 c.mem.set([0x66,0x0f,0x6d,0x05,0,0x50,0,0],0x9c00);
 c.xmm=Array(16).fill(0n);c.xmm[0]=0x11223344556677881111111111111111n;
 let fault;c.protectedInterrupt=(v,e)=>{fault=[v,e,c.ip];};
 c.step();assert.deepEqual(fault,[14,0,0x7c00]);assert.equal(c.xmm[0],0x11223344556677881111111111111111n);
 c.mem.writeUInt32LE(0xa003,0x3014);c.mem.writeBigUInt64LE(0xffeeddccbbaa9988n,0xa008);
 c.step();assert.equal(c.ip,0x7c08);assert.equal(c.xmm[0],0xffeeddccbbaa99881122334455667788n);
 c.mem.set([0x66,0x0f,0x60,0x05,1,0x50,0,0],0x9c08);
 c.step();assert.deepEqual(fault,[13,0,0x7c08]);assert.equal(c.xmm[0],0xffeeddccbbaa99881122334455667788n);
 console.log('Protected packed interleave faults precisely on unmapped/unaligned m128 and retries mapped input passed');
}
{
 x64.cr[0]&=~12;x64.cr[4]|=512;x64.rip=0xad00n;x64.mxcsr=0x1f00;
 x64.xmm[8]=0x0000800000007fffffff8000ffff7fffn;
 x64.mem.set([0x66,0x45,0x0f,0x6b,0xc0,0xf0,0x66,0x45,0x0f,0x6b,0xc0],0xad00);
 x64.step();assert.equal(x64.xmm[8],0x7fff7fff800080007fff7fff80008000n);
 let fault;const old=x64.longInterrupt;x64.longInterrupt=(v,e)=>{fault=[v,e,x64.rip];};
 try{
  x64.step();assert.deepEqual(fault,[6,undefined,0xad05n]);assert.equal(x64.xmm[8],0x7fff7fff800080007fff7fff80008000n);
  x64.mem.set([0x66,0xf3,0x0f,0x6c,0xc0],0xad05);
  x64.step();assert.deepEqual(fault,[6,undefined,0xad05n]);
 }finally{x64.longInterrupt=old;}
 console.log('Long PACKSSDW aliases snapshot before clipping and reject LOCK and invalid F3 prefix passed');
}
{
 const c=new CPU();c.cr=new Uint32Array([16,0,0,0,512]);c.xmm=Array(16).fill(0n);c.mxcsr=0x1f00;
 c.mem.writeBigUInt64LE(0x8877665544332211n,0xfff8);
 c.xmm[1]=0x1122334455667788ffffffffffffffffn;
 c.mem.set([0x66,0x0f,0x12,0x0e,0xf8,0xff,0x0f,0x12,0xc9,0x0f,0x17,0x0e,0x01,0x06],0x7c00);
 c.mem[0x600]=c.mem[0x609]=0x5a;c.cf=c.of=true;
 c.step();assert.equal(c.xmm[1],0x11223344556677888877665544332211n);
 c.step();assert.equal(c.xmm[1],0x11223344556677881122334455667788n);
 c.step();assert.equal(c.mem.readBigUInt64LE(0x601),0x1122334455667788n);
 assert.equal(c.mem[0x600],0x5a);assert.equal(c.mem[0x609],0x5a);
 assert(c.cf&&c.of);assert.equal(c.mxcsr,0x1f00);
 console.log('Real half-lane moves read m64 at segment end, snapshot MOVHLPS aliases and store exact unaligned m64 passed');
}
{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x80010011,0,0,0x2000,512]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 c.mem.writeUInt32LE(0x3003,0x2000);c.mem.writeUInt32LE(0x9003,0x301c);c.mem.writeUInt32LE(0xa003,0x3014);
 c.mem.set([0x66,0x0f,0x17,0x05,0xfc,0x5f,0,0],0x9c00);
 c.mem.fill(0x5a,0xaffb,0xb000);c.mem.fill(0x5a,0xb000,0xb005);
 c.xmm=Array(16).fill(0n);c.xmm[0]=0xdeadcafebad0c0den<<64n;
 let fault;c.protectedInterrupt=(v,e)=>{fault=[v,e,c.ip];};
 c.step();assert.deepEqual(fault,[14,2,0x7c00]);
 assert.equal(c.mem.readUInt32LE(0xaffc),0x5a5a5a5a);
 c.mem.writeUInt32LE(0xb003,0x3018);
 c.step();assert.equal(c.ip,0x7c08);
 assert.equal(c.mem.readBigUInt64LE(0xaffc),0xdeadcafebad0c0den);
 assert.equal(c.mem[0xaffb],0x5a);assert.equal(c.mem[0xb004],0x5a);
 console.log('Protected MOVHPD split store preserves first-page bytes on write #PF and restarts atomically passed');
}
{
 x64.cr[0]&=~12;x64.cr[4]|=512;x64.rip=0xad00n;x64.mxcsr=0x1f00;
 x64.xmm[8]=0x0123456789abcdef1122334455667788n;
 x64.mem.set([0x4d,0x0f,0x16,0xc0,0x66,0x4d,0x0f,0x16,0xc0],0xad00);
 x64.step();assert.equal(x64.xmm[8],0x11223344556677881122334455667788n);
 let fault;const old=x64.longInterrupt;x64.longInterrupt=(v,e)=>{fault=[v,e,x64.rip];};
 try{
  for(const bytes of [[0x66,0x4d,0x0f,0x16,0xc0],[0x0f,0x13,0xc0],[0xf0,0x0f,0x16,0xc0]]){
   x64.mem.set(bytes,0xad04);x64.step();assert.deepEqual(fault,[6,undefined,0xad04n]);
   assert.equal(x64.xmm[8],0x11223344556677881122334455667788n);
  }
  x64.mem.set([0x66,0x44,0x0f,0x15,0x05,0xf4,0,0,0],0xad04);
  x64.step();assert.deepEqual(fault,[13,0,0xad04n]);
 }finally{x64.longInterrupt=old;}
 console.log('Long MOVLHPS alias snapshots old low half; use of invalid register forms/LOCK or unaligned UNPCKHPD faults passed');
}
{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x80010031,0,0,0x2000,512]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 c.mem.writeUInt32LE(0x3003,0x2000);c.mem.writeUInt32LE(0x9003,0x301c);c.mem.writeUInt32LE(0xa003,0x3014);
 c.mem.set([0xdb,0xe3,0xd9,0x1d,0xfe,0x5f,0,0],0x9c00);
 c.mem.fill(0x5a,0xaffd,0xb003);
 let fault;c.protectedInterrupt=(v,e)=>{fault=[v,e,c.ip];};
 c.step();c.step();assert.deepEqual(fault,[14,2,0x7c02]);assert.equal(c.fxLegacy.readUInt16LE(2),0);
 assert.equal(c.fxLegacy[4],0);assert.equal(c.mem.readUInt16LE(0xaffe),0x5a5a);
 c.mem.writeUInt32LE(0xb003,0x3018);c.step();
 assert.equal(c.ip,0x7c08);assert.equal(c.mem.readUInt32LE(0xaffe),0xffc00000);
 assert.equal(c.fxLegacy.readUInt16LE(2)&0xbac1,0x0841);
 assert.equal(c.mem[0xaffd],0x5a);assert.equal(c.mem[0xb002],0x5a);
 console.log('Protected masked empty FSTP split page keeps IE/SF, TOP and destination unchanged on #PF, then stores indefinite passed');
}
{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x80010031,0,0,0x2000,512]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 c.mem.writeUInt32LE(0x3003,0x2000);c.mem.writeUInt32LE(0x9003,0x301c);
 const code=[0xdb,0xe3];for(let i=0;i<8;i++)code.push(0xd9,0xe8);
 code.push(0xd9,0x05,0,0x50,0,0);c.mem.set(code,0x9c00);
 let fault;c.protectedInterrupt=(v,e)=>{fault=[v,e,c.ip];};
 for(let i=0;i<10;i++)c.step();
 assert.deepEqual(fault,[14,0,0x7c12]);assert.equal(c.fxLegacy.readUInt16LE(2),0);
 assert.equal(c.fxLegacy[4],0xff);
 c.mem.writeUInt32LE(0xa003,0x3014);c.mem.writeUInt32LE(0x3f800000,0xa000);c.step();
 assert.equal(c.fxLegacy.readUInt16LE(2)&0xbac1,0x3a41);
 assert.equal(c.fxLegacy.readBigUInt64LE(32),0xc000000000000000n);
 console.log('Protected full FLD translates first and records masked stack overflow only after memory access succeeds passed');
}
{
 x64.cr[0]|=32;x64.cr[0]&=~12;x64.rip=0xad00n;
 x64.reg64[3]=0x800000000000n;
 x64.mem.writeUInt16LE(0x037e,0xae00);
 x64.mem.set([0xdb,0xe3,0xd9,0x2d,0xf8,0,0,0,0xd9,0x1b,0xdf,0xe0,0x9b,0xdb,0xe2,0x9b],0xad00);
 const old=x64.longInterrupt;let fault=null;x64.longInterrupt=(v,e)=>{fault=[v,e,x64.rip];};
 try{
  for(let i=0;i<4;i++)x64.step();
  assert.equal(x64.reg64[0]&0xbac1n,0x80c1n);assert.equal(x64.fxLegacy[4],0);assert.equal(fault,null);
  x64.step();assert.deepEqual(fault,[16,undefined,0xad0cn]);
  x64.rip=0xad0dn;x64.step();fault=null;x64.step();
  assert.equal(fault,null);assert.equal(x64.fxLegacy.readUInt16LE(2)&0xbac1,0);
 }finally{x64.longInterrupt=old;}
 console.log('Long unmasked empty FSTP skips memory, exposes pending status and defers #MF until FWAIT passed');
}
{
 const d={base:0,limit:0xffff,wide:true,writable:true};
 for(const masked of [false,true]){
  const c=new CPU();
  c.cr=new Uint32Array([0x80010031,0,0,0x2000,512]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
  c.mem.writeUInt32LE(0x3003,0x2000);c.mem.writeUInt32LE(0x9003,0x301c);c.mem.writeUInt32LE(0xa003,0x3014);
  c.mem.writeUInt16LE(masked?0x037f:0x037e,0x9c20);
  c.mem.fill(0x5a,0xaffb,0xb005);
  c.mem.set([0xdb,0xe3,0xd9,0x2d,0x20,0x7c,0,0,0xdf,0x3d,0xfc,0x5f,0,0],0x9c00);
  let fault=null;c.protectedInterrupt=(v,e)=>{fault=[v,e,c.ip];};
  c.step();c.step();c.step();
  assert.equal(c.mem.readBigUInt64LE(0xaffc),0x5a5a5a5a5a5a5a5an);
  assert.equal(c.fxLegacy[4],0);
  if(masked){
   assert.deepEqual(fault,[14,2,0x7c08]);assert.equal(c.fxLegacy.readUInt16LE(2),0);
   c.mem.writeUInt32LE(0xb003,0x3018);c.step();
   assert.equal(c.mem.readBigUInt64LE(0xaffc),0x8000000000000000n);
   assert.equal(c.mem[0xaffb],0x5a);assert.equal(c.mem[0xb004],0x5a);
   assert.equal(c.fxLegacy.readUInt16LE(2)&0xbac1,0x0841);
  }else{
   assert.equal(fault,null);assert.equal(c.fxLegacy.readUInt16LE(2)&0xbac1,0x80c1);
  }
  assert.equal(c.ip,0x7c0e);
 }
 console.log('Protected FISTP qword: masked split-page store restarts atomically; unmasked empty operand defers without data access passed');
}
{
 const c=new CPU(),d={base:0,limit:0xffff,wide:true,writable:true};
 c.cr=new Uint32Array([0x80010031,0,0,0x2000,512]);c.protectedCS={...d,code:true};c.protectedSegments={ds:d};
 c.mem.writeUInt32LE(0x3003,0x2000);c.mem.writeUInt32LE(0x9003,0x301c);
 c.mem.set([0xdb,0xe3,0xd8,0x1d,0,0x50,0,0],0x9c00);
 let fault;c.protectedInterrupt=(v,e)=>{fault=[v,e,c.ip];};
 c.step();c.step();assert.deepEqual(fault,[14,0,0x7c02]);assert.equal(c.fxLegacy.readUInt16LE(2),0);
 c.mem.writeUInt32LE(0xa003,0x3014);c.mem.writeUInt32LE(0x3f800000,0xa000);c.step();
 assert.equal(c.fxLegacy.readUInt16LE(2)&0xffc1,0x4d41);
 assert.equal(c.ip,0x7c08);
 console.log('Protected empty FCOMP memory fetch takes precedence over x87 stack underflow and masked retry pops once passed');
}
{
 x64.cr[0]|=32;x64.cr[0]&=~12;x64.rip=0xad00n;
 x64.mem.writeUInt16LE(0x037e,0xae00);
 x64.mem.set([0xdb,0xe3,0xd9,0x2d,0xf8,0,0,0,0xdf,0xf1,0xdf,0xe0,0x9b],0xad00);
 const old=x64.longInterrupt;let fault=null;x64.longInterrupt=(v,e)=>{fault=[v,e,x64.rip];};
 try{
  x64.step();x64.step();
  x64.of=x64.sf=x64.af=true;x64.cf=x64.pf=x64.z=false;
  x64.step();x64.step();
  assert.equal(x64.reg64[0]&0xffc1n,0x80c1n);assert.equal(x64.fxLegacy[4],0);
  assert(x64.cf&&x64.pf&&x64.z&&!x64.of&&!x64.sf&&!x64.af);
  assert.equal(fault,null);x64.step();assert.deepEqual(fault,[16,undefined,0xad0cn]);
 }finally{x64.longInterrupt=old;}
 console.log('Long empty unmasked FCOMIP returns unordered EFLAGS without a pop and defers #MF passed');
}
