#define main sqrt_oracle_main
#include "sse-sqrt-oracle.c"
#undef main
#include <emmintrin.h>
#include <string.h>
static __m128i shift(unsigned op,__m128i a,__m128i b){
 switch(op){
  case 0xd1:return _mm_srl_epi16(a,b);
  case 0xd2:return _mm_srl_epi32(a,b);
  case 0xd3:return _mm_srl_epi64(a,b);
  case 0xe1:return _mm_sra_epi16(a,b);
  case 0xe2:return _mm_sra_epi32(a,b);
  case 0xf1:return _mm_sll_epi16(a,b);
  case 0xf2:return _mm_sll_epi32(a,b);
  default:return _mm_sll_epi64(a,b);
 }
}
int main(void){
 const unsigned ops[]={0xd1,0xd2,0xd3,0xe1,0xe2,0xf1,0xf2,0xf3};
 const uint64_t counts[]={0,1,7,8,15,16,17,31,32,33,63,64,65,127,128,255,UINT64_C(0x100000000),UINT64_MAX};
 for(size_t o=0;o<sizeof ops/sizeof *ops;o++)for(size_t j=0;j<sizeof counts/sizeof *counts;j++)for(unsigned i=0;i<64;i++){
   uint64_t av[2]={i?sample():UINT64_C(0x80000001fffe0001),i?sample():UINT64_C(0x800100008000ffff)};
   uint64_t bv[2]={counts[j],sample()},out[2];__m128i a,b;
   memcpy(&a,av,16);memcpy(&b,bv,16);
   __m128i v=shift(ops[o],a,b);memcpy(out,&v,16);
   printf("%02x %016" PRIx64 "%016" PRIx64 " %016" PRIx64 "%016" PRIx64 " %016" PRIx64 "%016" PRIx64 "\n",
          ops[o],av[1],av[0],bv[1],bv[0],out[1],out[0]);
 }
 return 0;
}
