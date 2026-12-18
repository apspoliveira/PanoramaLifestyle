import { ChecklistScreen, type ChecklistItem } from '@/components/wellness/ChecklistScreen';
import type { StringKey } from '@/i18n/strings';

const hintKeys: StringKey[] = [
  'hint_air_1',
  'hint_air_2',
  'hint_air_3',
  'hint_air_4',
  'hint_air_5',
  'hint_air_6',
  'hint_air_7',
  'hint_air_8',
  'hint_air_9',
  'hint_air_10',
];

const checklistItems: ChecklistItem[] = [
  {
    prefix: 'air_fresh',
    labelKey: 'air_spend_time',
    // Topic: spending time in fresh air.
    videos: ['OM_X52rdeds', 'oxO2qotv3wM'],
  },
  {
    prefix: 'air_vent',
    labelKey: 'air_keep_windows',
    // Topic: ventilating indoor spaces.
    videos: ['F2hIAOfw5h8', 'owwfYlpibU0'],
  },
  {
    prefix: 'air_deep',
    labelKey: 'air_deep_breathing',
    // The Android list had a truncated ID; this is the full ID used by Trust.
    // Topic: deep breathing.
    videos: ['QVeEhcKIyd8', 'MH5lnMCGVFk'],
  },
  {
    prefix: 'air_clean',
    labelKey: 'air_avoid_polluted',
    // Topic: avoiding polluted air.
    videos: ['rlFRSJYCax8', 'MsZp5thi3sY'],
  },
];

export default function AirScreen() {
  return (
    <ChecklistScreen
      section="air"
      hintKeys={hintKeys}
      hintVariant="light"
      sectionTitleKey="air_section"
      items={checklistItems}
    />
  );
}
