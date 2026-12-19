/* Native Linux x86-64 pending x87 exception ordering for MMX. */
#include <assert.h>
#include <signal.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/resource.h>
#include <sys/wait.h>
#include <unistd.h>
#define RUN(CODE) __asm__ volatile("fninit; fldcw %0; fadd %%st(0),%%st(0); " CODE "; fninit" \
 : :"m"(cw),"r"(addr):"memory","st","mm0")
int main(void){
 const struct rlimit core={0,0};
 if(setrlimit(RLIMIT_CORE,&core)!=0)return 1;
 unsigned checks=0;
 for(unsigned op=0;op<3;op++)for(unsigned mask=0;mask<2;mask++)for(unsigned valid=0;valid<2;valid++){
  if(op==2&&!valid)continue;
  pid_t child=fork();if(child<0)return 1;
  if(!child){
   const uint16_t cw=(uint16_t)(0x37e|mask);
   uint64_t data=UINT64_C(0x1122334455667788);
   uint64_t *addr=valid?&data:NULL;
   switch(op){
    case 0: RUN("movq (%1), %%mm0");break;
    case 1: RUN("movq %%mm0, (%1)");break;
    case 2: RUN("emms");break;
    default:abort();
   }
   _exit(0);
  }
  int status;if(waitpid(child,&status,0)!=child)return 1;
  if(!mask){assert(WIFSIGNALED(status)&&WTERMSIG(status)==SIGFPE);}
  else if(!valid){assert(WIFSIGNALED(status)&&WTERMSIG(status)==SIGSEGV);}
  else {assert(WIFEXITED(status)&&WEXITSTATUS(status)==0);}
  checks++;
 }
 printf("All %u native masked/pending MOVQ and EMMS signal cases passed\n",checks);
}
