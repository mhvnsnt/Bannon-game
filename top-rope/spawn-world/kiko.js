import {model as skin} from './gear5.js'
export const model=skin
export const schema='bool';export const bounds=5;import {cloth} from './cloth.js';export const shader=cloth.replaceAll('MASK','uniformPanel5')
import {masks} from './wardrobeMasks.js'
export const textures={uniformPanel5:{source:masks[5]}}
