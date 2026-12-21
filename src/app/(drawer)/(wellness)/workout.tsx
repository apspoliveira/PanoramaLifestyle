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
  {
    id: 'MwMmJcZLgF4',
    title: 'Body & Spirit - “Special Strength & Flexibility Workout”',
  },
  {
    id: 'q0f5w152UQE',
    title: 'Body & Spirit - "General Exercise" #001',
  },
  {
    id: '2odjF6gH_WY',
    title: 'Body & Spirit - Relief from “Knee Pain” #133',
  },
  {
    id: 'cIe6nbS5-Kk',
    title: 'Body & Spirit - “Too Old to Exercise?” #165',
  },
  {
    id: 'YXJdILvutSA',
    title: 'Body & Spirit - “Burning Body Fat” #168',
  },
  {
    id: 'azLIkcfIeZM',
    title: 'Body & Spirit - “Shoulder Pain” #171',
  },
  {
    id: '61AMFNBiUaQ',
    title: 'Body & Spirit - “Osteoporosis” #174',
  },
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
  {
    id: 'A0tivMcE6fY',
    title: 'Body & Spirit - "Better Posture" #003',
  },
  {
    id: 'pZ-OC7fWzLA',
    title: 'Body & Spirit - Relief from “Joint Problems” #005',
  },
  {
    id: 'Yt0xycjqr7s',
    title: 'Body & Spirit - Relief from “Knee Pain” #163',
  },
  {
    id: '8HmoTvoEy3M',
    title: 'Body & Spirit - Relief from “Heart Disease” #166',
  },
  {
    id: 'AI-wztWEW1k',
    title: 'Body & Spirit - “Sugar Addiction” #169',
  },
  {
    id: '7Dh8kR_iLV8',
    title: 'Body & Spirit - “Strength Training” #172',
  },
  {
    id: 'cU3k8yVcTig',
    title: 'Body & Spirit - “Depression” #175',
  },
];

const flexibilityVideos: ChecklistVideo[] = [
  { id: 'VNSBZnkGowQ', title: 'Como fazer alongamentos em casa' },
  { id: 'Ln48EWczeCk', title: 'Exercícios de alongamento' },
  { id: '0dBu56MbVjI', title: 'Treino de alongamento para fazer em casa' },
  {
    id: 'Y90XpR3zyz4',
    title: 'Body & Spirit - Relief from “Neck Pain” #018',
  },
  {
    id: 'shvlqYI7GqA',
    title: 'Body & Spirit - “Exercises From Your Wheelchair” #028',
  },
  {
    id: 'IvVV2ZdFIus',
    title: 'Body & Spirit - “Muscle Toning” #164',
  },
  {
    id: 'BD-n1gZXh2M',
    title: 'Body & Spirit - “Exercising for Sports Training” #167',
  },
  {
    id: 'GbIFV3FhpFE',
    title: 'Body & Spirit - “Fibromyalgia and Autoimmune Disorders” #170',
  },
  {
    id: 'rifzI7BKcm0',
    title: 'Body & Spirit - “Supplements” #173',
  },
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

export default function WorkoutScreen() {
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
