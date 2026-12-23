import { WorkoutSummary } from '@/components/wellness/WorkoutTracker';
import { ChecklistScreen, type ChecklistItem } from '@/components/wellness/ChecklistScreen';
import { cardioVideos, flexibilityVideos, infoVideos, lightVideos, shortVideos, strengthVideos } from '@/data/workoutVideos';
import { VideoRow } from '@/components/wellness/VideoRow';
import { useI18n } from '@/i18n';
import type { StringKey } from '@/i18n/strings';
import { sectionById } from '@/theme';

const hintKeys: StringKey[] = [
  'workout_hint_1',
  'workout_hint_2',
  'workout_hint_3',
  'workout_hint_4',
  'workout_hint_5',
  'workout_hint_6',
  'workout_hint_7',
  'workout_hint_8',
  'workout_hint_9',
  'workout_hint_10',
  'workout_hint_11',
];

const checklistItems: ChecklistItem[] = [
  {
    prefix: 'workout_strength',
    tabKey: 'workout_tab_strength',
    icon: 'fitness-center',
    labelKey: 'workout_strength_training',
    videos: strengthVideos,
  },
  {
    prefix: 'workout_cardio',
    tabKey: 'workout_tab_cardio',
    icon: 'directions-walk',
    labelKey: 'workout_cardio_exercise',
    videos: cardioVideos,
  },
  {
    prefix: 'workout_flexibility',
    tabKey: 'workout_tab_stretch',
    icon: 'accessibility-new',
    labelKey: 'workout_flexibility_stretching',
    videos: flexibilityVideos,
  },
  {
    prefix: 'workout_light',
    tabKey: 'workout_tab_light',
    icon: 'chair',
    labelKey: 'workout_light_activity',
    videos: lightVideos,
  },
  {
    prefix: 'workout_info',
    tabKey: 'workout_tab_info',
    icon: 'info-outline',
    labelKey: 'workout_learn_more',
    videos: infoVideos,
  },
];

function ShortVideosRow() {
  const { t } = useI18n();
  return <VideoRow title={t('shorts_title')} videos={shortVideos} color={sectionById('workout').color} portrait />;
}

export default function WorkoutScreen() {
  return (
    <ChecklistScreen
      section="workout"
      habits={false}
      header={
        <>
          <WorkoutSummary />
          <ShortVideosRow />
        </>
      }
      hintKeys={hintKeys}
      hintVariant="light"
      sectionTitleKey="videos_title"
      items={checklistItems}
    />
  );
}
