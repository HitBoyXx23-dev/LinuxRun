/* Native stack controls and register moves from controlled FXSAVE state. */
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define DO(CODE) __asm__ volatile("fxrstor %1; " CODE "; fxsave %0; fnclex; fninit" \
 : "=m"(result):"m"(start):"memory","st","st(1)","st(2)","st(3)","st(4)","st(5)","st(6)","st(7)")
#define CASE(O,I,CODE) case (O)*8+(I): DO(CODE);break
#define ROW(O,OP,BASE) \
 CASE(O,0,".byte " #OP ", " #BASE "+0"); \
 CASE(O,1,".byte " #OP ", " #BASE "+1"); \
 CASE(O,2,".byte " #OP ", " #BASE "+2"); \
 CASE(O,3,".byte " #OP ", " #BASE "+3"); \
 CASE(O,4,".byte " #OP ", " #BASE "+4"); \
 CASE(O,5,".byte " #OP ", " #BASE "+5"); \
 CASE(O,6,".byte " #OP ", " #BASE "+6"); \
 CASE(O,7,".byte " #OP ", " #BASE "+7")
static void run(unsigned top,unsigned mask,unsigned pattern,unsigned op,unsigned i){
 _Alignas(16) unsigned char start[512]={0},result[512]={0};
 uint16_t sw=(uint16_t)(0x4700|(top<<11));
 start[0]=(unsigned char)(0x7e|mask);start[1]=3;
 memcpy(start+2,&sw,2);
 unsigned tag=pattern==0?0:pattern==1?1:pattern==2?(1u<<i):pattern==3?0x80:pattern==4?0xff:pattern==5?0x7f:pattern==6?0x81:0xa6;
 start[4]=(unsigned char)((tag<<top)|(tag>>(8-top)));
 start[24]=0x80;start[25]=0x1f;
 for(unsigned n=0;n<8;n++){
  unsigned phy=(n+top)&7;
  uint64_t fraction=UINT64_C(0x8000aba0c0d0e000)+phy;
  uint16_t exponent=(uint16_t)(0x3ff8+phy);
  memcpy(start+32+16*n,&fraction,8);memcpy(start+40+16*n,&exponent,2);
 }
 switch(op*8+i){
  ROW(0,0xdd,0xc0);
  ROW(1,0xd9,0xc0);
  ROW(2,0xd9,0xc8);
  ROW(3,0xdd,0xd0);
  ROW(4,0xdd,0xd8);
  CASE(5,0,"fdecstp");
  CASE(6,0,"fincstp");
  default:abort();
 }
 memcpy(&sw,result+2,2);
 printf("%u %u %u %u %u %04x %u ",top,mask,pattern,op,i,sw&(op==0?0xb8ff:0xbaff),result[4]);
 for(unsigned n=0;n<8;n++)for(unsigned k=0;k<10;k++)printf("%02x",result[32+16*n+k]);
 putchar('\n');
}
int main(void){
 for(unsigned top=0;top<8;top++)
  for(unsigned mask=0;mask<2;mask++)
   for(unsigned pattern=0;pattern<8;pattern++)
    for(unsigned op=0;op<7;op++)
     for(unsigned i=0;i<(op<5?8:1);i++)run(top,mask,pattern,op,i);
}
