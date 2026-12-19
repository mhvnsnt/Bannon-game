// InputMatrix cyclic SoA; move 0 is null. ts is match simulation time in ms.
export const schema={
 round:'u16',initialized:'bool',frames:'u32',ts:'u32[600]',stickX:'f32[600]',stickY:'f32[600]',magnitude:'f32[600]',moveId:'u8[600]',
 current:'u8',last:'u8',plan:'u8',attempts:'u32[13]',pending:'u32[169]',heat:'f32',sampled:'bool',style:'u8'
}
