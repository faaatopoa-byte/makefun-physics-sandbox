// A tiny seeded random generator (mulberry32), so a screenshot scene built
// from a seed always builds the same scene. One job: deterministic randomness.

/** A random function that returns a float in [0, 1) from the given seed. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A float in [min, max) from a random function. */
export function range(random, min, max) {
  return min + random() * (max - min);
}

/** An integer in [min, max] from a random function. */
export function intIn(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}
