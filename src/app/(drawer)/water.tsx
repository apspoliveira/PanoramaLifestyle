import { CounterCard } from '@/components/pillar';
import { SectionTitle } from '@/components/ui';
import { ChecklistScreen, type ChecklistItem, type ChecklistVideo } from '@/components/wellness/ChecklistScreen';
import { useDateParam } from '@/hooks/useDateParam';
import { useI18n } from '@/i18n';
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
// One list per tab. Only the last one has a daily tick (contrast shower, same storage key as before).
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
  { id: 'TPuwrKErDf8', title: 'Benefícios da hidroterapia' },
];

const VIDEO_ITEMS: ChecklistItem[] = [
  { prefix: 'water_video_importance', tabKey: 'water_tab_importance', icon: 'water-drop', labelKey: 'water_importance_label', videos: IMPORTANCE_VIDEOS, noTick: true },
  { prefix: 'water_video_amount', tabKey: 'water_tab_amount', icon: 'local-drink', labelKey: 'water_amount_label', videos: AMOUNT_VIDEOS, noTick: true },
  { prefix: 'water_video_body', tabKey: 'water_tab_body', icon: 'accessibility-new', labelKey: 'water_body_label', videos: BODY_VIDEOS, noTick: true },
  { prefix: 'water_hydro', tabKey: 'water_tab_shower', icon: 'shower', labelKey: 'water_hydro', videos: SHOWER_VIDEOS },
];

export default function WaterScreen() {
  const { t } = useI18n();
  const date = useDateParam();
  const [glasses, setGlasses] = useStoredNumber(dailyKey('water_glasses', date));

  const change = (delta: number) => {
    const next = glasses + delta;
    if (next < 0) return;
    tapFeedback();
    setGlasses(next);
  };

  return (
    <ChecklistScreen
      section="water"
      hintKeys={HINT_KEYS}
      hintVariant="light"
      sectionTitleKey="videos_title"
      items={VIDEO_ITEMS}
      header={
        <>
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
        </>
      }
    />
  );
}
