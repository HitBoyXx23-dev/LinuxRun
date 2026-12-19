#define main sqrt_oracle_main
#include "sse-sqrt-oracle.c"
#undef main
#include <stdlib.h>
#include <string.h>
typedef struct {uint64_t lo,hi;} vec;
#define BINARY(E,NAME) do{ \
 if(form==0)__asm__ volatile("movdqu %1, %%xmm8; movdqu %2, %%xmm9; .byte 0x66,0x45,0x0f," #E ",0xc1; movdqu %%xmm8,%0" \
  : "=m"(out):"m"(a),"m"(b):"xmm8","xmm9"); \
 else if(form==1)__asm__ volatile("movdqu %1, %%xmm8; .byte 0x66,0x45,0x0f," #E ",0xc0; movdqu %%xmm8,%0" \
  : "=m"(out):"m"(a):"xmm8"); \
 else __asm__ volatile("movdqu %1, %%xmm8; " #NAME " %2,%%xmm8; movdqu %%xmm8,%0" \
  : "=m"(out):"m"(a),"m"(source):"xmm8"); \
 }while(0)
static vec pack(unsigned op,unsigned form,vec a,vec b){
 vec out;
 _Alignas(16) vec source=b;
 switch(op){
  case 0:BINARY(0x60,punpcklbw);break;
  case 1:BINARY(0x61,punpcklwd);break;
  case 2:BINARY(0x62,punpckldq);break;
  case 3:BINARY(0x63,packsswb);break;
  case 4:BINARY(0x67,packuswb);break;
  case 5:BINARY(0x68,punpckhbw);break;
  case 6:BINARY(0x69,punpckhwd);break;
  case 7:BINARY(0x6a,punpckhdq);break;
  case 8:BINARY(0x6b,packssdw);break;
  case 9:BINARY(0x6c,punpcklqdq);break;
  case 10:BINARY(0x6d,punpckhqdq);break;
  default:abort();
 }
 return out;
}
static void vectors(unsigned op,unsigned i,vec *a,vec *b){
 if(i>=16){*a=(vec){sample(),sample()};*b=(vec){sample(),sample()};return;}
 if(op==3||op==4){
  int16_t x[8],y[8];
  const int16_t s[]={INT16_MIN,-32767,-129,-128,-127,-1,0,1,126,127,128,254,255,256,257,INT16_MAX};
  for(unsigned j=0;j<8;j++){x[j]=s[(j+i*3)%16];y[j]=s[(j*5+i*7+9)%16];}
  memcpy(a,x,sizeof(x));memcpy(b,y,sizeof(y));
 }else if(op==8){
  int32_t x[4],y[4];
  const int32_t s[]={INT32_MIN,-65536,-32769,-32768,-32767,-129,-1,0,1,127,32766,32767,32768,65535,65536,INT32_MAX};
  for(unsigned j=0;j<4;j++){x[j]=s[(j+i*3)%16];y[j]=s[(j*5+i*7+9)%16];}
  memcpy(a,x,sizeof(x));memcpy(b,y,sizeof(y));
 }else{
  uint8_t x[16],y[16];
  for(unsigned j=0;j<16;j++){
   x[j]=i==0?0:i==1?255:0x30+j+i;
   y[j]=i==0?255:i==1?0:0xb0+j+i;
  }
  memcpy(a,x,sizeof(x));memcpy(b,y,sizeof(y));
 }
}
int main(void){
 unsigned mx=_mm_getcsr();
 _mm_setcsr(0x1f00);
 for(unsigned op=0;op<11;op++)for(unsigned i=0;i<528;i++){
  vec a,b;vectors(op,i,&a,&b);
  for(unsigned form=0;form<3;form++){
   vec r=pack(op,form,a,b);
   printf("%u %u %u %016" PRIx64 "%016" PRIx64 " %016" PRIx64 "%016" PRIx64 " %016" PRIx64 "%016" PRIx64 "\n",
    op,i,form,a.hi,a.lo,b.hi,b.lo,r.hi,r.lo);
  }
 }
 if(_mm_getcsr()!=0x1f00)return 1;
 _mm_setcsr(mx);return 0;
}
