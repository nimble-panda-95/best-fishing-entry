// gear.js — the three upgrade tracks sold in the shop. Each tier changes how
// the cast and the fight actually play, not just a number on a card.

export const GEAR_TRACKS = [
  {
    id: 'rod', name: 'Rod', icon: 'rod',
    blurb: 'A stiffer blank reels faster and sets the hook sooner.',
    tiers: [
      { name: 'Willow Switch', cost: 0, reelRate: 1.0, hookWindow: 0.62 },
      { name: 'Split Cane', cost: 150, reelRate: 1.18, hookWindow: 0.72 },
      { name: 'Carbon Ember', cost: 450, reelRate: 1.38, hookWindow: 0.84 },
      { name: 'Aurora Glass', cost: 1100, reelRate: 1.62, hookWindow: 0.98 },
    ],
  },
  {
    id: 'line', name: 'Line', icon: 'line',
    blurb: 'Stronger line takes more tension before it sings, then snaps.',
    tiers: [
      { name: 'Twine', cost: 0, tensionCap: 100, tensionGain: 1.0 },
      { name: 'Braided Silk', cost: 140, tensionCap: 118, tensionGain: 0.9 },
      { name: 'Steel Leader', cost: 420, tensionCap: 138, tensionGain: 0.8 },
      { name: 'Moonwire', cost: 1000, tensionCap: 162, tensionGain: 0.68 },
    ],
  },
  {
    id: 'lure', name: 'Lure', icon: 'lure',
    blurb: 'A better lure draws bites sooner, and rarer mouths open.',
    tiers: [
      { name: 'Bread Crust', cost: 0, biteSpeed: 1.0 },
      { name: 'Copper Spoon', cost: 120, biteSpeed: 1.3 },
      { name: 'Glow Midge', cost: 380, biteSpeed: 1.65 },
      { name: 'Ember Fly', cost: 900, biteSpeed: 2.1 },
    ],
  },
];

export function gearStats(tiers) {
  const rod = GEAR_TRACKS[0].tiers[tiers.rod];
  const line = GEAR_TRACKS[1].tiers[tiers.line];
  const lure = GEAR_TRACKS[2].tiers[tiers.lure];
  return {
    reelRate: rod.reelRate,
    hookWindow: rod.hookWindow,
    tensionCap: line.tensionCap,
    tensionGain: line.tensionGain,
    biteSpeed: lure.biteSpeed,
    lureTier: tiers.lure,
  };
}
