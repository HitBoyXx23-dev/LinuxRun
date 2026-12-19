/* Legacy x87 state image oracle, using native x86-64 operand-size forms. */
#include <stdint.h>
#include <cpuid.h>
#include <stdio.h>
#include <string.h>
static void word(unsigned char *b,unsigned o,uint16_t v){memcpy(b+o,&v,2);}
static void dword(unsigned char *b,unsigned o,uint32_t v){memcpy(b+o,&v,4);}
static void qword(unsigned char *b,unsigned o,uint64_t v){memcpy(b+o,&v,8);}
static void hex(const unsigned char *b,unsigned n){
 for(unsigned i=0;i<n;i++)printf("%02x",b[i]);
}
static void run(unsigned wide,unsigned top,unsigned type){
 unsigned char start[108],output[110];
 _Alignas(16) unsigned char vector[512]={0},during[512]={0},after[512]={0};
 const unsigned off=wide?28:14,n=off+80,offsetSW=wide?4:2,offsetTW=wide?8:4;
 memset(start,0xa5,sizeof start);memset(output,0x5a,sizeof output);
 static const uint16_t cw[]={0x037f,0xffff,0x0000,0x037e,0x077f};
 static const uint16_t sw[]={0x4701,0xc781,0x0001,0x8041,0x0700};
 static const uint16_t tw[]={0xe4e4,0x3525,0x0000,0xffff,0xa947};
 word(start,0,cw[type]);word(start,offsetSW,(uint16_t)(sw[type]|(top<<11)));
 word(start,offsetTW,tw[type]);
 if(wide){
  dword(start,12,0x21564321);word(start,16,0x6aba);
  word(start,18,0xfabc);dword(start,20,0x21987654);word(start,24,0x8877);
 }else{
  word(start,6,0x4321);word(start,8,0x6aba);word(start,10,0x7654);word(start,12,0x8877);
 }
 static const uint16_t e[]={0x3fff,0x8000,0x7fff,0,0x4002,0x8000,1,0x5a5a};
 static const uint64_t sig[]={0x8000000000000123,0,0xc000000000000023,1,0,0x8000000000000000,0x8000000000000aaa,0xdeadbeefd00d1e55};
 for(unsigned k=0;k<8;k++){
  const unsigned phy=(k+top)&7;
  qword(start,off+10*k,sig[phy]);word(start,off+10*k+8,e[phy]);
 }
 word(vector,0,0x37f);dword(vector,24,0x5fc0);
 for(unsigned i=0;i<16;i++)vector[160+i]=(unsigned char)(i+1);
 #define DO(PFX) __asm__ volatile("fninit; fxrstor64 %3; " PFX "frstor %4; fxsave64 %1; " PFX "fnsave %0; fxsave64 %2; fninit" \
  : "=m"(output),"=m"(during),"=m"(after):"m"(vector),"m"(start):"memory","st","xmm0")
 if(wide)DO("");else DO("data16 ");
 unsigned eax,ebx,ecx,edx;
 unsigned deprecated=__get_cpuid_count(7,0,&eax,&ebx,&ecx,&edx)?((ebx>>13)&1u):0;
 printf("%u %u %u %u ",wide,top,type,deprecated);
 hex(start,n);putchar(' ');hex(output,n+1);putchar(' ');
 hex(during,5);putchar(' ');hex(after,5);putchar(' ');
 hex(after+24,4);putchar(' ');hex(after+160,16);putchar(' ');
 for(unsigned i=0;i<8;i++)hex(after+32+16*i,10);
 putchar('\n');
}
int main(void){
 for(unsigned w=0;w<2;w++)for(unsigned t=0;t<8;t++)for(unsigned k=0;k<5;k++)run(w,t,k);
}
