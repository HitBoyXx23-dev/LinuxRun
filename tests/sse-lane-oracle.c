#define main sqrt_oracle_main
#include "sse-sqrt-oracle.c"
#undef main
#include <stdlib.h>
#include <string.h>
typedef struct {uint64_t lo,hi;} vec;
#define EXEC(P,E,REX,MR) __asm__ volatile("movdqu %2, %%xmm8; movdqu %3, %%xmm9; .byte " P REX ",0x0f," #E "," MR "; movdqu %%xmm8,%0; movdqu %%xmm9,%1" \
 : "=m"(out_a),"=m"(out_b):"m"(a),"m"(b),"a"(data):"xmm8","xmm9","memory")
#define INST(P,E) do{ \
 if(form==0)EXEC(P,E,"0x4c","0x00"); \
 else if(form==1)EXEC(P,E,"0x4d","0xc1"); \
 else EXEC(P,E,"0x4d","0xc0"); \
 }while(0)
static void exercise(unsigned op,unsigned form,unsigned i,vec a,vec b){
 _Alignas(16) uint8_t buf[48];
 memset(buf,0x5a,sizeof(buf));
 uint8_t *data=buf+16+(op==2||op==3||op==8||op==9?0:1);
 memcpy(data,&b,sizeof(b));
 vec out_a,out_b,result_mem;
 switch(op){
  case 0:INST("",0x12);break;
  case 1:INST("",0x13);break;
  case 2:INST("",0x14);break;
  case 3:INST("",0x15);break;
  case 4:INST("",0x16);break;
  case 5:INST("",0x17);break;
  case 6:INST("0x66,",0x12);break;
  case 7:INST("0x66,",0x13);break;
  case 8:INST("0x66,",0x14);break;
  case 9:INST("0x66,",0x15);break;
  case 10:INST("0x66,",0x16);break;
  case 11:INST("0x66,",0x17);break;
  default:abort();
 }
 if(out_b.lo!=b.lo||out_b.hi!=b.hi||data[-1]!=0x5a||data[16]!=0x5a)abort();
 memcpy(&result_mem,data,sizeof(result_mem));
 printf("%u %u %u %016" PRIx64 "%016" PRIx64 " %016" PRIx64 "%016" PRIx64 " %016" PRIx64 "%016" PRIx64 " %016" PRIx64 "%016" PRIx64 "\n",
  op,form,i,a.hi,a.lo,b.hi,b.lo,out_a.hi,out_a.lo,result_mem.hi,result_mem.lo);
}
int main(void){
 unsigned mx=_mm_getcsr();
 _mm_setcsr(0x1f00);
 for(unsigned op=0;op<12;op++)for(unsigned i=0;i<128;i++){
  vec a=i?(vec){sample(),sample()}:(vec){0x100f0e0d0c0b0a09ull,0x1817161514131211ull};
  vec b=i?(vec){sample(),sample()}:(vec){0x2827262524232221ull,0x302f2e2d2c2b2a29ull};
  exercise(op,0,i,a,b);
  if(op==0||op==2||op==3||op==4||op==8||op==9){
   exercise(op,1,i,a,b);
   exercise(op,2,i,a,b);
  }
 }
 if(_mm_getcsr()!=0x1f00)return 1;
 _mm_setcsr(mx);return 0;
}
