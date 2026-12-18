import type { SectionId } from '@/theme';

/** "Dicas importantes" of each NEWSTART principle, condensed from newstart.pt. Portuguese only. */
export const PRINCIPLE_TIPS: Partial<Record<SectionId, string[]>> = {
  nutrition: [
    'Coma diariamente 3 peças de fruta crua e 3 doses de hortaliças, cruas ou cozinhadas, e evite alimentos com açúcar ou mel.',
    'Limite as gorduras, sobretudo as saturadas, e use pouco sal na preparação dos alimentos: prefira ervas aromáticas.',
    'Tome um bom pequeno-almoço, com bebida vegetal, cereais ou pão integral, frutos secos e fruta crua. Jante leve, 3 horas antes de dormir. Quem não come produtos de origem animal deve tomar um suplemento de vitamina B12.',
  ],
  workout: [
    'Se tem algum problema de saúde, consulte o seu médico antes de iniciar um programa de atividade física.',
    'Caminhe, nade e ande de bicicleta, de preferência ao ar livre: o ideal são 30 a 45 minutos por dia, pelo menos 5 dias por semana. Nos transportes públicos, saia 2 ou 3 paragens antes e faça o resto a pé.',
    'Hidrate-se!',
  ],
  water: [
    'Beba 5 copos de água por dia para se manter vivo, 8 para se sentir muito bem e 10 para rejuvenescer (salvo indicação médica em contrário).',
    'Prefira beber em jejum e fora das refeições: espere 30 minutos depois de beber antes de comer e 3 horas depois de comer antes de beber.',
    'A água é também excelente para a higiene diária e para tratamentos. Os sumos de fruta podem ter muitas calorias: beba água!',
  ],
  sun: [
    'Abra as janelas todos os dias para o sol entrar em casa e no local de trabalho.',
    'Prepare a pele com exposição progressiva, durante uns dias, até ficar levemente rosada. A luz artificial é um pobre substituto da luz solar!',
    'Evite escaldões: use roupa clara, óculos e protetor solar, com cuidado especial em dias enevoados. No verão, 20 a 25 minutos diários de sol direto na face e nas mãos podem bastar para produzir vitamina D.',
  ],
  temperance: [
    'O domínio próprio vale muito: “mais vale controlar-se a si mesmo do que conquistar uma cidade”. É essencial evitar o que é prejudicial e usar com sabedoria o que é saudável.',
    'Não fume: o tabaco é o principal fator de risco evitável de cancro. Evite também o álcool e as drogas, que causam doença, problemas sociais e destroem relações.',
    'Quanto ao café, o que se procura é, muitas vezes, o efeito da cafeína, mais do que o aroma e o sabor.',
  ],
  air: [
    'Fuja do fumo do cigarro: contém toxinas que irritam os olhos, o nariz e a garganta e causam alergias respiratórias. Não deixe fumar dentro de casa.',
    'Não use roupa que limite a respiração, demasiado apertada.',
    'Não polua o ambiente nem altere a qualidade dos solos e das águas.',
  ],
  rest: [
    'Termine o trabalho no horário normal e deixe os problemas profissionais no escritório.',
    'Um adulto deve dormir 7 a 8 horas por noite; as crianças precisam de mais.',
    'Dormir beneficia o cérebro, renova os tecidos e fortalece o sistema imunitário. O trabalho cansa e ajuda a dormir; o sono devolve a capacidade de voltar ao trabalho.',
  ],
  trust: [
    'A confiança nos relacionamentos próximos, com amigos e familiares, é a base de uma saúde mental e emocional ótima.',
    'A confiança em Deus, apoiada na fé e mantida na comunhão com Ele, contribui para a saúde e o bem-estar e ajuda a ter uma atitude mais positiva perante as adversidades.',
    'Juntamente com a gratidão, a confiança em Deus promove o bem-estar integral. Confie em Deus!',
  ],
};

const MAX_TIP_LENGTH = 130;

/**
 * The "dicas importantes" of a pillar, cut into pieces short enough for the rotating health tip
 * (a card that changes every few seconds shouldn't jump in height from one tip to the next).
 */
export function rotatingTips(section: SectionId): string[] {
  const out: string[] = [];
  for (const tip of PRINCIPLE_TIPS[section] ?? []) {
    if (tip.length <= MAX_TIP_LENGTH) {
      out.push(tip);
      continue;
    }
    let current = '';
    for (const sentence of tip.split(/(?<=[.!?])\s+/)) {
      if (current && `${current} ${sentence}`.length > MAX_TIP_LENGTH) {
        out.push(current);
        current = sentence;
      } else {
        current = current ? `${current} ${sentence}` : sentence;
      }
    }
    if (current) out.push(current);
  }
  return out;
}

const ORDER: SectionId[] = ['nutrition', 'workout', 'water', 'sun', 'temperance', 'air', 'rest', 'trust'];

/** A couple of tips from every pillar, for screens that are not about a single pillar. */
export function mixedTips(perSection = 2): string[] {
  return ORDER.flatMap((section) => rotatingTips(section).slice(0, perSection));
}
