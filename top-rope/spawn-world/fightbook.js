// Room ledger, indexed by roster id, not by seat or human player.
export const schema={
 fights:'u32',generation:'u32',winner:'u8[256]',loser:'u8[256]',date:'u32[256]',kind:'u8[256]',
 // Exact sufficient statistic for 30-day exponential decay even after log wraps.
 rivalry:'f32[36]',asOf:'u32[36]',
 pulls:'u32',uses:'u32[13]',wins:'u32[13]',damage:'f32[13]',lastUsed:'u32[13]',transitions:'u32[169]',
 combos:'u16',chain:'u16[256]',weight:'u32[256]',born:'u32[256]',discovered:'u32[256]',
 styles:'u8',distribution:'f32[60]',gen:'u32[12]',found:'u32[12]'
}
