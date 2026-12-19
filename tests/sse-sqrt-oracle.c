/* Optional x86-64 test oracle: emit operand, result, and MXCSR bits. */
#include <inttypes.h>
#include <stdint.h>
#include <stdio.h>
#include <xmmintrin.h>

static uint64_t seed = UINT64_C(0x29392709c7c87e11);
static uint64_t sample(void) {
    seed ^= seed << 13; seed ^= seed >> 7; seed ^= seed << 17;
    return seed;
}
static const uint32_t f32[] = {
    0, 0x80000000, 1, 0x80000001, 0x007fffff, 0x00800000,
    0x3f800000, 0x40000000, 0x40800000, 0x7f7fffff,
    0x7f800000, 0xff800000, 0x7fc12345, 0xff812345
};
static const uint64_t f64[] = {
    0, 0x8000000000000000ULL, 1, 0x8000000000000001ULL,
    0x000fffffffffffffULL, 0x0010000000000000ULL,
    0x3ff0000000000000ULL, 0x4000000000000000ULL, 0x4010000000000000ULL,
    0x7fefffffffffffffULL, 0x7ff0000000000000ULL, 0xfff0000000000000ULL,
    0x7ff8123456789abcULL, 0xfff0123456789abcULL
};
int main(void) {
    unsigned original = _mm_getcsr();
    for (unsigned mode = 0; mode < 4; ++mode) {
        for (unsigned denorm = 0; denorm < 2; ++denorm) {
            unsigned mx = 0x1f80 | (mode << 13) | (denorm ? 0x8040 : 0);
            for (size_t i = 0; i < sizeof f32 / sizeof *f32 + 512; ++i) {
                uint32_t a = i < sizeof f32 / sizeof *f32 ? f32[i] : (uint32_t)sample(), r32;
                uint64_t b = i < sizeof f64 / sizeof *f64 ? f64[i] : sample(), r64;
                _mm_setcsr(mx);
                __asm__ volatile ("movd %1, %%xmm0; sqrtss %%xmm0, %%xmm0; movd %%xmm0, %0"
                    : "=r"(r32) : "r"(a) : "xmm0");
                printf("32 %x %" PRIx32 " %" PRIx32 " %x\n", mx, a, r32, _mm_getcsr() & 63);
                _mm_setcsr(mx);
                __asm__ volatile ("movq %1, %%xmm0; sqrtsd %%xmm0, %%xmm0; movq %%xmm0, %0"
                    : "=r"(r64) : "r"(b) : "xmm0");
                printf("64 %x %" PRIx64 " %" PRIx64 " %x\n", mx, b, r64, _mm_getcsr() & 63);
            }
        }
    }
    _mm_setcsr(original);
    return 0;
}
