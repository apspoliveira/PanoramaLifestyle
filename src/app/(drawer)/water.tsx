import { useLocalSearchParams, usePathname } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { HealthTip } from '@/components/wellness/HealthTip';
import { CounterCard } from '@/components/pillar';
import { ScreenScroll, SectionTitle, DayBar } from '@/components/ui';
import { ChecklistItemCard, type ChecklistVideo } from '@/components/wellness/ChecklistScreen';
import { useDateParam } from '@/hooks/useDateParam';
import { useI18n } from '@/i18n';
import { recordRecent, videoHref } from '@/services/recents';
import { dailyKey, useStoredNumber } from '@/services/storage';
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
// Four video cards, each with its own list; "Outro vídeo" switches within the list. The last one carries the
// daily contrast-shower tick (same storage key as before).
const IMPORTANCE_VIDEOS: ChecklistVideo[] = [
  { id: 'zU2k4WJZBQ8', title: 'Saúde com Estilo - Água' },
  { id: 'AlO1Sj1j9bw', title: 'Água é vida' },
  { id: 'P2B4MGinc3U', title: 'Oito Hábitos para uma Vida Melhor: Água' },
  { id: 'I6MNdNoyTFs', title: 'Água - Oito remédios naturais' },
  { id: 'zy4K1J8hLtY', title: 'Oito Remédios Naturais - Água' },
  { id: '-dgS5pxgXO0', title: 'Viver Bem: a importância da água para a saúde' },
  { id: 'dMBJwd7pthk', title: 'Água - Treinamento feira de Saúde' },
  { id: '-jyD1wLrkOY', title: 'O poder da água - Parte 1' },
  { id: '2_6V4mYODqw', title: 'O poder da água - Parte 2' },
];
const AMOUNT_VIDEOS: ChecklistVideo[] = [
  { id: 'B3JdDoOC57o', title: 'Água na medida certa' },
  { id: '7e78uUYPo7o', title: '8 Remédios Naturais - Ingestão regular de água' },
  { id: 'K-lI_Sdt3IE', title: 'Viva com Esperança: Água' },
  { id: 'zI4-LzLlOjY', title: 'Como beber mais água' },
];
const BODY_VIDEOS: ChecklistVideo[] = [
  { id: 'E2TezL2_920', title: 'Água, com a Dra. Luisa Castelo (Rede NEWSTART)' },
  { id: 'Cfmmrj_4XIs', title: 'Sem água seu corpo não funciona' },
  { id: 'bFqApcpZD8M', title: 'Água - Segredinhos de Saúde' },
  { id: '2A3eYZIJyJI', title: 'Beber água faz bem' },
  { id: 'S1-vxv0r9gQ', title: 'Beber água ajuda a imunidade?' },
  { id: 'itOcvUfZefY', title: 'Hábitos de vida e a função renal' },
];
const SHOWER_VIDEOS: ChecklistVideo[] = [
  { id: '4Rob1SldUNI', title: 'Hidroterapia e tratamentos naturais' },
  { id: 'IRR8N0XjJ_s', title: 'Hidroterapia para a sinusite' },
  { id: 'HfBWUzP2tYU', title: 'What the Bible and Science Say About the Power of Pure Water' },
  { id: 'TPuwrKErDf8', title: 'Benefícios da hidroterapia' },
];

export default function WaterScreen() {
  const { t } = useI18n();
  const date = useDateParam();
  const [glasses, setGlasses] = useStoredNumber(dailyKey('water_glasses', date));
  const [width, setWidth] = useState(0);
  const wide = width >= 560;
  const pathname = usePathname();
  const { video: wanted } = useLocalSearchParams<{ video?: string }>();
  const remember = (title: string) => (videoId: string, videoTitle?: string) =>
    recordRecent({
      id: videoId,
      kind: 'talk',
      title: videoTitle ?? title,
      category: t('nav_water'),
      href: videoHref(pathname, videoId),
      categoryHref: pathname,
    });
  const slots = [
    { key: 'importance', label: t('water_importance_label'), videos: IMPORTANCE_VIDEOS },
    { key: 'amount', label: t('water_amount_label'), videos: AMOUNT_VIDEOS },
    { key: 'body', label: t('water_body_label'), videos: BODY_VIDEOS },
    { key: 'shower', label: t('water_hydro'), videos: SHOWER_VIDEOS, tick: dailyKey('water_hydro', date) },
  ];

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
          {slots.map((slot) => (
            <View key={`${slot.key}:${wanted ?? ''}`} style={wide ? styles.cellWide : styles.cellFull}>
              <ChecklistItemCard
                storageKey={slot.tick ?? `water_video_${slot.key}`}
                label={slot.label}
                videos={slot.videos}
                wantedVideo={wanted}
                color={COLOR}
                dark={false}
                showCheckbox={!!slot.tick}
                onPlay={remember(slot.label)}
              />
            </View>
          ))}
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
