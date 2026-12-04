// A small seeded random number generator (mulberry32) plus the tiny helpers the world
// generator uses. The same seed always gives the same canyon, the same sites and the same dust,
// which is what makes every screenshot repeatable. Nothing here reads the clock or
// an unseeded stream.

export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A value in [min, max) from the seeded stream. */
export function randomRange(random, min, max) {
  return min + random() * (max - min);
}

/** An integer in [min, max] from the seeded stream. */
export function randomInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

/** One element of `items`, from the seeded stream. */
export function randomPick(random, items) {
  return items[Math.floor(random() * items.length)];
}
