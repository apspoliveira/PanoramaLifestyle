import { useStoredList } from '@/services/storage';

const KEY = 'favorite_recipes';

export function useFavorites() {
  const [favorites, setFavorites] = useStoredList(KEY);
  const toggle = (id: string) =>
    setFavorites(favorites.includes(id) ? favorites.filter((item) => item !== id) : [id, ...favorites]);
  return [favorites, toggle] as const;
}
