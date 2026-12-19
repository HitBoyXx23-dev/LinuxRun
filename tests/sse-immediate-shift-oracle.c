#define main sqrt_oracle_main
#include "sse-sqrt-oracle.c"
#undef main
#include <stdlib.h>
typedef struct {uint64_t lo,hi;} vec;
/* Execute the exact legacy encoding, including REX.R (ignored for /digit)
   and REX.B (extends r/m to xmm8), for every unsigned immediate. */
#define SHIFT(E,M,I) __asm__ volatile("movdqu %1, %%xmm8; .byte 0x66,0x45,0x0f," #E "," #M ",%c2; movdqu %%xmm8,%0" \
 : "=m"(out):"m"(in),"i"(I):"xmm8")
#define CASE(I) case (I): \
 switch(op){ \
  case 0:SHIFT(0x71,0xd0,I);break; \
  case 1:SHIFT(0x71,0xe0,I);break; \
  case 2:SHIFT(0x71,0xf0,I);break; \
  case 3:SHIFT(0x72,0xd0,I);break; \
  case 4:SHIFT(0x72,0xe0,I);break; \
  case 5:SHIFT(0x72,0xf0,I);break; \
  case 6:SHIFT(0x73,0xd0,I);break; \
  case 7:SHIFT(0x73,0xd8,I);break; \
  case 8:SHIFT(0x73,0xf0,I);break; \
  default:SHIFT(0x73,0xf8,I);break; \
 } break;
#define C4(B) CASE(B) CASE((B)+1) CASE((B)+2) CASE((B)+3)
#define C16(B) C4(B) C4((B)+4) C4((B)+8) C4((B)+12)
#define C64(B) C16(B) C16((B)+16) C16((B)+32) C16((B)+48)
static vec shift(unsigned op,unsigned imm,vec in){
 vec out;
 switch(imm){C64(0) C64(64) C64(128) C64(192) default:abort();}
 return out;
}
int main(void){
 const vec fixed[]={
  {0,0},{UINT64_MAX,UINT64_MAX},{0xaaff00ff55ff00ffull,0x005500aaff55ffaaull},
  {0x8000800080008000ull,0x8000000000000000ull},{0x0807060504030201ull,0x100f0e0d0c0b0a09ull}
 };
 unsigned mx=_mm_getcsr();
 _mm_setcsr(0x1f00);
 for(unsigned op=0;op<10;op++)for(unsigned i=0;i<16;i++){
  vec a=i<sizeof(fixed)/sizeof(*fixed)?fixed[i]:(vec){sample(),sample()};
  for(unsigned imm=0;imm<256;imm++){
   vec r=shift(op,imm,a);
   printf("%u %u %u %016" PRIx64 "%016" PRIx64 " %016" PRIx64 "%016" PRIx64 "\n",
    op,i,imm,a.hi,a.lo,r.hi,r.lo);
  }
 }
 if(_mm_getcsr()!=0x1f00)return 1;
 _mm_setcsr(mx);return 0;
}
