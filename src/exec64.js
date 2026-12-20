const longTables=require('./longtables');
const x87Bus=require('./x87bus');
const x87legacy=require('./x87legacy');
const mmx=require('./mmxstate');
const x87Stack=require('./x87stack');
const x87env=require('./x87env');
const xmmOps=require('./xmmops');
const stream=require('./sse-stream');
const fxState=require('./fxstate');
const compare8=require('./cmpxchg8');
const msrOp=require('./msrop');
const {cpuid,rdtsc}=require('./cpuinfo');
// Experimental ring-zero 64-bit instruction subset.
module.exports=CPU=>{
const old=CPU.prototype.step, u=v=>BigInt.asUintN(64,v);
CPU.prototype.enter64=function(off,sel,d){this.reg64=Array.from({length:16},(_,i)=>BigInt(this.wide[i]||0));this.rip=BigInt(off);this.cs=sel;this.protectedCS=d;};
CPU.prototype.step=function(){if(!this.protectedCS?.long)return old.call(this);if(!this.longActive())throw Error('Long mode inactive');const r=this.reg64;const fetch=()=>{const v=this.mem[this.translate64(this.rip,false,true)];this.rip=u(this.rip+1n);return v};const imm=n=>{let v=0n;for(let i=0;i<n;i++)v|=BigInt(fetch())<<BigInt(i*8);return v};const start=this.rip;let op=fetch(),rex=0,rep=false,override=false,addrOverride=false,segment=0,lock=false;while(op===0xf0||op===0xf3||op===0xf2||op===0x66||op===0x67||op===0x64||op===0x65){if(op===0xf0)lock=true;else if(op===0xf3||op===0xf2)rep=op;else if(op===0x66)override=true;else if(op===0x67)addrOverride=true;else segment=op;op=fetch();if(this.rip-start>=15n)throw Error("Excessive prefixes")}if(op>=0x40&&op<=0x4f){rex=op;op=fetch()}if(addrOverride&&op!==0x0f)throw Error('Unsupported long address-size override');if(lock&&(![0x0f,0x00,0x08,0x10,0x18,0x20,0x28,0x30,0x01,0x09,0x11,0x19,0x21,0x29,0x31,0x80,0x81,0x83,0x86,0x87,0xf7,0xff].includes(op)||((rep||override)&&op!==0x0f)))throw Error("Invalid LOCK prefix");if(require("./stringio")(this,op,override?2:4,rep,start,64))return;if(rep&&op!==0x0f)throw Error("Unsupported 64-bit prefix");if(override&&!(rex&8)&&!((op>=0xb8&&op<=0xbf)||(op<=0x3d&&(op&6)===4)||op===0xa9||op===0x98||op===0x99||op===0x0f||op===0xdd||op===0xd9||[0x89,0x8b,0xc7,0x01,0x03,0x29,0x2b,0x31,0x33,0x39,0x3b,0x85,0x81,0x83,0x09,0x0b,0x21,0x23,0x11,0x13,0x19,0x1b].includes(op)))throw Error("Unsupported 16-bit operand override");const bits=rex&8?64:override?16:32;const get=i=>BigInt.asUintN(bits,r[i]);const put=(i,v)=>{r[i]=bits===16?(r[i]&~65535n)|BigInt.asUintN(16,v):BigInt.asUintN(bits,v);if(i<8)this.wide[i]=Number(r[i]&0xffffffffn)};const stack=(pop,v)=>{const a=pop?r[4]:u(r[4]-8n);const addresses=Array.from({length:8},(_,i)=>this.translate64(u(a+BigInt(i)),!pop));if(pop){v=0n;addresses.forEach((p,i)=>v|=BigInt(this.mem[p])<<BigInt(i*8));}else addresses.forEach((p,i)=>this.mem[p]=Number((v>>BigInt(i*8))&255n));r[4]=pop?u(a+8n):a;return v};
if(require("./io")(this,op,4,fetch,()=>Number(r[0]&0xffffffffn),(v,w)=>{r[0]=w===4?BigInt(v):(r[0]&~(w===2?65535n:255n))|BigInt(v);this.wide[0]=Number(r[0]&0xffffffffn)},Number(r[2]&65535n)))return;
if(op>=0xb8&&op<=0xbf){put((op&7)+(rex&1?8:0),imm(bits/8));return}if(op>=0x50&&op<=0x57){stack(false,r[(op&7)+(rex&1?8:0)]);return}if(op>=0x58&&op<=0x5f){r[(op&7)+(rex&1?8:0)]=stack(true);return}if(op===0xe8||op===0xe9||op===0xeb){const d=BigInt.asIntN(op===0xeb?8:32,imm(op===0xeb?1:4));if(op===0xe8)stack(false,this.rip);this.rip=u(this.rip+d);return}if(op===0xc3){this.rip=stack(true);return}if(op===0x9c){stack(false,BigInt(this.irqFlags()));return}if(op===0x9d){const flags=Number(stack(true)&0xffffffffn);const old=this.irqFlags();this.restoreIRQFlags((this.cs&3)?((flags&~0x200)|(old&0x200)):flags);return}if(op===0x68||op===0x6a){stack(false,u(BigInt.asIntN(op===0x68?32:8,imm(op===0x68?4:1))));return}if(op===0xc2){const adjust=imm(2);this.rip=stack(true);r[4]=u(r[4]+adjust);return}if(op===0x98){put(0,BigInt.asIntN(bits===64?32:bits===16?8:16,r[0]));return}if(op===0x99){put(2,BigInt.asIntN(bits,r[0])<0n?-1n:0n);return}const byteGet=(i)=>!rex&&i>=4&&i<8?(r[i-4]>>8n)&255n:r[i]&255n;const bytePut=(i,v)=>{const high=!rex&&i>=4&&i<8;if(high)i-=4;const shift=high?8n:0n;r[i]=(r[i]&~(255n<<shift))|((v&255n)<<shift);if(i<8)this.wide[i]=Number(r[i]&0xffffffffn)};if(op>=0xb0&&op<=0xb7){bytePut((op&7)+(rex&1?8:0),imm(1));return}if(op>=0x90&&op<=0x97){const i=(op&7)+(rex&1?8:0);if(i!==0){const v=get(i);put(i,get(0));put(0,v);}return;}if(op===0xf5){this.cf=!this.cf;return}if(op===0xf8||op===0xf9){this.cf=op===0xf9;return}if(op===0x9f){r[0]=(r[0]&~0xff00n)|(((this.sf?128n:0n)|(this.z?64n:0n)|(this.af?16n:0n)|(this.pf?4n:0n)|2n|(this.cf?1n:0n))<<8n);this.wide[0]=Number(r[0]&0xffffffffn);return}if(op===0x9e){const v=(r[0]>>8n)&255n;this.sf=!!(v&128n);this.z=!!(v&64n);this.af=!!(v&16n);this.pf=!!(v&4n);this.cf=!!(v&1n);return}if(op===0xf4){this.halted=true;return}
// Accumulator immediate arithmetic, including sign-extended imm32 in REX.W.
if((op<=0x3d&&(op&6)===4)||op===0xa8||op===0xa9){
 const byte=!(op&1), width=byte?8:bits, mask=(1n<<BigInt(width))-1n, sign=1n<<BigInt(width-1);
 const test=op===0xa8||op===0xa9,g=test?4:op>>3,x=byte?byteGet(0):get(0),y=BigInt.asUintN(width,BigInt.asIntN(byte?8:bits===16?16:32,imm(byte?1:bits===16?2:4))),c=BigInt(!!this.cf);
 let raw,logical=false,sub=false;
 switch(g){case 0:raw=x+y;break;case 1:raw=x|y;logical=true;break;case 2:raw=x+y+c;break;case 3:raw=x-y-c;sub=true;break;case 4:raw=x&y;logical=true;break;case 5:case 7:raw=x-y;sub=true;break;case 6:raw=x^y;logical=true;break;}
 const v=raw&mask;if(!test&&g!==7){if(byte)bytePut(0,v);else put(0,v);}
 this.cf=!logical&&(raw<0n||raw>mask);this.of=!logical&&!!((sub?(x^y):~(x^y))&(x^v)&sign);if(!logical)this.af=!!((x^y^v)&16n);this.z=v===0n;this.sf=!!(v&sign);let q=Number(v&255n);q^=q>>4;q^=q>>2;q^=q>>1;this.pf=!(q&1);return;
}
const condition=i=>[this.of,!this.of,this.cf,!this.cf,this.z,!this.z,this.cf||this.z,!this.cf&&!this.z,this.sf,!this.sf,this.pf,!this.pf,this.sf!==this.of,this.sf===this.of,this.z||this.sf!==this.of,!this.z&&this.sf===this.of][i];
if(op>=0x70&&op<=0x7f){const d=BigInt.asIntN(8,imm(1));if(condition(op&15))this.rip=u(this.rip+d);return}
let x87Opcode=0;
if(op===0x9b){const vector=x87env.waitVector(this);if(vector){this.rip=start;this.longInterrupt(vector);}return;}
 if([0xd8,0xd9,0xda,0xdb,0xdc,0xdd,0xde,0xdf].includes(op)){
 if(this.cr[0]&12){this.rip=start;this.longInterrupt(7);return;}
 const rewind=this.rip,m=fetch(),legacyKind=x87legacy.kind(op,m);
 if(override&&!legacyKind)throw Error("Unsupported x87 operand-size override");
 if(!legacyKind&&!x87env.noWait(op,m)&&x87env.pending(this)){const vector=x87env.defer(this);this.rip=start;this.longInterrupt(vector);return;}
 if(op===0xdb&&m===0xe2){x87env.clear(this);return;}
 if(op===0xdb&&m===0xe3){x87env.reset(this);return;}
 if(op===0xdf&&m===0xe0){r[0]=(r[0]&~65535n)|BigInt(x87env.word(this,false));this.wide[0]=Number(r[0]&0xffffffffn);return;}
 if(m>=192){
  if(x87Stack(this,op,m))return;
  throw Error('Unsupported long x87 operation');
 }
 x87Opcode=op;op=0x8b;this.rip=rewind;
}
let ext=0,systemGroup=-1,prefetch=false;if(op===0x0f){const q=fetch();
if(q===0x18){prefetch=true;op=0x8b;}else if(q===0||q===1&&this.mem[this.translate64(this.rip,false,true)]!==0xf8){systemGroup=q;op=0x8b;}else{
if(addrOverride&&q!==0xc3&&q!==0xf7)throw Error('Unsupported long address-size override');
if(q===0xf7){
 const m=fetch();stream.maskForm(override,rep,lock,m);
 const segBase=segment?this.readMSR(segment===0x64?0xc0000100:0xc0000101):0n;
 stream.maskmov(this,((m>>>3)&7)+(rex&4?8:0),(m&7)+(rex&1?8:0),i=>stream.linear64(this,segBase+BigInt.asUintN(addrOverride?32:64,r[7]+BigInt(i))),!override);
 return;
}
if(q===0xc3&&(override||rep||lock))stream.movntiForm(override,rep,lock,true);
if(!override&&!rep&&q===0x77){
 const vector=mmx.vector(this,lock);
 if(vector){this.rip=start;this.longInterrupt(vector);return;}
 mmx.run(this,q);return;
}
xmmOps.checkDataPackPrefixes(q,override,rep,lock);
if(q===0xae){
 const ip=this.rip,m=fetch();
 if(xmmOps.isFence(m)){xmmOps.checkFence(override,rep,lock);return;}
 this.rip=ip;
}
xmmOps.checkLanePrefixes(q,lock,rep,override);
if(override&&xmmOps.immediateShift(q)){
 xmmOps.checkShiftPrefixes(rep,lock);
 return xmmOps.runImmediateShift(this,q,fetch(),!!(rex&1),fetch);
}
if(lock&&(rep||override))throw Error("Invalid LOCK prefix");
const xmm=xmmOps.supported(q,override,rep);if(rep&&!xmm)throw Error("Unsupported 64-bit prefix");if(override&&!(rex&8)&&!(q>=0x40&&q<=0x4f)&&!xmm)throw Error("Unsupported 16-bit extended opcode");if(lock&&!((!override&&!rep&&mmx.supported(q))||[0xc7,0xc1,0xb1,0xab,0xb3,0xbb,0xba].includes(q)))throw Error("Invalid LOCK opcode");if(xmm||q===0xc3||(!override&&!rep&&mmx.supported(q))){ext=q;op=0x8b;}else if(q===0xae&&!override&&!rep&&!lock){ext=q;op=0x8b;}else if(q>=0x90&&q<=0x9f){ext=q;op=0x88;}else if([0xb6,0xb7,0xbe,0xbf,0xaf,0xbc,0xbd,0xc7,0xc1,0xb1,0xa3,0xab,0xb3,0xbb,0xba].includes(q)||q>=0x40&&q<=0x4f){ext=q;op=0x8b;}else {if(q>=0xc8&&q<=0xcf){const i=(q&7)+(rex&1?8:0);let x=get(i),v=0n;for(let j=0;j<bits/8;j++){v=(v<<8n)|(x&255n);x>>=8n;}put(i,v);return;}if(q===0x01){const m=fetch();if(m!==0xf8)throw Error("Unsupported long system group");if((this.cs&3)!==0)throw Error("SWAPGS requires ring zero");const gs=this.readMSR(0xc0000101),kernel=this.readMSR(0xc0000102);this.writeMSR(0xc0000101,kernel);this.writeMSR(0xc0000102,gs);return;}if(q===0x20||q===0x22){const m=fetch(),c=((m>>3)&7)+(rex&4?8:0),i=(m&7)+(rex&1?8:0);if(m<192||![0,2,3,4,8].includes(c))throw Error('Invalid long-mode control register operand');if(q===0x20){r[i]=c===2?(this.cr2Full??BigInt(this.cr[2])):c===8?BigInt(this.cr8||0):BigInt(this.cr[c]);if(i<8)this.wide[i]=Number(r[i]&0xffffffffn);return}const v=r[i];if(c===2){this.cr2Full=v;this.cr[2]=Number(v&0xffffffffn);return}if(c===8){if(v>15n)throw Error('Invalid CR8 value');this.cr8=Number(v);return}if(v>0xffffffffn)throw Error('Unsupported high control register bits');if(c===0&&((v&0x80000001n)!==0x80000001n))throw Error('Leaving long mode unsupported');if(c===4&&!(v&32n))throw Error('Long mode requires PAE');this.cr[c]=Number(v);return}if(q===0x31){if((this.cs&3)&&(this.cr[4]&4)){this.rip=start;this.longInterrupt(13,0);return;}const [a,d]=rdtsc(this);r[0]=BigInt(a);r[2]=BigInt(d);this.wide[0]=a;this.wide[2]=d;return}if(q===0x32||q===0x30){msrOp(this,q,start,64);return;}if(q===0xa2){const values=cpuid(Number(r[0]&0xffffffffn));for(let i=0;i<4;i++){r[i]=BigInt(values[i]);this.wide[i]=values[i];}return}if(q>=0x80&&q<=0x8f){const d=BigInt.asIntN(32,imm(4));if(condition(q&15))this.rip=u(this.rip+d);return}throw Error('Unsupported 64-bit extended opcode '+q.toString(16))}}}
if([0x00,0x02,0x08,0x0a,0x10,0x12,0x18,0x1a,0x20,0x22,0x28,0x2a,0x30,0x32,0x38,0x3a,0x80,0x84,0x86,0x87,0x88,0x8a,0xc6,0x89,0x8b,0x8d,0x01,0x03,0x29,0x2b,0x31,0x33,0x39,0x3b,0x85,0xc7,0x83,0x81,0x09,0x0b,0x21,0x23,0x11,0x13,0x19,0x1b,0xf7,0xc1,0xd1,0xd3,0xff,0x63].includes(op)){
const m=fetch(),mode=m>>6,rm=m&7,a=rm+(rex&1?8:0),b=((m>>3)&7)+(rex&4?8:0);let base=0n,disp=0n,ripRelative=false,streamBase=-1,streamHasBase=true;
if(!prefetch&&systemGroup<0&&lock&&!mmx.supported(ext)&&(mode===3||([0x80,0x81,0x83].includes(op)&&((m>>3)&7)===7)||(op===0xff&&((m>>3)&7)>1)||(op===0xf7&&![2,3].includes((m>>3)&7))||(ext===0xba&&((m>>3)&7)<5)))throw Error("Invalid LOCK operand");
if(mode!==3){if(rm===4){const sib=fetch(),idx=(sib>>3)&7,br=sib&7;streamBase=br;streamHasBase=!(mode===0&&br===5);if(idx!==4||(rex&2))base+=r[idx+(rex&2?8:0)]<<BigInt(sib>>6);if(mode===0&&br===5)disp=BigInt.asIntN(32,imm(4));else base+=r[br+(rex&1?8:0)];}else if(mode===0&&rm===5){ripRelative=true;disp=BigInt.asIntN(32,imm(4));}else base=r[a];if(mode===1)disp+=BigInt.asIntN(8,imm(1));if(mode===2)disp+=BigInt.asIntN(32,imm(4));}
let immediate;if(ext===0xba||xmmOps.immediate(ext))immediate=imm(1);if(op===0xc6||op===0x80)immediate=imm(1);if(op===0xc1)immediate=imm(1);if(op===0xf7&&((m>>3)&7)===0)immediate=BigInt.asIntN(32,imm(4));if(op===0xc7||op===0x83||op===0x81)immediate=BigInt.asIntN(op===0x83?8:bits===16?16:32,imm(op===0x83?1:bits===16?2:4));xmmOps.checkOperand(ext,rep,override,mode!==3);const effective=BigInt.asUintN(addrOverride?32:64,base+disp+(ripRelative?this.rip:0n));const address=u(effective+(segment&&op!==0x8d?this.readMSR(segment===0x64?0xc0000100:0xc0000101):0n));
const read=()=>{if(mode===3)return get(a);let v=0n;for(let i=0;i<bits/8;i++)v|=BigInt(this.mem[this.translate64(u(address+BigInt(i)))])<<BigInt(i*8);return v};
const write=v=>{if(mode===3)return put(a,v);const ps=Array.from({length:bits/8},(_,i)=>this.translate64(u(address+BigInt(i)),true));ps.forEach((p,i)=>this.mem[p]=Number((v>>BigInt(i*8))&255n));};
if(prefetch){
 if(lock||rep||override||mode===3||((m>>>3)&7)>3)throw Object.assign(Error('Invalid canonical PREFETCH encoding'),{guestSimd:6});
 return;
}
if(systemGroup>=0){
 const lowBase=rm===4?streamBase:rm;
 const ss=!segment&&!ripRelative&&streamHasBase&&(lowBase===4||lowBase===5);
 return longTables(this,systemGroup,(m>>>3)&7,mode!==3,address,ss,a,bits,lock||rep);
}
if(ext===0xc3){
 stream.movntiForm(override,rep,lock,mode!==3);
 const lowBase=rm===4?streamBase:rm;
 const ss=!segment&&!ripRelative&&streamHasBase&&(lowBase===4||lowBase===5);
 stream.movnti(this,rex&8?8:4,r[b],i=>stream.linear64(this,address+BigInt(i),ss));return;
}
if(!override&&!rep&&mmx.supported(ext)){
 const vector=mmx.vector(this,lock);
 if(vector){this.rip=start;this.longInterrupt(vector);return;}
 const bus=mode===3?null:x87Bus(this,(i,w)=>this.translate64(u(address+BigInt(i)),w));
 mmx.run(this,ext,(m>>>3)&7,rm,bus);return;
}
if(x87Opcode){
 const bus=x87Bus(this,(i,w)=>this.translate64(u(address+BigInt(i)),w));
 const legacyKind=x87legacy.kind(x87Opcode,m);
 if(legacyKind){
  if((legacyKind&7)===4&&x87env.pending(this)){const vector=x87env.defer(this);this.rip=start;this.longInterrupt(vector);return;}
  x87legacy.run(this,legacyKind,!override||!!(rex&8),bus);return;
 }
 if(x87Stack(this,x87Opcode,m,bus))return;
 if((x87Opcode===0xd9||x87Opcode===0xdd)&&((m>>>3)&7)===7){bus.store(2,BigInt(x87env.word(this,x87Opcode===0xd9)));return;}
 throw Error('Unsupported long x87 operation');
}
if(ext===0xc7){
 if(mode===3||((m>>>3)&7)!==1||(rex&8))throw Error('Invalid or unsupported CMPXCHG8B/16B operand');
 compare8(this,Array.from({length:8},(_,i)=>this.translate64(u(address+BigInt(i)),true)),true);
 return;
}
if(ext===0xae){
 const sub=(m>>3)&7;
 if(mode===3||![0,1,2,3].includes(sub))throw Error('Unsupported 0F AE operand');
 if((this.cr[0]&12)||(sub>=2&&!(this.cr[4]&512)))throw Error('SSE unavailable');
 if(sub<2&&(address&15n))throw Error('Unaligned FX state');
 fxState(this,sub,16,(i,write)=>this.translate64(u(address+BigInt(i)),write));
 return;
}
if(xmmOps.supported(ext,override,rep)){
 const intBits=xmmOps.gprMove(ext,rep,override)?(rex&8?64:32):bits;
 xmmOps.run(this,{ext,override,rep,control:immediate,reg:b,rm:a,mem:mode!==3,linear:address,intBits,
  readInt:(i,w=bits)=>BigInt.asUintN(w,r[i]),
  writeInt:(i,v,w=bits)=>{if(w===bits)put(i,v);else{r[i]=BigInt.asUintN(w,v);if(i<8)this.wide[i]=Number(r[i]&0xffffffffn);}},
  location:(i,write)=>this.translate64(u(address+BigInt(i)),write)});return;
}
if([0xa3,0xab,0xb3,0xbb,0xba].includes(ext)){
 const g=ext===0xba?(m>>3)&7:({0xa3:4,0xab:5,0xb3:6,0xbb:7})[ext];if(g<4)throw Error('Invalid bit test group');
 const n=BigInt(bits),index=ext===0xba?immediate:BigInt.asIntN(bits,get(b)),bit=1n<<BigInt.asUintN(bits===64?6:5,index);
 const addr=u(address+(mode!==3&&ext!==0xba?(index>>BigInt(bits===64?6:5))*BigInt(bits/8):0n));
 let v=0n;if(mode===3)v=get(a);else for(let i=0;i<bits/8;i++)v|=BigInt(this.mem[this.translate64(u(addr+BigInt(i)))])<<BigInt(i*8);
 if(g!==4){const result=g===5?v|bit:g===6?v&~bit:v^bit;if(mode===3)put(a,result);else {const ps=Array.from({length:bits/8},(_,i)=>this.translate64(u(addr+BigInt(i)),true));ps.forEach((p,i)=>this.mem[p]=Number((result>>BigInt(i*8))&255n));}}
 this.cf=!!(v&bit);return;
}
if(op===0x80||op===0x84||(op<=0x3a&&(op&5)===0)){
const rb=()=>mode===3?byteGet(a):BigInt(this.mem[this.translate64(address)]);const wb=v=>{if(mode===3)bytePut(a,v);else this.mem[this.translate64(address,true)]=Number(v&255n)};
const reverse=op!==0x80&&op!==0x84&&!!(op&2),g=op===0x80?(m>>3)&7:op===0x84?4:op>>3;
const x=reverse?byteGet(b):rb(),y=op===0x80?immediate:reverse?rb():byteGet(b),carry=BigInt(!!this.cf);let raw,logical=false,sub=false;
switch(g){case 0:raw=x+y;break;case 1:raw=x|y;logical=true;break;case 2:raw=x+y+carry;break;case 3:raw=x-y-carry;sub=true;break;case 4:raw=x&y;logical=true;break;case 5:case 7:raw=x-y;sub=true;break;case 6:raw=x^y;logical=true;break;}
const v=raw&255n; if(g!==7&&op!==0x84){if(reverse)bytePut(b,v);else wb(v);}this.cf=!logical&&(raw<0n||raw>255n);this.of=!logical&&!!((sub?(x^y):~(x^y))&(x^v)&128n);if(!logical)this.af=!!((x^y^v)&16n);this.z=v===0n;this.sf=!!(v&128n);let q=Number(v);q^=q>>4;q^=q>>2;q^=q>>1;this.pf=!(q&1);return;}
if(op===0x86){const v=mode===3?byteGet(a):BigInt(this.mem[this.translate64(address)]),w=byteGet(b);if(mode===3)bytePut(a,w);else this.mem[this.translate64(address,true)]=Number(w);bytePut(b,v);return;}
if(op===0x87){const v=read(),w=get(b);write(w);put(b,v);return;}
if([0x88,0x8a,0xc6].includes(op)){const rb=()=>mode===3?byteGet(a):BigInt(this.mem[this.translate64(address)]);const wb=v=>{if(mode===3)bytePut(a,v);else this.mem[this.translate64(address,true)]=Number(v&255n)};if(ext){wb(condition(ext&15)?1n:0n);return}if(op===0x88)wb(byteGet(b));else if(op===0x8a)bytePut(b,rb());else {if((m>>3&7)!==0)throw Error('Invalid C6');wb(immediate)}return;}
if([0xc1,0xd1,0xd3].includes(op)){
const g=(m>>3)&7,n=BigInt(bits),mask=(1n<<n)-1n,sign=1n<<(n-1n),x=read();
const count=Number((op===0xc1?immediate:op===0xd1?1n:r[1])&BigInt(bits-1));if(!count)return;
let v=x,cf=this.cf;for(let i=0;i<count;i++){const hi=!!(v&sign),lo=!!(v&1n);switch(g){case 0:v=((v<<1n)|BigInt(hi))&mask;cf=hi;break;case 1:v=(v>>1n)|(lo?sign:0n);cf=lo;break;case 2:v=((v<<1n)|BigInt(!!cf))&mask;cf=hi;break;case 3:v=(v>>1n)|(cf?sign:0n);cf=lo;break;case 4:case 6:v=(v<<1n)&mask;cf=hi;break;case 5:v>>=1n;cf=lo;break;case 7:v=(v>>1n)|(hi?sign:0n);cf=lo;break;}}
write(v);this.cf=cf;if(count===1)this.of=g===7?false:g===5?!!(x&sign):g===1||g===3?!!((v^(v<<1n))&sign):!!(v&sign)!==cf;
if(g>=4){this.z=v===0n;this.sf=!!(v&sign);let q=Number(v&255n);q^=q>>4;q^=q>>2;q^=q>>1;this.pf=!(q&1);}return;}
if(op===0xf7){const g=(m>>3)&7,x=read(),a0=get(0),n=BigInt(bits),sign=1n<<(n-1n);if(g===0||g===3){const v=BigInt.asUintN(bits,g===0?x&immediate:-x);this.cf=g===3&&x!==0n;this.of=g===3&&x===sign;this.af=g===3&&!!((x^v)&16n);this.z=v===0n;this.sf=!!(v&sign);let q=Number(v&255n);q^=q>>4;q^=q>>2;q^=q>>1;this.pf=!(q&1);if(g===3)write(v);return}if(g===2){write(~x);return}if(g===4||g===5){const signed=g===5,v=signed?BigInt.asIntN(bits,a0)*BigInt.asIntN(bits,x):a0*x;put(0,v);put(2,v>>n);this.cf=this.of=signed?v!==BigInt.asIntN(bits,v):v>>n!==0n;return}if(g===6||g===7){const signed=g===7,raw=(get(2)<<n)|a0,dividend=signed?BigInt.asIntN(bits*2,raw):raw,divisor=signed?BigInt.asIntN(bits,x):x;const fault=()=>{this.rip=start;this.longInterrupt(0)};if(!divisor){fault();return}const q=dividend/divisor;if(q!==(signed?BigInt.asIntN(bits,q):BigInt.asUintN(bits,q))){fault();return}put(0,q);put(2,dividend%divisor);return}throw Error('Invalid F7 group')}
if(op===0xff){const g=(m>>3)&7;if(g===0||g===1){const x=read(),v=BigInt.asUintN(bits,x+(g===0?1n:-1n)),sign=1n<<BigInt(bits-1);write(v);this.of=g===0?x===sign-1n:x===sign;this.af=!!((x^v)&16n);this.z=v===0n;this.sf=!!(v&sign);let q=Number(v&255n);q^=q>>4;q^=q>>2;q^=q>>1;this.pf=!(q&1);return}if(![2,4,6].includes(g))throw Error('Unsupported long FF group');let v=0n;if(mode===3)v=r[a];else for(let i=0;i<8;i++)v|=BigInt(this.mem[this.translate64(u(address+BigInt(i)))])<<BigInt(i*8);if(g===6){stack(false,v);return}if(u(BigInt.asIntN(48,v))!==v)throw Error('Noncanonical branch target');if(g===2)stack(false,this.rip);this.rip=v;return}
if(op===0x63){let v=0n;if(mode===3)v=r[a];else for(let i=0;i<4;i++)v|=BigInt(this.mem[this.translate64(u(address+BigInt(i)))])<<BigInt(i*8);put(b,BigInt.asIntN(32,v));return}
if(ext===0xc1||ext===0xb1){const x=read(),y=ext===0xc1?get(b):x,acc=ext===0xc1?x:get(0),sub=ext===0xb1,raw=sub?acc-y:x+y,v=BigInt.asUintN(bits,raw),sign=1n<<BigInt(bits-1);if(ext===0xc1){if(mode===3){put(b,x);write(v)}else{write(v);put(b,x)}}else {write(acc===y?get(b):x);if(acc!==y)put(0,x);}this.cf=raw<0n||raw!==v;this.of=!!((sub?acc^y:~(acc^y))&(acc^v)&sign);this.af=!!((acc^y^v)&16n);this.z=v===0n;this.sf=!!(v&sign);let q=Number(v&255n);q^=q>>4;q^=q>>2;q^=q>>1;this.pf=!(q&1);return;}
if(ext===0xbc||ext===0xbd){const v=read();this.z=v===0n;if(v){let i=ext===0xbc?0:bits-1;while(!(v&(1n<<BigInt(i))))i+=ext===0xbc?1:-1;put(b,BigInt(i));}return;}if(ext){if(ext>=0x40&&ext<=0x4f){const v=read();if(condition(ext&15))put(b,v);return}if(ext===0xaf){const v=BigInt.asIntN(bits,get(b))*BigInt.asIntN(bits,read());put(b,v);this.cf=this.of=v!==BigInt.asIntN(bits,v);return}const width=ext===0xb6||ext===0xbe?8:16;let v=0n;if(mode===3){v=width===8&&!rex&&rm>=4?r[rm-4]>>8n:r[a];}else for(let i=0;i<width/8;i++)v|=BigInt(this.mem[this.translate64(u(address+BigInt(i)))])<<BigInt(i*8);put(b,ext===0xbe||ext===0xbf?BigInt.asIntN(width,v):BigInt.asUintN(width,v));return}
if(op===0x8d){if(mode===3)throw Error('Invalid LEA');put(b,address);return}if(op===0x89){write(get(b));return}if(op===0x8b){put(b,read());return}if(op===0xc7){if((m>>3&7)!==0)throw Error('Invalid C7');write(immediate);return}
const reverse=[3,0x2b,0x33,0x3b,0x0b,0x23,0x13,0x1b].includes(op),group=(m>>3)&7;let kind=(op===0x83||op===0x81)?['add','or','adc','sbb','and','sub','xor','cmp'][group]:({1:'add',3:'add',0x29:'sub',0x2b:'sub',0x31:'xor',0x33:'xor',0x39:'cmp',0x3b:'cmp',0x85:'test',0x09:'or',0x0b:'or',0x21:'and',0x23:'and',0x11:'adc',0x13:'adc',0x19:'sbb',0x1b:'sbb'})[op];if(!kind)throw Error('Unsupported arithmetic group');const x=reverse?get(b):read(),y=(op===0x83||op===0x81)?BigInt.asUintN(bits,immediate):reverse?read():get(b),carry=(kind==='adc'||kind==='sbb')&&this.cf?1n:0n,sub=kind==='sub'||kind==='cmp'||kind==='sbb',logic=['xor','or','and','test'].includes(kind),raw=kind==='xor'?x^y:kind==='or'?x|y:logic?x&y:sub?x-y-carry:x+y+carry,v=BigInt.asUintN(bits,raw),sign=1n<<BigInt(bits-1);this.cf=!logic&&(raw<0n||raw!==v);this.of=!logic&&!!((sub?x^y:~(x^y))&(x^v)&sign);this.af=!logic&&!!((x^y^v)&16n);this.z=v===0n;this.sf=!!(v&sign);let q=Number(v&255n);q^=q>>4;q^=q>>2;q^=q>>1;this.pf=!(q&1);if(kind!=='cmp'&&kind!=='test'){if(reverse)put(b,v);else write(v)}return}throw Error('Unsupported 64-bit opcode '+op.toString(16));};};
