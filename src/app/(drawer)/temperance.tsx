import { ChecklistScreen, type ChecklistItem } from '@/components/wellness/ChecklistScreen';
import type { StringKey } from '@/i18n/strings';

const hintKeys: StringKey[] = [
  'hint_temp_1',
  'hint_temp_2',
  'hint_temp_3',
  'hint_temp_4',
  'hint_temp_5',
  'hint_temp_6',
  'hint_temp_7',
  'hint_temp_8',
  'hint_temp_9',
  'hint_temp_10',
];

const checklistItems: ChecklistItem[] = [
  // Topic: avoiding alcohol and other substances.
  { prefix: 'temp_subst', labelKey: 'temp_avoid_alcohol', videos: ['6Y_A9Rnd9Is'] },
  // Topic: caffeine use.
  { prefix: 'temp_caff', labelKey: 'temp_caffeine', videos: ['fG6i9yE_160'] },
  // Topic: balance and moderation.
  { prefix: 'temp_bal', labelKey: 'temp_balance', videos: ['iO68V_vH6Gk'] },
  // Topic: self-control.
  { prefix: 'temp_self', labelKey: 'temp_self_control', videos: ['y7S2S4N88lE'] },
];

export default function TemperanceScreen() {
  return (
    <ChecklistScreen
      section="temperance"
      dark
      hintKeys={hintKeys}
      hintVariant="dark"
      sectionTitleKey="temp_section"
      items={checklistItems}
    />
  );
}
