// Basic IEEE binary32/64 SSE operations, with MXCSR-directed rounding.
// Keep the exact dyadic/rational value in integers until one final rounding.
const precision=0x20,underflow=0x10,overflow=8,divideZero=4,denormal=2,invalid=1;
const bitLength=x=>x.toString(2).length;
function layout(width){
 const m=width===32?23:52,bias=width===32?127:1023;
 return {m,bias,M:BigInt(m),base:1n<<BigInt(m),sign:1n<<BigInt(width-1),emax:2*bias+1};
}
function unpack(raw,l,mx){
 const exponent=Number((raw>>l.M)&BigInt(l.emax)),fraction=raw&(l.base-1n),negative=!!(raw&l.sign);
 if(exponent===l.emax)return {special:fraction?'nan':'inf',negative,signaling:!!fraction&&!(fraction&(l.base>>1n)),raw,flags:0};
 if(!exponent&&(mx&0x40))return {n:0n,e:0,negative,flags:0};
 return {n:fraction+(exponent?l.base:0n),e:(exponent||1)-l.bias-l.m,negative,flags:!exponent&&fraction?denormal:0};
}
function rounded(n,d,power,negative,l,mx,widthConvert=false){
 const sign=negative?l.sign:0n,mode=(mx>>>13)&3,emin=1-l.bias;
 if(!n)return {raw:sign,flags:0};
 let top=bitLength(n)-bitLength(d);
 if(top>=0?n<(d<<BigInt(top)):(n<<BigInt(-top))<d)top--;
 let actual=power+top;
 const subnormal=actual<emin, unit=Math.max(actual,emin)-l.m, scale=power-unit;
 const numerator=scale>=0?n<<BigInt(scale):n, denominator=scale<0?d<<BigInt(-scale):d;
 let result=numerator/denominator;const residue=numerator%denominator;
 const increment=residue!==0n&&(mode===0?(residue*2n>denominator||(residue*2n===denominator&&!!(result&1n))):mode===1?negative:mode===2?!negative:false);
 if(increment)result++;
 if(!subnormal&&result>=l.base*2n){result>>=1n;actual++;}
 if(actual>l.bias){
  const inf=mode===0||(mode===1&&negative)||(mode===2&&!negative);
  return {raw:sign|(inf?(BigInt(l.emax)<<l.M):((BigInt(l.emax-1)<<l.M)|(l.base-1n))),flags:overflow|(widthConvert&&!(mx&0x400)?0:precision)};
 }
 const exponent=subnormal?(result>=l.base?1:0):actual+l.bias;
 let tiny=subnormal&&exponent===0;
 if(widthConvert&&subnormal){
  tiny=true;
  if(actual===emin-1){
   const unbounded=2n*numerator/denominator,r=2n*numerator%denominator;
   const inc=r!==0n&&(mode===0?(2n*r>denominator||(2n*r===denominator&&!!(unbounded&1n))):mode===1?negative:mode===2?!negative:false);
   tiny=unbounded+BigInt(inc)<2n*l.base;
  }
 }
 if((mx&0x8000)&&tiny&&(!widthConvert||!!(mx&0x800))&&(widthConvert||result!==0n))return {raw:sign,flags:underflow|precision};
 const flags=tiny&&widthConvert&&!(mx&0x800)?underflow:(residue?precision:0)|(tiny&&residue?underflow:0);
 return {raw:sign|(BigInt(exponent)<<l.M)|(result&(l.base-1n)),flags};
}
// Integer square root of an exactly scaled binary operand. For binary32 and
// binary64, every nonzero representable input produces a normal square root.
function sqrt(b,l,mx){
 if(b.special==='nan')return {raw:b.raw|(l.base>>1n),flags:b.signaling?invalid:0};
 const inf=BigInt(l.emax)<<l.M;
 if(!b.special&&!b.n)return {raw:b.negative?l.sign:0n,flags:0};
 if(b.negative)return {raw:l.sign|inf|(l.base>>1n),flags:invalid};
 if(b.special)return {raw:inf,flags:0};
 let exponent=Math.floor((bitLength(b.n)-1+b.e)/2);
 const radicand=b.n<<BigInt(b.e-2*(exponent-l.m));
 let value=1n<<BigInt(Math.ceil(bitLength(radicand)/2));
 for(;;){const next=(value+radicand/value)>>1n;if(next>=value)break;value=next;}
 const inexact=value*value!==radicand,mode=(mx>>>13)&3;
 const twice=2n*value+1n;
 if(inexact&&(mode===2||(mode===0&&4n*radicand>twice*twice)))value++;
 if(value===2n*l.base){value>>=1n;exponent++;}
 return {raw:(BigInt(exponent+l.bias)<<l.M)|(value&(l.base-1n)),flags:b.flags|(inexact?precision:0)};
}
function minmax(lhs,rhs,width,maximum,mx){
 const l=layout(width),a=unpack(lhs,l,mx),b=unpack(rhs,l,mx);
 const zero=x=>!x.special&&x.n===0n;
 const effective=(raw,x)=>zero(x)?(x.negative?l.sign:0n):raw;
 const x=effective(lhs,a),y=effective(rhs,b);
 // The second operand wins on unordered comparisons, even SNaN
 // without quieting. MIN/MAX signal invalid for QNaN as well.
 if(a.special==='nan'||b.special==='nan')return {raw:y,flags:invalid};
 const flags=a.flags|b.flags;
 if(x===y||(zero(a)&&zero(b)))return {raw:y,flags};
 const sx=(x&l.sign)!==0n,sy=(y&l.sign)!==0n;
 const less=sx!==sy?sx:sx?x>y:x<y;
 return {raw:less!==maximum?x:y,flags};
}
function arithmetic(lhs,rhs,width,op,mx){
 if(op===0x5d||op===0x5f)return minmax(lhs,rhs,width,op===0x5f,mx);
 const l=layout(width),a=unpack(lhs,l,mx),b=unpack(rhs,l,mx);
 if(op===0x51)return sqrt(b,l,mx);
 const flags=a.flags|b.flags,inf=BigInt(l.emax)<<l.M,neg=a.negative!==b.negative;
 const infinity=negative=>(negative?l.sign:0n)|inf;
 const indefinite=()=>({raw:l.sign|inf|(l.base>>1n),flags:invalid});
 if(a.special==='nan'||b.special==='nan'){
  const chosen=a.special==='nan'?a:b;
  return {raw:chosen.raw|(l.base>>1n),flags:a.signaling||b.signaling?invalid:0};
 }
 if(op===0x5e&&!b.special&&b.n===0n){
  if(!a.special&&a.n===0n)return indefinite();
  return {raw:infinity(neg),flags:a.special==='inf'?0:divideZero};
 }
 if(a.special==='inf'||b.special==='inf'){
  if(op===0x59){
   if((!a.special&&!a.n)||(!b.special&&!b.n))return indefinite();
   return {raw:infinity(neg),flags};
  }
  if(op===0x5e){
   if(a.special&&b.special)return indefinite();
   return {raw:a.special?infinity(neg):(neg?l.sign:0n),flags};
  }
  const bNegative=b.negative!==(op===0x5c);
  if(a.special&&b.special&&a.negative!==bNegative)return indefinite();
  return {raw:infinity(a.special?a.negative:bNegative),flags};
 }
 let result;
 if(op===0x59)result=rounded(a.n*b.n,1n,a.e+b.e,a.negative!==b.negative,l,mx);
 else if(op===0x5e)result=rounded(a.n,b.n,a.e-b.e,neg,l,mx);else{
  const bNegative=b.negative!==(op===0x5c),e=Math.min(a.e,b.e);
  const sum=((a.negative?-a.n:a.n)<<BigInt(a.e-e))+((bNegative?-b.n:b.n)<<BigInt(b.e-e));
  const neg=sum<0n||(sum===0n&&(a.negative===bNegative?a.negative:((mx>>>13)&3)===1));
  result=rounded(sum<0n?-sum:sum,1n,e,neg,l,mx);
 }
 result.flags|=flags;return result;
}
function compare(lhs,rhs,width,ordered,mx){
 const l=layout(width),a=unpack(lhs,l,mx),b=unpack(rhs,l,mx);
 if(a.special==='nan'||b.special==='nan')
  return {eflags:0x45,flags:ordered||a.signaling||b.signaling?invalid:0};
 const magnitude=~l.sign, x=a.n===0n?0n:lhs&magnitude, y=b.n===0n?0n:rhs&magnitude;
 const equal=x===y&&(!x||a.negative===b.negative);
 const less=a.negative!==b.negative?a.negative:a.negative?x>y:x<y;
 return {eflags:equal?0x40:less?1:0,flags:a.flags|b.flags};
}
module.exports=arithmetic;
module.exports.compare=compare;

