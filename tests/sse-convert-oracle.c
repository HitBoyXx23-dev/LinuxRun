/* Native x86-64 scalar conversion oracle. Reuse the tested RNG and edge cases. */
#define main sqrt_oracle_main
#include "sse-sqrt-oracle.c"
#undef main
#define CONVERT(move,op) __asm__ volatile(move " %2, %%xmm0; " op " %%xmm0, %0; stmxcsr %1" \
    : "=r"(dst),"=m"(observed) : "r"(src) : "xmm0")
#define CONVERTER(name,S,D,move,rounded,trunc) \
static uint##D##_t name(uint##S##_t src, unsigned mx, int truncate, unsigned *flags) { \
    unsigned observed; uint##D##_t dst; _mm_setcsr(mx); \
    if(truncate){CONVERT(move,trunc);}else{CONVERT(move,rounded);} \
    *flags=observed&63; return dst; \
}
CONVERTER(f32i32,32,32,"movd","cvtss2si","cvttss2si")
CONVERTER(f32i64,32,64,"movd","cvtss2si","cvttss2si")
CONVERTER(f64i32,64,32,"movq","cvtsd2si","cvttsd2si")
CONVERTER(f64i64,64,64,"movq","cvtsd2si","cvttsd2si")
static const uint32_t p32[] = {
    0x3f000000,0x3fc00000,0x40200000,0xbf000000,0xbfc00000,0xc0200000,
    0x4effffff,0x4f000000,0xcf000000,0xcf000001,0x5effffff,0x5f000000,0xdf000000,0xdf000001
};
static const uint64_t p64[] = {
    0x3fe0000000000000ULL,0x3ff8000000000000ULL,0x4004000000000000ULL,
    0xbfe0000000000000ULL,0xbff8000000000000ULL,0xc004000000000000ULL,
    0x41dfffffffe00000ULL,0x41dfffffffe00001ULL,0x41dfffffffffffffULL,
    0x41e0000000000000ULL,0xc1e0000000000000ULL,0xc1e0000000100000ULL,
    0x43dfffffffffffffULL,0xc3e0000000000000ULL,0x43e0000000000000ULL,0xc3e0000000000001ULL
};
int main(void){
    unsigned original=_mm_getcsr();
    for(unsigned mode=0;mode<4;++mode) for(unsigned daz=0;daz<2;++daz) for(int t=0;t<2;++t){
        unsigned mx=0x1f80|(mode<<13)|(daz?0x40:0), flags;
        size_t old=sizeof f32/sizeof *f32;
        for(size_t i=0;i<old+16+256;++i){
            size_t j=(i<old)?0:i-old;
            uint32_t a=i<old?f32[i]:j<14?p32[j]:(uint32_t)sample();
            uint64_t b=i<old?f64[i]:j<16?p64[j]:sample();
            #define EMIT(S,D,F,input) do { \
                uint##D##_t dst=F(input,mx,t,&flags); \
                printf("%d %d %x %d %" PRIx64 " %" PRIx64 " %x\n",S,D,mx,t,(uint64_t)input,(uint64_t)dst,flags); \
            } while(0)
            EMIT(32,32,f32i32,a);EMIT(32,64,f32i64,a);EMIT(64,32,f64i32,b);EMIT(64,64,f64i64,b);
        }
    }
    _mm_setcsr(original); return 0;
}
