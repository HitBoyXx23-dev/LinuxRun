// PCI configuration mechanism #1. Minimal configurable host bridge and ISA bridge.
module.exports=CPU=>{
 const read=CPU.prototype.portRead,write=CPU.prototype.portWrite;
 const config=(cpu,p)=>{const a=cpu.pciAddress>>>0;if(!(a&0x80000000)||(a&0x00ff0000))return 255;const dev=(a>>>11)&31,off=(a&252)+(p-0xcfc);const fn=(a>>>8)&7;const bytes=dev===1&&fn===1?[0x86,0x80,0x10,0x70,1,0,0,0,0,0,1,1]:fn!==0?null:dev===0?[0x86,0x80,0x37,0x12,0,0,0,0,0,0,0,6]:dev===1?[0x86,0x80,0,0x70,0,0,0,0,0,0,1,6]:null;if(bytes&&off===4&&cpu.pciCommands?.[dev*8+fn]!==undefined)return cpu.pciCommands[dev*8+fn];return bytes?(dev===1&&fn===0&&off===14?0x80:bytes[off]??0):255;};
 CPU.prototype.portRead=function(p){if(p>=0xcf8&&p<=0xcfb)return ((this.pciAddress>>>0)>>>((p-0xcf8)*8))&255;if(p>=0xcfc&&p<=0xcff)return config(this,p);return read.call(this,p)};
 CPU.prototype.portWrite=function(p,v){if(p>=0xcf8&&p<=0xcfb){const s=(p-0xcf8)*8;this.pciAddress=(((this.pciAddress>>>0)&~(255<<s))|((v&255)<<s))>>>0;return}if(p>=0xcfc&&p<=0xcff){const a=this.pciAddress>>>0,dev=(a>>>11)&31,fn=(a>>>8)&7,off=(a&252)+p-0xcfc;if((a&0x80000000)&&!(a&0x00ff0000)&&off===4&&((dev===0&&fn===0)||(dev===1&&fn<=1))){this.pciCommands??={};this.pciCommands[dev*8+fn]=v&7}return;}return write.call(this,p,v)};
 CPU.prototype.portReadWide=function(p,n){if(n===1)return this.portRead(p);if(![2,4].includes(n)||p<0xcf8||p+n>0xd00||(p<0xcfc&&p+n>0xcfc))throw Error('Wide port I/O not implemented');let v=0;for(let i=0;i<n;i++)v|=this.portRead(p+i)<<(8*i);return v>>>0};
 CPU.prototype.portWriteWide=function(p,n,v){if(n===1)return this.portWrite(p,v);if(![2,4].includes(n)||p<0xcf8||p+n>0xd00||(p<0xcfc&&p+n>0xcfc))throw Error('Wide port I/O not implemented');for(let i=0;i<n;i++)this.portWrite(p+i,v>>>(8*i)&255)};
};
