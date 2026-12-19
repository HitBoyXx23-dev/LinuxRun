/* Run real x87 instructions on raw IEEE extended80 inputs. */
#include <inttypes.h>
#include <stdint.h>
#include <stdio.h>
typedef struct __attribute__((packed)) {uint64_t sig;uint16_t exp;} F80;
#define INT UINT64_C(0x8000000000000000)
#define Q   UINT64_C(0x4000000000000000)
static const F80 values[]={
 {0,0},{0,0x8000},{INT,0x3fff},{INT,0xbfff},{INT,0x7fff},{INT,0xffff},
 {INT|Q|0x12,0x7fff},{INT|Q|0x12,0xffff},{INT|Q|0x20,0xffff},
 {INT|0x12,0x7fff},{INT|0x12,0xffff},{INT|0x20,0xffff}
};
#define DO(byte) __asm__ volatile( \
 "fninit; fldcw %4; fldt %3; fldt %2; .byte 0xd8," byte "; fnstsw %1; fstpt %0" \
 : "=m"(out),"=m"(sw) : "m"(values[i]),"m"(values[j]),"m"(cw) : "st","st(1)")
int main(void){
 unsigned char saved[512] __attribute__((aligned(16)));
 __asm__ volatile("fxsave %0":"=m"(saved));
 const size_t n=sizeof values/sizeof *values;
 for(unsigned mode=0;mode<4;mode++)for(unsigned op=0;op<6;op++)
 for(size_t i=0;i<n;i++)for(size_t j=0;j<n;j++){
  uint16_t sw,cw=(uint16_t)(0x37f|(mode<<10));F80 out;
  switch(op){case 0:DO("0xc1");break;case 1:DO("0xc9");break;
   case 2:DO("0xe1");break;case 3:DO("0xe9");break;case 4:DO("0xf1");break;default:DO("0xf9");}
  printf("%u %x %04x%016" PRIx64 " %04x%016" PRIx64 " %04x%016" PRIx64 " %x\n",
      op,cw,values[i].exp,values[i].sig,values[j].exp,values[j].sig,out.exp,out.sig,sw&0x23f);
 }
 __asm__ volatile("fxrstor %0"::"m"(saved):"memory");return 0;
}
