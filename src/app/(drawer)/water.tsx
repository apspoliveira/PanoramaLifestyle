import { useLocalSearchParams, usePathname } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { HealthTip } from '@/components/wellness/HealthTip';
import { CounterCard, VideoCard } from '@/components/pillar';
import { CardTitle, Checkbox, ScreenScroll, SectionTitle, DayBar } from '@/components/ui';
import { useDateParam, useRandomPick } from '@/hooks/useDateParam';
import { useI18n } from '@/i18n';
import { recordRecent, videoHref } from '@/services/recents';
import { dailyKey, useStoredBool, useStoredNumber } from '@/services/storage';
import { Colors } from '@/theme';
import { tapFeedback } from '@/utils/haptics';
import type { StringKey } from '@/i18n/strings';

const COLOR = Colors.water;
const GOAL_GLASSES = 8;
const HINT_KEYS: StringKey[] = [
  'hint_water_1',
  'hint_water_2',
  'hint_water_3',
  'hint_water_4',
  'hint_water_5',
  'hint_water_6',
  'hint_water_7',
  'hint_water_8',
  'hint_water_9',
  'hint_water_10',
];
const IMPORTANCE_VIDEO_IDS = ['AVSNiAndIGU', 'rlFRSJYCax8'];
const HYDRATION_VIDEO_IDS = ['HfBWUzP2tYU', 'F2hIAOfw5h8'];

export default function WaterScreen() {
  const { t } = useI18n();
  const date = useDateParam();
  const [glasses, setGlasses] = useStoredNumber(dailyKey('water_glasses', date));
  const [hydro, setHydro] = useStoredBool(dailyKey('water_hydro', date));
  const [width, setWidth] = useState(0);
  const wide = width >= 560;
  const pathname = usePathname();
  const { video: wanted } = useLocalSearchParams<{ video?: string }>();
  const randomImportance = useRandomPick(IMPORTANCE_VIDEO_IDS);
  const randomHydro = useRandomPick(HYDRATION_VIDEO_IDS);
  // A "Continuar" link reopens the video that was being watched.
  const importanceVideo = wanted && IMPORTANCE_VIDEO_IDS.includes(wanted) ? wanted : randomImportance;
  const hydroVideo = wanted && HYDRATION_VIDEO_IDS.includes(wanted) ? wanted : randomHydro;
  const remember = (videoId: string | undefined, title: string) => {
    if (!videoId) return;
    recordRecent({
      id: videoId,
      kind: 'talk',
      title,
      category: t('nav_water'),
      href: videoHref(pathname, videoId),
      categoryHref: pathname,
    });
  };

  const change = (delta: number) => {
    const next = glasses + delta;
    if (next < 0) return;
    tapFeedback();
    setGlasses(next);
  };

  return (
    <ScreenScroll background={COLOR}>
      <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        <DayBar date={date} color={COLOR} calendarSection="water" />
        <SectionTitle>{t('water_daily_label')}</SectionTitle>
        <CounterCard
          color={COLOR}
          icon="water-drop"
          title={t('water_drink')}
          value={glasses}
          goal={GOAL_GLASSES}
          unit={t('water_unit')}
          onMinus={() => change(-1)}
          onPlus={() => change(1)}
        />
        <SectionTitle>{t('videos_title')}</SectionTitle>
        <View style={styles.grid}>
          <View style={wide ? styles.cellWide : styles.cellFull}>
            <VideoCard
              videoId={importanceVideo}
              onPlay={() => remember(importanceVideo, t('water_importance_label'))}
              header={<CardTitle color={COLOR}>{t('water_importance_label')}</CardTitle>}
            />
          </View>
          <View style={wide ? styles.cellWide : styles.cellFull}>
            <VideoCard
              videoId={hydroVideo}
              onPlay={() => remember(hydroVideo, t('water_hydro'))}
              header={
                <Checkbox
                  checked={hydro}
                  onToggle={setHydro}
                  color={COLOR}
                  label={t('water_hydro')}
                  labelStyle={{ color: COLOR }}
                />
              }
            />
          </View>
        </View>
        <HealthTip section="water" hintKeys={HINT_KEYS} variant="light" color={COLOR} />
      </View>
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16 },
  cellFull: { width: '100%' },
  cellWide: { width: '48.5%' },
});
