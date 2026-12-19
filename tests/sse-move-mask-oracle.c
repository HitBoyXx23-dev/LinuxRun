#define main sqrt_oracle_main
#include "sse-sqrt-oracle.c"
#undef main
#include <emmintrin.h>
#include <string.h>
typedef struct{uint64_t lo,hi;} vec;
#define INPUT(op,x) __asm__ volatile(op " %1, %%xmm0; movdqu %%xmm0, %0" : "=m"(out) : "r"(x) : "xmm0")
#define OUTPUT(op,value) __asm__ volatile("movdqu %1, %%xmm0; " op " %%xmm0, %0" : "=r"(value) : "m"(src) : "xmm0")
#define REGQ(bytes) __asm__ volatile("movdqu %1, %%xmm0; pcmpeqb %%xmm1, %%xmm1; .byte " bytes "; movdqu %%xmm1, %0" : "=m"(out) : "m"(src) : "xmm0","xmm1")
int main(void){
 unsigned mx=_mm_getcsr();
 _mm_setcsr(0x1f00);
 for(unsigned i=0;i<1024;i++){
  vec src={sample(),sample()},out;
  uint32_t d;uint64_t q;
  INPUT("movd",(uint32_t)src.lo);
  printf("g32 %016" PRIx64 " %016" PRIx64 "%016" PRIx64 "\n",src.lo,out.hi,out.lo);
  INPUT("movq",src.lo);
  printf("g64 %016" PRIx64 " %016" PRIx64 "%016" PRIx64 "\n",src.lo,out.hi,out.lo);
  OUTPUT("movd",d);
  OUTPUT("movq",q);
  printf("x32 %016" PRIx64 "%016" PRIx64 " %08" PRIx32 "\n",src.hi,src.lo,d);
  printf("x64 %016" PRIx64 "%016" PRIx64 " %016" PRIx64 "\n",src.hi,src.lo,q);
  REGQ("0xf3,0x0f,0x7e,0xc8");
  printf("qload %016" PRIx64 "%016" PRIx64 " %016" PRIx64 "%016" PRIx64 "\n",src.hi,src.lo,out.hi,out.lo);
  REGQ("0x66,0x0f,0xd6,0xc1");
  printf("qstore %016" PRIx64 "%016" PRIx64 " %016" PRIx64 "%016" PRIx64 "\n",src.hi,src.lo,out.hi,out.lo);
 }
 for(unsigned m=0;m<65536;m++){
  uint8_t bytes[16]; for(unsigned i=0;i<16;i++)bytes[i]=(uint8_t)(((m*37u+i*13u)&127u)|(((m>>i)&1u)<<7));
  __m128i x;vec words;memcpy(&x,bytes,16);memcpy(&words,bytes,16);
  printf("mask %016" PRIx64 "%016" PRIx64 " %x %x %x\n",words.hi,words.lo,
    (unsigned)_mm_movemask_ps(_mm_castsi128_ps(x)),(unsigned)_mm_movemask_pd(_mm_castsi128_pd(x)),(unsigned)_mm_movemask_epi8(x));
 }
 if(_mm_getcsr()!=0x1f00)return 1;
 _mm_setcsr(mx);return 0;
}
