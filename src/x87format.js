// Little-endian IEEE scalar <-> explicit-significand extended precision.
const INT=1n<<63n,SIGN=1n<<79n,MASK=(1n<<64n)-1n;
const INF=(0x7fffn<<64n)|INT,QUIET=INT>>1n,INDEFINITE=SIGN|INF|QUIET;
function classify(value){
 const exp=(value>>64n)&0x7fffn,sig=value&MASK;
 if(exp===0n){if(!sig)return 'zero';throw Error('Unsupported x87 extended denormal');}
 if(!(sig&INT))throw Error('Unsupported x87 encoding');
 if(exp!==0x7fffn)return 'finite';
 if(sig===INT)return 'infinity';
 return sig&QUIET?'qnan':'snan';
}
function roundShift(value,delta,mode,negative){
 if(delta<=0)return {value:value<<BigInt(-delta),inexact:false,increment:false};
 const shift=BigInt(delta),base=value>>shift,remainder=value&((1n<<shift)-1n),half=1n<<(shift-1n);
 const increment=!!remainder&&(mode===0?(remainder>half||(remainder===half&&!!(base&1n))):mode===1?negative:mode===2?!negative:false);
 return {value:base+BigInt(increment),inexact:!!remainder,increment};
}
function normalize(n,e){
 if(!n)return 0n;
 const negative=n<0n,value=negative?-n:n;
 const delta=value.toString(2).length-64;
 let result=roundShift(value,delta,0,negative).value;
 if(result>MASK){result>>=1n;e++;}
 const bias=e+delta+63+16383;
 if(bias<=0||bias>=32767)throw Error('Unsupported x87 exponent range');
 return (negative?SIGN:0n)|(BigInt(bias)<<64n)|result;
}
function decode(value){
 const exp=Number((value>>64n)&0x7fffn),sig=value&MASK;
 if(exp===0&&sig===0n)return [0n,0];
 if(exp===0||exp===32767||!(sig&INT))throw Error('Unsupported x87 special value');
 return [value&SIGN?-sig:sig,exp-16383-63];
}
// Round a finite rational to the x87 control-word precision in one step.
function roundRational(n,d,power,negative,control){
 const mode=(control>>>10)&3,precision=[24,0,53,64][(control>>>8)&3];
 if(!precision)throw Error('Reserved x87 precision mode');
 const sign=negative?SIGN:0n;
 if(!n)return {raw:sign,flags:0,increment:false};
 let top=n.toString(2).length-d.toString(2).length;
 if(top>=0?n<(d<<BigInt(top)):(n<<BigInt(-top))<d)top--;
 let exponent=power+top+16383;
 if(exponent<=0||exponent>=32767)throw Error('Unsupported x87 arithmetic exponent range');
 const shift=precision-1-top;
 const num=shift>=0?n<<BigInt(shift):n,den=shift<0?d<<BigInt(-shift):d;
 let v=num/den;const rem=num%den;
 const increment=!!rem&&(mode===0?(2n*rem>den||(2n*rem===den&&!!(v&1n))):mode===1?negative:mode===2?!negative:false);
 if(increment)v++;
 if(v===(1n<<BigInt(precision))){v>>=1n;exponent++;}
 if(exponent>=32767)throw Error('Unsupported x87 rounded overflow');
 return {raw:sign|(BigInt(exponent)<<64n)|(v<<BigInt(64-precision)),flags:rem?0x20:0,increment};
}
function binary(lhs,rhs,kind,cw){
 if(kind==='reverseSubtract'||kind==='reverseDivide'){
  [lhs,rhs]=[rhs,lhs];kind=kind==='reverseSubtract'?'subtract':'divide';
 }
 const left=classify(lhs),right=classify(rhs);
 const isNaN=kind=>kind==='qnan'||kind==='snan';
 const done=(raw,flags=0)=>({raw,flags,increment:false});
 if(isNaN(left)||isNaN(right)){
  let chosen;
  if(!isNaN(left))chosen=rhs;
  else if(!isNaN(right))chosen=lhs;
  else if(left!==right)chosen=left==='qnan'?lhs:rhs;
  else {
   const a=lhs&MASK,b=rhs&MASK;
   chosen=a>b?lhs:b>a?rhs:(lhs&rhs&SIGN)|(lhs&~SIGN);
  }
  return done(chosen|QUIET,left==='snan'||right==='snan'?1:0);
 }
 if(kind==='subtract')rhs^=SIGN;
 const neg=(lhs^rhs)&SIGN;
 if(kind==='divide'){
  if(left==='infinity')return right==='infinity'?done(INDEFINITE,1):done(neg|INF);
  if(right==='infinity')return done(neg);
  if(right==='zero')return left==='zero'?done(INDEFINITE,1):done(neg|INF,4);
 }else if(kind==='multiply'){
  if(left==='infinity'||right==='infinity')
   return left==='zero'||right==='zero'?done(INDEFINITE,1):done(neg|INF);
 }else if(left==='infinity'||right==='infinity'){
  if(left==='infinity'&&right==='infinity'&&neg)return done(INDEFINITE,1);
  return done(left==='infinity'?lhs:rhs);
 }
 const [a,e]=decode(lhs),[b,f]=decode(rhs);
 const negative=!!((lhs^rhs)&SIGN),abs=n=>n<0n?-n:n;
 if(kind==='multiply')return roundRational(abs(a*b),1n,e+f,negative,cw);
 if(kind==='divide'){
  return roundRational(abs(a),abs(b),e-f,negative,cw);
 }
 const min=Math.min(e,f),sum=(a<<BigInt(e-min))+(b<<BigInt(f-min));
 const sign=sum<0n||(!sum&&(!negative?!!(lhs&SIGN):((cw>>>10)&3)===1));
 return roundRational(abs(sum),1n,min,sign,cw);
}
function fromIEEE(raw,width){
 const mantissa=width===4?23:52,expBits=width===4?8:11,bias=(1<<(expBits-1))-1;
 const negative=!!(raw>>(BigInt(width*8)-1n)),digits=1n<<BigInt(mantissa);
 const exp=Number((raw>>BigInt(mantissa))&BigInt((1<<expBits)-1)),fraction=raw&(digits-1n);
 if(exp===(1<<expBits)-1)return (negative?SIGN:0n)|INF|(fraction<<BigInt(63-mantissa));
 if(!exp&&!fraction)return negative?SIGN:0n;
 const sig=exp?digits+fraction:fraction;
 return normalize(negative?-sig:sig,(exp||1)-bias-mantissa);
}
function toIEEE(value,width,mode){
 const mantissa=width===4?23:52,expBits=width===4?8:11,bias=(1<<(expBits-1))-1;
 const negative=!!(value&SIGN),sign=negative?1n<<BigInt(width*8-1):0n;
 const kind=classify(value);
 if(kind==='infinity'||kind==='qnan'||kind==='snan'){
  const fraction=(value&(INT-1n))>>BigInt(63-mantissa);
  return {raw:sign|(BigInt((1<<expBits)-1)<<BigInt(mantissa))|fraction|
    (kind==='snan'?1n<<BigInt(mantissa-1):0n),flags:kind==='snan'?1:0,increment:false};
 }
 const [n,e]=decode(value);
 if(!n)return {raw:sign,flags:0,increment:false};
 const magnitude=n<0n?-n:n,digits=1n<<BigInt(mantissa);
 let exponent=e+63+bias;
 const denormal=exponent<=0;
 const shift=denormal?1-bias-mantissa-e:63-mantissa;
 const rounded=roundShift(magnitude,shift,mode,negative);
 let result=rounded.value;
 if(denormal){exponent=result>=digits?1:0;}
 else if(result>=digits*2n){result>>=1n;exponent++;}
 if(exponent>=(1<<expBits)-1){
  const infinity=mode===0||(mode===1&&negative)||(mode===2&&!negative);
  const limit=BigInt((1<<expBits)-1)<<BigInt(mantissa);
  return {raw:sign|(infinity?limit:limit-1n),flags:0x28,increment:infinity};
 }
 // x87 checks tininess at destination precision before subnormal rounding.
 const tiny=denormal&&(e+63+bias<0||roundShift(magnitude,63-mantissa,mode,negative).value<digits*2n);
 const flags=rounded.inexact?(0x20|(tiny?0x10:0)):0;
 return {raw:sign|(BigInt(exponent)<<BigInt(mantissa))|(result&(digits-1n)),flags,increment:rounded.increment,tiny};
}
// FIST* uses the integer destination width, not x87 arithmetic precision.
function toInteger(value,width,mode){
 const bits=width*8,limit=1n<<BigInt(bits-1);
 const indefinite={raw:limit,flags:1,increment:false},kind=classify(value);
 if(kind!=='finite'&&kind!=='zero')return indefinite;
 const [n,e]=decode(value),negative=n<0n;
 const r=roundShift(negative?-n:n,-e,mode,negative);
 if(r.value>limit||(!negative&&r.value===limit))return indefinite;
 return {raw:BigInt.asUintN(bits,negative?-r.value:r.value),flags:r.inexact?0x20:0,increment:r.increment};
}
// Extended80 positive magnitude fields sort monotonically in the supported encodings.
function compare(lhs,rhs,ordered){
 const a=classify(lhs),b=classify(rhs);
 if(a==='qnan'||a==='snan'||b==='qnan'||b==='snan')
  return {relation:'unordered',flags:ordered||a==='snan'||b==='snan'?1:0};
 const as=!!(lhs&SIGN),bs=!!(rhs&SIGN),am=lhs&~SIGN,bm=rhs&~SIGN;
 const equal=lhs===rhs||(a==='zero'&&b==='zero');
 const less=as!==bs?as:as?am>bm:am<bm;
 return {relation:equal?'equal':less?'less':'greater',flags:0};
}
function unary(raw,op,cw){
 const result=(raw,flags=0,increment=false)=>({raw,flags,increment});
 const kind=classify(raw),mode=(cw>>>10)&3;
 if(kind==='qnan'||kind==='snan')return result(raw|QUIET,kind==='snan'?1:0);
 if(kind==='zero')return result(raw);
 const negative=!!(raw&SIGN);
 if(op==='sqrt'&&negative)return result(INDEFINITE,1);
 if(kind==='infinity')return result(raw);
 const [n,e]=decode(raw);
 if(op==='round'){
  if(e>=0)return result(raw);
  const r=roundShift(negative?-n:n,-e,mode,negative);
  return result(r.value?normalize(negative?-r.value:r.value,0):(negative?SIGN:0n),r.inexact?0x20:0,r.increment);
 }
 const precision=[24,0,53,64][(cw>>>8)&3];
 if(!precision)throw Error('Reserved x87 precision mode');
 let top=Math.floor((n.toString(2).length-1+e)/2);
 const scale=e-2*(top-precision+1);
 const numerator=scale>=0?n<<BigInt(scale):n,denominator=scale>=0?1n:1n<<BigInt(-scale);
 const scaled=numerator/denominator;
 let root=1n<<BigInt(Math.ceil(scaled.toString(2).length/2));
 for(;;){const next=(root+scaled/root)>>1n;if(next>=root)break;root=next;}
 const inexact=root*root*denominator!==numerator;
 const midpoint=(2n*root+1n)**2n*denominator,quad=4n*numerator;
 const increment=inexact&&(mode===2||(mode===0&&(quad>midpoint||(quad===midpoint&&!!(root&1n)))));
 if(increment)root++;
 if(root===(1n<<BigInt(precision))){root>>=1n;top++;}
 return result((BigInt(top+16383)<<64n)|(root<<BigInt(64-precision)),inexact?0x20:0,increment);
}
module.exports={unary,compare,toInteger,INT,SIGN,MASK,normalize,decode,classify,QUIET,binary,fromIEEE,toIEEE};

