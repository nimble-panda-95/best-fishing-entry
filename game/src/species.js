// species.js — the twelve fish of Embermere lake, the four spots, and the
// four times of day. Every species has its own silhouette and colours so the
// logbook wall reads at a glance, plus where and when it bites.

export const PHASES = [
  { id: 'dawn', name: 'Dawn', icon: 'sunrise' },
  { id: 'day', name: 'Day', icon: 'sun' },
  { id: 'dusk', name: 'Dusk', icon: 'sunset' },
  { id: 'night', name: 'Night', icon: 'moon' },
];

export const SPOTS = [
  {
    id: 'dock', name: 'Old Dock', unlockCost: 0,
    blurb: 'Shallow and friendly. Small fish, quick bites.',
    castMin: 430, castMax: 900,
  },
  {
    id: 'reeds', name: 'Reed Beds', unlockCost: 0,
    blurb: 'Ambush country. Long fish hide in the green.',
    castMin: 560, castMax: 1080,
  },
  {
    id: 'deep', name: 'The Deep Hole', unlockCost: 300,
    blurb: 'Cold black water. Heavy things sleep down there.',
    castMin: 640, castMax: 1160,
  },
  {
    id: 'falls', name: 'Falls Pool', unlockCost: 800,
    blurb: 'Foam and current under the little waterfall.',
    castMin: 600, castMax: 1140,
  },
];

// weightKg: [min, max]; valuePerKg in coins; strength scales the fight.
// spots/phases: relative bite weights (missing key = never).
// art: body proportions and paint for fishart.js.
export const SPECIES = [
  {
    id: 'minnow', name: 'Pebble Minnow', rarity: 'Common',
    weightKg: [0.05, 0.3], valuePerKg: 14, strength: 0.35,
    spots: { dock: 10, reeds: 4 }, phases: { dawn: 5, day: 6, dusk: 4, night: 1 },
    art: { len: 0.55, depth: 0.34, tail: 'fork', pattern: 'plain',
      back: '#7d94a6', belly: '#e8eef2', fin: '#a9bfce', mark: '#5d7488' },
    note: 'A silver flicker. The lake is full of them.',
  },
  {
    id: 'perch', name: 'Sun Perch', rarity: 'Common',
    weightKg: [0.2, 0.9], valuePerKg: 22, strength: 0.55,
    spots: { dock: 7, reeds: 5, falls: 2 }, phases: { dawn: 4, day: 8, dusk: 5, night: 0 },
    art: { len: 0.8, depth: 0.52, tail: 'round', pattern: 'stripes',
      back: '#d98a2b', belly: '#f6d488', fin: '#b45f1d', mark: '#8a4a12' },
    note: 'Wears the afternoon on its sides.',
  },
  {
    id: 'pike', name: 'Reed Pike', rarity: 'Uncommon',
    weightKg: [0.8, 3.2], valuePerKg: 30, strength: 1.0,
    spots: { reeds: 9, dock: 1 }, phases: { dawn: 6, day: 4, dusk: 6, night: 1 },
    art: { len: 1.5, depth: 0.3, tail: 'fork', pattern: 'spots',
      back: '#4c6b35', belly: '#cfd8a8', fin: '#5f7f3e', mark: '#e6e2b0' },
    note: 'A green torpedo with opinions about ducks.',
  },
  {
    id: 'catfish', name: 'Mud Catfish', rarity: 'Uncommon',
    weightKg: [1.2, 5.5], valuePerKg: 26, strength: 1.15,
    spots: { deep: 7, dock: 2 }, phases: { dawn: 1, day: 1, dusk: 4, night: 8 },
    art: { len: 1.25, depth: 0.42, tail: 'round', pattern: 'plain', whiskers: true,
      back: '#5a4a3a', belly: '#b8a58c', fin: '#6e5a44', mark: '#3e3226' },
    note: 'Whiskers first, questions later.',
  },
  {
    id: 'eel', name: 'Glass Eel', rarity: 'Uncommon',
    weightKg: [0.3, 1.1], valuePerKg: 44, strength: 0.8,
    spots: { deep: 5, reeds: 3 }, phases: { dawn: 0, day: 0, dusk: 3, night: 9 },
    art: { len: 1.7, depth: 0.2, tail: 'point', pattern: 'glow',
      back: '#3f8f8a', belly: '#bfe8dd', fin: '#57b3a6', mark: '#d8fff2' },
    note: 'You can almost read through it. Almost.',
  },
  {
    id: 'trout', name: 'Ember Trout', rarity: 'Uncommon',
    weightKg: [0.5, 2.0], valuePerKg: 48, strength: 0.95,
    spots: { falls: 9, reeds: 2 }, phases: { dawn: 7, day: 3, dusk: 7, night: 0 },
    art: { len: 1.05, depth: 0.4, tail: 'fork', pattern: 'spots',
      back: '#7a4a3a', belly: '#f2c99b', fin: '#a85f3d', mark: '#e2483d' },
    note: 'Sparks along its flank, fire in its run.',
  },
  {
    id: 'bass', name: 'Storm Bass', rarity: 'Rare',
    weightKg: [1.0, 4.0], valuePerKg: 52, strength: 1.35,
    spots: { deep: 6, falls: 3, reeds: 2 }, phases: { dawn: 4, day: 6, dusk: 5, night: 2 },
    art: { len: 1.1, depth: 0.5, tail: 'fork', pattern: 'stripes',
      back: '#2e4a6b', belly: '#c3d4e2', fin: '#3d618a', mark: '#16283d' },
    note: 'Hits like weather coming over the ridge.',
  },
  {
    id: 'gar', name: 'Bramble Gar', rarity: 'Rare',
    weightKg: [1.5, 4.5], valuePerKg: 58, strength: 1.3,
    spots: { reeds: 6, deep: 2 }, phases: { dawn: 5, day: 2, dusk: 6, night: 2 },
    art: { len: 1.8, depth: 0.26, tail: 'round', pattern: 'spots', snout: true,
      back: '#5c5a35', belly: '#d6d2a4', fin: '#74713f', mark: '#33331c' },
    note: 'Armoured, patient, and mostly teeth.',
  },
  {
    id: 'carp', name: 'Moon Carp', rarity: 'Rare',
    weightKg: [2.0, 7.0], valuePerKg: 64, strength: 1.25,
    spots: { dock: 2, deep: 4, falls: 2 }, phases: { dawn: 1, day: 0, dusk: 3, night: 8 },
    art: { len: 1.2, depth: 0.55, tail: 'round', pattern: 'scales',
      back: '#c9b458', belly: '#f4e9c0', fin: '#a8923e', mark: '#8a7430' },
    note: 'It surfaces only when the moon does.',
  },
  {
    id: 'koi', name: 'Lantern Koi', rarity: 'Epic',
    weightKg: [0.8, 2.6], valuePerKg: 120, strength: 1.1,
    spots: { dock: 1, falls: 2, reeds: 1 }, phases: { dawn: 2, day: 1, dusk: 6, night: 3 },
    art: { len: 1.0, depth: 0.46, tail: 'flow', pattern: 'patches', glow: true,
      back: '#e8641e', belly: '#fdf3e3', fin: '#f28c4a', mark: '#fff7ea' },
    note: 'Carries its own light into the dusk.',
  },
  {
    id: 'sturgeon', name: 'Velvet Sturgeon', rarity: 'Epic',
    weightKg: [6.0, 18.0], valuePerKg: 72, strength: 1.9,
    spots: { deep: 3 }, phases: { dawn: 2, day: 2, dusk: 4, night: 5 },
    art: { len: 1.9, depth: 0.38, tail: 'shark', pattern: 'plain', whiskers: true,
      back: '#4a4f57', belly: '#c9ccd1', fin: '#5d636d', mark: '#2e3238' },
    note: 'Older than the dock. Older than the village.',
  },
  {
    id: 'salmon', name: 'Aurora Salmon', rarity: 'Legendary',
    weightKg: [2.5, 6.5], valuePerKg: 160, strength: 1.7,
    spots: { falls: 2.5 }, phases: { dawn: 6, day: 1, dusk: 2, night: 0 },
    art: { len: 1.35, depth: 0.44, tail: 'fork', pattern: 'aurora',
      back: '#2e7f76', belly: '#e9f2e4', fin: '#c25b7a', mark: '#7fe0c3' },
    note: 'The sky, caught mid-shimmer, with fins.',
  },
];

