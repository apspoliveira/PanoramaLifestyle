import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect } from 'react';

/** Keeps the screen on while the user follows along. Not every browser allows it. */
export function useScreenAwake(tag: string) {
  useEffect(() => {
    const active = activateKeepAwakeAsync(tag).then(
      () => true,
      () => false,
    );
    return () => {
      active.then((on) => (on ? deactivateKeepAwake(tag) : undefined)).catch(() => {});
    };
  }, [tag]);
}
