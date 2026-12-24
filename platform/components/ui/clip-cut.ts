/** The cut of the logo at four places, in the brand's own colours: what stands in for a clip's picture. */
const cuts = [
  { base: 'fill-ink', cut: 'fill-blue-600', points: '14,64 25,0 36,0 36,64' },
  { base: 'fill-blue-600', cut: 'fill-blue-700', points: '0,0 24,0 13,64 0,64' },
  { base: 'fill-blue-700', cut: 'fill-ink', points: '20,64 31,0 36,0 36,64' },
  { base: 'fill-ink', cut: 'fill-blue-700', points: '0,0 17,0 6,64 0,64' },
] as const;

/** Which of the four a clip gets follows from its address, so it is the same wherever the clip is shown. */
export function clipCut(seed: string) {
  let sum = 0;
  for (const letter of seed) sum = (sum * 31 + letter.charCodeAt(0)) % 9973;
  return cuts[sum % cuts.length] ?? cuts[0];
}
