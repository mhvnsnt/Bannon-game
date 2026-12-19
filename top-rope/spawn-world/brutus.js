import {model as skin} from './gear2.js'
export const model=skin
export const schema='bool';export const bounds=5;import {cloth} from './cloth.js';export const shader=cloth.replaceAll('MASK','uniformPanel2')
import {masks} from './wardrobeMasks.js'
export const textures={uniformPanel2:{source:masks[2]}}
