import { BibleVerseCard } from '@/components/wellness/BibleVerseCard';
import { ChecklistScreen, type ChecklistItem } from '@/components/wellness/ChecklistScreen';
import type { StringKey } from '@/i18n/strings';
import { Colors } from '@/theme';

const hintKeys: StringKey[] = [
  'hint_trust_1',
  'hint_trust_2',
  'hint_trust_3',
  'hint_trust_4',
  'hint_trust_5',
  'hint_trust_6',
  'hint_trust_7',
  'hint_trust_8',
  'hint_trust_9',
  'hint_trust_10',
];

const checklistItems: ChecklistItem[] = [
  // Topic: prayer.
  { prefix: 'trust_prayer', labelKey: 'trust_prayer', videos: ['3qDneS3hK3o'] },
  // Topic: meditation.
  { prefix: 'trust_medit', labelKey: 'trust_meditation', videos: ['MH5lnMCGVFk'] },
  // Topic: gratitude.
  { prefix: 'trust_gratitude', labelKey: 'trust_gratitude', videos: ['7vYm2y8p1fA'] },
  // Topic: rest.
  { prefix: 'trust_rest', labelKey: 'trust_rest', videos: ['a6Ue690_q4U'] },
];

export default function TrustScreen() {
  return (
    <ChecklistScreen
      section="trust"
      hintKeys={hintKeys}
      hintVariant="translucent"
      sectionTitleKey="trust_section"
      header={<BibleVerseCard color={Colors.trust} />}
      items={checklistItems}
    />
  );
}
