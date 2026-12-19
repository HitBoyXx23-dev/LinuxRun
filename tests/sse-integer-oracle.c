/* Native SSE2 integer intrinsics; random and boundary inputs. */
#include <emmintrin.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
static uint32_t state=0x258a3d01u;
static uint32_t next(void){state^=state<<13;state^=state>>17;state^=state<<5;return state;}
static __m128i go(unsigned k,__m128i a,__m128i b){
 switch(k){
  case 0:return _mm_adds_epi8(a,b);
  case 1:return _mm_adds_epi16(a,b);
  case 2:return _mm_subs_epi8(a,b);
  case 3:return _mm_subs_epi16(a,b);
  case 4:return _mm_adds_epu8(a,b);
  case 5:return _mm_adds_epu16(a,b);
  case 6:return _mm_subs_epu8(a,b);
  case 7:return _mm_subs_epu16(a,b);
  case 8:return _mm_avg_epu8(a,b);
  case 9:return _mm_avg_epu16(a,b);
  case 10:return _mm_mullo_epi16(a,b);
  case 11:return _mm_mulhi_epi16(a,b);
  case 12:return _mm_mulhi_epu16(a,b);
  case 13:return _mm_mul_epu32(a,b);
  case 14:return _mm_madd_epi16(a,b);
  case 15:return _mm_sad_epu8(a,b);
  default:abort();
 }
}
static void h(const unsigned char *b){for(unsigned i=0;i<16;i++)printf("%02x",b[i]);}
int main(void){
 for(unsigned op=0;op<16;op++)for(unsigned k=0;k<260;k++){
  uint32_t x[4],y[4];
  for(unsigned q=0;q<4;q++){
   x[q]=next();y[q]=next();
   if(k==0)x[q]=y[q]=0x80008000u;
   if(k==1){x[q]=0xffffffffu;y[q]=0x01000100u;}
   if(k==2){x[q]=0x807fff01u;y[q]=0x7f8001ffu;}
   if(k==3){x[q]=q<2?0:0x80808080u;y[q]=q<2?0xffffffffu:0;}
  }
  if(k%7==0)memcpy(y,x,16);
  __m128i a,b,z;
  memcpy(&a,x,16);memcpy(&b,y,16);z=go(op,a,b);
  unsigned char out[16];memcpy(out,&z,16);
  printf("%u %u ",op,k);h((const unsigned char*)x);putchar(' ');h((const unsigned char*)y);putchar(' ');h(out);putchar('\n');
 }
}
