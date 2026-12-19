/* Preserve the physical 80-bit x87 payload even when its tag is empty. */
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define DO(CODE) __asm__ volatile("fxrstor %1; " CODE "; fxsave %0; fninit" \
 : "=m"(result):"m"(start):"memory","st","st(1)","st(2)","st(3)","st(4)","st(5)","st(6)","st(7)")
static void run(unsigned top,unsigned op){
 _Alignas(16) unsigned char start[512]={0},result[512]={0};
 /* Only logical ST0 and ST1 are live. The other six payloads are distinct. */
 start[0]=0x7f;start[1]=3;start[3]=(unsigned char)(top<<3);
 start[4]=(unsigned char)((1u<<top)|(1u<<((top+1)&7)));
 start[24]=0x80;start[25]=0x1f;
 for(unsigned n=0;n<8;n++){
  unsigned phy=(n+top)&7;
  uint64_t fraction=UINT64_C(0x8000aba0c0d0e000)+phy;
  uint16_t exponent=(uint16_t)(0x3ff8+phy);
  memcpy(start+32+16*n,&fraction,8);memcpy(start+40+16*n,&exponent,2);
 }
 switch(op){
  case 0: DO("fstp %%st(0)");break;
  case 1: DO("fcompp");break;
  case 2: DO("fld1");break;
  case 3: DO("fninit");break;
  case 4: DO("fcompp; fld1; fstp %%st(0); fninit");break;
  default:abort();
 }
 printf("%u %u %u %u ",top,op,(result[3]>>3)&7,result[4]);
 for(unsigned n=0;n<8;n++)for(unsigned k=0;k<10;k++)printf("%02x",result[32+16*n+k]);
 putchar('\n');
}
int main(void){
 for(unsigned top=0;top<8;top++)for(unsigned op=0;op<5;op++)run(top,op);
}
