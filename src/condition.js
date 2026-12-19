module.exports=(cpu,cc)=>{
 const z=!!cpu.z,cf=!!cpu.cf,sf=!!cpu.sf,of=!!cpu.of;
 return [of,cf,z,cf||z,sf,!!cpu.pf,sf!==of,z||sf!==of][(cc&15)>>1]!==!!(cc&1);
};
