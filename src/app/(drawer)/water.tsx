import { ChecklistScreen, type ChecklistItem, type ChecklistVideo } from '@/components/wellness/ChecklistScreen';
import type { StringKey } from '@/i18n/strings';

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
// One list per tab, grouped by what the videos are about. The storage keys are the ones the
// earlier tabs used, so days already counted stay counted.
const DRINK_VIDEOS: ChecklistVideo[] = [
  { id: 'zU2k4WJZBQ8', title: 'Saúde com Estilo - Água' },
  { id: 'AlO1Sj1j9bw', title: 'Água é vida' },
  { id: 'P2B4MGinc3U', title: 'Oito Hábitos para uma Vida Melhor: Água' },
  { id: 'I6MNdNoyTFs', title: 'Água - Oito remédios naturais' },
  { id: 'zy4K1J8hLtY', title: 'Oito Remédios Naturais - Água' },
  { id: '-dgS5pxgXO0', title: 'Viver Bem: a importância da água para a saúde' },
  { id: 'dMBJwd7pthk', title: 'Água - Treinamento feira de Saúde' },
  { id: '-jyD1wLrkOY', title: 'O poder da água - Parte 1' },
  { id: '2_6V4mYODqw', title: 'O poder da água - Parte 2' },
  { id: 'M_4JUPZ6DSo', title: 'Benefícios da água para a saúde do corpo', minutes: 55 },
  { id: 'Y3tkabU4_gI', title: 'A importância da água na saúde - Parte 1', minutes: 24 },
  { id: 'm-BIWN2liAs', title: 'A importância da água na saúde - Parte 2', minutes: 23 },
  { id: 'Rlx8frqYomA', title: 'O incrível poder da água - Parte 2', minutes: 25 },
  { id: 'swi53FujNvo', title: 'O incrível poder da água - Parte 1', minutes: 2 },
  { id: 'H7GDGJ5THr8', title: 'Intervenção Vida & Saúde "Água"', minutes: 11 },
  { id: '471DDlYsmdw', title: 'Benefícios da água e luz solar', minutes: 13 },
  { id: '3oex_bqaF7I', title: '8 remédios naturais - Água e luz', minutes: 16 },
  { id: 'OuA-u2Yf11w', title: 'Semana da Mudança: ÁGUA e ALIMENTAÇÃO', minutes: 54 },
  { id: '65escIprUq0', title: 'Semana SOW Saúde: Água, sol e ar - Parte 1', minutes: 24 },
  { id: 'skEXDBPTzeE', title: 'Semana SOW Saúde: Água, sol e ar - Parte 2', minutes: 22 },
  { id: 'YL_tPSU0Hb0', title: 'Semana SOW Saúde: Água, sol e ar - Parte 3', minutes: 12 },
  { id: 'UUBnjpnsmpo', title: 'Vida e Saúde na AMA: Água', minutes: 10 },
  { id: 'Oi_pDTt_mVI', title: 'Quadro: Raio X Vida e Saúde - Água', minutes: 5 },
  { id: 'F-u3H46iv5E', title: 'Raio X: Água', minutes: 2 },
  { id: 'WZ2X_XU6p7I', title: 'Beba mais água | Vida por Vidas', minutes: 1 },
  { id: 'B3JdDoOC57o', title: 'Água na medida certa' },
  { id: '7e78uUYPo7o', title: '8 Remédios Naturais - Ingestão regular de água' },
  { id: 'K-lI_Sdt3IE', title: 'Viva com Esperança: Água' },
  { id: 'zI4-LzLlOjY', title: 'Como beber mais água' },
  { id: 'ap0ZwkbeBqs', title: 'Especial Verão: hidratação do corpo', minutes: 53 },
  { id: 'zO49JD-YnVA', title: 'Quinta do mexa-se: Hidratação durante o exercício - Parte 1', minutes: 31 },
  { id: 'eDjhInHZ9bM', title: 'Quinta do mexa-se: Hidratação durante o exercício - Parte 2', minutes: 23 },
  { id: 'zaRen9vcFH0', title: 'Quinta do mexa-se: Hidratação durante o exercício - Parte 3', minutes: 12 },
  { id: '0P4pUxRp7dM', title: 'Beber água faz bem - Parte 1', minutes: 1 },
  { id: 'iACRDoeZ75o', title: 'Receita: água alcalina, água de melancia, água limão e alecrim-Beber água faz bem Parte 4', minutes: 16 },
  { id: '-oCaIwvErgI', title: 'Receita: Água Aromatizada / Tema: Terra: Planeta Água', minutes: 27 },
  { id: 'mlBInQ_IFCM', title: 'Mexa-se: Qualidade de vida através do movimento e água', minutes: 13 },
  { id: 'E2TezL2_920', title: 'Água, com a Dra. Luisa Castelo (Rede NEWSTART)' },
  { id: 'Cfmmrj_4XIs', title: 'Sem água seu corpo não funciona' },
  { id: 'bFqApcpZD8M', title: 'Água - Segredinhos de Saúde' },
  { id: '2A3eYZIJyJI', title: 'Beber água faz bem' },
  { id: 'S1-vxv0r9gQ', title: 'Beber água ajuda a imunidade?' },
  { id: 'cwvfsgTy3X4', title: 'Claramente: A importância da água para o nosso cérebro', minutes: 11 },
  { id: 'QSeJrG6vPTY', title: 'Claramente: A importância da água para a saúde mental', minutes: 10 },
  { id: 'fnYLc20cV0I', title: 'Claramente: Salvando o coração físico, emocional e espiritual - O poder da água - Parte 3', minutes: 11 },
  { id: 'r3ildAGHxa0', title: 'Por que o corpo INCHA nos DIAS QUENTES?', minutes: 43 },
  { id: '57814dDsBWo', title: '8 remédios: Alimentação e Água', minutes: 55 },
  { id: '7fVg8BgLbhM', title: 'Matéria: Gincana da Saúde - Alimentação e água', minutes: 5 },
  { id: '05MmnquifzY', title: 'Invervenção Vida & Saúde - Agua', minutes: 14 },
];
const KIDNEY_VIDEOS: ChecklistVideo[] = [
  { id: 'itOcvUfZefY', title: 'Hábitos de vida e a função renal' },
  { id: 'GuUsKjuwBpQ', title: 'Cálculo renal', minutes: 14 },
  { id: '2UYjf9l5Ge0', title: 'Infecção urinária', minutes: 16 },
  { id: 'eO5I9Gxouzo', title: 'Causas, sintomas e tratamento para a INFECÇÃO URINÁRIA', minutes: 41 },
  { id: 'O3odrK9mWYY', title: 'Nutrição e pedras nos rins - Parte 2', minutes: 30 },
  { id: 'PMaeHMI6PJg', title: 'Nutrição e pedras nos rins - Parte 1', minutes: 25 },
  { id: 'hNOlGU9Rhps', title: 'Nutrição e Infecção Urinária - Parte 2', minutes: 19 },
  { id: 'qsXH02jS83s', title: 'Nutrição e Infecção Urinária - Parte 1', minutes: 28 },
  { id: '2fNqRi4nomA', title: 'Saúde dos rins - Parte 1', minutes: 32 },
  { id: 'esn7t6507fg', title: 'Infecção urinária em mulheres - Parte 2', minutes: 19 },
  { id: 'olGNY3oa3u0', title: 'Infecção urinária em mulheres - Parte 1', minutes: 18 },
  { id: 'jsmJYlzfPoU', title: 'Pedras nos rins - Parte 2', minutes: 22 },
  { id: 'Nw89oktBD9Y', title: 'Pedras nos rins - Parte 1', minutes: 24 },
  { id: 'a3B2R6np0hE', title: 'Saúde dos rins', minutes: 21 },
  { id: '18M0WSAwXMc', title: 'Doença renal crônica - Parte 2', minutes: 23 },
  { id: 'ZxUck0eNQ84', title: 'Infecção urinária de repetição - Parte 2', minutes: 22 },
  { id: 'NQsmD0J94aA', title: 'Claramente: Qual é o pior tipo de dor, física ou emocional? - Insuficiência renal-Parte 3', minutes: 13 },
  { id: 'jtXPWEK5ATs', title: 'Insuficiência renal aguda - Parte 2', minutes: 19 },
  { id: 'DpWqH3WEUv4', title: 'Hábitos de vida e a função renal - Parte 2', minutes: 20 },
  { id: 'SVh08X0RW4c', title: 'Pedra nos rins - Parte 2', minutes: 24 },
  { id: '-rxT3571uVI', title: 'Saúde dos rins - Parte 2', minutes: 24 },
  { id: 'klY-2EJNZv8', title: 'Insuficiência Renal - Parte 2', minutes: 23 },
  { id: 'oRWpM3ZAjUU', title: 'Pedra nos rins - Parte 2', minutes: 23 },
  { id: 'BHzg06UOkTw', title: 'Infecção Urinária - Parte 2', minutes: 23 },
];
const GUT_VIDEOS: ChecklistVideo[] = [
  { id: 'SeceUzZ2RZk', title: 'Remédios Simples para Problemas Comuns: Intestino Preso', minutes: 12 },
  { id: 'FL-jcmeMrY4', title: 'Constipação intestinal em idosos', minutes: 12 },
  { id: 'MPePeA-xols', title: 'Tratamentos naturais para intestino preso', minutes: 13 },
  { id: 'sTp40i7OKCc', title: 'PROBLEMAS DE CONSTIPAÇÃO: O que vai além do estilo de vida', minutes: 58 },
  { id: 'X3yebpnfnuA', title: 'Constipação: Causas e soluções - Parte 2', minutes: 15 },
  { id: '0EBCk8SaxSY', title: 'Constipação: Causas e soluções - Parte 1', minutes: 25 },
  { id: 'ptlFg8I1MRo', title: 'Intestino preso nunca mais - Parte 2', minutes: 23 },
  { id: 'VfBiCnMUiac', title: 'Intestino preso nunca mais - Parte 1', minutes: 26 },
  { id: 'B2sXEska72I', title: 'Constipação intestinal - Parte 2', minutes: 27 },
  { id: 'Q585D2OZ5xk', title: 'Remédios Simples para Problemas Comuns: Intestino preso - Parte 3', minutes: 13 },
  { id: 'mbDvD4A71WI', title: 'Em forma: Faça pilates em casa - Constipação intestinal e a saúde da mulher - Parte 3', minutes: 12 },
  { id: 'vWyCiOAZuik', title: 'Constipação intestinal e a saúde da mulher - Parte 2', minutes: 22 },
  { id: 'jTBzBJdpvTw', title: 'Intestino Preso - Parte 3', minutes: 12 },
  { id: 'MR2QaFZPm1U', title: 'Intestino Preso - Parte 2', minutes: 21 },
];
const HYDRO_VIDEOS: ChecklistVideo[] = [
  { id: '4Rob1SldUNI', title: 'Hidroterapia e tratamentos naturais' },
  { id: 'IRR8N0XjJ_s', title: 'Hidroterapia para a sinusite' },
  { id: 'TPuwrKErDf8', title: 'Benefícios da hidroterapia' },
  { id: 'ao7po_2RX5g', title: 'Centro de Vida Saudável: Hidroterapia', minutes: 10 },
  { id: 'N4-LnFsQoxE', title: 'Hidroterapia e tratamentos naturais - Parte 1', minutes: 2 },
  { id: 'ShJxr_b4LQU', title: 'Banho alternado e escalda pés', minutes: 8 },
  { id: '-R8F-v5OYno', title: 'Quais os benefícios do escalda-pés?', minutes: 28 },
  { id: 'YZQW60TBhrA', title: 'Benefícios da hidroterapia', minutes: 12 },
  { id: 'hKE27q-hQMs', title: 'Tratamentos naturais: Envoltório e compressa aquecedora', minutes: 8 },
];

const VIDEO_ITEMS: ChecklistItem[] = [
  { prefix: 'water_video_importance', tabKey: 'water_tab_drink', icon: 'local-drink', labelKey: 'water_drink_label', videos: DRINK_VIDEOS },
  { prefix: 'water_video_body', tabKey: 'water_tab_kidneys', icon: 'health-and-safety', labelKey: 'water_kidneys_label', videos: KIDNEY_VIDEOS },
  { prefix: 'water_video_amount', tabKey: 'water_tab_gut', icon: 'accessibility-new', labelKey: 'water_gut_label', videos: GUT_VIDEOS },
  { prefix: 'water_hydro', tabKey: 'water_tab_hydro', icon: 'shower', labelKey: 'water_hydro_label', videos: HYDRO_VIDEOS },
];

export default function WaterScreen() {
  return (
    <ChecklistScreen
      section="water"
      hintKeys={HINT_KEYS}
      hintVariant="light"
      items={VIDEO_ITEMS}
    />
  );
}
