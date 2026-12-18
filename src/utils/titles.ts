/** Channel suffix and episode number add noise on small cards ("39. Brotos … | Rede NEWSTART"). */
export function cleanVideoTitle(title: string, dropNumber = false): string {
  const withoutChannel = title.replace(/\s*\|\s*Rede NEWSTART\s*$/i, '').trim();
  return dropNumber ? withoutChannel.replace(/^\d+\.\s+/, '') : withoutChannel;
}

/** "Today" / "Yesterday" for recent dates, the locale date otherwise. */
export function relativeDay(timestamp: number, language: string, labels: { today: string; yesterday: string }): string {
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(new Date()) - startOfDay(new Date(timestamp))) / 86_400_000);
  if (days <= 0) return labels.today;
  if (days === 1) return labels.yesterday;
  return new Date(timestamp).toLocaleDateString(language);
}
