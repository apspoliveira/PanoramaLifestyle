import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Fragment, useState } from 'react';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { HealthTip } from '@/components/wellness/HealthTip';
import { mealImageFor } from '@/features/nutrition/data/mealMedia';
import { MealCard } from '@/features/nutrition/components/MealCard';
import { Card, DayBar, ScreenScroll, SectionTitle } from '@/components/ui';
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
import { Type } from '@/typography';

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
  'hint_nutr_7',
  'hint_nutr_8',
  'hint_nutr_9',
  'hint_nutr_10',
  'hint_nutr_11',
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
  const [width, setWidth] = useState(0);
  const wide = width >= 560;

  const openRecipe = (id: string | undefined) => {
    if (!id) return;
    router.push({ pathname: '/recipe/[id]', params: { id } });
  };

  return (
    <ScreenScroll background={COLOR}>
      <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        <DayBar date={date} color={COLOR} calendarSection="nutrition" />

        <MealPlanSummary plan={plan} translate={t} onOpenRecipe={openRecipe} />

        <SectionTitle>{t('nutrition_meals_title')}</SectionTitle>
        <View style={styles.meals}>
          {MEALS.map((meal) => {
            const recipeId = plan?.[meal.slot];
            return (
              <View key={meal.slot} style={wide ? styles.mealWide : styles.mealFull}>
                <MealCard
                  recipeId={recipeId}
                  typeLabel={t(meal.typeKey)}
                  description={t(meal.descriptionKey)}
                  color={COLOR}
                  onOpenRecipe={() => openRecipe(recipeId)}
                />
              </View>
            );
          })}
        </View>

        <Card padding={0} style={styles.summary}>
          <Pressable
            role="link"
            onPress={() => router.push('/recipes')}
            style={({ pressed }) => [styles.summaryRow, pressed && { opacity: 0.7 }]}>
            <MaterialIcons name="search" size={24} color="#49454F" />
            <View style={styles.summaryText}>
              <Text style={styles.summaryValue}>{t('recipes_title')}</Text>
              <Text style={styles.summaryLabel}>{t('recipes_hint')}</Text>
            </View>
            <MaterialIcons name="chevron-right" size={24} color="#79747E" />
          </Pressable>
        </Card>

        <HealthTip hintKeys={HINTS} section="nutrition" variant="light" color={COLOR} />
      </View>
    </ScreenScroll>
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
      <SectionTitle>{translate('nutrition_menu_title')}</SectionTitle>
      <Card padding={0} style={styles.summary}>
        {MEALS.map((meal, index) => {
          const recipeId = plan?.[meal.slot];
          const recipe = recipeById(recipeId);
          const image = mealImageFor(recipeId);

          return (
            <Fragment key={meal.slot}>
              {index > 0 && <View style={styles.divider} />}
              <Pressable
                role="button"
                aria-label={`${translate(meal.labelKey)}: ${recipe?.title ?? ''}`}
                onPress={() => onOpenRecipe(recipeId)}
                style={({ pressed }) => [styles.summaryRow, pressed && { opacity: 0.7 }]}>
                <View style={styles.thumb}>
                  {image !== undefined && <Image source={image} alt="" style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />}
                </View>
                <View style={styles.summaryText}>
                  <Text style={styles.summaryLabel}>{translate(meal.labelKey)}</Text>
                  <Text style={styles.summaryValue} numberOfLines={2}>{recipe?.title ?? translate('loading')}</Text>
                </View>
                <MaterialIcons name="chevron-right" size={24} color="#79747E" />
              </Pressable>
            </Fragment>
          );
        })}
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  summary: { marginBottom: 24 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12 },
  thumb: { width: 64, height: 64, borderRadius: 16, overflow: 'hidden', backgroundColor: Colors.hintCardBg },
  summaryText: { flex: 1 },
  summaryLabel: { ...Type.eyebrow, color: '#49454F' },
  summaryValue: { ...Type.bodyStrong, color: '#000000', marginTop: 2 },
  divider: { height: 1, backgroundColor: 'rgba(0, 0, 0, 0.06)' },
  meals: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginBottom: 24 },
  mealFull: { width: '100%' },
  mealWide: { width: '48.5%' },
});
