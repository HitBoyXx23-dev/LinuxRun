/* Native PINSRW/PEXTRW and non-temporal 128-bit stores. */
#include <emmintrin.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include <stdlib.h>
static uint32_t prng=0xa8be561cu;
static uint32_t sample(void){prng^=prng<<13;prng^=prng>>17;prng^=prng<<5;return prng;}
static void hex(const void *src,unsigned len){
 const unsigned char *b=src;
 for(unsigned i=0;i<len;i++)printf("%02x",b[i]);
}
#define I(k) case k:return _mm_insert_epi16(a,(int)b,k)
static __m128i insert(__m128i a,uint32_t b,unsigned lane){
 switch(lane){I(0);I(1);I(2);I(3);I(4);I(5);I(6);I(7);default:abort();}
}
#define X(k) case k:return (uint32_t)_mm_extract_epi16(a,k)
static uint32_t extract(__m128i a,unsigned lane){
 switch(lane){X(0);X(1);X(2);X(3);X(4);X(5);X(6);X(7);default:abort();}
}
int main(void){
 for(unsigned n=0;n<256;n++){
  unsigned char content[16],result[16];__m128i x;
  for(unsigned k=0;k<16;k++)content[k]=(unsigned char)sample();
  const uint32_t low=sample();
  memcpy(&x,content,16);
  const __m128i after=insert(x,low,n&7);
  memcpy(result,&after,16);
  printf("W %u %08x ",n,low);hex(content,16);putchar(' ');hex(result,16);
  printf(" %04x\n",extract(x,n&7));
 }
 for(unsigned op=0;op<3;op++)for(unsigned n=0;n<128;n++){
  _Alignas(16) unsigned char block[48];
  unsigned char data[16];__m128i src;
  memset(block,0x5a,sizeof block);
  for(unsigned k=0;k<16;k++)data[k]=(unsigned char)sample();
  memcpy(&src,data,16);
  if(op==0)_mm_stream_ps((float*)(block+16),_mm_castsi128_ps(src));
  else if(op==1)_mm_stream_pd((double*)(block+16),_mm_castsi128_pd(src));
  else _mm_stream_si128((__m128i*)(block+16),src);
  _mm_lfence();_mm_mfence();_mm_sfence();
  printf("N %u %u ",op,n);hex(data,16);putchar(' ');hex(block+15,18);putchar('\n');
 }
}
