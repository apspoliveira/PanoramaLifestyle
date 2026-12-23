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
  { prefix: 'rest_hours', tabKey: 'rest_tab_hours', icon: 'bedtime', labelKey: 'rest_hours', videos: [
    { id: 'uUMB4wVf6m4', title: 'Oito Hábitos para uma Vida Melhor: Repouso' },
    { id: 'pAo0BmZN2cQ', title: 'Os Oito Remédios Naturais - Repouso' },
    { id: 'HbyHSVvhctE', title: 'Descanso - Segredinhos de Saúde' },
    { id: 'lBwy_Lk-m6k', title: 'Vamos Falar de Saúde? O sono e a saúde mental' },
    { id: 'rFC1xcnpd7Q', title: 'Dicas para lidar com a insônia' },
    { id: 'oSrDkWeMH1U', title: 'Orientações naturais para o sono - Parte 2' },
    { id: 'DwmVMMd8CeY', title: 'Aprenda a relaxar' },
    { id: 'cvvNt97rGEU', title: 'Higiene do sono e hora de dormir' },
    { id: 'VYkeWQ814F8', title: 'Como dormir melhor' },
    { id: 'PyM05_7PNAA', title: 'Saúde com Estilo - Descanso' },
    { id: 'viY7LrTlmSA', title: 'Sono reparador' },
    { id: '9sKKUKNrWCM', title: 'Com a Palavra, o Doutor - Distúrbios do sono' },
    { id: '9Nijit7fBbw', title: 'Importância do Sono para a Saúde' },
    { id: 'XsVFdNHORoE', title: 'Tratamento natural para a insónia' },
    { id: 'cGapSKJ-NNU', title: 'Sono: 11 dicas para dormir melhor' },
    { id: '__5984B31GM', title: 'Distúrbios do sono - Parte 1' },
  ] },
  // Topic: avoiding screens before sleep.
  { prefix: 'rest_screens', tabKey: 'rest_tab_screens', icon: 'mobile-off', labelKey: 'rest_no_screens', videos: [
    { id: 'KvAkBXOd0Lc', title: 'Uso excessivo de telas pelas crianças e jovens' },
    { id: 'MBz1S_q3xnU', title: 'Crianças na era digital' },
    { id: 'UtuOsHJqoSo', title: 'Viciados em informação' },
    { id: 'Vjw0fA9VCZY', title: 'Insónia: como controlar os pensamentos e dormir bem' },
    { id: 'fYzsfHXte6w', title: 'Como melhorar a qualidade do sono' },
  ] },
  // Topic: keeping a regular sleep schedule.
  { prefix: 'rest_sched', tabKey: 'rest_tab_sched', icon: 'schedule', labelKey: 'rest_regular_schedule', videos: [
    { id: 'fYzsfHXte6w', title: 'Como melhorar a qualidade do sono' },
    { id: 'cvvNt97rGEU', title: 'Higiene do sono e hora de dormir' },
    { id: 'kyOti5V4UMw', title: 'Ciclo circadiano' },
    { id: 'myRGryxmfgI', title: 'A importância do descanso para a saúde' },
    { id: 'g18x6EutSL0', title: 'Tempo para a saúde' },
    { id: 'bB27hOaPXRs', title: 'Jantar tarde altera seu metabolismo' },
    { id: 'h7A2u2rD30I', title: 'Regularidade nas refeições' },
    { id: 'LBrjzMAtDGU', title: 'Rotina e higiene do sono - Parte 1' },
  ] },
  // Topic: creating a restful sleep environment.
  { prefix: 'rest_env', tabKey: 'rest_tab_env', icon: 'hotel', labelKey: 'rest_environment', videos: [
    { id: 'viY7LrTlmSA', title: 'Sono reparador' },
    { id: 'WU6eSvsSD0g', title: 'Orientações naturais para o sono' },
    { id: '9Of9Jhx1hh0', title: 'Como dormir melhor - Parte 2' },
    { id: 'bhrPZhqjP_U', title: 'A ventilação dos ambientes' },
    { id: 'PyM05_7PNAA', title: 'Saúde com Estilo - Descanso' },
  ] },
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
