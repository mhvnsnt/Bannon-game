import {faceTextures} from './faceInk.js'
import {model as skin} from './gear0.js'
export const model=skin
export const schema='bool';export const bounds=5;import {cloth} from './cloth.js';export const shader=cloth.replaceAll('MASK','uniformPanel0')
import {masks} from './wardrobeMasks.js'
export const textures={...faceTextures,uniformPanel0:{source:masks[0]}}
