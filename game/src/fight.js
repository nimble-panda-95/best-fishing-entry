// fight.js — the cast-to-catch logic, kept free of the DOM so it can be
// simulated headlessly: how long a bite takes, the nibble tease, and the
// tension fight where reeling into a surge snaps the line and slack loses
// the fish. Reading the fish beats mashing the button.

// Seconds until the real bite, after the bobber lands. Better lures and
// livelier water shorten the wait; a clumsy splash (accuracy 0..1) scares
// the swim and stretches it.
export function biteDelay(rng, stats, accuracy) {
  const base = rng.range(1.8, 5.2);
  const scare = 1 + (1 - accuracy) * 1.1;
  return (base * scare) / stats.biteSpeed;
}

// How many fake nibbles tease before the true bite.
export function nibbleCount(rng, species) {
  const shy = species.rarity === 'Legendary' || species.rarity === 'Epic' ? 0.75 : 0.45;
  let n = 0;
  while (n < 3 && rng.chance(shy)) n++;
  return n;
}

// One hooked fish. progress 0..1 is line recovered; tension 0..cap is how
// close the line is to snapping. The fish cycles calm -> surge -> run with
// its own rhythm; reeling gains most while it rests and spikes tension
// while it runs.
export class Fight {
  constructor(rng, species, stats) {
    this.rng = rng;
    this.species = species;
    this.stats = stats;
    this.strength = species.strength;
    this.progress = 0.22;
    this.tension = 18;
    this.mode = 'calm';
    this.modeTime = rng.range(0.7, 1.4);
    this.elapsed = 0;
    this.outcome = null; // 'caught' | 'snapped' | 'escaped'
    this.shake = 0; // how hard the rod is bending right now, for rendering
  }

  nextMode() {
    const roll = this.rng.next();
    if (this.mode === 'calm') {
      this.mode = roll < 0.62 ? 'surge' : 'run';
    } else if (this.mode === 'surge') {
      this.mode = roll < 0.55 ? 'calm' : 'run';
    } else {
      this.mode = roll < 0.8 ? 'calm' : 'surge';
    }
    const base = this.mode === 'calm' ? this.rng.range(0.9, 1.9)
      : this.mode === 'surge' ? this.rng.range(0.55, 1.05)
        : this.rng.range(0.45, 0.85);
    // Strong fish rest for less time.
    this.modeTime = base * (this.mode === 'calm' ? 1.25 - this.strength * 0.22 : 0.8 + this.strength * 0.25);
  }

  // Advance the fight. reeling: the player is holding the button.
  update(dt, reeling) {
    if (this.outcome) return this.outcome;
    this.elapsed += dt;
    this.modeTime -= dt;
    if (this.modeTime <= 0) this.nextMode();

    const s = this.strength;
    const cap = this.stats.tensionCap;
    if (reeling) {
      const gainRate = this.mode === 'calm' ? 0.145
        : this.mode === 'surge' ? 0.055 : 0.015;
      this.progress += gainRate * this.stats.reelRate / (0.55 + s * 0.5) * dt;
      const tensionRate = this.mode === 'calm' ? 16
        : this.mode === 'surge' ? 44 : 72;
      this.tension += tensionRate * s * this.stats.tensionGain * dt;
    } else {
      // Easing off bleeds tension fast but gives line back, worst in a run.
      this.tension -= 40 * dt;
      const slip = this.mode === 'run' ? 0.07 : this.mode === 'surge' ? 0.04 : 0.016;
      this.progress -= slip * (0.6 + s * 0.45) * dt;
    }
    // The fish pulls on its own even with no input.
    if (this.mode === 'run') this.tension += 7 * s * dt;
    this.tension = Math.max(0, Math.min(cap + 30, this.tension));
    this.progress = Math.max(0, Math.min(1, this.progress));
    this.shake = this.tension / cap;

    if (this.tension >= cap) this.outcome = 'snapped';
    else if (this.progress >= 1) this.outcome = 'caught';
    else if (this.progress <= 0.001 && this.elapsed > 1.2) this.outcome = 'escaped';
    return this.outcome;
  }
}
