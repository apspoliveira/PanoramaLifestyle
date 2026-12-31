import { MaterialIcons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, Text } from 'react-native';

import { RecipeContent } from '@/features/nutrition/components/RecipeContent';
import { mealImageFor } from '@/features/nutrition/data/mealMedia';
import { recipeById } from '@/features/nutrition/data/recipes';
import { useFavorites } from '@/features/nutrition/useFavorites';
import { useI18n } from '@/i18n';
import { recordRecent } from '@/services/recents';
import { Colors } from '@/theme';
import { Type } from '@/typography';

/** Activity_FullContent: recipe HTML in a styled page under a coloured toolbar. */
export default function RecipeScreen() {
  const { t } = useI18n();
  const { id } = useLocalSearchParams<{ id: string }>();
  const recipe = recipeById(id);
  const title = recipe?.title ?? t('nutrition_title');
  const recipeId = recipe?.id;
  const recipeTitle = recipe?.title;
  const category = t('nav_meal');
  const [favorites, toggleFavorite] = useFavorites();
  const favorite = recipeId !== undefined && favorites.includes(recipeId);

  useEffect(() => {
    if (!recipeId || !recipeTitle) return;
    recordRecent({
      id: recipeId,
      kind: 'nutrition',
      title: recipeTitle,
      category,
      href: `/recipe/${recipeId}`,
      categoryHref: '/nutrition',
    });
  }, [recipeId, recipeTitle, category]);

  return (
    <>
      <Stack.Screen
        options={{
          title,
          // Default native-stack header truncates the title to one line; recipe
          // titles run long, so wrap to two lines instead of cutting them off.
          headerTitle: () => (
            <Text numberOfLines={2} style={{ ...Type.bodyStrong, color: Colors.white, flexShrink: 1 }}>
              {title}
            </Text>
          ),
          headerStyle: { backgroundColor: Colors.nutrition },
          headerTintColor: Colors.white,
          headerRight: recipeId
            ? () => (
                <Pressable
                  role="button"
                  aria-label={t(favorite ? 'favorite_remove' : 'favorite_add')}
                  onPress={() => toggleFavorite(recipeId)}
                  style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                  <MaterialIcons name={favorite ? 'favorite' : 'favorite-border'} size={24} color={Colors.white} />
                </Pressable>
              )
            : undefined,
        }}
      />
      {recipe ? (
        <RecipeContent
          title={recipe.title}
          image={mealImageFor(recipe.id)}
          ingredients={recipe.ingredients}
          preparation={recipe.preparation}
          color={Colors.nutrition}
          onCook={() => router.push({ pathname: '/cook/[id]', params: { id: recipe.id } })}
        />
      ) : (
        <Text style={{ ...Type.heading, flex: 1, padding: 24, color: '#1E293B' }}>
          {t('nutrition_recipe_soon_title')}
        </Text>
      )}
    </>
  );
}
