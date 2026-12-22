import { useCallback, useEffect, useRef } from 'react';

/** Playing time after which a video counts as watched. */
export const WATCHED_AFTER_MS = 30_000;

/**
 * Adds up the time the player is actually playing (pauses and buffering do not count)
 * and calls `onWatched` once. Returns the function the player reports its state to.
 */
export function useWatchTimer(onWatched?: () => void) {
  const callback = useRef(onWatched);
  useEffect(() => {
    callback.current = onWatched;
  }, [onWatched]);
  const state = useRef<{ played: number; since?: number; timer?: ReturnType<typeof setTimeout>; done?: boolean }>({ played: 0 });

  const setPlaying = useCallback((playing: boolean) => {
    const s = state.current;
    if (s.done || playing === (s.since !== undefined)) return;
    if (playing) {
      s.since = Date.now();
      s.timer = setTimeout(() => {
        s.done = true;
        callback.current?.();
      }, WATCHED_AFTER_MS - s.played);
    } else {
      clearTimeout(s.timer);
      s.played += Date.now() - (s.since ?? Date.now());
      s.since = undefined;
    }
  }, []);

  useEffect(() => () => clearTimeout(state.current.timer), []);

  return setPlaying;
}
