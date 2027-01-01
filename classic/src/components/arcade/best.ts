/** Best scores live in localStorage; every access is guarded, and the page works when storage is blocked. */
const key = (id: string) => `arcade:best:${id}`;

export function readBest(id: string): number {
  try {
    const n = Number(localStorage.getItem(key(id)));
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

/** Stores the score when it beats the old best. Returns the best after the call. */
export function saveBest(id: string, score: number): number {
  const old = readBest(id);
  if (score <= old) return old;
  try {
    localStorage.setItem(key(id), String(Math.floor(score)));
  } catch {
    /* storage blocked: the best score just lasts for this visit */
  }
  return Math.floor(score);
}
