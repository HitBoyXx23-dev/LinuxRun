// Legacy 66 0F SSE2 integer arithmetic. No floating-point or flag updates.
const sat={
 0xec:[8,true,false],0xed:[16,true,false],0xe8:[8,true,true],0xe9:[16,true,true],
 0xdc:[8,false,false],0xdd:[16,false,false],0xd8:[8,false,true],0xd9:[16,false,true]
};
const extra=new Set([0xe0,0xe3,0xd5,0xe5,0xe4,0xf4,0xf5,0xf6]);
exports.has=op=>Object.hasOwn(sat,op)||extra.has(op);
exports.run=(op,a,b,registerBits=128)=>{
 const u=BigInt.asUintN,s=BigInt.asIntN;
 let out=0n;
 const total=BigInt(registerBits);
 if(sat[op]){
  const [width,signed,subtract]=sat[op],w=BigInt(width);
  const limit=1n<<(signed?w-1n:w),lo=signed?-limit:0n,hi=limit-1n;
  const lane=signed?s:u;
  for(let i=0n;i<total;i+=w){
   const x=lane(width,a>>i),y=lane(width,b>>i),v=subtract?x-y:x+y;
   out|=u(width,v<lo?lo:v>hi?hi:v)<<i;
  }
 }else if(op===0xe0||op===0xe3){
  const width=op===0xe0?8:16,w=BigInt(width);
  for(let i=0n;i<total;i+=w)out|=((u(width,a>>i)+u(width,b>>i)+1n)>>1n)<<i;
 }else if(op===0xf4){
  for(let i=0n;i<total;i+=64n)out|=(u(32,a>>i)*u(32,b>>i))<<i;
 }else if(op===0xf5){
  for(let i=0n;i<total;i+=32n){
   const sum=s(16,a>>i)*s(16,b>>i)+s(16,a>>(i+16n))*s(16,b>>(i+16n));
   out|=u(32,sum)<<i;
  }
 }else if(op===0xf6){
  for(let i=0n;i<total;i+=64n){
   let sum=0n;
   for(let j=i;j<i+64n;j+=8n){
    const d=u(8,a>>j)-u(8,b>>j);
    sum+=d<0n?-d:d;
   }
   out|=sum<<i;
  }
 }else{
  const lane=op===0xe5?s:u;
  for(let i=0n;i<total;i+=16n){
   const prod=lane(16,a>>i)*lane(16,b>>i);
   out|=u(16,op===0xd5?prod:prod>>16n)<<i;
  }
 }
 return out;
};

const mmxMinMax={0xda:[8,false,false],0xde:[8,false,true],0xea:[16,true,false],0xee:[16,true,true]};
const mmxArithmetic=new Set([0xd4,0xe0,0xe3,0xe4,0xf4,0xf6,0xfb]);
exports.hasMmx=op=>Object.hasOwn(mmxMinMax,op)||mmxArithmetic.has(op);
exports.runMmx=(op,a,b)=>{
 if(op===0xd4||op===0xfb)return BigInt.asUintN(64,op===0xd4?a+b:a-b);
 const spec=mmxMinMax[op];
 if(!spec)return exports.run(op,a,b,64);
 const [width,signed,max]=spec,w=BigInt(width),lane=signed?BigInt.asIntN:BigInt.asUintN;
 let out=0n;
 for(let i=0n;i<64n;i+=w){const x=lane(width,a>>i),y=lane(width,b>>i);out|=BigInt.asUintN(width,(max?x>y:x<y)?x:y)<<i;}
 return out;
};
