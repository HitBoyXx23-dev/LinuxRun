/* Actual legacy SSE instructions with reproducible IEEE edge cases. */
#define main sqrt_oracle_main
#include "sse-sqrt-oracle.c"
#undef main

typedef struct { uint64_t lo, hi; } vec;
#define DO(op, imm) __asm__ volatile( \
    "movdqu %1, %%xmm0; movdqu %2, %%xmm1; " op " $" #imm ", %%xmm1, %%xmm0; movdqu %%xmm0, %0" \
    : "=m"(out) : "m"(a), "m"(b) : "xmm0", "xmm1")
#define SELECT(op) do { switch (selector) { \
    case 0: DO(op,0); break; case 1: DO(op,1); break; \
    case 2: DO(op,2); break; case 3: DO(op,3); break; \
    case 4: DO(op,4); break; case 5: DO(op,5); break; \
    case 6: DO(op,6); break; case 7: DO(op,7); break; \
    default: DO(op,255); break; } } while (0)

int main(void) {
    unsigned original = _mm_getcsr();
    size_t n = sizeof f32 / sizeof *f32;
    for (unsigned shape=0; shape<4; ++shape)
    for (unsigned daz=0; daz<2; ++daz)
    for (unsigned selector=0; selector<9; ++selector)
    for (size_t i=0; i<n*n+256; ++i) {
        unsigned mx = 0x1f80 | (daz ? 0x40 : 0);
        vec a = {sample(), sample()}, b = {sample(), sample()}, out;
        if (i<n*n) {
            if (shape & 1) {
                a.lo = f64[i/n]; b.lo = f64[i%n];
                a.hi = f64[(i/n+1)%n]; b.hi = f64[(i%n+5)%n];
            } else {
                a.lo = ((uint64_t)f32[(i/n+1)%n]<<32) | f32[i/n];
                b.lo = ((uint64_t)f32[(i%n+5)%n]<<32) | f32[i%n];
                a.hi = ((uint64_t)f32[(i/n+2)%n]<<32) | f32[(i/n+3)%n];
                b.hi = ((uint64_t)f32[(i%n+3)%n]<<32) | f32[(i%n+4)%n];
            }
        }
        _mm_setcsr(mx);
        switch(shape) {
            case 0: SELECT("cmpps"); break;
            case 1: SELECT("cmppd"); break;
            case 2: SELECT("cmpss"); break;
            default: SELECT("cmpsd"); break;
        }
        printf("%u %u %x %016" PRIx64 "%016" PRIx64 " %016" PRIx64 "%016" PRIx64
               " %016" PRIx64 "%016" PRIx64 " %x\n",
            shape, selector == 8 ? 255 : selector, mx, a.hi,a.lo,b.hi,b.lo,out.hi,out.lo,_mm_getcsr());
    }
    _mm_setcsr(original);
    return 0;
}