// Signed destination with the architectural integer-indefinite value on
// invalid input. Apply rounding before checking the signed range.
function toInteger(src,width,intBits,truncate,mx){
 const x=unpack(src,layout(width),mx),limit=1n<<BigInt(intBits-1);
 const indefinite={raw:limit,flags:invalid};
 if(x.special)return indefinite;
 if(!x.n)return {raw:0n,flags:0};
 let magnitude, inexact=false;
 if(x.e>=0)magnitude=x.n<<BigInt(x.e);
 else {
  const denominator=1n<<BigInt(-x.e);
  magnitude=x.n/denominator;
  const residue=x.n%denominator,mode=truncate?3:(mx>>>13)&3;
  inexact=residue!==0n;
  if(inexact&&(mode===0?(2n*residue>denominator||(2n*residue===denominator&&!!(magnitude&1n))):mode===1?x.negative:mode===2?!x.negative:false))magnitude++;
 }
 if(magnitude>limit||(!x.negative&&magnitude===limit))return indefinite;
 return {raw:BigInt.asUintN(intBits,x.negative?-magnitude:magnitude),flags:inexact?precision:0};
}
module.exports.toInteger=toInteger;

function fromInteger(src,intBits,width,mx){
 const value=BigInt.asIntN(intBits,src),negative=value<0n;
 return rounded(negative?-value:value,1n,0,negative,layout(width),mx);
}
module.exports.fromInteger=fromInteger;

function convertWidth(raw,srcWidth,dstWidth,mx){
 const src=layout(srcWidth),dst=layout(dstWidth),x=unpack(raw,src,mx);
 if(x.special){
  const sign=x.negative?dst.sign:0n,inf=BigInt(dst.emax)<<dst.M;
  if(x.special==='inf')return {raw:sign|inf,flags:0};
  const payload=raw&(src.base-1n),shift=dst.M-src.M;
  return {raw:sign|inf|(dst.base>>1n)|(shift<0n?payload>>-shift:payload<<shift),flags:x.signaling?invalid:0};
 }
 const out=rounded(x.n,1n,x.e,x.negative,dst,mx,true);
 out.flags|=x.flags;
 return out;
}
module.exports.convertWidth=convertWidth;
