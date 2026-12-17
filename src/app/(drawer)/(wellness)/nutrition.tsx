import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Fragment } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { HintCarousel } from '@/components/wellness/HintCarousel';
import { MealCard } from '@/features/nutrition/components/MealCard';
import { Card, ScreenScroll, SectionTitle } from '@/components/ui';
import {
  planFor,
  recipeById,
  type MealPlanDay,
} from '@/features/nutrition/data/recipes';
import { useDateParam } from '@/hooks/useDateParam';
import { useI18n, type Translate } from '@/i18n';
import type { StringKey } from '@/i18n/strings';
import { Colors } from '@/theme';
import { parseDate } from '@/utils/dates';

const COLOR = Colors.nutrition;

type MealSlot = Exclude<keyof MealPlanDay, 'day'>;

interface MealConfig {
  slot: MealSlot;
  labelKey: StringKey;
  typeKey: StringKey;
  descriptionKey: StringKey;
}

const HINTS: StringKey[] = [
  'hint_nutr_1',
  'hint_nutr_2',
  'hint_nutr_3',
  'hint_nutr_4',
  'hint_nutr_5',
  'hint_nutr_6',
];

const MEALS: MealConfig[] = [
  {
    slot: 'breakfast',
    labelKey: 'nutrition_breakfast',
    typeKey: 'nutrition_breakfast_title',
    descriptionKey: 'nutrition_breakfast_desc',
  },
  {
    slot: 'lunch',
    labelKey: 'nutrition_lunch',
    typeKey: 'nutrition_lunch_title',
    descriptionKey: 'nutrition_lunch_desc',
  },
  {
    slot: 'dinner',
    labelKey: 'nutrition_dinner',
    typeKey: 'nutrition_dinner_title',
    descriptionKey: 'nutrition_dinner_desc',
  },
];

export default function NutritionScreen() {
  const { t } = useI18n();
  const date = useDateParam();
  const plan = planFor(parseDate(date));

  const openRecipe = (id: string | undefined) => {
    if (!id) return;
    router.push({ pathname: '/recipe/[id]', params: { id } });
  };

  return (
    <View style={styles.root}>
      <ScreenScroll background={COLOR}>
        <HintCarousel hintKeys={HINTS} intervalMs={5000} variant="light" color={COLOR} />

        <MealPlanSummary plan={plan} translate={t} onOpenRecipe={openRecipe} />
        <MealRecommendations plan={plan} translate={t} onOpenRecipe={openRecipe} />
        <View style={styles.fabSpacer} />
      </ScreenScroll>

      <Pressable
        role="button"
        aria-label={t('calendar')}
        onPress={() => router.push({ pathname: '/calendar', params: { date, section: 'nutrition' } })}
        style={({ pressed }) => [styles.fab, { opacity: pressed ? 0.85 : 1 }]}>
        <MaterialIcons name="calendar-month" size={26} color={COLOR} />
      </Pressable>
    </View>
  );
}

function MealPlanSummary({
  plan,
  translate,
  onOpenRecipe,
}: {
  plan: MealPlanDay | undefined;
  translate: Translate;
  onOpenRecipe: (id: string | undefined) => void;
}) {
  return (
    <>
      <SectionTitle>{translate('nutrition_suggested_menu')}</SectionTitle>
      <Card style={styles.summary}>
        {MEALS.map((meal, index) => {
          const recipeId = plan?.[meal.slot];
          const recipeTitle = recipeById(recipeId)?.title ?? translate('loading');

          return (
            <Fragment key={meal.slot}>
              {index > 0 && <View style={styles.divider} />}
              <Pressable
                role="button"
                onPress={() => onOpenRecipe(recipeId)}
                style={styles.summaryRow}
              >
                <Text style={styles.summaryLabel}>{translate(meal.labelKey)}</Text>
                <Text style={styles.summaryValue}>{recipeTitle}</Text>
              </Pressable>
            </Fragment>
          );
        })}
      </Card>
    </>
  );
}

function MealRecommendations({
  plan,
  translate,
  onOpenRecipe,
}: {
  plan: MealPlanDay | undefined;
  translate: Translate;
  onOpenRecipe: (id: string | undefined) => void;
}) {
  return (
    <>
      {MEALS.map((meal) => {
        const recipeId = plan?.[meal.slot];

        return (
          <View key={meal.slot} style={styles.mealCard}>
            <MealCard
              recipeId={recipeId}
              typeLabel={translate(meal.typeKey)}
              description={translate(meal.descriptionKey)}
              color={COLOR}
              onOpenRecipe={() => onOpenRecipe(recipeId)}
            />
          </View>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  summary: { marginBottom: 16 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  summaryLabel: {
    width: 100,
    color: COLOR,
    opacity: 0.6,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  summaryValue: { flex: 1, color: '#000000', fontWeight: '700', fontSize: 14 },
  divider: { height: 1, backgroundColor: 'rgba(0, 0, 0, 0.06)' },
  mealCard: { marginTop: 16 },
  fabSpacer: { height: 56 },
  fab: {
    position: 'absolute',
    end: 16,
    bottom: 104,
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0px 3px 10px rgba(0, 0, 0, 0.25)',
  },
});
