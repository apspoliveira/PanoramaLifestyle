import { StyleSheet, Text } from 'react-native';

import { ChecklistScreen, type ChecklistItem, type ChecklistVideo } from '@/components/wellness/ChecklistScreen';
import { moreFruitVegetableVideos, moreLegumeVideos, moreLimitProcessedVideos, moreWholeGrainVideos } from '@/data/nutritionVideos';
import { useI18n } from '@/i18n';
import type { StringKey } from '@/i18n/strings';
import { Type } from '@/typography';

const hintKeys: StringKey[] = [
  'hint_nutr_1',
  'hint_nutr_2',
  'hint_nutr_3',
  'hint_nutr_4',
  'hint_nutr_5',
  'hint_nutr_6',
  'hint_nutr_7',
  'hint_nutr_8',
  'hint_nutr_9',
  'hint_nutr_10',
  'hint_nutr_11',
];

// The playlist currently has no entry numbered 17.
const fruitVegetableVideos: ChecklistVideo[] = [
  { id: 'umVjGVygO8w', title: 'Higienizando frutas e verduras' },
  { id: 'A2FdmrReBqY', title: 'A importância das frutas, legumes e verduras' },
  { id: 'IDshokXpLds', title: 'Como ter um prato balanceado' },
  { id: 'SPgVRbw3X3Y', title: 'Alimentação viva' },
  { id: 'tZ88KvO4CKU', title: 'Higienizando os vegetais - Saúde com Esperança' },
  { id: '1XbyxJM4Bi0', title: 'A vantagem vegetariana - Saúde com Esperança' },
  { id: 'E9oPx8qYnIU', title: 'Nutrição - Segredinhos de Saúde' },
  { id: '-KDsPB7y-Mk', title: 'Oito Remédios Naturais - Alimentação Saudável' },
  { id: 'ERbKh4qaGI8', title: 'Como montar um prato saudável' },
  { id: 'MnOq1ww_NA4', title: 'Nutrição, com o Dr. António Luís Castelo (Rede NEWSTART)' },
  { id: 'UqSb8BYw8ZI', title: 'Saúde com Estilo - Alimentação' },
  { id: 'GBjH-hxrVKI', title: 'Alimentação saudável - Treinamento feira de Saúde' },
  { id: 'SruYwERDQKk', title: '8. Creme para Barrar de Pimento | Rede NEWSTART' },
  { id: 'Wthlx8FCaGo', title: '12. Salada de Couve e Quinoa | Rede NEWSTART' },
  { id: 'PZjdlgYXPQ0', title: '18. Molho Branco de Manjericão | Rede NEWSTART' },
  { id: 'kCN6Fhrw9WM', title: '22. Caril de Brócolos | Rede NEWSTART' },
  { id: 'KeEs15ehpKE', title: '48. Florentino | REDE NEWSTART' },
  { id: 'amdu2xFttKg', title: '47. Sopa de Couve Flor | Rede NEWSTART' },
  { id: 'UQ5cwy_yFvg', title: '38. Sopa de Abóbora Crua | Rede NEWSTART' },
  { id: 'L8SSL8GH6pU', title: '34. Salada de Batata com Maionese Vegana | Rede NEWSTART' },
  { id: 'xdoX__q-9N4', title: '28. Brownies | Rede NEWSTART' },
  { id: 'bdbe3r2CUXo', title: '24. Smoothies de Inverno | Rede NEWSTART' },
  { id: 'uFsMb3oZvjA', title: '39. Brotos para o Pequeno Almoço | Rede NEWSTART' },
  { id: 'Ts9_qlJO3aA', title: '40. Tarte de Tomate | Rede NEWSTART' },
  { id: 'hXXz2w7Zah4', title: '29. Molho de Manjericão para Salada | Rede NEWSTART' },
  { id: 'FIFyljiHYg0', title: 'Dieta vegetariana reduz doenças do coração' },
  { id: 'DtQnt6TGsXw', title: 'Vantagens do vegetarianismo' },
];

