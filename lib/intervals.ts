// Only endpoints can change which records occupy a time interval.
function* timeSlices<T>(items: readonly T[], startOf: (item: T) => number, endOf: (item: T) => number) {
  const boundaries = [...new Set(items.flatMap(item => [startOf(item), endOf(item)]))].sort((a, b) => a - b);
  for (let i = 1; i < boundaries.length; i++) {
    const start = boundaries[i - 1], end = boundaries[i];
    const active = items.filter(item => startOf(item) < end && endOf(item) > start);
    if (active.length) yield { start, end, active };
  }
}
function containsInterval(start: number, end: number, innerStart: number, innerEnd: number) {
  return start <= innerStart && innerEnd <= end && (start < innerStart || innerEnd < end);
}

export { timeSlices, containsInterval };
