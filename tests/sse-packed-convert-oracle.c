/* Actual x86-64 0F 5B register instructions (no AVX substitutions). */
#define main sqrt_oracle_main
#include "sse-sqrt-oracle.c"
#undef main
static const uint32_t p32[] = {
    0x3f000000,0x3fc00000,0x40200000,0xbf000000,0xbfc00000,0xc0200000,
    0x4effffff,0x4f000000,0xcf000000,0xcf000001,0x5effffff,0x5f000000,0xdf000000,0xdf000001
};
typedef struct { uint32_t w[4]; } vec;
#define CONV(op) __asm__ volatile( \
    "movdqu %1, %%xmm0; " op " %%xmm0, %%xmm1; movdqu %%xmm1, %0" \
    : "=m"(out) : "m"(in) : "xmm0", "xmm1")
static const uint32_t integer_edges[]={
    0,1,UINT32_MAX,0x00ffffff,0x01000000,0x01000001,0x01000003,
    0xfeffffff,0xfefffffd,0x7fffffff,0x80000000,0x80000001,0x40000040
};
int main(void) {
    unsigned original=_mm_getcsr();
    size_t n1=sizeof f32/sizeof *f32,n2=sizeof p32/sizeof *p32,n3=sizeof integer_edges/sizeof *integer_edges;
    for(unsigned op=0;op<3;++op) for(unsigned rc=0;rc<4;++rc) for(unsigned daz=0;daz<2;++daz)
    for(size_t i=0;i<320;++i){
        unsigned mx=0x1f80|(rc<<13)|(daz?0x8040:0)|(i&1?4:0);
        vec in,out;
        for(unsigned j=0;j<4;++j){
            size_t k=(i+j*7)%(n1+n2);
            in.w[j]=i>=64?(uint32_t)sample():op==0?integer_edges[(i+j*3)%n3]:k<n1?f32[k]:p32[k-n1];
        }
        _mm_setcsr(mx);
        switch(op){
          case 0: CONV("cvtdq2ps"); break;
          case 1: CONV("cvtps2dq"); break;
          default: CONV("cvttps2dq"); break;
        }
        printf("%u %x %08" PRIx32 "%08" PRIx32 "%08" PRIx32 "%08" PRIx32
               " %08" PRIx32 "%08" PRIx32 "%08" PRIx32 "%08" PRIx32 " %x\n",
               op,mx,in.w[3],in.w[2],in.w[1],in.w[0],out.w[3],out.w[2],out.w[1],out.w[0],_mm_getcsr());
    }
    _mm_setcsr(original);
    return 0;
}
