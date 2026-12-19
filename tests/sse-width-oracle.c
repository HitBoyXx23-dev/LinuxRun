#define main sqrt_oracle_main
#include "sse-sqrt-oracle.c"
#undef main
#include <math.h>
#include <string.h>
typedef struct { uint64_t lo,hi; } vec;
#define CVT(op) __asm__ volatile("movdqu %1, %%xmm0; movdqu %2, %%xmm1; " op " %%xmm0, %%xmm1; movdqu %%xmm1, %0" \
 : "=m"(out):"m"(src),"m"(dst):"xmm0","xmm1")
static uint64_t raw64(double v){uint64_t u;memcpy(&u,&v,8);return u;}
int main(void){
 unsigned origin=_mm_getcsr();
 uint64_t special[]={raw64(0x1p-126-0x1p-150),raw64(0x1p-126-0x1p-151),raw64(0x1p-149),raw64(0x1p-150),
   raw64(0x1p128),raw64(0x1.ffffffp127),raw64(0x1.fffffep127),0x7ff0000000000001ull,0x7ff8000000000001ull};
 size_t n=sizeof f32/sizeof *f32, ns=sizeof special/sizeof *special;
 for(unsigned op=0;op<4;op++)for(unsigned rc=0;rc<4;rc++)for(unsigned env=0;env<4;env++)for(unsigned i=0;i<280;i++){
  unsigned mx=0x1f80|(rc<<13)|(env&1?0x40:0)|(env&2?0x8000:0);
  vec src={sample(),sample()},dst={sample(),sample()},out;
  if(i<2*(n+ns)){
    unsigned k=i%(n+ns); uint64_t sign=i>=n+ns?UINT64_C(1)<<63:0;
    if(op&1){src.lo=(k<n?f64[k]:special[k-n])^sign;src.hi=(k==0?f64[n-1]:src.lo)^sign;}
    else src.lo=((uint64_t)(f32[(k+1)%n]^(uint32_t)(sign>>32))<<32)|(f32[k%n]^(uint32_t)(sign>>32));
  }
  _mm_setcsr(mx);
  switch(op){
    case 0: CVT("cvtps2pd");break;
    case 1: CVT("cvtpd2ps");break;
    case 2: CVT("cvtss2sd");break;
    default:CVT("cvtsd2ss");break;
  }
  printf("%u %x %016" PRIx64 "%016" PRIx64 " %016" PRIx64 "%016" PRIx64
    " %016" PRIx64 "%016" PRIx64 " %x\n",op,mx,src.hi,src.lo,dst.hi,dst.lo,out.hi,out.lo,_mm_getcsr());
 }
 _mm_setcsr(origin);
 return 0;
}
