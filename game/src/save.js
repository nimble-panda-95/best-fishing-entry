// save.js — the angler's persistent state: coins, gear tiers, unlocked
// spots, the logbook, and lifetime totals, kept in localStorage.

const SAVE_KEY = 'embermere-save-v1';

export function freshSave() {
  return {
    coins: 40,
    gear: { rod: 0, line: 0, lure: 0 },
    spots: ['dock', 'reeds'],
    log: {}, // speciesId -> { count, bestKg, golden }
    totalCatches: 0,
    totalEarned: 0,
    day: 1,
    hour: 7, // clock: 0..11, three hours per phase; 7 = dusk on day one
  };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return freshSave();
    const parsed = JSON.parse(raw);
    const base = freshSave();
    return {
      ...base,
      ...parsed,
      gear: { ...base.gear, ...(parsed.gear || {}) },
      log: parsed.log || {},
      spots: Array.isArray(parsed.spots) && parsed.spots.length ? parsed.spots : base.spots,
    };
  } catch {
    return freshSave();
  }
}

export function storeSave(save) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Storage full or blocked: the day still plays, it just will not persist.
  }
}

// Record a catch in the logbook. Returns true when the species is new.
export function recordCatch(save, caught) {
  const id = caught.species.id;
  const entry = save.log[id] || { count: 0, bestKg: 0, golden: 0 };
  const isNew = entry.count === 0;
  entry.count += 1;
  entry.bestKg = Math.max(entry.bestKg, caught.weightKg);
  if (caught.golden) entry.golden += 1;
  save.log[id] = entry;
  save.totalCatches += 1;
  save.coins += caught.value;
  save.totalEarned += caught.value;
  return isNew;
}

export function speciesSeen(save) {
  return Object.keys(save.log).filter((id) => save.log[id].count > 0).length;
}
