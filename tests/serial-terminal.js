const {test}=require('node:test'),assert=require('node:assert/strict'),{PassThrough}=require('node:stream');
const {runSerialTerminal}=require('../src/serial-terminal');
const {CPU}=require('../src/pc');

test('cooperative terminal feeds bytes through COM1 and detaches stdin listener',async()=>{
 const c=new CPU(),input=new PassThrough(),log=[];
 c.mem.set([0xba,0xf8,0x03,0xec,0xf4],0x7c00); // MOV DX,3F8; IN AL,DX; HLT
 input.write(Buffer.from([10]));
 const result=await runSerialTerminal(c,{budget:8,input,write:line=>log.push(line)});
 assert.equal(result,undefined);assert.equal(c.get8(0),13);
 assert.equal(input.listenerCount('data'),0);assert.match(log[0],/halted/);
});
