// Wing, Talons, Flash, Downpour, Sunwheel. Each layer follows the source
// UVs of one wrestler. Painted in bind-space using the eyes as landmarks;
// cheek-only on Cain, over the faceplate on Bannon and Titan.
export const faceTextures={faceAtlas:{source:[
 'cdn/value.84e6e451b1b6206f775ed0558c68258ffbd3f422fe731907e76728a1a01d7f34.png',
 'cdn/value.cb931ff5e4b1c54f3d590ee8ea724ed3ffbd59d971cfece22c356f2dc70c2be0.png',
 'cdn/value.b7f159a4690084f7fa93ee5735d68ee341195f9c4bdbad5d777ab75982031036.png',
 'cdn/value.aa57cae0f9ecc011b46e1ec3dc5b1b84b6182a8e7bbdcbfbbc2645f60c931540.png',
 'cdn/value.9693d74eebf84e8bdd8bc80dcc2df2f606c135916ca8512a0d9f129951c8cde5.png',
 'cdn/value.d75bffa2e8242a642f880acb09617fc4012b88e9acb3b16f12b9307c595fb413.png',
]}}
// Two masks per byte (red 1/2, green 3/4, blue 5). Never filter
// between texels: low values encode edge shading, high values pigment.
export const faceCode=`
 let pattern=i32(performer_face(k));
 if(pattern>0 && pattern<=5 && seam<=2.85){
  let faceSample=textureLoad(faceAtlas,xy,clamp(i32(performer_id(k)),0,5),0).rgb;
  let f=faceSample[(pattern-1)/2];
  let packedFace=u32(round(255.*select(12.92*f,1.055*pow(f,1./2.4)-.055,f>.0031308)));
  let coat=(packedFace>>u32(((pattern-1)%2)*4))&15u;
  if(coat!=0u){
   let hue=colors[clamp(i32(performer_faceHue(k)),0,11)];
   let under=sqrt(max(0.,dot(col,vec3f(.26,.61,.13))));
   let enamel=select(vec3f(.008,.009,.014),hue,coat>=8u);
   col=mix(col,enamel*(.57+.58*under),select(.125*f32(coat),.92,coat>=8u));
  }
 }
`
