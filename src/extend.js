const legacyEnv=require('./x87legacy');
const x87Bus=require('./x87bus');
const x87Stack=require('./x87stack');
const condition=require('./condition');
const x87env=require('./x87env');
const {decode32,check32}=require('./realaddr');
// Original real-mode decoder extension. No external emulator.
module.exports=function(CPU){
const old=CPU.prototype.step;
CPU.prototype.step=function(){
 const start=this.ip; let op=this.byte(),seg=null,addressWide=false,envWide=false; const prefixes={38:'es',46:'cs',54:'ss',62:'ds',100:'fs',101:'gs'};
 let prefixCount=0; while(prefixes[op]||op===0x67||(op===0x66&&this.mem[this.addr(this.cs,this.ip)]===0xd9)){if(++prefixCount>=15)throw Error("Too many segment prefixes");if(op===0x67)addressWide=true;else if(op===0x66)envWide=true;else seg=prefixes[op];op=this.byte();}
 const mask=w=>w===8?255:65535;
 const reg=(i,w)=>w===8?this.get8(i):this.r[i];
 const put=(i,w,v)=>w===8?this.set8(i,v):this.r[i]=v;
 const imm=w=>w===8?this.byte():this.word();
 const signed=v=>v<128?v:v-256;
 const decode=w=>{let m=this.byte(),mode=m>>6,i=m&7,r=(m>>3)&7;if(mode===3)return {r,get:()=>reg(i,w),set:v=>put(i,w,v)};
 if(addressWide){
  const {off,seg:segment}=decode32(this,m,seg);
  const a=()=>{check32(off,w===16?2:1);return this.addr(segment,off);};
  return {r,off,segment,get:()=>w===16?(this.mem[a()]|this.mem[this.addr(segment,off+1)]<<8):this.mem[a()],
    set:v=>{this.mem[a()]=v;if(w===16)this.mem[this.addr(segment,off+1)]=v>>8;}};
 }
 let b=this.r[3],p=this.r[5],s=this.r[6],d=this.r[7];let off=[b+s,b+d,p+s,p+d,s,d,p,b][i];let ss=[2,3,6].includes(i);if(mode===0&&i===6){off=this.word();ss=false;}else if(mode===1)off+=signed(this.byte());else if(mode===2)off+=this.word();let segment=this[seg||(ss?'ss':'ds')]||0;off&=65535;let a=this.addr(segment,off),a2=this.addr(segment,off+1);return {r,off,segment,get:()=>this.mem[a]|(w===16?this.mem[a2]<<8:0),set:v=>{this.mem[a]=v;if(w===16)this.mem[a2]=v>>8;}};};
 const alu=(k,a,b,w)=>{let m=mask(w),sign=(m+1)>>1,c=this.cf?1:0,raw,sub=false,logic=false;switch(k){case 0:raw=a+b;break;case 1:raw=a|b;logic=true;break;case 2:raw=a+b+c;break;case 3:raw=a-b-c;sub=true;break;case 4:raw=a&b;logic=true;break;case 5:case 7:raw=a-b;sub=true;break;case 6:raw=a^b;logic=true;break;}let v=raw&m;this.cf=logic?false:raw<0||raw>m;this.of=logic?false:!!((sub?(a^b):~(a^b))&(a^v)&sign);this.af=logic?false:!!((a^b^v)&16);this.z=v===0;this.sf=!!(v&sign);let q=v&255;q^=q>>4;q^=q>>2;q^=q>>1;this.pf=!(q&1);return v;};
 if(op===0x0f){
  const ext=this.byte();
  if(ext>=0x40&&ext<=0x4f){
   const operand=decode(16),value=operand.get();
   if(condition(this,ext))put(operand.r,16,value);
   return;
  }
  this.ip=start;return old.call(this);
 }
 if(op<0x40&&(op&7)<=5){let k=op>>3,w=op&1?16:8;if((op&7)>=4){let v=alu(k,reg(0,w),imm(w),w);if(k!==7)put(0,w,v);}else{let x=decode(w),reverse=!!(op&2),a=reverse?reg(x.r,w):x.get(),b=reverse?x.get():reg(x.r,w),v=alu(k,a,b,w);if(k!==7){if(reverse)put(x.r,w,v);else x.set(v);}}return;}
 if(op>=0x40&&op<=0x4f){let i=op&7,c=this.cf;put(i,16,alu(op<0x48?0:5,reg(i,16),1,16));this.cf=c;return;}
 if(op>=0x70&&op<=0x7f){let v=this.byte(),f=[!!this.of,this.cf,this.z,this.cf||this.z,!!this.sf,!!this.pf,!!this.sf!==!!this.of,this.z||!!this.sf!==!!this.of];if(f[(op&15)>>1]!==!!(op&1))this.rel(v);return;}
 if(op>=0x88&&op<=0x8b){let w=op&1?16:8,x=decode(w);if(op&2)put(x.r,w,x.get());else x.set(reg(x.r,w));return;}
 if([0x80,0x81,0x83].includes(op)){let w=op===0x80?8:16,x=decode(w),b=op===0x83?signed(this.byte())&65535:imm(w),v=alu(x.r,x.get(),b,w);if(x.r!==7)x.set(v);return;}
 if(op===0xc6||op===0xc7){let w=op&1?16:8,x=decode(w);if(x.r)throw Error('Invalid MOV group');x.set(imm(w));return;}
 if(op===0x8c||op===0x8e){let x=decode(16),name=['es','cs','ss','ds','fs','gs'][x.r];if(!name||(op===0x8e&&name==='cs'))throw Error('Invalid segment move');if(op===0x8c)x.set(this[name]||0);else{this[name]=x.get();if(name==='ss')this.irqShadow=1;}return;}
 if(op===0x8d){let x=decode(16);if(x.off===undefined)throw Error('Invalid LEA');this.r[x.r]=x.off;return;}
 if(op===0x84||op===0x85){let w=op&1?16:8,x=decode(w);alu(4,x.get(),reg(x.r,w),w);return;}
 if(op>=0xa0&&op<=0xa3){let w=op&1?16:8,off=addressWide?(this.word()|(this.word()<<16))>>>0:this.word(),s=this[seg||'ds'];if(addressWide)check32(off,w===16?2:1);const a=this.addr(s,off),b=this.addr(s,off+1);if(op&2){let v=reg(0,w);this.mem[a]=v;if(w===16)this.mem[b]=v>>8;}else put(0,w,this.mem[a]|(w===16?this.mem[b]<<8:0));return;}
 // Real-mode exchange, indirect control transfers and far pointer loads.
 if(op===0x86||op===0x87){let w=op&1?16:8,x=decode(w),v=x.get();x.set(reg(x.r,w));put(x.r,w,v);return;}
 if(op>=0x91&&op<=0x97){let i=op&7,v=this.r[i];this.r[i]=this.r[0];this.r[0]=v;return;}
 if(op===0x8f){let x=decode(16);if(x.r!==0)throw Error('Invalid POP group');x.set(this.pop());return;}
 if(op===0xfe||op===0xff){let w=op===0xfe?8:16,x=decode(w);if(x.r<2){let c=this.cf;x.set(alu(x.r?5:0,x.get(),1,w));this.cf=c;return;}if(op===0xff){let v=x.get();if(x.r===2){this.push(this.ip);this.ip=v;return;}if(x.r===4){this.ip=v;return;}if(x.r===6){this.push(v);return;}}throw Error('Unsupported FE/FF group '+x.r);}
 if(op===0xc2||op===0xca){let n=this.word();this.ip=this.pop();if(op===0xca)this.cs=this.pop();this.r[4]+=n;return;}
 if(op===0xcb){this.ip=this.pop();this.cs=this.pop();return;}
 if(op===0x9a){let ip=this.word(),cs=this.word();this.push(this.cs);this.push(this.ip);this.cs=cs;this.ip=ip;return;}
 if(op===0xc9){this.r[4]=this.r[5];this.r[5]=this.pop();return;}
 // Shift/rotate groups, including immediate and CL counts.
 if([0xc0,0xc1,0xd0,0xd1,0xd2,0xd3].includes(op)){
  const w=op&1?16:8,x=decode(w),m=mask(w),sign=(m+1)>>1;
  let count=(op<0xd0?this.byte():op<0xd2?1:this.get8(1))&31,k=x.r,v=x.get(),original=v;
  if(k<2)count%=w;else if(k<4)count%=w+1;if(!count)return;
  for(let j=0;j<count;j++){let c=!!this.cf;if(k===0||k===2||k===4||k===6){this.cf=!!(v&sign);v=((v<<1)|(k===0?+this.cf:k===2?+c:0))&m;}else{this.cf=!!(v&1);v=(v>>>1)|(k===1?(this.cf?sign:0):k===3?(c?sign:0):k===7?v&sign:0);}}
  if(count===1)this.of=k===0||k===2||k===4||k===6?!!(v&sign)!==this.cf:k===1||k===3?!!(v&sign)!==!!(v&(sign>>1)):k===5?!!(original&sign):false;
  if(k>=4){this.z=v===0;this.sf=!!(v&sign);let q=v&255;q^=q>>4;q^=q>>2;q^=q>>1;this.pf=!(q&1);}x.set(v);return;
 }
 if(op===0xa8||op===0xa9){let w=op&1?16:8;alu(4,reg(0,w),imm(w),w);return;}
 if(op===0xe0||op===0xe1||op===0xe3){let d=this.byte();if(op===0xe3){if(!this.r[1])this.rel(d);}else{this.r[1]--;if(this.r[1]&&this.z===(op===0xe1))this.rel(d);}return;}
 // Group 3 unary arithmetic and multiplication (real mode).
 if(op===0xf6||op===0xf7){let w=op&1?16:8,x=decode(w),v=x.get(),m=mask(w),k=x.r;
 if(k===0){alu(4,v,imm(w),w);return;}
 if(k===2){x.set(~v&m);return;}
 if(k===3){x.set(alu(5,0,v,w));return;}
 if(k===4||k===5){let a=reg(0,w),sign=(m+1)/2;let signedN=n=>n>=sign?n-m-1:n;let product=k===4?a*v:signedN(a)*signedN(v);if(w===8)this.r[0]=product;else{this.r[0]=product;this.r[2]=Math.floor(product/65536);}this.cf=this.of=k===4?product>m:product< -sign||product>=sign;return;}
 if(k===6||k===7){let sign=(m+1)/2,base=m+1,dividend=w===8?this.r[0]:this.r[2]*65536+this.r[0],divisor=v;if(k===7){if(dividend>=base*base/2)dividend-=base*base;if(v>=sign)divisor-=base;}let q=Math.trunc(dividend/divisor);if(!divisor||q<(k===7?-sign:0)||q>(k===7?sign-1:m)){this.ip=start;this.realInterrupt(0);return;}let rem=dividend%divisor;if(w===8){this.set8(0,q);this.set8(4,rem);}else{this.r[0]=q;this.r[2]=rem;}return;}
 throw Error('Invalid group 3 opcode');}
 if(op===0x9b){const vector=x87env.waitVector(this);if(vector){this.ip=start;this.realInterrupt(vector);}return;}
 if([0xd8,0xd9,0xda,0xdb,0xdc,0xdd,0xde,0xdf].includes(op)){
  if(this.cr?.[0]&12){this.ip=start;this.realInterrupt(7);return;}
  const rewind=this.ip,modrm=this.byte(),envKind=op===0xd9?legacyEnv.kind(op,modrm):0;
  if(envWide&&!envKind){this.ip=start;return old.call(this);}
  if(envKind===22||envKind===20&&!x87env.pending(this)){
   this.ip=rewind;const x=decode(16);
   check32(x.off,legacyEnv.size(envWide,envKind));
   legacyEnv.run(this,envKind,envWide,x87Bus(this,i=>this.addr(x.segment,x.off+i)),true);
   return;
  }
  if(!x87env.noWait(op,modrm)&&x87env.pending(this)){const vector=x87env.defer(this);this.ip=start;this.realInterrupt(vector);return;}
 if(op===0xdb&&modrm===0xe2){x87env.clear(this);return;}
 if(op===0xdb&&modrm===0xe3){x87env.reset(this);return;}
  if(op===0xdf&&modrm===0xe0){this.r[0]=x87env.word(this,false);return;}
  if(modrm>=192){
   if(x87Stack(this,op,modrm))return;
   throw Error('Unsupported real-mode x87 '+op.toString(16)+' operation');
  }
  this.ip=rewind;const x=decode(16),spec=x87Stack.memory(op,(modrm>>>3)&7);
  if(spec){
   check32(x.off,spec.width);
   if(x87Stack(this,op,modrm,x87Bus(this,i=>this.addr(x.segment,x.off+i))))return;
  }
  if((op!==0xd9&&op!==0xdd)||x.r!==7)throw Error('Unsupported real-mode x87 '+op.toString(16)+' operation');
  x.set(x87env.word(this,op===0xd9));return;
 }
 if(op===0x98){this.r[0]=signed(this.get8(0));return;}
 if(op===0x99){this.r[2]=this.r[0]&0x8000?65535:0;return;}
 if(seg||addressWide)throw Error('Unsupported real-mode prefixed opcode '+op.toString(16));this.ip=start;return old.call(this);
};};
