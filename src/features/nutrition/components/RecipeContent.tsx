import { ScrollView, StyleSheet, Text, View } from 'react-native';

import type {
  IngredientSection,
  PreparationBlock,
  Recipe,
} from '@/features/nutrition/data/types';
import { useI18n } from '@/i18n';

interface RecipeContentProps {
  ingredients: IngredientSection[];
  preparation: Recipe['preparation'];
  color: string;
}

export function RecipeContent({ ingredients, preparation, color }: RecipeContentProps) {
  const { t } = useI18n();
  const accentWash = `${color}15`;

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.contentContainer}>
      <View style={styles.card}>
        <SectionTitle color={color}>{t('recipe_ingredients')}</SectionTitle>
        <View style={[styles.ingredientCard, { backgroundColor: accentWash }]}>
          {ingredients.map((section, sectionIndex) => (
            <View
              key={`${section.title ?? 'ingredients'}-${sectionIndex}`}
              style={sectionIndex > 0 ? styles.ingredientSection : undefined}
            >
              {section.title ? <Subheading color={color}>{section.title}</Subheading> : null}
              {section.items.map((item, itemIndex) => (
                <View key={`${item}-${itemIndex}`} style={styles.ingredientRow}>
                  <Text style={[styles.checkmark, { color }]}>✓</Text>
                  <Text style={styles.ingredientText}>{item}</Text>
                </View>
              ))}
            </View>
          ))}
        </View>

        <SectionTitle color={color}>{t('recipe_preparation')}</SectionTitle>
        {preparation.map((section, sectionIndex) => (
          <View key={`${section.title ?? 'preparation'}-${sectionIndex}`}>
            {section.title ? <Subheading color={color}>{section.title}</Subheading> : null}
            {section.blocks.map((block, blockIndex) => (
              <PreparationContent
                key={`${block.type}-${blockIndex}`}
                block={block}
                color={color}
                accentWash={accentWash}
              />
            ))}
          </View>
        ))}

        <View style={styles.footer}>
          <Text style={styles.footerText}>{t('recipe_footer')}</Text>
        </View>
      </View>
    </ScrollView>
  );
}

function SectionTitle({ children, color }: { children: string; color: string }) {
  return (
    <View style={styles.sectionTitle}>
      <View style={[styles.sectionMarker, { backgroundColor: color }]} />
      <Text style={[styles.sectionTitleText, { color }]}>{children}</Text>
    </View>
  );
}

function Subheading({ children, color }: { children: string; color: string }) {
  return <Text style={[styles.subheading, { color }]}>{children}</Text>;
}

function PreparationContent({
  block,
  color,
  accentWash,
}: {
  block: PreparationBlock;
  color: string;
  accentWash: string;
}) {
  if (block.type === 'paragraph') {
    return (
      <View style={styles.paragraph}>
        {block.label ? <Subheading color={color}>{block.label}</Subheading> : null}
        <Text style={styles.paragraphText}>{block.text}</Text>
      </View>
    );
  }

  return (
    <View style={styles.orderedList}>
      {block.steps.map((step, index) => (
        <View key={`${step}-${index}`} style={styles.orderedStep}>
          <View style={[styles.stepNumber, { backgroundColor: accentWash }]}>
            <Text style={[styles.stepNumberText, { color }]}>{index + 1}</Text>
          </View>
          <Text style={styles.ingredientText}>{step}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  contentContainer: {
    padding: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 32,
    padding: 24,
    marginBottom: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.04,
    shadowRadius: 20,
    elevation: 2,
  },
  sectionTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 32,
    marginBottom: 16,
  },
  sectionMarker: {
    width: 8,
    height: 8,
    borderRadius: 2,
    marginRight: 12,
    transform: [{ rotate: '45deg' }],
  },
  sectionTitleText: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  ingredientCard: {
    padding: 20,
    borderRadius: 8,
  },
  ingredientSection: {
    marginTop: 20,
  },
  subheading: {
    marginBottom: 6,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  ingredientRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  checkmark: {
    width: 32,
    fontSize: 18,
    fontWeight: '900',
    lineHeight: 24,
  },
  ingredientText: {
    flex: 1,
    color: '#475569',
    fontSize: 15,
    fontWeight: '500',
    lineHeight: 24,
  },
  paragraph: {
    marginVertical: 12,
  },
  paragraphText: {
    color: '#64748B',
    fontSize: 16,
    lineHeight: 29,
  },
  orderedList: {
    marginVertical: 4,
  },
  orderedStep: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  stepNumber: {
    width: 26,
    height: 26,
    marginRight: 14,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    fontSize: 13,
    fontWeight: '700',
  },
  footer: {
    marginTop: 48,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    alignItems: 'center',
  },
  footerText: {
    color: '#94A3B8',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 3,
    textAlign: 'center',
    textTransform: 'uppercase',
  },
});
