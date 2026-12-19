/* Check hardware state without synchronizing on pending unmasked x87 faults. */
#include <inttypes.h>
#include <stdint.h>
#include <stdio.h>

int main(void){
 const uint16_t divcw=0x037b,invalidcw=0x037e;
 const uint64_t nan=UINT64_C(0x7ff8000000000010);
 uint16_t status,cleared;
 __asm__ volatile("fninit; fldcw %2; fld1; fldz; .byte 0xde,0xf9; "
      "fnstsw %0; fnclex; fnstsw %1; fninit"
      : "=m"(status),"=m"(cleared) : "m"(divcw) : "memory","st","st(1)");
 printf("divide %x %x\n",status,cleared);
 __asm__ volatile("fninit; fldcw %2; fld1; fldl %3; .byte 0xdf,0xf1; "
      "fnstsw %0; fnclex; fnstsw %1; fninit"
      : "=m"(status),"=m"(cleared) : "m"(invalidcw),"m"(nan) : "cc","memory","st","st(1)");
 printf("compare %x %x\n",status,cleared);
}
