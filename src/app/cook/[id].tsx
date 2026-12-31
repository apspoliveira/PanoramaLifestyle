import { MaterialIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { recipeById } from '@/features/nutrition/data/recipes';
import type { Recipe } from '@/features/nutrition/data/types';
import { useScreenAwake } from '@/hooks/useScreenAwake';
import { useI18n } from '@/i18n';
import { Colors } from '@/theme';
import { Fonts, Type } from '@/typography';
import { readableOnWhite } from '@/utils/colors';

const BACKGROUND = readableOnWhite(Colors.nutrition);

const leave = () => (router.canGoBack() ? router.back() : router.replace('/nutrition'));

/** The preparation as a flat list: one action per screen, with the heading it belongs to. */
function stepsOf(preparation: Recipe['preparation']) {
  return preparation.flatMap((section) =>
    section.blocks.flatMap((block) =>
      block.type === 'paragraph'
        ? [{ heading: block.label ?? section.title, text: block.text }]
        : block.steps.map((text) => ({ heading: section.title, text })),
    ),
  );
}

/** Cooking mode: the ingredients, then one step at a time in large type, with the screen kept on. */
export default function CookScreen() {
  const { t } = useI18n();
  const { id } = useLocalSearchParams<{ id: string }>();
  const recipe = recipeById(id);
  // 0 is the ingredients, 1 to `total` the steps, then the end.
  const [page, setPage] = useState(0);
  useScreenAwake('cook');

  const steps = recipe ? stepsOf(recipe.preparation) : [];
  const total = steps.length;
  const step = steps[page - 1];
  const finished = page > total;

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.top}>
        <Pressable role="button" aria-label={t('cook_leave')} onPress={leave} style={({ pressed }) => [styles.icon, pressed && { opacity: 0.6 }]}>
          <MaterialIcons name="close" size={28} color="#FFFFFF" />
        </Pressable>
        <Text style={styles.counter} aria-live="polite">
          {step ? t('cook_step', page, total) : ''}
        </Text>
        <View style={styles.icon} />
      </View>
      <View style={styles.track}>
        <View style={[styles.trackDone, { width: `${total ? (Math.min(page, total) / total) * 100 : 0}%` }]} />
      </View>

      {/* A new page starts at the top. */}
      <ScrollView key={page} contentContainerStyle={styles.content}>
        {finished ? (
          <View style={styles.end}>
            <MaterialIcons name="restaurant" size={72} color="#FFFFFF" />
            <Text style={styles.endTitle} aria-live="polite">
              {t('cook_done')}
            </Text>
            <Text style={styles.endText}>{recipe?.title}</Text>
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={styles.heading}>{step ? step.heading : t('cook_ingredients')}</Text>
            {step ? (
              <Text style={styles.step}>{step.text}</Text>
            ) : (
              recipe?.ingredients.map((section, index) => (
                <View key={index} style={styles.ingredients}>
                  {section.title ? <Text style={styles.heading}>{section.title}</Text> : null}
                  {section.items.map((item, itemIndex) => (
                    <Text key={itemIndex} style={styles.ingredient}>
                      • {item}
                    </Text>
                  ))}
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>

      <View style={styles.bottom}>
        {page > 0 && !finished && (
          <Pressable role="button" onPress={() => setPage(page - 1)} style={({ pressed }) => [styles.button, styles.secondary, pressed && { opacity: 0.7 }]}>
            <Text style={[styles.buttonText, { color: '#FFFFFF' }]}>{t('cook_previous')}</Text>
          </Pressable>
        )}
        <Pressable
          role="button"
          onPress={finished ? leave : () => setPage(page + 1)}
          style={({ pressed }) => [styles.button, pressed && { opacity: 0.8 }]}>
          <Text style={styles.buttonText}>{t(finished ? 'cook_back' : page === total ? 'cook_finish' : 'cook_next')}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BACKGROUND },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
  icon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  counter: { ...Type.bodyStrong, color: '#FFFFFF' },
  track: { height: 6, borderRadius: 3, marginHorizontal: 16, backgroundColor: 'rgba(255, 255, 255, 0.3)', overflow: 'hidden' },
  trackDone: { height: 6, backgroundColor: '#FFFFFF' },
  content: { flexGrow: 1, justifyContent: 'center', padding: 16 },
  card: { width: '100%', maxWidth: 760, alignSelf: 'center', backgroundColor: '#FFFFFF', borderRadius: 24, padding: 24, gap: 14 },
  heading: { ...Type.eyebrow, color: '#49454F' },
  step: { fontFamily: Fonts.heading, fontSize: 26, lineHeight: 38, color: '#1C1B1F' },
  ingredients: { gap: 10 },
  ingredient: { ...Type.lead, color: '#1C1B1F' },
  end: { alignItems: 'center', gap: 12 },
  endTitle: { ...Type.title, color: '#FFFFFF', textAlign: 'center' },
  endText: { ...Type.body, color: '#FFFFFF', textAlign: 'center' },
  bottom: { flexDirection: 'row', gap: 12, padding: 16, width: '100%', maxWidth: 792, alignSelf: 'center' },
  button: { flex: 1, minHeight: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  secondary: { backgroundColor: 'transparent', borderWidth: 2, borderColor: '#FFFFFF' },
  buttonText: { ...Type.bodyStrong, color: BACKGROUND },
});
