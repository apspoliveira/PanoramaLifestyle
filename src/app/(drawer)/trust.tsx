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
  { prefix: 'trust_prayer', tabKey: 'trust_tab_prayer', icon: 'volunteer-activism', labelKey: 'trust_prayer', videos: [
    { id: '47msFQlOITs', title: 'Oito Hábitos para uma Vida Melhor: Confiança em Deus' },
    { id: '_yN1Spov01w', title: 'Os Oito Remédios Naturais - Confiança em Deus' },
    { id: 'Y-FjFV3n5c4', title: 'Confiança - Segredinhos de Saúde' },
    { id: 'xVdQCVkdM88', title: 'Confiança em Deus, com o Dr. Daniel Bastos (Rede NEWSTART)' },
    { id: 'K1BBhq2VBkA', title: 'Saúde Espiritual: o fôlego da oração' },
    { id: '51o7Q-4FxKc', title: 'Saúde Espiritual: orar sempre' },
    { id: 'E5jBZ3YATDo', title: 'Oração e perseverança' },
    { id: 'N_7fJ5Hiw1Y', title: 'A importância da oração para a saúde mental' },
    { id: '41jkZig7IE8', title: 'O poder da oração' },
    { id: 'N9Nv17RWRXY', title: 'Saúde espiritual: como fortalecer a fé?' },
    { id: 'vWdTLTK1OUM', title: 'Saúde espiritual: como exercitar a fé' },
    { id: 'L9M4h9eBPos', title: 'Oração e fé - Parte 2' },
    { id: '8eovoywRqe0', title: 'Temperança e confiança em Deus - Semana SOW Saúde' },
  ] },
  // Topic: meditation.
  { prefix: 'trust_medit', tabKey: 'trust_tab_medit', icon: 'menu-book', labelKey: 'trust_meditation', videos: [
    { id: 'xVdQCVkdM88', title: 'Confiança em Deus, com o Dr. Daniel Bastos (Rede NEWSTART)' },
    { id: '6xLnA0TeVQ4', title: 'Banho de luz e leitura criativa da Bíblia' },
    { id: 'lziytCV9roo', title: 'Meditação e oração' },
    { id: 'ytvh5IlskSA', title: 'A importância da fé na saúde - Parte 2' },
    { id: 'HqlBF5R306o', title: 'Médico de Família: fé, religiosidade e saúde' },
    { id: 'qwfsIBicGDI', title: 'A importância da fé na saúde' },
    { id: 'pwLnP4rRC4E', title: 'Os adventistas e a saúde mental' },
    { id: 'R1ZdD99oV_Y', title: 'Saúde espiritual: estudo da Palavra de Deus' },
  ] },
  // Topic: gratitude.
  { prefix: 'trust_gratitude', tabKey: 'trust_tab_gratitude', icon: 'favorite', labelKey: 'trust_gratitude', videos: [
    { id: 'cw9tpcFTsXw', title: 'Vamos Falar de Saúde? A gratidão e a saúde' },
    { id: 'XPQNoo88oA8', title: 'Importância de ser grato' },
    { id: '4cPiVXoN9b4', title: 'Pelo que você agradece?' },
    { id: 'I6geKruQYl4', title: 'Relação entre gratidão e felicidade' },
    { id: '5N4MZzgcKeg', title: 'Os benefícios de fazer o bem' },
    { id: '_2ON-Winloo', title: 'Felicidade' },
    { id: 'D_mAoydWDFo', title: 'Existe alguém que se preocupa com você' },
    { id: 'YqD1kUkpNGY', title: 'Saúde também é coisa da sua cabeça' },
    { id: 'MSHMWePGsNk', title: 'A gratidão e a influência do cérebro - Parte 2' },
  ] },
  // Topic: rest.
  { prefix: 'trust_rest', tabKey: 'trust_tab_rest', icon: 'spa', labelKey: 'trust_rest', videos: [
    { id: '3RNb65evjoA', title: 'Princípios cristãos para o controle da ansiedade' },
    { id: 'ELcRuN7RUOs', title: 'Como conquistar a paz interior?' },
    { id: 'VqYR5b13BQQ', title: 'Boas novas e pensamento positivo' },
    { id: 'kBXqE9kCCtw', title: 'Como ter saúde mental com remédios naturais' },
    { id: 'nbsHVFH4ZP8', title: 'Vamos Falar de Saúde? A gestão do stresse' },
    { id: 'bvtEdJ5TpWI', title: 'Estresse, excesso de presente' },
    { id: '1_PWdnWjyJU', title: 'Depressão: excesso de passado' },
    { id: 'eX9opeMJC6k', title: 'Ansiedade' },
    { id: 'eBxnJjc03nM', title: 'Saúde espiritual: importância do repouso' },
    { id: 'LY6O_R08Vwg', title: 'Remédios simples: ansiedade' },
    { id: 'CKs1w4FQZ3A', title: 'O poder transformador do perdão' },
    { id: 'VVYAW95WrC8', title: 'Culpa, perdão e saúde mental - Parte 3' },
    { id: 'usV0eRqTB1g', title: 'Perdoar cura - Semana Mente Feliz' },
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