export const RARITY_ORDER = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLORS = {
  Common: '#b8c4cc', Uncommon: '#7fc97f', Rare: '#5aa7e8',
  Epic: '#c07fe8', Legendary: '#f2b63d',
};

// How strongly a species wants to bite at this spot, phase and cast distance.
// distance01: 0 = landed close, 1 = landed far. Bigger fish favour far casts.
// lureTier lifts the rare end of the table.
export function biteWeight(species, spotId, phaseId, distance01, lureTier) {
  const spotW = species.spots[spotId] || 0;
  const phaseW = species.phases[phaseId] || 0;
  if (spotW === 0 || phaseW === 0) return 0;
  const sizeBias = 0.55 + distance01 * (species.weightKg[1] > 2 ? 1.1 : 0.35);
  const rarityIdx = RARITY_ORDER.indexOf(species.rarity);
  const lureLift = 1 + lureTier * 0.22 * rarityIdx;
  return spotW * phaseW * sizeBias * lureLift;
}

export function pickSpecies(rng, spotId, phaseId, distance01, lureTier) {
  const weights = SPECIES.map((s) => biteWeight(s, spotId, phaseId, distance01, lureTier));
  return SPECIES[rng.weighted(weights)];
}

// A caught fish: weight skewed toward the small end, length from weight,
// value from weight, and a rare golden variant worth triple.
export function rollCatch(rng, species) {
  const t = Math.pow(rng.next(), 1.6);
  const weightKg = species.weightKg[0] + t * (species.weightKg[1] - species.weightKg[0]);
  const golden = rng.chance(0.02);
  const lengthCm = Math.round(14 * Math.cbrt(weightKg) * species.art.len * 2.1);
  const value = Math.max(1, Math.round(weightKg * species.valuePerKg * (golden ? 3 : 1)));
  return { species, weightKg, lengthCm, value, golden };
}