// Exact dyadic partial remainder. Large exponent gaps use the SDM's
// permitted N=63 reduction; native hosts may choose another chunk size.
module.exports.remainder=(lhs,rhs,nearest)=>{
 const l=classify(lhs),r=classify(rhs);
 if(l.endsWith('nan')||r.endsWith('nan'))return binary(lhs,rhs,'add',0x37f);
 if(l==='infinity'||r==='zero')return {raw:INDEFINITE,flags:1};
 if(l==='zero'||r==='infinity')return {raw:lhs,flags:0,quotient:0};
 const [a,e]=decode(lhs),[b,f]=decode(rhs),gap=e-f;
 if(gap < -1)return {raw:lhs,flags:0,quotient:0};
 const partial=gap>=64,shift=partial?gap-63:0,common=Math.min(e,f+shift);
 const av=(a<0n?-a:a)<<BigInt(e-common),bv=(b<0n?-b:b)<<BigInt(f+shift-common);
 let q=av/bv;const rem=av%bv;
 if(!partial&&nearest&&(rem*2n>bv||(rem*2n===bv&&(q&1n))))q++;
 const n=av-q*bv,raw=n===0n?lhs&SIGN:normalize(a<0n?-n:n,common);
 return {raw,flags:0,partial,quotient:Number(q&7n)};
};
