// Reproduce: cc -O2 -Wall -Wextra -Werror tests/x87-deferred-oracle.c -o /tmp/x87-deferred
// /tmp/x87-deferred | node tests/x87-deferred-diff.js
const assert=require('node:assert/strict');
const fs=require('node:fs');
const env=require('../src/x87env');
const stack=require('../src/x87stack');
const cases=fs.readFileSync(0,'utf8').trim().split('\n');
assert.equal(cases.length,2);
for(const line of cases){
 const [name,status,cleared]=line.split(' '),cpu={};env.reset(cpu);
 const set=(op,sub,value)=>assert(stack(cpu,op,sub,{load:()=>value}));
 if(name==='divide'){
  set(0xd9,0x28,0x37bn);assert(stack(cpu,0xd9,0xe8));assert(stack(cpu,0xd9,0xee));
  assert(stack(cpu,0xde,0xf9));
 }else{
  assert.equal(name,'compare');set(0xd9,0x28,0x37en);assert(stack(cpu,0xd9,0xe8));
  set(0xdd,0,0x7ff8000000000010n);assert(stack(cpu,0xdf,0xf1));
 }
 assert.equal(env.word(cpu,false),parseInt(status,16),line);
 assert(env.pending(cpu));env.clear(cpu);
 assert.equal(env.word(cpu,false),parseInt(cleared,16),line);assert(!env.pending(cpu));
}
console.log('Native x87 invalid/zero-divide pending status, suppressed pop and FNCLEX matched');
