/* Linux x86-64: inspect architectural MXCSR and destination in the fault frame. */
#define _GNU_SOURCE
#include <signal.h>
#include <stdint.h>
#include <stdlib.h>
#include <ucontext.h>
#include <unistd.h>
#include <xmmintrin.h>
static void puthex(char *out,uint32_t x){
    static const char digit[]="0123456789abcdef";
    for(unsigned i=0;i<8;++i)out[i]=digit[(x>>(28-4*i))&15];
}
static void fault(int signal, siginfo_t *info, void *context){
    (void)signal;(void)info;
    const struct _libc_fpstate *f=((ucontext_t*)context)->uc_mcontext.fpregs;
    const uint32_t *v=f->_xmm[1].element;
    char buf[42];
    puthex(buf,f->mxcsr);
    buf[8]=' ';
    for(unsigned i=0;i<4;++i)puthex(buf+9+8*i,v[3-i]);
    buf[41]='\n';
    if(write(1,buf,sizeof(buf))!=(ssize_t)sizeof(buf))_exit(5);
    _exit(0);
}
int main(int argc,char **argv){
    if(argc!=3)return 2;
    struct sigaction sa={.sa_sigaction=fault,.sa_flags=SA_SIGINFO};
    sigemptyset(&sa.sa_mask);
    if(sigaction(SIGFPE,&sa,NULL))return 3;
    unsigned mx=(unsigned)strtoul(argv[1],NULL,16);
    int t=argv[2][0]=='1';
    uint32_t vector[]={0x7fc01234,0x3fc00000,0x3f800000,0},sentinel[]={0xdeadbeef,0xabcd0123,0xaabbccdd,0x13579bdf};
    _mm_setcsr(mx);
    if(t)__asm__ volatile("movdqu %0, %%xmm0; movdqu %1, %%xmm1; cvttps2dq %%xmm0, %%xmm1"
         ::"m"(vector),"m"(sentinel):"xmm0","xmm1");
    else __asm__ volatile("movdqu %0, %%xmm0; movdqu %1, %%xmm1; cvtps2dq %%xmm0, %%xmm1"
         ::"m"(vector),"m"(sentinel):"xmm0","xmm1");
    return 4;
}
