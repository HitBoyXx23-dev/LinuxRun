/* Native bare MOVQ and EMMS using distinct SIMD/x87 register payloads. */
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define DO(CODE) __asm__ volatile("fxrstor %2; " CODE "; fxsave %0; emms; fninit" \
 : "=m"(result),"+m"(dst):"m"(start),"m"(src):"memory","mm0","mm7")
static void run(unsigned top,unsigned op){
 _Alignas(16) unsigned char start[512]={0},result[512]={0};
 uint64_t src=UINT64_C(0x1122334455667788),dst=UINT64_C(0x5a5a5a5a5a5a5a5a);
 start[0]=0x7f;start[1]=3;start[2]=0x20;start[3]=(unsigned char)(0x45u|(top<<3));
 start[4]=(unsigned char)((1u<<top)|(1u<<((top+1)&7)));
 start[24]=0x80;start[25]=0x1f;
 for(unsigned n=0;n<8;n++){
  unsigned phy=(n+top)&7;
  uint64_t fraction=UINT64_C(0x8000aba0c0d0e000)+phy;
  uint16_t exponent=(uint16_t)(0x3ff8+phy);
  memcpy(start+32+16*n,&fraction,8);memcpy(start+40+16*n,&exponent,2);
 }
 switch(op){
  case 0: DO("movq %%mm7, %%mm0");break;
  case 1: DO(".byte 0x0f,0x7f,0xc7");break; /* movq mm7,mm0 (Intel) */
  case 2: DO("movq %3, %%mm7");break;
  case 3: DO("movq %%mm7, %1");break;
  case 4: DO("emms");break;
  case 5: DO("movq %%mm7, %%mm0; emms");break;
  default:abort();
 }
 printf("%u %u %02x%02x %u %016llx ",top,op,result[3],result[2],result[4],(unsigned long long)dst);
 for(unsigned n=0;n<8;n++)for(unsigned k=0;k<10;k++)printf("%02x",result[32+16*n+k]);
 putchar('\n');
}
int main(void){
 for(unsigned top=0;top<8;top++)for(unsigned op=0;op<6;op++)run(top,op);
}
