import { MaterialIcons } from '@expo/vector-icons';
import { useLocalSearchParams, usePathname } from 'expo-router';
import { Fragment, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { HealthTip } from '@/components/wellness/HealthTip';
import { CounterCard } from '@/components/pillar';
import { Card, DayBar, ScreenScroll, SectionTitle } from '@/components/ui';
import { ChecklistItemCard, type ChecklistVideo } from '@/components/wellness/ChecklistScreen';
import { useDateParam } from '@/hooks/useDateParam';
import { useI18n } from '@/i18n';
import { recordRecent, videoHref } from '@/services/recents';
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
// Four video cards, each with its own list; "Outro vídeo" switches within the list.
const BENEFITS_VIDEOS: ChecklistVideo[] = [
  { id: '5mvinQkGbm4', title: 'Saúde com Estilo - Luz Solar' },
  { id: 'uZ0cnEOuL-Q', title: 'A importância da luz solar para a saúde' },
  { id: 'L4MMc59jmxk', title: 'Os Oito Remédios Naturais - Luz Solar' },
  { id: 'pOsVx1PE3f8', title: 'Luz Solar, com Rute Ferreira (Rede NEWSTART)' },
  { id: 'Nc2HRtK5bBs', title: 'Oito Hábitos para uma Vida Melhor: Luz Solar' },
  { id: 'oJPQJcVO-nU', title: 'Vida e Saúde na AMA: Luz Solar' },
];
const VITAMIN_D_VIDEOS: ChecklistVideo[] = [
  { id: '1QaprloI2So', title: 'Vamos Falar de Saúde? Vitamina D' },
  { id: 'XTvesV0Naf4', title: 'Terapia nutricional com vitamina D' },
  { id: 'RHveyV_65Kc', title: 'Vitamina D, parte dos 8 remédios naturais' },
  { id: '5cjFRKJixuo', title: 'Vitamina D - Parte 2' },
  { id: 'cMRYRANtQGU', title: 'Vitamina D - Parte 2 (2019)' },
];
const MOOD_VIDEOS: ChecklistVideo[] = [
  { id: 'EMDlJR--ets', title: 'A luz solar contra a depressão' },
  { id: 'bAbmgy-Vwys', title: 'Vitamina D e sua importância para o humor' },
];
const CARE_VIDEOS: ChecklistVideo[] = [
  { id: 'lf-0vYxKsIE', title: 'Ossos fortes' },
  { id: 'xpZbQn59yhQ', title: 'Luz solar - Segredinhos de Saúde' },
  { id: 'TN1N7NTvq-s', title: 'Câncer de pele e pintas' },
  { id: 'ZNpAQ4Wwg7Y', title: 'Vamos Falar de Saúde? Osteoporose' },
];

export default function SunScreen() {
  const { t } = useI18n();
  const date = useDateParam();
  const [width, setWidth] = useState(0);
  const wide = width >= 560;
  const [minutes, setMinutes] = useStoredNumber(dailyKey('sun_mins', date));

  const pathname = usePathname();
  const { video: wanted } = useLocalSearchParams<{ video?: string }>();
  const slots = [
    { key: 'benefits', label: t('sun_benefits_label'), videos: BENEFITS_VIDEOS },
    { key: 'vitd', label: t('sun_vitamin_d_label'), videos: VITAMIN_D_VIDEOS },
    { key: 'mood', label: t('sun_mood_label'), videos: MOOD_VIDEOS },
    { key: 'care', label: t('sun_care_label'), videos: CARE_VIDEOS },
  ];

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

        <SectionTitle>{t('videos_title')}</SectionTitle>
        <View style={styles.grid}>
          {slots.map((slot) => (
            <View key={`${slot.key}:${wanted ?? ''}`} style={wide ? styles.cellWide : styles.cellFull}>
              <ChecklistItemCard
                storageKey={`sun_video_${slot.key}`}
                label={slot.label}
                videos={slot.videos}
                wantedVideo={wanted}
                color={COLOR}
                dark={false}
                showCheckbox={false}
                onPlay={(videoId, videoTitle) =>
                  recordRecent({
                    id: videoId,
                    kind: 'talk',
                    title: videoTitle ?? slot.label,
                    category: t('nav_sun'),
                    href: videoHref(pathname, videoId),
                    categoryHref: pathname,
                  })
                }
              />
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
