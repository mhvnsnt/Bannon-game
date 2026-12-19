import {model as skin} from './gear1.js'
export const model=skin
export const schema='bool';export const bounds=5;import {cloth} from './cloth.js';export const shader=cloth.replaceAll('MASK','uniformPanel1')
import {masks} from './wardrobeMasks.js'
export const textures={uniformPanel1:{source:masks[1]}}
