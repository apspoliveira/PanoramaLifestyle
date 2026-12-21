import { WorkoutSummary } from '@/components/wellness/WorkoutTracker';
import { ChecklistScreen, type ChecklistItem, type ChecklistVideo } from '@/components/wellness/ChecklistScreen';
import type { StringKey } from '@/i18n/strings';

const hintKeys: StringKey[] = [
  'workout_hint_1',
  'workout_hint_2',
  'workout_hint_3',
  'workout_hint_4',
  'workout_hint_5',
  'workout_hint_6',
  'workout_hint_7',
  'workout_hint_8',
  'workout_hint_9',
  'workout_hint_10',
  'workout_hint_11',
];

const strengthVideos: ChecklistVideo[] = [
  { id: '5rF7THtGTTY', title: 'Exercício Físico, com o Prof. Ricardo Silva (Rede NEWSTART)' },
  { id: 'X5ymlrSXlLo', title: 'Exercícios simples para fazer em casa' },
  { id: '8rx2qWd4EXA', title: 'Exercício físico - Segredinhos de Saúde' },
  { id: 'o2V1K2TOKuY', title: 'Viver Bem: exercícios físicos' },
  { id: 'iUAq9iYO0B8', title: 'Fortalecimento muscular' },
  { id: 'nnRyTb4rhpA', title: 'Exercícios para fortalecer as pernas' },
  { id: 'kp145-uiA8Y', title: '5 exercícios para fazer em casa' },
  { id: '7SMdyR0ZAvk', title: 'Exercícios físicos para idosos' },
  { id: 'UItWltVZZmE', title: '20 MIN FULL BODY WORKOUT - Beginner Version // No Equipment I Pamela Reif' },
];

const cardioVideos: ChecklistVideo[] = [
  { id: '5rF7THtGTTY', title: 'Exercício Físico, com o Prof. Ricardo Silva (Rede NEWSTART)' },
  { id: '3EgiQu-l3Ms', title: 'Benefícios do exercício físico e ar puro' },
  { id: 'S5xPI4hZlQw', title: 'Oito Hábitos para uma Vida Melhor: Exercício Físico' },
  { id: '4PwPdAdjCR8', title: 'Oito Remédios Naturais - Exercício Físico' },
  { id: 'mH70WNO6sbo', title: 'Benefícios da caminhada' },
  { id: 'xB2xumM3Zcw', title: 'Caminhada para iniciantes' },
  { id: '01OiaWSNKgs', title: 'Exercícios para melhorar a resistência' },
  { id: 'cbHzEHIBp7Y', title: 'Exercício físico e a saúde mental' },
  { id: 'wK_ho0DHQtk', title: 'Saúde com Estilo - Exercício' },
  { id: 'RBXqrfv1-co', title: 'Ar puro e atividade física' },
  { id: 'wof0CmWXsmQ', title: 'Caminhada' },
  { id: '8xdC_CDf3Ug', title: 'Caminhada durante o dia' },
  { id: 'gC_L9qAHVJ8', title: '30 minute fat burning home workout for beginners. Achievable, low impact results.' },
];

const flexibilityVideos: ChecklistVideo[] = [
  { id: 'VNSBZnkGowQ', title: 'Como fazer alongamentos em casa' },
  { id: 'Ln48EWczeCk', title: 'Exercícios de alongamento' },
  { id: '0dBu56MbVjI', title: 'Treino de alongamento para fazer em casa' },
];

const checklistItems: ChecklistItem[] = [
  {
    prefix: 'workout_strength',
    labelKey: 'workout_strength_training',
    videos: strengthVideos,
  },
  {
    prefix: 'workout_cardio',
    labelKey: 'workout_cardio_exercise',
    videos: cardioVideos,
  },
  {
    prefix: 'workout_flexibility',
    labelKey: 'workout_flexibility_stretching',
    videos: flexibilityVideos,
  },
];

/** Exercise pillar opened from the talks hub; same checklist layout as Air, Rest and Trust. */
export default function TalksWorkoutScreen() {
  return (
    <ChecklistScreen
      section="workout"
      habitSummary={false}
      header={<WorkoutSummary />}
      hintKeys={hintKeys}
      hintVariant="light"
      sectionTitleKey="workout_section"
      items={checklistItems}
    />
  );
}
