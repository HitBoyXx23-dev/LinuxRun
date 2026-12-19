/* Native checks for x87 empty operand comparisons, unary and integer stores. */
#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include <stdlib.h>
#define DO(CODE) __asm__ volatile("fninit; fldcw %3; pushq %5; popfq; " CODE "; pushfq; popq %2; fxsave %0; fnclex; fninit" \
 : "=m"(image),"+m"(dst),"=r"(eflags):"m"(cw),"m"(src),"r"(initial):"cc","memory","st","st(1)")
static void check(unsigned op,unsigned masked){
 const uint16_t cw=masked?0x037f:0x037e;
 const uint32_t src=UINT32_C(0x3f800000);
 uint64_t eflags,initial=0x8d1;
 _Alignas(16) unsigned char image[512];
 unsigned char dst[10];memset(dst,0x5a,sizeof(dst));
 switch(op){
  case 0: DO("fsqrt");break;
  case 1: DO("frndint");break;
  case 2: DO(".byte 0xd8,0xd1");break;
  case 3: DO(".byte 0xd8,0xd9");break;
  case 4: DO("fcompp");break;
  case 5: DO(".byte 0xdd,0xe1");break;
  case 6: DO(".byte 0xdd,0xe9");break;
  case 7: DO("fucompp");break;
  case 8: DO(".byte 0xdb,0xf1");break;
  case 9: DO(".byte 0xdf,0xf1");break;
  case 10: DO(".byte 0xdb,0xe9");break;
  case 11: DO(".byte 0xdf,0xe9");break;
  case 12: DO("ftst");break;
  case 13: DO("fcomps %4");break;
  case 14: DO("ficomps %4");break;
  case 15: DO("fists %1");break;
  case 16: DO("fistps %1");break;
  case 17: DO("fisttps %1");break;
  case 18: DO("fistl %1");break;
  case 19: DO("fistpl %1");break;
  case 20: DO("fisttpl %1");break;
  case 21: DO("fistpq %1");break;
  case 22: DO("fisttpq %1");break;
  default:abort();
 }
 unsigned sw=image[2]|(image[3]<<8),tags=image[4],top=(sw>>11)&7;
 printf("%u %u %04x %02x %03x ",op,masked,sw&(op>=2&&op<=14?0xffc1:0xbac1),tags,(unsigned)(eflags&0x8d5));
 if(tags&(1u<<top)){for(int i=41;i>=32;i--)printf("%02x",image[i]);}
 else printf("-");
 putchar(' ');
 for(int i=9;i>=0;i--)printf("%02x",dst[i]);
 putchar('\n');
}
int main(void){
 for(unsigned op=0;op<23;op++)for(unsigned masked=0;masked<2;masked++)check(op,masked);
}
