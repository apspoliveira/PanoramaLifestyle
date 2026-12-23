import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Stack, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { mealImageFor } from '@/features/nutrition/data/mealMedia';
import { allRecipes } from '@/features/nutrition/data/recipes';
import { searchRecipes } from '@/features/nutrition/data/recipeSearch';
import { useFavorites } from '@/features/nutrition/useFavorites';
import { useI18n } from '@/i18n';
import { Colors } from '@/theme';
import { Type } from '@/typography';
import { readableOnWhite } from '@/utils/colors';

const COLOR = Colors.nutrition;
const SORTED = [...allRecipes].sort((a, b) => a.title.localeCompare(b.title, 'pt'));

/** Every recipe, searchable by name or ingredient, with the user's favourites. */
export default function RecipesScreen() {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [favorites, toggleFavorite] = useFavorites();

  const shown = useMemo(() => {
    const pool = onlyFavorites ? SORTED.filter((recipe) => favorites.includes(recipe.id)) : SORTED;
    return searchRecipes(pool, query);
  }, [query, onlyFavorites, favorites]);

  return (
    <View style={styles.page}>
      <Stack.Screen
        options={{
          title: t('recipes_title'),
          headerStyle: { backgroundColor: COLOR },
          headerTintColor: Colors.white,
        }}
      />
      <View style={styles.top}>
        <View style={styles.search}>
          <MaterialIcons name="search" size={22} color="#49454F" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t('recipes_search')}
            placeholderTextColor="#79747E"
            aria-label={t('recipes_search')}
            autoCorrect={false}
            returnKeyType="search"
            style={styles.input}
          />
          {query !== '' && (
            <Pressable role="button" aria-label={t('recipes_clear_search')} onPress={() => setQuery('')} style={styles.iconButton}>
              <MaterialIcons name="close" size={20} color="#49454F" />
            </Pressable>
          )}
        </View>
        <View role="tablist" style={styles.filters}>
          {[false, true].map((favoritesTab) => {
            const selected = onlyFavorites === favoritesTab;
            return (
              <Pressable
                key={String(favoritesTab)}
                role="tab"
                aria-selected={selected}
                onPress={() => setOnlyFavorites(favoritesTab)}
                style={[styles.filter, selected && styles.filterSelected]}>
                <Text style={[styles.filterText, selected && styles.filterTextSelected]}>
                  {favoritesTab ? `${t('recipes_favorites')} (${favorites.length})` : t('recipes_all')}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <FlatList
        data={shown}
        keyExtractor={(recipe) => recipe.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.empty}>
            {t(onlyFavorites && favorites.length === 0 ? 'recipes_empty_favorites' : 'recipes_empty')}
          </Text>
        }
        renderItem={({ item }) => {
          const image = mealImageFor(item.id);
          const favorite = favorites.includes(item.id);
          return (
            <View style={styles.row}>
              <Pressable
                role="link"
                aria-label={item.title}
                onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: item.id } })}
                style={({ pressed }) => [styles.open, pressed && { opacity: 0.7 }]}>
                <View style={styles.thumb}>
                  {image !== undefined && <Image source={image} alt="" style={StyleSheet.absoluteFill} contentFit="cover" />}
                </View>
                <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
              </Pressable>
              <Pressable
                role="button"
                aria-label={`${t(favorite ? 'favorite_remove' : 'favorite_add')}: ${item.title}`}
                onPress={() => toggleFavorite(item.id)}
                style={styles.iconButton}>
                <MaterialIcons
                  name={favorite ? 'favorite' : 'favorite-border'}
                  size={24}
                  color={favorite ? readableOnWhite(COLOR) : '#79747E'}
                />
              </Pressable>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: COLOR },
  top: { width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 16, gap: 10 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: Colors.white, borderRadius: 24, paddingLeft: 14, paddingRight: 4, minHeight: 48 },
  input: { ...Type.body, lineHeight: undefined, flex: 1, minWidth: 0, color: '#1C1B1F', paddingVertical: 10 },
  filters: { flexDirection: 'row', gap: 8 },
  filter: { minHeight: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: 'rgba(255, 255, 255, 0.55)', justifyContent: 'center' },
  filterSelected: { backgroundColor: Colors.white },
  filterText: { ...Type.label, color: '#1C1B1F' },
  filterTextSelected: { color: readableOnWhite(COLOR) },
  list: { width: '100%', maxWidth: 760, alignSelf: 'center', padding: 16, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white, borderRadius: 16, paddingRight: 4 },
  open: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10 },
  thumb: { width: 56, height: 56, borderRadius: 12, overflow: 'hidden', backgroundColor: Colors.hintCardBg },
  title: { ...Type.bodyStrong, color: '#1C1B1F', flex: 1 },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  empty: { ...Type.body, color: '#1C1B1F', backgroundColor: Colors.white, borderRadius: 16, padding: 20, textAlign: 'center' },
});
