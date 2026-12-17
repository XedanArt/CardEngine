/**
 * PRNG déterministe : mulberry32.
 *
 * L'état du RNG est porté par le GameState (rngState) : aucune source
 * d'aléa externe (Date, Math.random, crypto) n'est utilisée nulle part
 * dans le moteur. Le même seed produit exactement la même partie.
 */

export interface Rng {
  state: number;
}

/** Prochain état après tirage. pur : ne mute pas. */
export function nextRngState(state: number): number {
  return (state + 0x6d2b79f5) | 0;
}

/** Tirage [0,1) à partir d'un état ; retourne [valeur, nouvel état]. */
export function random(state: number): { value: number; state: number } {
  let t = (state + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), 1 | t);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, state: t };
}

/** Entier uniforme [0, max) exclusif. */
export function randomInt(state: number, max: number): { value: number; state: number } {
  if (max <= 0) return { value: 0, state };
  const r = random(state);
  return { value: Math.floor(r.value * max), state: r.state };
}

/** Mélange de Fisher-Yates seedé (retourne un nouveau tableau). */
export function shuffled<T>(rng: Rng, items: readonly T[]): { result: T[]; rng: Rng } {
  const out = items.slice();
  let state = rng.state;
  for (let i = out.length - 1; i > 0; i--) {
    const r = randomInt(state, i + 1);
    state = r.state;
    const j = r.value;
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return { result: out, rng: { state } };
}

/** Insertion deterministic d'éléments dans un tableau (pour le mulligan). */
export function deterministicInsert<T>(rng: Rng, target: T[], items: readonly T[]): { result: T[]; rng: Rng } {
  let state = rng.state;
  const out = target.slice();
  for (const item of items) {
    const r = randomInt(state, out.length + 1);
    state = r.state;
    out.splice(r.value, 0, item);
  }
  return { result: out, rng: { state } };
}