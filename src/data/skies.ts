// The four skies over the Vale. They change what you see and hear, never a number of the rules.
export type SkyId = 'gold' | 'moon' | 'storm' | 'snow';
export const SKY_INFO: Record<SkyId, { name: string; ico: string }> = { gold: { name: 'Golden evening', ico: 'sun' }, moon: { name: 'Moonlit night', ico: 'moon' }, storm: { name: 'Thunderstorm', ico: 'storm' }, snow: { name: 'First snow', ico: 'snow' } };
export const SKY_IDS = Object.keys(SKY_INFO) as SkyId[];
