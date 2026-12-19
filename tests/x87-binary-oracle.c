/* Native x86-64 x87 result and precision status oracle, bounded finite operands. */
#define main sqrt_oracle_main
#include "sse-sqrt-oracle.c"
#undef main
#include <string.h>
#define DO(byte) __asm__ volatile( \
   "fninit; fldcw %4; fldl %3; fldl %2; .byte 0xd8," byte "; fnstsw %1; fstpt %0" \
   : "=m"(out),"=m"(sw) : "m"(a),"m"(b),"m"(cw) : "st","st(1)")
static uint64_t bounded(void){
   uint64_t s=sample();
   return (s&0x800fffffffffffffULL) | (((s>>52)%601+723)<<52);
}
int main(void){
 const uint16_t pcs[]={0,0x200,0x300};
 const uint64_t edge[]={0,0x8000000000000000ULL,0x3ff0000000000000ULL,
  0xbff0000000000000ULL,0x4008000000000000ULL,0x3ff0000000000001ULL};
 unsigned char saved[512] __attribute__((aligned(16)));
 __asm__ volatile("fxsave %0":"=m"(saved));
 for(size_t pc=0;pc<3;pc++)for(unsigned rc=0;rc<4;rc++)for(unsigned op=0;op<6;op++){
  const uint16_t cw=0x7f|pcs[pc]|(rc<<10);
  for(size_t k=0;k<96;k++){
   uint64_t a=k<36?edge[k/6]:bounded(),b=k<36?edge[k%6]:bounded();
   if(op==4&&!(b&0x7fffffffffffffffULL))b=0x3ff0000000000000ULL;
   if(op==5&&!(a&0x7fffffffffffffffULL))a=0x3ff0000000000000ULL;
   uint16_t sw,exp;uint64_t sig;unsigned char out[10];
   switch(op){case 0:DO("0xc1");break;case 1:DO("0xc9");break;
    case 2:DO("0xe1");break;case 3:DO("0xe9");break;case 4:DO("0xf1");break;default:DO("0xf9");}
   memcpy(&sig,out,8);memcpy(&exp,out+8,2);
   printf("%u %x %" PRIx64 " %" PRIx64 " %04x%016" PRIx64 " %x\n",op,cw,a,b,exp,sig,sw&0x220);
  }
 }
 __asm__ volatile("fxrstor %0"::"m"(saved):"memory");
 return 0;
}
