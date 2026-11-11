/** Single-character edit distance check for light typo tolerance. */
export function isFuzzySubstring(needle: string, haystack: string): boolean {
  if (!needle || !haystack) {
    return false;
  }
  if (haystack.includes(needle)) {
    return true;
  }
  if (needle.length < 3) {
    return false;
  }
  const window = needle.length;
  for (let i = 0; i <= haystack.length - window; i++) {
    const slice = haystack.slice(i, i + window);
    if (editDistanceAtMost(slice, needle, 1)) {
      return true;
    }
  }
  return editDistanceAtMost(haystack, needle, 1);
}

function editDistanceAtMost(a: string, b: string, max: number): boolean {
  if (Math.abs(a.length - b.length) > max) {
    return false;
  }
  let diff = 0;
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    if (a[i] !== b[i]) {
      diff += 1;
      if (diff > max) {
        return false;
      }
    }
  }
  return diff <= max;
}
