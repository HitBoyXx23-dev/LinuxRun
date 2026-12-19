/* Reuse the edge-bit patterns and reproducible PRNG from the square-root oracle. */
#define main sqrt_oracle_main
#include "sse-sqrt-oracle.c"
#undef main
#define CMP32(op) __asm__ volatile ("movd %2, %%xmm0; movd %3, %%xmm1; " \
    op " %%xmm1, %%xmm0; pushfq; pop %0; stmxcsr %1" : "=r"(flags),"=m"(observed) : "r"(a), "r"(b) : "xmm0","xmm1","cc")
#define CMP64(op) __asm__ volatile ("movq %2, %%xmm0; movq %3, %%xmm1; " \
    op " %%xmm1, %%xmm0; pushfq; pop %0; stmxcsr %1" : "=r"(flags),"=m"(observed) : "r"(x), "r"(y) : "xmm0","xmm1","cc")
int main(void){
    unsigned original = _mm_getcsr();
    for (int daz=0; daz<=1; ++daz) for (int ordered=0; ordered<=1; ++ordered) {
        unsigned mx=0x1f80 | (daz?0x40:0);
        size_t count=sizeof f32/sizeof *f32;
        for (size_t i=0; i<count*count+512; ++i) {
            uint32_t a=i<count*count?f32[i/count]:(uint32_t)sample();
            uint32_t b=i<count*count?f32[i%count]:(uint32_t)sample();
            uint64_t x=i<count*count?f64[i/count]:sample(), y=i<count*count?f64[i%count]:sample();
            uint64_t flags; unsigned observed;
            _mm_setcsr(mx);
            if (ordered) {CMP32("comiss");} else {CMP32("ucomiss");}
            printf("32 %x %d %" PRIx32 " %" PRIx32 " %" PRIx64 " %x\n",mx,ordered,a,b,flags&0x8d5,observed&63);
            _mm_setcsr(mx);
            if (ordered) {CMP64("comisd");} else {CMP64("ucomisd");}
            printf("64 %x %d %" PRIx64 " %" PRIx64 " %" PRIx64 " %x\n",mx,ordered,x,y,flags&0x8d5,observed&63);
        }
    }
    _mm_setcsr(original);
}
