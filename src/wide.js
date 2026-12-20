const condition=require('./condition');
const {decode32,check32}=require('./realaddr');
// Real-mode operand-size override subset; not protected mode.
module.exports=CPU=>{const old=CPU.prototype.step;CPU.prototype.step=function(){const start=this.ip;let op=this.byte(),segOverride=null,wide=false,addressWide=false,n=0;const prefixes={38:'es',46:'cs',54:'ss',62:'ds',100:'fs',101:'gs'};while(op===0x66||op===0x67||prefixes[op]){if(++n>=15)throw Error('Too many prefixes');if(op===0x66)wide=true;else if(op===0x67)addressWide=true;else segOverride=prefixes[op];op=this.byte();}if(!wide||(op===0xd9&&require("./x87legacy").kind(op,this.mem[this.addr(this.cs,this.ip)]))){this.ip=start;return old.call(this)}const code=op;const get=i=>this.wide[i]>>>0;const set=(i,v)=>this.wide[i]=v>>>0;const dword=()=> (this.word()|this.word()<<16)>>>0;
const addressOperand=m=>{
 if(addressWide)return decode32(this,m,segOverride);
 const mode=m>>6,i=m&7,b=this.r[3],p=this.r[5],s=this.r[6],d=this.r[7];
 let off=[b+s,b+d,p+s,p+d,s,d,p,b][i],ss=[2,3,6].includes(i);
 if(mode===0&&i===6){off=this.word();ss=false;}
 else if(mode===1)off+=(this.byte()<<24)>>24;
 else if(mode===2)off+=this.word();
 return {seg:this[segOverride||(ss?'ss':'ds')]||0,off};
};
const operand32=(seg,off)=>{
 if(addressWide)check32(off,4);
 const addresses=Array.from({length:4},(_,j)=>this.addr(seg,off+j));
 if(addresses.some(a=>a>=this.mem.length))throw Error('32-bit operand outside RAM');
 return {read:()=>addresses.reduce((v,a,j)=>v|(this.mem[a]<<(8*j)),0)>>>0,
  write:v=>addresses.forEach((a,j)=>this.mem[a]=v>>>(8*j))};
};
const push32=value=>{this.push(value>>>16);this.push(value&65535);};
const pop32=()=>{const lo=this.pop(),hi=this.pop();return (lo|(hi<<16))>>>0;};
if(code===0xe8||code===0xe9){
 const displacement=dword(),returnIp=this.ip;
 const target=(returnIp+displacement)>>>0;
 if(target>0xffff){this.ip=start;this.realInterrupt(13);return;}
 if(code===0xe8)push32(returnIp);
 this.ip=target;return;
}
if(code===0xc3||code===0xc2){
 const adjust=code===0xc2?this.word():0,sp=this.r[4];
 const target=this.mem.readUInt16LE(this.addr(this.ss,sp))|
              (this.mem.readUInt16LE(this.addr(this.ss,(sp+2)&65535))<<16);
 if((target>>>0)>0xffff){this.ip=start;this.realInterrupt(13);return;}
 this.r[4]=sp+4+adjust;this.ip=target;return;
}
if(code===0x68||code===0x6a){
 push32(code===0x68?dword():(this.byte()<<24)>>24);
 return;
}
if(code===0x9c){
 push32(this.irqFlags()|(this.realEflagsHigh??0));
 return;
}
if(code===0x9d){
 const value=pop32();
 this.restoreIRQFlags(value);
 // Model architectural AC and ID readback; alignment faults are not implemented.
 this.realEflagsHigh=value&((1<<18)|(1<<21));
 return;
}
if(code===0x60){
 const esp=get(4);
 for(const i of [0,1,2,3,4,5,6,7])push32(i===4?esp:get(i));
 return;
}
if(code===0x61){
 for(const i of [7,6,5,4,3,2,1,0]){
  if(i===4){this.r[4]+=4;continue;} // POPAD discards the saved ESP slot.
  set(i,pop32());
 }
 return;
}
if(code===0x0f){
 const extension=this.byte();
 if(extension>=0x40&&extension<=0x4f){
  const m=this.byte(),ea=m<192?addressOperand(m):null;
  const value=ea?operand32(ea.seg,ea.off).read():get(m&7);
  if(condition(this,extension))set((m>>>3)&7,value);
  return;
 }
 if(extension===0xba){
  const m=this.byte(),mode=m>>>6,group=(m>>>3)&7,index=m&7;
  if(group<4)throw Error('Unsupported real-mode bit-test immediate group');
  const mem=mode!==3,ea=mem?addressOperand(m):null,mask=1<<(this.byte()&31);
  const value=mem?operand32(ea.seg,ea.off):{read:()=>get(index),write:v=>set(index,v)};
  const old=value.read();
  if(group!==4)value.write(group===5?old|mask:group===6?old&~mask:old^mask);
  this.cf=!!(old&mask);return;
 }
 if(![0xb6,0xb7,0xbe,0xbf].includes(extension))throw Error('Unsupported 32-bit operand opcode 0x0f '+extension.toString(16));
 const m=this.byte(),word=!!(extension&1),rm=m&7;
 let value;
 if(m>=192)value=word?this.r[rm]:this.get8(rm);
 else{
  const {seg,off}=addressOperand(m);
  if(addressWide)check32(off,word?2:1);
  const low=this.addr(seg,off),high=this.addr(seg,off+1);
  if(low>=this.mem.length||(word&&high>=this.mem.length))throw Error('MOV extension operand outside RAM');
  value=this.mem[low]|(word?this.mem[high]<<8:0);
 }
 if(extension>=0xbe)value=word?(value<<16)>>16:(value<<24)>>24;
 set((m>>3)&7,value);
 return;
}
if(code===0xa9){
 const value=(get(0)&dword())>>>0;
 this.cf=this.of=false;this.z=value===0;this.sf=!!(value&0x80000000);
 let q=value&255;q^=q>>4;q^=q>>2;q^=q>>1;this.pf=!(q&1);
 return;
}
if(code===0x3c){
 // An operand-size override does not change CMP AL, imm8.
 const a=this.get8(0),b=this.byte(),v=(a-b)&255;
 this.cf=a<b;this.of=!!((a^b)&(a^v)&128);this.af=!!((a^b^v)&16);
 this.z=v===0;this.sf=!!(v&128);
 let q=v;q^=q>>4;q^=q>>2;q^=q>>1;this.pf=!(q&1);
 return;
}
if(code>=0x40&&code<=0x4f){
 const i=code&7,previous=get(i),dec=code>=0x48;
 const value=(previous+(dec?-1:1))>>>0;
 set(i,value);
 this.of=previous===(dec?0x80000000:0x7fffffff);
 this.af=(previous&15)===(dec?0:15);
 this.z=value===0;this.sf=!!(value&0x80000000);
 let q=value&255;q^=q>>4;q^=q>>2;q^=q>>1;this.pf=!(q&1);
 return; // INC and DEC preserve carry.
}
if(code===0xa1||code===0xa3){
 const address=addressWide?dword():this.word(),operand=operand32(this[segOverride||'ds']||0,address);
 if(code===0xa1)set(0,operand.read());else operand.write(get(0));
 return;
}
if(code===0x8d){const m=this.byte();if(m>=192)throw Error('Invalid LEA register source');const {off}=addressOperand(m);set((m>>>3)&7,addressWide?off:off&65535);return;}
if([0xff,0x69,0x6b,0x31,0x33,0x21,0x23,0x09,0x0b,0x85,0x89,0x8b,0xf7,0xc1,0xd1,0xd3,0x01,0x03,0x11,0x13,0x19,0x1b,0x29,0x2b,0x39,0x3b,0x81,0x83,0xc7].includes(code)){
const m=this.byte(),mode=m>>6,r=(m>>3)&7,i=m&7;let read=()=>get(i),write=v=>set(i,v);
if(mode!==3){const {seg,off}=addressOperand(m);({read,write}=operand32(seg,off));}
if(code===0xff){
 const target=read();
 if(r===6){push32(target);return;}
 if(r!==2&&r!==4)throw Error('Unsupported real-mode 32-bit FF group '+r);
 if(target>0xffff){this.ip=start;this.realInterrupt(13);return;}
 if(r===2)push32(this.ip);
 this.ip=target;return;
}
if(code===0x69||code===0x6b){
 const right=code===0x69?dword()|0:(this.byte()<<24)>>24;
 const product=BigInt(read()|0)*BigInt(right),value=BigInt.asIntN(32,product);
 set(r,Number(value));this.cf=this.of=value!==product;return;
}
if([0xc1,0xd1,0xd3].includes(code)){
let count=(code===0xc1?this.byte():code===0xd1?1:this.get8(1))&31;if(!count)return;
let v=read(),original=v;const sign=0x80000000;
for(let j=0;j<count;j++){const carry=!!this.cf;if(r===0||r===2||r===4||r===6){this.cf=!!(v&sign);v=((v<<1)|(r===0?+this.cf:r===2?+carry:0))>>>0;}else{this.cf=!!(v&1);v=((v>>>1)|(r===1?(this.cf?sign:0):r===3?(carry?sign:0):r===7?v&sign:0))>>>0;}}
if(count===1)this.of=r===0||r===2||r===4||r===6?!!(v&sign)!==this.cf:r===1||r===3?!!(v&sign)!==!!(v&0x40000000):r===5?!!(original&sign):false;
if(r>=4){this.z=v===0;this.sf=!!(v&sign);let q=v&255;q^=q>>4;q^=q>>2;q^=q>>1;this.pf=!(q&1);}write(v);return;}
if(code===0xf7){const v=read(),a=get(0),d=get(2),signed=x=>BigInt.asIntN(32,BigInt(x)),u=x=>Number(BigInt.asUintN(32,x));const flags=x=>{this.z=x===0;this.sf=!!(x&0x80000000);let q=x&255;q^=q>>4;q^=q>>2;q^=q>>1;this.pf=!(q&1);};if(r===0){flags((v&dword())>>>0);this.cf=this.of=false;return;}if(r===2){write(~v);return;}if(r===3){const x=(-v)>>>0;write(x);flags(x);this.cf=v!==0;this.of=v===0x80000000;this.af=!!(v&15);return;}if(r===4||r===5){const x=r===4?BigInt(a)*BigInt(v):signed(a)*signed(v);set(0,u(x));set(2,u(x>>32n));this.cf=this.of=r===4?x>0xffffffffn:x!==signed(get(0));return;}if(r===6||r===7){let x=(BigInt(d)<<32n)|BigInt(a),y=BigInt(v);if(r===7){x=BigInt.asIntN(64,x);y=signed(v);}const fault=()=>{this.ip=start;this.realInterrupt(0);};if(!y)return fault();const q=x/y;if(r===6?(q>0xffffffffn):(q< -2147483648n||q>2147483647n))return fault();set(0,u(q));set(2,u(x%y));return;}throw Error('Invalid F7 extension');}
if(code===0xc7){if(r!==0)throw Error('Invalid MOV group');write(dword());return;}
if([0x01,0x03,0x11,0x13,0x19,0x1b,0x29,0x2b,0x39,0x3b,0x81,0x83].includes(code)){
const group=code===0x81||code===0x83,reverse=!group&&!!(code&2),k=group?r:code>>>3;
const a=reverse?get(r):read(),b=group?(code===0x81?dword():((this.byte()<<24)>>24)>>>0):reverse?read():get(r);
const carry=+!!this.cf;let raw,sub=false,logic=false;
switch(k){case 0:raw=a+b;break;case 1:raw=a|b;logic=true;break;case 2:raw=a+b+carry;break;case 3:raw=a-b-carry;sub=true;break;case 4:raw=a&b;logic=true;break;case 5:case 7:raw=a-b;sub=true;break;case 6:raw=a^b;logic=true;break;}
const v=raw>>>0;this.cf=!logic&&(raw<0||raw>0xffffffff);this.of=!logic&&!!((sub?a^b:~(a^b))&(a^v)&0x80000000);if(!logic)this.af=!!((a^b^v)&16);this.z=v===0;this.sf=!!(v&0x80000000);let q=v&255;q^=q>>4;q^=q>>2;q^=q>>1;this.pf=!(q&1);if(k!==7){if(reverse)set(r,v);else write(v);}return;}
if(code===0x89){write(get(r));return;}if(code===0x8b){set(r,read());return;}const reverse=!!(code&2),a=read(),b=get(r),v=(code===0x31||code===0x33?a^b:code===0x09||code===0x0b?a|b:a&b)>>>0;this.cf=false;this.of=false;this.z=v===0;this.sf=!!(v&0x80000000);let q=v&255;q^=q>>4;q^=q>>2;q^=q>>1;this.pf=!(q&1);if(code!==0x85){if(reverse)set(r,v);else write(v);}return;}
if(code>=0xb8&&code<=0xbf){set(code-0xb8,dword());return}if(code>=0x50&&code<=0x57){const v=get(code-0x50);this.push(v>>>16);this.push(v&65535);return}if(code>=0x58&&code<=0x5f){const lo=this.pop(),hi=this.pop();set(code-0x58,lo|hi<<16);return}if([0x05,0x2d,0x3d,0x25,0x0d,0x35].includes(code)){const a=get(0),b=dword(),sub=code===0x2d||code===0x3d,logic=[0x25,0x0d,0x35].includes(code);const raw=code===0x25?a&b:code===0x0d?a|b:code===0x35?a^b:sub?a-b:a+b;const v=raw>>>0;this.cf=!logic&&(raw<0||raw>0xffffffff);this.of=!logic&&!!((sub?a^b:~(a^b))&(a^v)&0x80000000);this.af=!logic&&!!((a^b^v)&16);this.z=v===0;this.sf=!!(v&0x80000000);let q=v&255;q^=q>>4;q^=q>>2;q^=q>>1;this.pf=!(q&1);if(code!==0x3d)set(0,v);return}throw Error('Unsupported 32-bit operand opcode 0x'+code.toString(16));};};