const wholeGrainVideos: ChecklistVideo[] = [
  { id: 'a3kFv8cpuZM', title: 'Receita de arroz integral' },
  { id: '6Ac40Gqlr0I', title: 'Alimentos integrais para crianças' },
  { id: 'rm_RPxU19Pk', title: 'Salada com maionese de abacate e mix de grãos' },
  { id: 'XibU3MJl0cY', title: 'Alimentos integrais - Saúde com Esperança' },
  { id: 'Fvxc1YKoqTs', title: 'Pão integral - Mão na Massa' },
  { id: 'WhGEbu4rHlM', title: 'Arroz integral - Saúde com Esperança' },
  { id: 't4VGlc4uV5c', title: '2. Granola | Rede NEWSTART' },
  { id: 'aJE561cpG3k', title: '5. Waffles de Coco | Rede NEWSTART' },
  { id: 'cG1peSb2M3g', title: '10. Pizza Vegana | Rede NEWSTART' },
  { id: '810kQvcUqUs', title: '14. Panquecas de Espinafre | Rede NEWSTART' },
  { id: 'zWnM9v0UA6c', title: '26. Pãozinho de Batata | Rede NEWSTART' },
  { id: 'kC-PlJOqWWA', title: '46. Molho de Abacate e Tomate | Rede NEWSTART' },
  { id: 'v9Y_Q0GHrGU', title: '45. Gnocchi de Espinafres | Rede NEWSTART' },
  { id: '2cAVOtpeD7k', title: '33. Tarte de Beterraba | Rede NEWSTART' },
  { id: 'yUA1okLFnLg', title: 'Receita de pão 100% integral' },
  { id: 'GkdCl1xgf-c', title: 'Receita de pão integral' },
  { id: '9AihGrSVCB0', title: 'Receita de cereal matinal' },
];

const legumeVideos: ChecklistVideo[] = [
  { id: 'opwq1QCDbPA', title: 'Receita de caldo de feijão fava' },
  { id: 'qX7wH-aDyDo', title: 'Panqueca de lentilha rosa recheada com guacamole' },
  { id: '_I_SEYBYw9o', title: 'Homus - Mão na Massa' },
  { id: 'eiFZt7qV54g', title: 'Tofulete - Mão na Massa' },
  { id: '_H2RyQpRARk', title: 'Nutrição - Série Imunidade em Alta' },
  { id: 'BA2hlHXyb5o', title: '4. Lasanha de Tofu e Espinafres | Rede NEWSTART' },
  { id: 'vxzkE80XY2I', title: '6. Hambúrgueres de Quinoa | Rede NEWSTART' },
  { id: 'Z-2yDtwxZRk', title: '7. Requeijão | Rede NEWSTART' },
  { id: 'peHlw-E7XtU', title: '11. Falafel | Rede NEWSTART' },
  { id: 'nZjf47hsbS4', title: '13. Ovos Mexidos de Tofu | Rede NEWSTART' },
  { id: 'zaaRWyNdM3M', title: '15. Salada de Feijão Cannellini | RN' },
  { id: 'WZooy1BMb34', title: '20. Sopa de Lentilha Vermelha | Rede NEWSTART' },
  { id: 'rNanxmZRHHU', title: '25. Bolonhesa | Rede NEWSTART' },
  { id: 'YlgnUm3V5BA', title: '44. Caril de Cenoura e Tremoço | Rede NEWSTART' },
  { id: 'k7CJGA5NWCU', title: '43. Molho Remoulade | Rede NEWSTART' },
  { id: 'iDMVTIlMxA8', title: '32. Creme de Tangerina e Alfarroba | Rede NEWSTART' },
  { id: '-qFA2-0rLdE', title: '31. Rolo de Pão e Arroz | Rede NEWSTART' },
  { id: 'RQ91JC-aHks', title: '35. Hambúrguer Rosa | Rede NEWSTART' },
  { id: 'EXcfS0OOKFs', title: 'Receita de feijoada' },
  { id: 'cSFNy4TN0h4', title: 'Receita de sopa de feijão' },
  { id: 'xsm8dTrNTRc', title: 'Hambúrguer de lentilha' },
  { id: '9yuq7FpKQSg', title: 'Hambúrguer de grão-de-bico' },
  { id: '7Xpxegd-RAo', title: 'Receita: Feijão rico' },
  { id: 'RlnwAsktTgU', title: 'Receita: Bolinho de lentilha com tofu' },
  { id: 'HLE1KNbF9cY', title: 'Receita: Lentilha com tahine' },
  { id: 'BULOXw7quD8', title: 'Receita: Creme de abóbora com feijão branco' },
];

