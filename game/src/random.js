// Seeded pseudo-random generator: the same seed always replays the same field,
// which is what makes the screenshot scenes and the ?seed= runs reproducible.

export function createSeededRandom(seed) {
  let state = (seed >>> 0) || 1;
  function nextFloat() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function range(min, max) {
    return min + nextFloat() * (max - min);
  }
  function int(min, max) {
    return Math.floor(range(min, max + 1));
  }
  function pick(list) {
    return list[Math.floor(nextFloat() * list.length)];
  }
  function chance(p) {
    return nextFloat() < p;
  }
  return { nextFloat, range, int, pick, chance };
}
