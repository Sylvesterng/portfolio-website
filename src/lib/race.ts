/** What one side of the race shows after a given time. */
export function laneAt(elapsedMs: number, totalSeconds: number): { label: string; done: boolean } {
  const totalMs = totalSeconds * 1000;
  const shown = Math.min(Math.max(elapsedMs, 0), totalMs);
  // Round down, so the final time never shows before the lane is done.
  return { label: `${(Math.floor(shown / 100) / 10).toFixed(1)}s`, done: elapsedMs >= totalMs };
}
