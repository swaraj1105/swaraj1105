// Helpers for a contribution calendar: an array of weeks, each an array of daily counts (Sunday first).
export function summarize(weeks) {
  const days = weeks.flat()
  let best = 0, run = 0
  for (const n of days) { run = n > 0 ? run + 1 : 0; if (run > best) best = run }
  // today may still be empty, so the current streak may start from yesterday
  let i = days.length - 1
  if (i >= 0 && days[i] === 0) i--
  let current = 0
  while (i >= 0 && days[i] > 0) { current++; i-- }
  return { current, best, total: days.reduce((a, b) => a + b, 0), active: days.filter((n) => n > 0).length }
}
