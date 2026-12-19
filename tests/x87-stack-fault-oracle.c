/* Capture pending hardware x87 stack faults with non-waiting FXSAVE. */
#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include <stdlib.h>

#define FULL "fld1; fld1; fld1; fld1; fld1; fld1; fld1; fld1; "
#define DO(CODE) __asm__ volatile("fninit; fldcw %2; " CODE "; fxsave %0; fnclex; fninit" \
 : "=m"(image),"+m"(dst):"m"(cw),"m"(one):"memory","st","st(1)","st(2)","st(3)","st(4)","st(5)","st(6)","st(7)")
static void check(unsigned op,unsigned masked){
 const uint16_t cw=masked?0x037f:0x037e;
 const uint32_t one=0x3f800000;
 _Alignas(16) unsigned char image[512];
 unsigned char dst[10];
 memset(dst,0x5a,sizeof(dst));
 switch(op){
  case 0: DO(FULL "fld1");break;
  case 1: DO(FULL "flds %3");break;
  case 2: DO("fstps %1");break;
  case 3: DO("fstpl %1");break;
  case 4: DO("fstpt %1");break;
  case 5: DO(".byte 0xd8,0xc1");break;
  case 6: DO(".byte 0xde,0xc1");break;
  case 7: DO("fadds %3");break;
  default:abort();
 }
 unsigned sw=image[2]|(image[3]<<8),tags=image[4],top=(sw>>11)&7;
 printf("%u %u %04x %02x ",op,masked,sw&0xbac1,tags);
 if(tags&(1u<<top)){for(int i=41;i>=32;i--)printf("%02x",image[i]);}
 else printf("-");
 putchar(' ');
 for(int i=9;i>=0;i--)printf("%02x",dst[i]);
 putchar('\n');
}
int main(void){
 for(unsigned op=0;op<8;op++)for(unsigned masked=0;masked<2;masked++)check(op,masked);
}
