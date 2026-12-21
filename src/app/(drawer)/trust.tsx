import { BibleVerseCard } from '@/components/wellness/BibleVerseCard';
import { ChecklistScreen, type ChecklistItem } from '@/components/wellness/ChecklistScreen';
import type { StringKey } from '@/i18n/strings';
import { Colors } from '@/theme';

const hintKeys: StringKey[] = [
  'hint_trust_1',
  'hint_trust_2',
  'hint_trust_3',
  'hint_trust_4',
  'hint_trust_5',
  'hint_trust_6',
  'hint_trust_7',
  'hint_trust_8',
  'hint_trust_9',
  'hint_trust_10',
];

const checklistItems: ChecklistItem[] = [
  // Topic: prayer.
  { prefix: 'trust_prayer', labelKey: 'trust_prayer', videos: [
    { id: '47msFQlOITs', title: 'Oito Hábitos para uma Vida Melhor: Confiança em Deus' },
    { id: '_yN1Spov01w', title: 'Os Oito Remédios Naturais - Confiança em Deus' },
    { id: 'Y-FjFV3n5c4', title: 'Confiança - Segredinhos de Saúde' },
    { id: 'xVdQCVkdM88', title: 'Confiança em Deus, com o Dr. Daniel Bastos (Rede NEWSTART)' },
    { id: 'K1BBhq2VBkA', title: 'Saúde Espiritual: o fôlego da oração' },
    { id: '51o7Q-4FxKc', title: 'Saúde Espiritual: orar sempre' },
    { id: 'E5jBZ3YATDo', title: 'Oração e perseverança' },
    { id: 'N_7fJ5Hiw1Y', title: 'A importância da oração para a saúde mental' },
    { id: '41jkZig7IE8', title: 'O poder da oração' },
    { id: 'QzKiQ807m_Y', title: 'Confiança em Deus, 8.º dos 8 remédios naturais' },
  ] },
  // Topic: meditation.
  { prefix: 'trust_medit', labelKey: 'trust_meditation', videos: [
    { id: 'xVdQCVkdM88', title: 'Confiança em Deus, com o Dr. Daniel Bastos (Rede NEWSTART)' },
    { id: '6xLnA0TeVQ4', title: 'Banho de luz e leitura criativa da Bíblia' },
    { id: 'lziytCV9roo', title: 'Meditação e oração' },
    { id: 'ytvh5IlskSA', title: 'A importância da fé na saúde - Parte 2' },
    { id: 'HqlBF5R306o', title: 'Médico de Família: fé, religiosidade e saúde' },
    { id: 'qwfsIBicGDI', title: 'A importância da fé na saúde' },
    { id: 'pwLnP4rRC4E', title: 'Os adventistas e a saúde mental' },
    { id: 'cAKxRIdPvgY', title: 'Confiança em Deus - Oito Remédios Naturais' },
  ] },
  // Topic: gratitude.
  { prefix: 'trust_gratitude', labelKey: 'trust_gratitude', videos: [
    { id: 'cw9tpcFTsXw', title: 'Vamos Falar de Saúde? A gratidão e a saúde' },
    { id: 'XPQNoo88oA8', title: 'Importância de ser grato' },
    { id: '4cPiVXoN9b4', title: 'Pelo que você agradece?' },
    { id: 'I6geKruQYl4', title: 'Relação entre gratidão e felicidade' },
    { id: '5N4MZzgcKeg', title: 'Os benefícios de fazer o bem' },
    { id: '_2ON-Winloo', title: 'Felicidade' },
    { id: 'D_mAoydWDFo', title: 'Existe alguém que se preocupa com você' },
    { id: 'DLhEwSgz8gg', title: 'Os 8 Remédios Naturais - Confiança em Deus' },
    { id: 'YqD1kUkpNGY', title: 'Saúde também é coisa da sua cabeça' },
  ] },
  // Topic: rest.
  { prefix: 'trust_rest', labelKey: 'trust_rest', videos: [
    { id: '3RNb65evjoA', title: 'Princípios cristãos para o controle da ansiedade' },
    { id: 'ELcRuN7RUOs', title: 'Como conquistar a paz interior?' },
    { id: 'VqYR5b13BQQ', title: 'Boas novas e pensamento positivo' },
    { id: 'kBXqE9kCCtw', title: 'Como ter saúde mental com remédios naturais' },
    { id: 'nbsHVFH4ZP8', title: 'Vamos Falar de Saúde? A gestão do stresse' },
    { id: 'bvtEdJ5TpWI', title: 'Estresse, excesso de presente' },
    { id: '1_PWdnWjyJU', title: 'Depressão: excesso de passado' },
    { id: 'eX9opeMJC6k', title: 'Ansiedade' },
  ] },
];

export default function TrustScreen() {
  return (
    <ChecklistScreen
      section="trust"
      hintKeys={hintKeys}
      hintVariant="translucent"
      sectionTitleKey="trust_section"
      header={<BibleVerseCard color={Colors.trust} />}
      items={checklistItems}
    />
  );
}
