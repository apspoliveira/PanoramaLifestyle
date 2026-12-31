import { MaterialIcons } from '@expo/vector-icons';
import { Image, type ImageSource } from 'expo-image';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '@/components/ui';
import type {
  IngredientSection,
  PreparationBlock,
  Recipe,
} from '@/features/nutrition/data/types';
import { useI18n } from '@/i18n';
import { Fonts, Type } from '@/typography';

interface RecipeContentProps {
  title?: string;
  image?: ImageSource | number;
  ingredients: IngredientSection[];
  preparation: Recipe['preparation'];
  color: string;
  onCook: () => void;
}

const INK = '#1C1B1F';

export function RecipeContent({ title, image, ingredients, preparation, color, onCook }: RecipeContentProps) {
  const { t } = useI18n();
  const wash = `${color}15`;
  const [checked, setChecked] = useState<Set<string>>(() => new Set());

  const ingredientCount = ingredients.reduce((sum, section) => sum + section.items.length, 0);
  const stepCount = preparation.reduce(
    (sum, section) =>
      sum + section.blocks.reduce((n, block) => n + (block.type === 'paragraph' ? 1 : block.steps.length), 0),
    0,
  );

  const toggle = (key: string) =>
    setChecked((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.contentContainer}>
      <View style={styles.inner}>
        <View style={styles.card}>
          {image !== undefined && (
            <View style={styles.hero}>
              <Image source={image} alt="" style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
            </View>
          )}
          <View style={styles.heroBody}>
            {title ? <Text style={styles.title}>{title}</Text> : null}
            <View style={styles.chips}>
              <Chip icon="shopping-basket" text={t('recipe_ingredients_count', ingredientCount)} color={color} wash={wash} />
              <Chip icon="format-list-numbered" text={t('recipe_steps_count', stepCount)} color={color} wash={wash} />
            </View>
            {stepCount > 0 && <PrimaryButton label={t('cook_start')} onPress={onCook} color={color} radius={28} />}
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t('recipe_ingredients')}</Text>
            <Text style={styles.sectionHint}>{t('recipe_tap_to_check')}</Text>
          </View>
          {ingredients.map((section, sectionIndex) => (
            <View
              key={`${section.title ?? 'ingredients'}-${sectionIndex}`}
              style={sectionIndex > 0 ? styles.ingredientSection : undefined}>
              {section.title ? <Text style={[styles.subheading, { color: INK }]}>{section.title}</Text> : null}
              {section.items.map((item, itemIndex) => {
                const key = `${sectionIndex}-${itemIndex}`;
                const done = checked.has(key);
                return (
                  <Pressable
                    key={key}
                    role="checkbox"
                    aria-checked={done}
                    onPress={() => toggle(key)}
                    style={({ pressed }) => [styles.ingredientRow, { backgroundColor: done ? wash : 'transparent' }, pressed && styles.pressed]}>
                    <MaterialIcons
                      name={done ? 'check-circle' : 'radio-button-unchecked'}
                      size={24}
                      color={color}
                    />
                    <Text style={[styles.ingredientText, done && styles.done]}>{item}</Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={[styles.sectionTitle, styles.preparationTitle]}>{t('recipe_preparation')}</Text>
          {preparation.map((section, sectionIndex) => (
            <View key={`${section.title ?? 'preparation'}-${sectionIndex}`}>
              {section.title ? <Text style={[styles.subheading, { color: INK }]}>{section.title}</Text> : null}
              {section.blocks.every((block) => block.type === 'paragraph' && !block.label) ? (
                // A run of plain paragraphs is a list of actions: show them as numbered steps.
                <PreparationContent
                  block={{
                    type: 'orderedList',
                    steps: section.blocks.flatMap((block) => (block.type === 'paragraph' ? [block.text] : [])),
                  }}
                  color={color}
                  wash={wash}
                />
              ) : (
                section.blocks.map((block, blockIndex) => (
                  <PreparationContent key={`${block.type}-${blockIndex}`} block={block} color={color} wash={wash} />
                ))
              )}
            </View>
          ))}
        </View>

        <Text style={styles.footerText}>{t('recipe_footer')}</Text>
      </View>
    </ScrollView>
  );
}

function Chip({ icon, text, color, wash }: { icon: 'shopping-basket' | 'format-list-numbered'; text: string; color: string; wash: string }) {
  return (
    <View style={[styles.chip, { backgroundColor: wash }]}>
      <MaterialIcons name={icon} size={18} color={color} />
      <Text style={styles.chipText}>{text}</Text>
    </View>
  );
}

function PreparationContent({ block, color, wash }: { block: PreparationBlock; color: string; wash: string }) {
  if (block.type === 'paragraph') {
    return (
      <View style={styles.paragraph}>
        {block.label ? <Text style={[styles.subheading, { color: INK }]}>{block.label}</Text> : null}
        <Text style={styles.paragraphText}>{block.text}</Text>
      </View>
    );
  }

  return (
    <View style={styles.orderedList}>
      {block.steps.map((step, index) => (
        <View key={`${step}-${index}`} style={styles.orderedStep}>
          <View style={[styles.stepNumber, { backgroundColor: wash }]}>
            <Text style={[styles.stepNumberText, { color: INK }]}>{index + 1}</Text>
          </View>
          <Text style={styles.stepText}>{step}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F8FAFC' },
  contentContainer: { padding: 16, paddingBottom: 48 },
  inner: { width: '100%', maxWidth: 760, alignSelf: 'center' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    marginBottom: 16,
    overflow: 'hidden',
    boxShadow: '0px 2px 12px rgba(0, 0, 0, 0.06)',
  },
  hero: { aspectRatio: 16 / 10, backgroundColor: '#E2E8F0' },
  heroBody: { padding: 20, gap: 14 },
  title: { ...Type.title, color: INK },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  chipText: { ...Type.label, color: INK },
  sectionHeader: { padding: 20, paddingBottom: 8 },
  sectionTitle: { ...Type.lead, color: INK },
  preparationTitle: { padding: 20, paddingBottom: 4 },
  sectionHint: { ...Type.caption, color: '#64748B', marginTop: 2 },
  ingredientSection: { marginTop: 12 },
  subheading: { ...Type.eyebrow, marginHorizontal: 20, marginBottom: 6, marginTop: 8 },
  ingredientRow: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 52, paddingHorizontal: 20, paddingVertical: 8 },
  pressed: { opacity: 0.7 },
  ingredientText: { ...Type.body, flex: 1, color: '#334155' },
  done: { textDecorationLine: 'line-through', color: '#64748B' },
  paragraph: { paddingHorizontal: 20, paddingVertical: 12 },
  paragraphText: { ...Type.body, lineHeight: 26, color: '#334155' },
  orderedList: { padding: 20, paddingTop: 12, gap: 18 },
  orderedStep: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  stepNumber: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  stepNumberText: { fontFamily: Fonts.heading, fontSize: 18, lineHeight: 22 },
  stepText: { ...Type.body, flex: 1, lineHeight: 26, color: '#334155', paddingTop: 5 },
  footerText: { ...Type.eyebrow, color: '#94A3B8', textAlign: 'center', marginTop: 16 },
});
