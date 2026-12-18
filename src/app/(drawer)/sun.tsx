import { MaterialIcons } from '@expo/vector-icons';
import { Fragment, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { HealthTip } from '@/components/wellness/HealthTip';
import { CounterCard, VideoCard } from '@/components/pillar';
import { Card, CardTitle, DayBar, ScreenScroll, SectionTitle } from '@/components/ui';
import { useDateParam } from '@/hooks/useDateParam';
import { useI18n } from '@/i18n';
import { dailyKey, useStoredNumber } from '@/services/storage';
import { Colors } from '@/theme';
import { Type } from '@/typography';
import { tapFeedback } from '@/utils/haptics';
import type { StringKey } from '@/i18n/strings';

const COLOR = Colors.sun;
const GOAL_MINUTES = 20;
const STEP = 5;
const MAX_MINUTES = 180;
/** The first tips of the rotation, listed on the page as well. */
const TIP_KEYS: StringKey[] = ['hint_sun_1', 'hint_sun_2', 'hint_sun_3', 'hint_sun_4'];
const HINT_KEYS: StringKey[] = [
  'hint_sun_1',
  'hint_sun_2',
  'hint_sun_3',
  'hint_sun_4',
  'hint_sun_5',
  'hint_sun_6',
  'hint_sun_7',
  'hint_sun_8',
  'hint_sun_9',
  'hint_sun_10',
];
// The two previous videos were removed from YouTube (oEmbed 404). This one is "Saúde com Estilo - Luz Solar",
// from the official Adventistas Brasil channel. Set an ID for the vitamin D video to show a second one.
const BENEFITS_VIDEO_ID: string | undefined = '5mvinQkGbm4';
const VITAMIN_D_VIDEO_ID: string | undefined = undefined;

export default function SunScreen() {
  const { t } = useI18n();
  const date = useDateParam();
  const [width, setWidth] = useState(0);
  const wide = width >= 560;
  const [minutes, setMinutes] = useStoredNumber(dailyKey('sun_mins', date));

  const videos = [
    { id: BENEFITS_VIDEO_ID, title: t('sun_benefits_label') },
    { id: VITAMIN_D_VIDEO_ID, title: t('sun_vitamin_d_label') },
  ].filter((video) => video.id);

  return (
    <ScreenScroll background={COLOR}>
      <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        <DayBar date={date} color={COLOR} calendarSection="sun" />
        <CounterCard
          color={COLOR}
          icon="wb-sunny"
          title={t('sun_exposure_label')}
          value={minutes}
          goal={GOAL_MINUTES}
          unit="min"
          onMinus={() => {
            if (minutes < STEP) return;
            tapFeedback();
            setMinutes(minutes - STEP);
          }}
          onPlus={() => {
            tapFeedback();
            setMinutes(Math.min(MAX_MINUTES, minutes + STEP));
          }}
        />

        {videos.length > 0 && <SectionTitle>{t('videos_title')}</SectionTitle>}
        <View style={styles.grid}>
          {videos.map((video) => (
            <View key={video.title} style={wide ? styles.cellWide : styles.cellFull}>
              <VideoCard videoId={video.id} header={<CardTitle color={COLOR}>{video.title}</CardTitle>} />
            </View>
          ))}
        </View>

        <SectionTitle>{t('sun_tips_label')}</SectionTitle>
        <Card padding={0} style={styles.tips}>
          {TIP_KEYS.map((key, index) => (
            <Fragment key={key}>
              {index > 0 && <View style={styles.divider} />}
              <View style={styles.tip}>
                <View style={[styles.tipTile, { backgroundColor: `${COLOR}26` }]}>
                  <MaterialIcons name="wb-sunny" size={22} color={COLOR} />
                </View>
                <Text style={styles.tipText}>{t(key)}</Text>
              </View>
            </Fragment>
          ))}
        </Card>

        <HealthTip section="sun" hintKeys={HINT_KEYS} variant="translucent" color={COLOR} />
      </View>
    </ScreenScroll>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16 },
  cellFull: { width: '100%' },
  cellWide: { width: '48.5%' },
  tips: { marginBottom: 24 },
  divider: { height: 1, backgroundColor: 'rgba(0, 0, 0, 0.06)' },
  tip: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  tipTile: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tipText: { ...Type.body, color: '#1C1B1F', flex: 1 },
});
