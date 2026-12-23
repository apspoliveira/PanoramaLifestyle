import { ChecklistScreen, type ChecklistItem } from '@/components/wellness/ChecklistScreen';
import type { StringKey } from '@/i18n/strings';

const hintKeys: StringKey[] = [
  'hint_temp_1',
  'hint_temp_2',
  'hint_temp_3',
  'hint_temp_4',
  'hint_temp_5',
  'hint_temp_6',
  'hint_temp_7',
  'hint_temp_8',
  'hint_temp_9',
  'hint_temp_10',
];

const checklistItems: ChecklistItem[] = [
  // Topic: avoiding alcohol and other substances.
  { prefix: 'temp_subst', tabKey: 'temp_tab_subst', icon: 'no-drinks', labelKey: 'temp_avoid_alcohol', videos: [
    { id: 'Uf6po76qu7Y', title: 'Temperança - Segredinhos de Saúde' },
    { id: 'fz-FATINz2w', title: 'Consumo de bebidas alcoólicas' },
    { id: 'ii57AfiRGPk', title: 'Bebidas alcoólicas e o coração' },
    { id: 'RuM2cLl0lK8', title: 'Consumo de álcool e as consequências emocionais' },
    { id: 'JGk-6kIhEhs', title: 'Temperança, com a Dra. Cristina Dias (Rede NEWSTART)' },
    { id: 'OBPQx-XoMTo', title: 'Como controlar a vontade de fumar' },
    { id: 'CkOULm1MIX0', title: 'Tabagismo - Parte 2' },
    { id: 'kjpTXg7MtYM', title: 'Vamos Falar de Saúde? O tabagismo' },
    { id: 'vDuZyDAiNq0', title: 'Saúde com Estilo - Temperança' },
    { id: 'TUwL1-y2UgQ', title: 'Dependente químico' },
    { id: 'Fz_DAk1OASc', title: 'Para vencer o tabaco' },
    { id: 'VZ9ryFy630Y', title: 'O que evitar para uma melhor saúde' },
    { id: 'CmQDaIxWr0E', title: 'Tabagismo - Parte 1' },
    { id: 'dvlj5s4Uo9w', title: 'Dia Mundial Sem Tabaco - Parte 1' },
    { id: 'SzP9nMJaiRQ', title: 'Dia Mundial Sem Tabaco - Parte 2' },
  ] },
  // Topic: caffeine use.
  { prefix: 'temp_caff', tabKey: 'temp_tab_caff', icon: 'local-cafe', labelKey: 'temp_caffeine', videos: [
    { id: 't9uNgDtT6pE', title: 'Café e cafeína' },
    { id: 'SDQCjG0hht8', title: 'Efeitos da cafeína no corpo' },
    { id: 'c6tQTCXKhy8', title: 'A cafeína traz benefícios para nossa mente?' },
    { id: 'WF64igDdq9k', title: 'O lado obscuro do café' },
    { id: 'gQ8g1aLRKak', title: 'Os efeitos da cafeína no cérebro' },
    { id: 'Lkr9hsWzq2w', title: 'Consumo de café - Parte 1' },
    { id: 'YOXkIPr5oVQ', title: 'Bebidas energéticas e isotónicos' },
  ] },
  // Topic: balance and moderation.
  { prefix: 'temp_bal', tabKey: 'temp_tab_bal', icon: 'balance', labelKey: 'temp_balance', videos: [
    { id: 'JGk-6kIhEhs', title: 'Temperança, com a Dra. Cristina Dias (Rede NEWSTART)' },
    { id: 'TA7HYpUqAGM', title: 'Como encontrar a felicidade e manter o equilíbrio' },
    { id: '0n2sdUMJjCM', title: 'Menos açúcar, mais vida' },
    { id: 'NY7JTSC7at8', title: 'Temperança - Oito remédios naturais' },
    { id: 'BzMEk7VT_2c', title: 'Vida simples' },
    { id: 'gtj_AEG9h9E', title: 'A reforma de saúde' },
    { id: 'g3cmOcLb2VQ', title: 'Oito Remédios Naturais - Temperança' },
  ] },
  // Topic: self-control.
  { prefix: 'temp_self', tabKey: 'temp_tab_self', icon: 'front-hand', labelKey: 'temp_self_control', videos: [
    { id: 'PzndydyKv_E', title: 'Adquirindo autocontrole' },
    { id: 'cvLPiRTACDE', title: 'Como adquirir controle emocional nas adversidades' },
    { id: 'Ds9OAzs9ThY', title: 'Como desenvolver a serenidade' },
    { id: 'UtuOsHJqoSo', title: 'Viciados em informação' },
    { id: '30gF-O29LE0', title: 'Mudança de hábitos' },
  ] },
];

export default function TemperanceScreen() {
  return (
    <ChecklistScreen
      section="temperance"
      dark
      hintKeys={hintKeys}
      hintVariant="dark"
      sectionTitleKey="temp_section"
      items={checklistItems}
    />
  );
}
