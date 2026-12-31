import { useCallback } from 'react';

import { useStoredList } from '@/services/storage';

/** Videos the user has watched for at least 30 seconds, shared by every card that shows them. */
export function useWatched() {
  const [ids, setIds, ready] = useStoredList('watched_videos_30s');
  const has = useCallback((id: string) => ids.includes(id), [ids]);
  const mark = (id: string) => {
    if (!ids.includes(id)) setIds([...ids, id]);
  };
  return { has, mark, ids, ready };
}
