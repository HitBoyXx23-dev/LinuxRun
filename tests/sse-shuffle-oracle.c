#define main sqrt_oracle_main
#include "sse-sqrt-oracle.c"
#undef main
#include <stdlib.h>
typedef struct {uint64_t lo,hi;} vec;
#define SHUFFLE(op,imm) __asm__ volatile("movdqu %1, %%xmm0; movdqu %2, %%xmm1; " op " $%c3, %%xmm1, %%xmm0; movdqu %%xmm0, %0" \
 : "=m"(out):"m"(a),"m"(b),"i"(imm):"xmm0","xmm1")
#define CASE(I) case (I): \
 switch(op){ \
  case 0: SHUFFLE("shufps",I);break; \
  case 1: SHUFFLE("shufpd",I);break; \
  case 2: SHUFFLE("pshufd",I);break; \
  case 3: SHUFFLE("pshuflw",I);break; \
  default:SHUFFLE("pshufhw",I);break; \
 } break;
#define C4(B) CASE(B) CASE((B)+1) CASE((B)+2) CASE((B)+3)
#define C16(B) C4(B) C4((B)+4) C4((B)+8) C4((B)+12)
#define C64(B) C16(B) C16((B)+16) C16((B)+32) C16((B)+48)
static vec permute(unsigned op,unsigned imm,vec a,vec b){
 vec out;
 switch(imm){C64(0) C64(64) C64(128) C64(192) default:abort();}
 return out;
}
int main(void){
 unsigned mx=_mm_getcsr();
 _mm_setcsr(0x1f00);
 for(unsigned op=0;op<5;op++)for(unsigned imm=0;imm<256;imm++)for(unsigned i=0;i<16;i++){
  vec a={i?sample():0xa103a102a101a100ull,i?sample():0xa107a106a105a104ull};
  vec b={i?sample():0xb203b202b201b200ull,i?sample():0xb207b206b205b204ull};
  if(i==15)b=a;
  vec r=permute(op,imm,a,b);
  printf("%u %u %016" PRIx64 "%016" PRIx64 " %016" PRIx64 "%016" PRIx64 " %016" PRIx64 "%016" PRIx64 "\n",
   op,imm,a.hi,a.lo,b.hi,b.lo,r.hi,r.lo);
 }
 if(_mm_getcsr()!=0x1f00)return 1;
 _mm_setcsr(mx);return 0;
}