const limitProcessedVideos: ChecklistVideo[] = [
  { id: 'rfIOcznJBJM', title: 'Alimentos que diminuem a gordura abdominal' },
  { id: 'KZCNc6oJNFQ', title: 'Consumo de açúcar, sal e gordura' },
  { id: 'y76UK2jSiCg', title: 'Sal' },
  { id: '0n2sdUMJjCM', title: 'Menos açúcar, mais vida' },
  { id: 'iMooj4svyeo', title: 'Açúcar branco - Saúde com Esperança' },
  { id: 'h5Ga0xcg7pY', title: 'Falsos saudáveis - Saúde com Esperança' },
  { id: 'l9WtKGUBB6k', title: '9. Cheesecake | Rede NEWSTART' },
  { id: 'gd4ClQGtrX0', title: '16. Bolo de Chocolate de Alfarroba | RN' },
  { id: 'GINdkiqClu4', title: '19. Bombons de Damasco e Coco | Rede NEWSTART' },
  { id: 'C5IvGjYuo_U', title: '21. Bolo de Ameixa | Rede NEWSTART' },
  { id: 'B5h1ljdvXdw', title: '23. Pudim de Ananás | Rede NEWSTART' },
  { id: 'NC0IlmXdNn0', title: '41. Húmus de Batata-Doce | Rede NEWSTART' },
  { id: 'T6WbCzzlR30', title: '36. Manteiga de Milho Painço | Rede NEWSTART' },
  { id: 'I47pYzc_qI0', title: 'Raio X: Sal' },
  { id: 'ppg97Jf2gYo', title: 'Açúcar branco: como substituir' },
  { id: 'hupImCcvw0M', title: 'Açúcar e sistema imunológico' },
  { id: 'PLUSB-AprtY', title: 'Doces: como se livrar do vício de açúcar' },
];

const nutVideos: ChecklistVideo[] = [
  { id: '1FbZvVjPaHI', title: 'Ricota de Castanhas - Mão na Massa' },
  { id: 'JZ2WyGuWS9c', title: 'Leite de castanha - Mão na Massa' },
  { id: 'q193_ksEDz4', title: 'Molhos e patês caseiros - Saúde com Esperança' },
  { id: 'YVOifFWSI44', title: '3. Patê de Amêndoa e Tomate | Rede NEWSTART' },
  { id: '_N3sgIm-Bis', title: '1. Almôndegas de Flocos de Aveia e Nozes | Rede NEWSTART' },
  { id: 'W7wdGICViHY', title: '37. Molho de Amendoim | Rede NEWSTART' },
  { id: 'VKgq23teO6I', title: '42. Crackers de Sementes Rede | NEWSTART' },
  { id: 'SmCpunyLINA', title: '30. Creme de Tâmaras e Nozes | Rede NEWSTART' },
  { id: 'IVSFM6Mzn9g', title: '27. Doce de Mirtilo e Chia | Rede NEWSTART' },
  { id: 'o2ismbUdG40', title: 'Receita: Patê de castanhas' },
  { id: 'wjHdUANQq6s', title: 'Receita: Massa de nozes' },
  { id: 'GFGNcC6XNFs', title: 'Receita: Creme de nozes com abacate' },
  { id: '_WlgCdeLmeA', title: 'Receita: Bolo de castanha' },
  { id: 'Jc1kOTdL8EI', title: 'Receita: Bolinho de castanha' },
  { id: 'f1P2R-5ViAE', title: 'Raio X: Sementes' },
  { id: 'mpivMl-ltX8', title: 'Leites de castanha-do-pará e de amendoim' },
];

/** Keeps the hand-picked opening video, then the newer ones, then the rest. */
const withMore = ([first, ...rest]: ChecklistVideo[], more: ChecklistVideo[]) => [first, ...more, ...rest];

const checklistItems: ChecklistItem[] = [
  { prefix: 'nutrition_fruit_veg', labelKey: 'nutrition_check_fruit_veg', tabKey: 'nutrition_tab_fruit_veg', icon: 'eco', videos: withMore(fruitVegetableVideos, moreFruitVegetableVideos) },
  { prefix: 'nutrition_whole_grains', labelKey: 'nutrition_check_whole_grains', tabKey: 'nutrition_tab_whole_grains', icon: 'grass', videos: withMore(wholeGrainVideos, moreWholeGrainVideos) },
  // Legumes, nuts and seeds share one habit, so the page keeps four video cards.
  { prefix: 'nutrition_legumes', labelKey: 'nutrition_check_legumes', tabKey: 'nutrition_tab_legumes', icon: 'spa', videos: withMore([...legumeVideos, ...nutVideos], moreLegumeVideos) },
  { prefix: 'nutrition_limit_processed', labelKey: 'nutrition_check_limit_processed', tabKey: 'nutrition_tab_limit_processed', icon: 'no-food', videos: withMore(limitProcessedVideos, moreLimitProcessedVideos) },
];

/** Nutrition pillar opened from the talks hub; same checklist layout as Exercise, Air, Rest and Trust. */
export default function TalksNutritionScreen() {
  const { t } = useI18n();
  return (
    <ChecklistScreen
      section="nutrition"
      hintKeys={hintKeys}
      hintVariant="light"
      sectionTitleKey="nutrition_section"
      items={checklistItems}
      footer={<Text style={styles.source}>{t('nutrition_source')}</Text>}
    />
  );
}

const styles = StyleSheet.create({
  source: { ...Type.caption, color: '#FFFFFF', opacity: 0.9, marginBottom: 16 },
});
