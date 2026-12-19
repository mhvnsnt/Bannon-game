import {build,material} from 'lib/mesh'
export {attributes} from 'lib/mesh'
export const local=true
export const schema='u8',bounds=60,shader=material()
export function mesh(m,l,t){const key=t.gates;build(m,g=>{
 function stone(x,y,z,a,b,c){g.box([x-a,y-b,z-c],[x+a,y+b,z+c],.035)}
 for(let j=-3;j<=3;j++){
 g.save();g.translate(j*2.48,0,-10.7+.19*j*j);g.rotate(0,-j*.13,0)
 const open=j+3<key,now=j+3===key
 g.color(.21,.025,240);stone(0,1.9,0,1.24,3.1,.3)
 for(let i=-1;i<=1;i+=2){g.color(.36,.034,235);for(let h=0;h<8;h++)stone(i*1.12,.6*h+.06,.34,.13,.29,.19);g.color(.72,.12,78);stone(i*1.11,4.78,.43,.24,.13,.23)}
 g.color(.1,.019,245);stone(0,1.46,.31,.92,2,.12)
 for(let i=-3;i<=3;i++){g.color(.39,.053,66);stone(i*.26,1.4,.46,.04,1.87,.04)}
 g.color(.76,.14,78);if(now||open)g.emissive(.89,.16,open?167:79,1.15)
 g.torus([0,3.76,.57],[0,0,1],.57,.055,28);g.torus([0,3.93,.59],[0,0,1],.17,.058,18);stone(0,3.55,.59,.045,.24,.045);stone(.09,3.39,.59,.088,.047,.04)
 for(let i=0;i<j+4;i++)stone((i-(j+3)/2)*.21,2.83,.6,.055,.135,.04)
 g.restore()}
})}
