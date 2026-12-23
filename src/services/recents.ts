import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { getString, setString } from '@/services/storage';
import { SECTIONS, type SectionId } from '@/theme';

export type RecentKind = 'talk' | 'nutrition' | 'workout';

export interface RecentItem {
  id: string;
  kind: RecentKind;
  title: string;
  /** Label of the pillar the item belongs to. */
  category: string;
  /** Where the card itself opens. */
  href: string;
  /** Where the category pill opens. */
  categoryHref: string;
  viewedAt: number;
}

const MAX_RECENTS = 8;

/** Link that reopens a pillar screen with the given video already selected. */
export function videoHref(pathname: string, videoId: string): string {
  return `${pathname.split('?')[0]}?video=${encodeURIComponent(videoId)}`;
}

/** Pillar a recent item belongs to, read from the screen it opens. */
export function sectionOfHref(href: string): SectionId | undefined {
  const name = href.split('?')[0].split('/').filter(Boolean).at(-1) ?? '';
  const id = name === 'talks-nutrition' ? 'nutrition' : name === 'talks-workout' ? 'workout' : name;
  return SECTIONS.find((section) => section.id === id)?.id;
}
const storageKey = (kind: RecentKind) => `recent_${kind}`;

/** Screens already showing a list, told when the history is cleared. */
const clearListeners = new Set<() => void>();

/** Forgets everything opened before, of every kind. */
export async function clearRecents(): Promise<void> {
  const kinds: RecentKind[] = ['talk', 'nutrition', 'workout'];
  await Promise.all(kinds.map((kind) => setString(storageKey(kind), '[]')));
  clearListeners.forEach((listener) => listener());
}

export async function loadRecents(kind: RecentKind): Promise<RecentItem[]> {
  const raw = await getString(storageKey(kind));
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RecentItem[]) : [];
  } catch {
    return [];
  }
}

/** Puts the item at the front of its kind's list, dropping an older entry with the same id. */
export async function recordRecent(item: Omit<RecentItem, 'viewedAt'>): Promise<void> {
  const current = await loadRecents(item.kind);
  const next = [
    { ...item, viewedAt: Date.now() },
    ...current.filter((entry) => entry.id !== item.id),
  ].slice(0, MAX_RECENTS);
  await setString(storageKey(item.kind), JSON.stringify(next));
}

/** Most recently viewed items of a kind, reloaded every time the screen regains focus. */
export function useRecents(kind: RecentKind): RecentItem[] {
  const [items, setItems] = useState<RecentItem[]>([]);

  useEffect(() => {
    const listener = () => setItems([]);
    clearListeners.add(listener);
    return () => {
      clearListeners.delete(listener);
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      loadRecents(kind).then((loaded) => active && setItems(loaded));
      return () => {
        active = false;
      };
    }, [kind]),
  );

  return items;
}
