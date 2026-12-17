import { Stack, useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';

import { RecipeContent } from '@/features/nutrition/components/RecipeContent';
import { recipeById } from '@/features/nutrition/data/recipes';
import { useI18n } from '@/i18n';
import { Colors } from '@/theme';

/** Activity_FullContent: recipe HTML in a styled page under a coloured toolbar. */
export default function RecipeScreen() {
  const { t } = useI18n();
  const { id } = useLocalSearchParams<{ id: string }>();
  const recipe = recipeById(id);
  const title = recipe?.title ?? t('nutrition_title');

  return (
    <>
      <Stack.Screen
        options={{
          title,
          // Default native-stack header truncates the title to one line; recipe
          // titles run long, so wrap to two lines instead of cutting them off.
          headerTitle: () => (
            <Text numberOfLines={2} style={{ color: Colors.white, fontSize: 17, fontWeight: '600', flexShrink: 1 }}>
              {title}
            </Text>
          ),
          headerStyle: { backgroundColor: Colors.nutrition },
          headerTintColor: Colors.white,
        }}
      />
      {recipe ? (
        <RecipeContent
          ingredients={recipe.ingredients}
          preparation={recipe.preparation}
          color={Colors.nutrition}
        />
      ) : (
        <Text style={{ flex: 1, padding: 24, color: '#1E293B', fontSize: 28, fontWeight: '800' }}>
          {t('nutrition_recipe_soon_title')}
        </Text>
      )}
    </>
  );
}
