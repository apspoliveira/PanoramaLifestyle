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
    prefix: 'air_fresh', tabKey: 'air_tab_fresh', icon: 'park',
    labelKey: 'air_spend_time',
    // Topic: spending time in fresh air.
    videos: [
      { id: 'BEv2n3rGdBY', title: 'Ar - Segredinhos de Saúde' },
      { id: 'ZtyIkTzkn2U', title: 'Série 8 remédios naturais, episódio 1: Ar Puro' },
      { id: 'TQxv-QDbMXk', title: 'Ar Puro, com a Dra. Diana Magalhães (Rede NEWSTART)' },
      { id: 'gnhiKO84vaU', title: 'Oito Hábitos para uma Vida Melhor: Ar Puro' },
      { id: '3EgiQu-l3Ms', title: 'Benefícios do exercício físico e ar puro' },
      { id: 'FYSDI0OoUD4', title: 'Exercícios ao ar livre' },
      { id: 'Pn6VEAoTLxw', title: 'Saúde com Estilo - Ar Puro' },
      { id: '8xdC_CDf3Ug', title: 'Caminhada durante o dia' },
      { id: 'RBXqrfv1-co', title: 'Ar puro e atividade física' },
      { id: '2VCGa8NqBQ4', title: 'Ar puro - Centenário de Ellen G. White' },
      { id: 'bU3BmtTNy5c', title: 'A importância do ar puro para a saúde' },
      { id: 'H_t9jKz-GzM', title: 'Ar puro: acelera a cura e previne doenças' },
      { id: 'pJuaQ_LNFwM', title: 'Vida e Saúde na AMA: Ar Puro' },
      { id: 'qIccSJhrsbg', title: 'Gincana da Saúde - Sol e Ar Puro' },
    ],
  },
  {
    prefix: 'air_vent', tabKey: 'air_tab_vent', icon: 'window',
    labelKey: 'air_keep_windows',
    // Topic: ventilating indoor spaces.
    videos: [
      { id: 'bhrPZhqjP_U', title: 'A ventilação dos ambientes' },
      { id: 'UuTmLvucEgA', title: 'A importância do ar puro para sua saúde' },
    ],
  },
  {
    prefix: 'air_deep', tabKey: 'air_tab_deep', icon: 'air',
    labelKey: 'air_deep_breathing',
    // Topic: deep breathing.
    videos: [
      { id: '4Txz5cSEbx4', title: 'Técnicas de respiração' },
      { id: 'XJAwtwuvQX8', title: 'Respiração - Parte 2' },
      { id: '4FVbhE988JY', title: 'Respiração diafragmática' },
      { id: 'ZQpSpyw2Lw8', title: 'Os Oito Remédios Naturais - Ar Puro' },
    ],
  },
  {
    prefix: 'air_clean', tabKey: 'air_tab_clean', icon: 'smoke-free',
    labelKey: 'air_avoid_polluted',
    // Topic: avoiding polluted air.
    videos: [
      { id: 'TQxv-QDbMXk', title: 'Ar Puro, com a Dra. Diana Magalhães (Rede NEWSTART)' },
      { id: 'mOyfpcSNmjs', title: 'Poluição do ar - Parte 2' },
      { id: 'l0jWKsbnmMs', title: 'Poluição do ar - Parte 3' },
      { id: '0JOWyv4Y8Ig', title: 'Perigos do fumo passivo' },
      { id: '2sXALSPa9po', title: 'Vida urbana e saúde' },
      { id: 'F6CYAZ3uAe8', title: 'Alergias respiratórias' },
      { id: 'ULerIwlBbAQ', title: 'A importância do ar puro para a saúde' },
      { id: 'msAzgOehrlU', title: 'Ar Puro - Treinamento feira de Saúde' },
    ],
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
