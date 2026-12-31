import { useStoredString } from '@/services/storage';

/** Whether videos open where the exercise begins, when the video says where. On unless the person turned it off. */
export function useSkipIntro() {
  const [stored, setStored] = useStoredString('skip_intro');
  return [stored !== 'off', (skip: boolean) => setStored(skip ? 'on' : 'off')] as const;
}
