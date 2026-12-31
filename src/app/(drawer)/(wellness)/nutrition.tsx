import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { HealthTip } from '@/components/wellness/HealthTip';
import { MealCard } from '@/features/nutrition/components/MealCard';
import { DayBar, ScreenScroll, SectionTitle } from '@/components/ui';
import {
  planFor,
  type MealPlanDay,
} from '@/features/nutrition/data/recipes';
import { useDateParam } from '@/hooks/useDateParam';
import { useI18n } from '@/i18n';
import type { StringKey } from '@/i18n/strings';
import { Colors } from '@/theme';
import { parseDate, today } from '@/utils/dates';

const COLOR = Colors.nutrition;

type MealSlot = Exclude<keyof MealPlanDay, 'day'>;

const HINTS: StringKey[] = [
  'hint_nutr_1',
  'hint_nutr_2',
  'hint_nutr_3',
  'hint_nutr_4',
  'hint_nutr_5',
  'hint_nutr_6',
  'hint_nutr_7',
  'hint_nutr_8',
  'hint_nutr_9',
  'hint_nutr_10',
  'hint_nutr_11',
];

const MEALS: { slot: MealSlot; labelKey: StringKey }[] = [
  { slot: 'breakfast', labelKey: 'nutrition_breakfast' },
  { slot: 'lunch', labelKey: 'nutrition_lunch' },
  { slot: 'dinner', labelKey: 'nutrition_dinner' },
];

/** Breakfast until 11h, lunch until 16h, then dinner. */
function mealOfTheHour(): MealSlot {
  const hour = new Date().getHours();
  return hour < 11 ? 'breakfast' : hour < 16 ? 'lunch' : 'dinner';
}

export default function NutritionScreen() {
  const { t } = useI18n();
  const date = useDateParam();
  const plan = planFor(parseDate(date));
  // Only today has a meal of the hour; other days list the three alike.
  const current = date === today() ? mealOfTheHour() : undefined;
  const [playing, setPlaying] = useState<string>();

  const openRecipe = (id: string | undefined) => {
    if (!id) return;
    setPlaying(undefined);
    router.push({ pathname: '/recipe/[id]', params: { id } });
  };

  return (
    <ScreenScroll background={COLOR}>
      <DayBar date={date} color={COLOR} calendarSection="nutrition" />

      <SectionTitle>{t('nutrition_meals_title')}</SectionTitle>
      <View style={styles.meals}>
        {MEALS.map((meal) => {
          const recipeId = plan?.[meal.slot];
          const key = `${date}:${meal.slot}`;
          return (
            <MealCard
              key={key}
              recipeId={recipeId}
              label={t(meal.labelKey).replace(/:$/, '')}
              color={COLOR}
              featured={meal.slot === current}
              playing={playing === key}
              onPlay={() => setPlaying(key)}
              onOpenRecipe={() => openRecipe(recipeId)}
            />
          );
        })}
      </View>

      <HealthTip hintKeys={HINTS} section="nutrition" variant="light" color={COLOR} />
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  meals: { gap: 12, marginBottom: 24 },
});
