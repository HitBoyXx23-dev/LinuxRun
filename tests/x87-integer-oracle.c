/* Native x87 FIST/FISTP/FISTTP result and status checks (x86-64 with SSE3). */
#define main sqrt_oracle_main
#include "sse-sqrt-oracle.c"
#undef main
#define STORE(op) __asm__ volatile("fninit; fldcw %3; fldl %2; " op " %0; fnstsw %1" \
    : "=m"(dest),"=m"(status) : "m"(value),"m"(cw) : "st")
#define TEST(W,T,OP) do { \
    uint##W##_t dest;uint16_t status;STORE(OP); \
    printf("%u %d %x %" PRIx64 " %" PRIx64 " %x\n",W/8,T,cw,value,(uint64_t)dest,status&0x23f); \
} while(0)
static const uint64_t edge[]={
 0x3fe0000000000000ULL,0xbfe0000000000000ULL,0x3ff8000000000000ULL,0xbff8000000000000ULL,
 0x4004000000000000ULL,0xc004000000000000ULL,0x40dfffe000000000ULL,0x40dfffe000000001ULL,
 0x40dfffffffffffffULL,0x40e0000000000000ULL,0xc0e0000000000000ULL,0xc0e0001000000000ULL,
 0x41dfffffffe00000ULL,0x41dfffffffe00001ULL,0x41e0000000000000ULL,0xc1e0000000000000ULL,
 0x43dfffffffffffffULL,0x43e0000000000000ULL,0xc3e0000000000000ULL,0xc3e0000000000001ULL
};
int main(void){
 unsigned char saved[512] __attribute__((aligned(16)));
 __asm__ volatile("fxsave %0":"=m"(saved));
 size_t old=sizeof f64/sizeof *f64,more=sizeof edge/sizeof *edge;
 for(unsigned mode=0;mode<4;++mode){
  const uint16_t cw=0x37f|(mode<<10);
  for(size_t i=0;i<old+more+256;++i){
   uint64_t value=i<old?f64[i]:i<old+more?edge[i-old]:sample();
   TEST(16,0,"fists");TEST(32,0,"fistl");
   TEST(16,1,"fistps");TEST(32,1,"fistpl");TEST(64,1,"fistpq");
   TEST(16,2,"fisttps");TEST(32,2,"fisttpl");TEST(64,2,"fisttpq");
  }
 }
 __asm__ volatile("fxrstor %0"::"m"(saved):"memory");return 0;
}
