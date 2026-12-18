import { ChecklistScreen, type ChecklistItem } from '@/components/wellness/ChecklistScreen';
import type { StringKey } from '@/i18n/strings';

const hintKeys: StringKey[] = [
  'hint_rest_1',
  'hint_rest_2',
  'hint_rest_3',
  'hint_rest_4',
  'hint_rest_5',
  'hint_rest_6',
  'hint_rest_7',
  'hint_rest_8',
  'hint_rest_9',
  'hint_rest_10',
];

const checklistItems: ChecklistItem[] = [
  // Topic: getting enough hours of sleep.
  { prefix: 'rest_hours', labelKey: 'rest_hours', videos: ['MvM93SOn96Q'] },
  // Topic: avoiding screens before sleep.
  { prefix: 'rest_screens', labelKey: 'rest_no_screens', videos: ['E08Oq8_iXas'] },
  // Topic: keeping a regular sleep schedule.
  { prefix: 'rest_sched', labelKey: 'rest_regular_schedule', videos: ['G0zJ_q_S-90'] },
  // Topic: creating a restful sleep environment.
  { prefix: 'rest_env', labelKey: 'rest_environment', videos: ['9m5D-7F9v-g'] },
];

export default function RestScreen() {
  return (
    <ChecklistScreen
      section="rest"
      hintKeys={hintKeys}
      hintVariant="light"
      sectionTitleKey="rest_section"
      items={checklistItems}
    />
  );
}
