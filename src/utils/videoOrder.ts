/** 1 for 1 January up to 365 (366 in a leap year) for 31 December. */
export function dayOfYear(date: Date): number {
  const days = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(date.getFullYear(), 0, 0);
  return Math.round(days / 86_400_000);
}

/**
 * The list starting at video number `day` (1 = first), then on to the end and back to the first.
 * Day 1 starts at video 1, day 2 at video 2, ...; after the last video it starts over at 1.
 */
export function rotateByDay<T>(videos: readonly T[], day: number): T[] {
  if (videos.length === 0) return [];
  const start = (((day - 1) % videos.length) + videos.length) % videos.length;
  return [...videos.slice(start), ...videos.slice(0, start)];
}

/** Videos not in `seen` first; both groups keep their order. */
export function unwatchedFirst<T extends { id: string }>(videos: readonly T[], seen: ReadonlySet<string>): T[] {
  return [...videos.filter((video) => !seen.has(video.id)), ...videos.filter((video) => seen.has(video.id))];
}

/**
 * For videos that share a title: their number among those, by order in `videos`.
 * Videos with a title of their own are left out.
 */
export function episodeNumbers(
  videos: readonly { id: string; title?: string }[],
  clean: (title: string) => string,
): Map<string, { n: number; total: number }> {
  const groups = new Map<string, string[]>();
  for (const video of videos) {
    const key = clean(video.title ?? '').trim().toLowerCase();
    if (!key) continue;
    groups.set(key, [...(groups.get(key) ?? []), video.id]);
  }
  const result = new Map<string, { n: number; total: number }>();
  for (const ids of groups.values()) {
    if (ids.length > 1) ids.forEach((id, index) => result.set(id, { n: index + 1, total: ids.length }));
  }
  return result;
}
