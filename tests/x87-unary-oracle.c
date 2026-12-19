/* Native x87 FSQRT and FRNDINT with raw extended80 values and all control modes. */
#define main special_oracle_main
#include "x87-special-oracle.c"
#undef main
#define RUN(op) __asm__ volatile("fninit; fldcw %3; fldt %2; " op "; fnstsw %1; fstpt %0" \
   : "=m"(out),"=m"(sw) : "m"(value),"m"(cw) : "st")
static uint64_t state=UINT64_C(0x28dc0c09f3875dbd);
static uint64_t sample(void){
 state^=state<<13;state^=state>>7;state^=state<<17;return state;
}
static const F80 extra[]={
 {INT,0x0001},{UINT64_MAX,0x7ffe},{INT,0x4000},{INT,0x4001},
 {INT,0x3ffe},{INT,0xbffe},{INT|Q,0x3fff},{INT|Q,0xbfff},
 {INT|0x2000000000000000ULL,0x4000},{INT|0x2000000000000000ULL,0xc000},
 {INT|1,0x3fff},{INT|1,0x403e}
};
int main(void){
 unsigned char saved[512] __attribute__((aligned(16)));__asm__ volatile("fxsave %0":"=m"(saved));
 const unsigned p[]={0,0x200,0x300};
 size_t n=sizeof values/sizeof *values,extra_n=sizeof extra/sizeof *extra;
 for(size_t pc=0;pc<3;pc++)for(unsigned rc=0;rc<4;rc++)for(unsigned op=0;op<2;op++)
 for(size_t i=0;i<n+extra_n+256;i++){
  const uint16_t cw=0x7f|p[pc]|(rc<<10);
  F80 value,out;uint16_t sw;
  if(i<n)value=values[i];
  else if(i<n+extra_n)value=extra[i-n];
  else{
    uint64_t a=sample(),b=sample();
    value=(F80){.sig=a|INT,.exp=(uint16_t)((b&0x8000)|(i%2?1+b%0x7ffe:16355+b%56))};
  }
  if(op==0){RUN("fsqrt");}else{RUN("frndint");}
  printf("%u %x %04x%016" PRIx64 " %04x%016" PRIx64 " %x\n",
   op,cw,value.exp,value.sig,out.exp,out.sig,sw&0x23f);
 }
 __asm__ volatile("fxrstor %0"::"m"(saved):"memory");
 return 0;
}
