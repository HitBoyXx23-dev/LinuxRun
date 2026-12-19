/* Raw x87 register compares against the host instruction and its flag targets. */
#define main special_oracle_main
#include "x87-special-oracle.c"
#undef main
#define RUN(opcode) __asm__ volatile( \
 "fninit; fldt %3; fldt %2; .byte " opcode "; fnstsw %0; pushfq; pop %1" \
 : "=m"(sw),"=r"(ef) : "m"(a),"m"(b) : "cc","st","st(1)")
static uint64_t seed=UINT64_C(0x63457f3179c3ba14);
static uint64_t next(void){
 seed^=seed<<13;seed^=seed>>7;seed^=seed<<17;return seed;
}
static F80 random_operand(void){
 uint64_t a=next(),b=next();
 return (F80){.sig=a|INT,.exp=(uint16_t)((b&0x8000)|(1+b%0x7ffe))};
}
int main(void){
 unsigned char saved[512] __attribute__((aligned(16)));
 __asm__ volatile("fxsave %0":"=m"(saved));
 size_t n=sizeof values/sizeof *values;
 for(unsigned op=0;op<11;op++)for(size_t j=0;j<n*n+128;j++){
  F80 a=j<n*n?values[j/n]:random_operand(),b=j<n*n?values[j%n]:random_operand();
  uint16_t sw;uint64_t ef;
  switch(op){
   case 0:RUN("0xd8,0xd1");break;
   case 1:RUN("0xd8,0xd9");break;
   case 2:RUN("0xde,0xd9");break;
   case 3:RUN("0xdd,0xe1");break;
   case 4:RUN("0xdd,0xe9");break;
   case 5:RUN("0xda,0xe9");break;
   case 6:RUN("0xdb,0xf1");break;
   case 7:RUN("0xdb,0xe9");break;
   case 8:RUN("0xdf,0xf1");break;
   case 9:RUN("0xdf,0xe9");break;
   default:RUN("0xd9,0xe4");
  }
  printf("%u %04x%016" PRIx64 " %04x%016" PRIx64 " %x %" PRIx64 "\n",
          op,a.exp,a.sig,b.exp,b.sig,sw&0x7f01,op>=6&&op<=9?ef&0x8d5:0);
 }
 __asm__ volatile("fxrstor %0"::"m"(saved):"memory");return 0;
}
