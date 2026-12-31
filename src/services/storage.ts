import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

/**
 * Keys mirror the Android SharedPreferences ("user_prefs") names so the data
 * model stays the same across both apps.
 */
export const Keys = {
  setupCompleted: 'setup_completed',
  userName: 'user_name',
  userAge: 'user_age',
  userHeight: 'user_height',
  userWeight: 'user_weight',
  language: 'language',
} as const;

export const dailyKey = (prefix: string, date: string) => `${prefix}_${date}`;

export async function getString(key: string): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(key);
  } catch {
    return null;
  }
}

export async function setString(key: string, value: string): Promise<void> {
  try {
    await AsyncStorage.setItem(key, value);
  } catch {
    // Storage failures are non-fatal; the UI keeps its in-memory state.
  }
}

export async function getNumber(key: string, fallback = 0): Promise<number> {
  const raw = await getString(key);
  const n = raw == null ? NaN : Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

export async function getBool(key: string): Promise<boolean> {
  return (await getString(key)) === 'true';
}

export const setNumber = (key: string, value: number) => setString(key, String(value));
export const setBool = (key: string, value: boolean) => setString(key, value ? 'true' : 'false');

/** Hooks on the same key stay in sync, so a summary can follow a checkbox on the same screen. */
const listeners = new Map<string, Set<(value: unknown) => void>>();

function useStoredState<T>(
  key: string,
  initial: T,
  read: (key: string) => Promise<T>,
  write: (key: string, value: T) => Promise<void>,
) {
  // The value remembers which key it belongs to, so a new key shows `initial` until it is read.
  const [stored, setStored] = useState({ key, value: initial, loaded: false });
  const value = stored.key === key ? stored.value : initial;
  const loaded = stored.key === key && stored.loaded;

  useEffect(() => {
    let active = true;
    read(key).then((v) => active && setStored({ key, value: v, loaded: true }));
    const listener = (next: unknown) => setStored({ key, value: next as T, loaded: true });
    const set = listeners.get(key) ?? new Set();
    set.add(listener);
    listeners.set(key, set);
    return () => {
      active = false;
      set.delete(listener);
    };
    // `initial`, `read` are stable per call site; reload only when the key changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const update = useCallback(
    (next: T) => {
      setStored({ key, value: next, loaded: true });
      listeners.get(key)?.forEach((listener) => listener(next));
      write(key, next);
    },
    [key, write],
  );

  // `loaded` is false until the value has been read from storage (an empty list may still be coming).
  return [value, update, loaded] as const;
}

function useStored<T>(
  key: string,
  initial: T,
  read: (key: string) => Promise<T>,
  write: (key: string, value: T) => Promise<void>,
) {
  const [value, update] = useStoredState(key, initial, read, write);
  return [value, update] as const;
}

export const useStoredBool = (key: string) => useStored(key, false, getBool, setBool);

export const useStoredString = (key: string) =>
  useStored(key, '', async (k) => (await getString(k)) ?? '', setString);

export const useStoredNumber = (key: string) =>
  useStored(key, 0, (k) => getNumber(k, 0), setNumber);

async function getList(key: string): Promise<string[]> {
  try {
    const value: unknown = JSON.parse((await getString(key)) ?? '[]');
    return Array.isArray(value) ? value.filter((v) => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

const setList = (key: string, value: string[]) => setString(key, JSON.stringify(value));

const emptyList: string[] = [];

/** Also says whether the list has been read yet, so an empty list can be told from one still loading. */
export const useStoredList = (key: string) => useStoredState(key, emptyList, getList, setList);
