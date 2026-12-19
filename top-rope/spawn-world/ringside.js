export const sides=['north','south','west','east']
export const items=['','CHAIR','KENDO','CAN','LADDER','TABLE','WIRE','SPIKES','','','','','','','','TACKS','CART','TITLE','TUBES']
export const formats=['NORMAL','NO DQ','FALLS ANYWHERE','COUNT-OUT']
export const impacts=['','SHATTER!','ARM TANGLED','RING POST','STEEL STEPS','BARRICADE','TABLE BREAK','BARBED WIRE','SPIKES','PULLED FREE','FAN TOSS','DISQUALIFIED','TURNBUCKLE','CHAIR','KENDO','CAN','LADDER','TABLE','SET UP','DROPPED','FIRST BLOOD','UNTANGLED','CLATTER','WATCH THE ROPES']
export function wall(p){return Math.abs(p.x)>Math.abs(p.z)?p.x>0?'east':'west':p.z>0?'south':'north'}
export function hasRope(b,side){return b[side]===0||b[side]===2||(b[side]>=4&&b[side]<=6)}
