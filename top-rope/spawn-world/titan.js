import {model as skin} from './gear3.js'
export const model=skin
export const schema='bool';export const bounds=5;import {cloth} from './cloth.js';export const shader=cloth.replaceAll('MASK','uniformPanel3')
import {masks} from './wardrobeMasks.js'
export const textures={uniformPanel3:{source:masks[3]}}
