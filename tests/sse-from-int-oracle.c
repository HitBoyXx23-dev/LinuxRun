/* Native x86-64 signed-integer-to-scalar-floating-point oracle. */
#define main sqrt_oracle_main
#include "sse-sqrt-oracle.c"
#undef main
#define CONVERT(op,move) __asm__ volatile(op " %2, %%xmm0; " move " %%xmm0, %0; stmxcsr %1" \
    : "=r"(dst),"=m"(observed) : "r"(src) : "xmm0")
#define CONVERTER(name,S,D,op,move) \
static uint##D##_t name(uint##S##_t src, unsigned mx, unsigned *flags){ \
    unsigned observed; uint##D##_t dst; _mm_setcsr(mx); CONVERT(op,move); \
    *flags=observed&63; return dst; \
}
CONVERTER(i32f32,32,32,"cvtsi2ss","movd")
CONVERTER(i32f64,32,64,"cvtsi2sd","movq")
CONVERTER(i64f32,64,32,"cvtsi2ss","movd")
CONVERTER(i64f64,64,64,"cvtsi2sd","movq")
static const uint32_t p32[]={
  0,1,0xffffffffU,0x80000000U,0x7fffffffU,0x00ffffffU,0x01000000U,
  0x01000001U,0x01000003U,0xfeffffffU,0xfefffffdU
};
static const uint64_t p64[]={
  0,1,0xffffffffffffffffULL,0x8000000000000000ULL,0x7fffffffffffffffULL,
  0x001fffffffffffffULL,0x0020000000000000ULL,0x0020000000000001ULL,
  0x0020000000000003ULL,0xffdfffffffffffffULL,0xffdffffffffffffdULL
};
int main(void){
    unsigned original=_mm_getcsr();
    for(unsigned mode=0;mode<4;++mode){
        unsigned mx=0x1f80|(mode<<13), flags;
        size_t cases=sizeof p32/sizeof *p32;
        for(size_t i=0;i<cases+512;++i){
            uint32_t a=i<cases?p32[i]:(uint32_t)sample();
            uint64_t b=i<cases?p64[i]:sample();
            #define EMIT(S,D,F,src) do { \
                uint##D##_t dst=F(src,mx,&flags); \
                printf("%d %d %x %" PRIx64 " %" PRIx64 " %x\n",S,D,mx,(uint64_t)src,(uint64_t)dst,flags); \
            } while(0)
            EMIT(32,32,i32f32,a);EMIT(32,64,i32f64,a);EMIT(64,32,i64f32,b);EMIT(64,64,i64f64,b);
        }
    }
    _mm_setcsr(original); return 0;
}
