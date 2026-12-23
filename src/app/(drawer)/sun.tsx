import { CounterCard } from '@/components/pillar';
import { ChecklistScreen, type ChecklistItem, type ChecklistVideo } from '@/components/wellness/ChecklistScreen';
import { useDateParam } from '@/hooks/useDateParam';
import { useI18n } from '@/i18n';
import { dailyKey, useStoredNumber } from '@/services/storage';
import { Colors } from '@/theme';
import { tapFeedback } from '@/utils/haptics';
import type { StringKey } from '@/i18n/strings';

const COLOR = Colors.sun;
const GOAL_MINUTES = 20;
const STEP = 5;
const MAX_MINUTES = 180;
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
// One list per tab.
const BENEFITS_VIDEOS: ChecklistVideo[] = [
  { id: '5mvinQkGbm4', title: 'Saúde com Estilo - Luz Solar' },
  { id: 'uZ0cnEOuL-Q', title: 'A importância da luz solar para a saúde' },
  { id: 'L4MMc59jmxk', title: 'Os Oito Remédios Naturais - Luz Solar' },
  { id: 'pOsVx1PE3f8', title: 'Luz Solar, com Rute Ferreira (Rede NEWSTART)' },
  { id: 'Nc2HRtK5bBs', title: 'Oito Hábitos para uma Vida Melhor: Luz Solar' },
  { id: 'oJPQJcVO-nU', title: 'Vida e Saúde na AMA: Luz Solar' },
  { id: 'KVkm3LqGQ7Y', title: 'Luz Solar - Treinamento feira de Saúde' },
  { id: 'uVKlZxwSdZc', title: '8 remédios: Sol e Ar Puro' },
  { id: 'zYPiSO-MBmE', title: 'O Poder Curativo do Ar e da Luz Solar - Vida Abundante' },
];
const VITAMIN_D_VIDEOS: ChecklistVideo[] = [
  { id: '1QaprloI2So', title: 'Vamos Falar de Saúde? Vitamina D' },
  { id: 'XTvesV0Naf4', title: 'Terapia nutricional com vitamina D' },
  { id: '5cjFRKJixuo', title: 'Vitamina D - Parte 2' },
  { id: 'cMRYRANtQGU', title: 'Vitamina D - Parte 2 (2019)' },
  { id: 'uEE9Buuzoto', title: 'Hipovitaminose D e luz solar - Parte 2' },
  { id: '1mMOACgDekk', title: 'Aumente a sua imunidade com a vitamina D' },
  { id: 'Dg5jO9eWneY', title: 'Vitamina D - Muito importante' },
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
  { id: 'xFB3U1_3Qcs', title: 'Protetor solar - Dra. Cristiane Kafler' },
  { id: 'V60dZ-O_Tlw', title: 'Osteoporose: como prevenir de forma natural' },
];

const VIDEO_ITEMS: ChecklistItem[] = [
  { prefix: 'sun_video_benefits', tabKey: 'sun_tab_benefits', icon: 'wb-sunny', labelKey: 'sun_benefits_label', videos: BENEFITS_VIDEOS },
  { prefix: 'sun_video_vitd', tabKey: 'sun_tab_vitd', icon: 'science', labelKey: 'sun_vitamin_d_label', videos: VITAMIN_D_VIDEOS },
  { prefix: 'sun_video_mood', tabKey: 'sun_tab_mood', icon: 'mood', labelKey: 'sun_mood_label', videos: MOOD_VIDEOS },
  { prefix: 'sun_video_care', tabKey: 'sun_tab_care', icon: 'healing', labelKey: 'sun_care_label', videos: CARE_VIDEOS },
];

export default function SunScreen() {
  const { t } = useI18n();
  const date = useDateParam();
  const [minutes, setMinutes] = useStoredNumber(dailyKey('sun_mins', date));

  return (
    <ChecklistScreen
      section="sun"
      hintKeys={HINT_KEYS}
      hintVariant="translucent"
      sectionTitleKey="videos_title"
      habits={false}
      items={VIDEO_ITEMS}
      header={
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
      }
    />
  );
}
