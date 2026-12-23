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
      { id: '9x73Wk3MkZI', title: 'Semana da Mudança: A importância do AR PURO', minutes: 52 },
      { id: '0OjyrLVLXKU', title: 'A relação da criança com a natureza - Parte 1', minutes: 3 },
      { id: 'M9c2FCbnf_k', title: 'A relação da criança com a natureza - Parte 2', minutes: 23 },
      { id: 'wuNNgHsQDKY', title: 'Ar puro e alimentação saudável', minutes: 15 },
      { id: 'GmZNCPD0pR4', title: 'Jardinagem como terapia', minutes: 8 },
    ],
  },
  {
    prefix: 'air_vent', tabKey: 'air_tab_vent', icon: 'window',
    labelKey: 'air_keep_windows',
    // Topic: ventilating indoor spaces.
    videos: [
      { id: 'bhrPZhqjP_U', title: 'A ventilação dos ambientes' },
      { id: 'UuTmLvucEgA', title: 'A importância do ar puro para sua saúde' },
      { id: 'IFBusqW3aDk', title: 'Como evitar ácaros e mofo em casa', minutes: 5 },
      { id: 'KlU2ZpyT2ww', title: 'Guia Vida e Saúde - Resolva o problema do Mofo', minutes: 1 },
      { id: 'AmXs8L7vpBg', title: 'Poluição do ar - Parte 1', minutes: 2 },
      { id: 'fpD7byhAHhA', title: 'Cuidados e tratamento da rinite', minutes: 14 },
      { id: '_4nYD9NUfbY', title: 'Rinite sem tratamento - Parte 2', minutes: 23 },
      { id: 'Sqn0kN51Nxc', title: 'Rinite sem tratamento - Parte 1', minutes: 2 },
      { id: 'n28zLOTdzQA', title: 'Alergias de verão - Parte 2', minutes: 25 },
      { id: 'PaDVcaMhWrc', title: 'Alergias de verão - Parte 1', minutes: 2 },
      { id: 'tl0cSk7g3w8', title: 'Claramente: Poluição do nosso planeta pode afetar a saúde mental', minutes: 13 },
      { id: 'sybdithOrnQ', title: 'Alergias de inverno', minutes: 16 },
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
      { id: 'JGy6irmW2Us', title: 'Técnicas de respiração - Parte 1', minutes: 3 },
      { id: '3LRyLyMmYcQ', title: 'DOENÇAS RESPIRATÓRIAS antes do inverno', minutes: 42 },
      { id: '7n55VsSLM_Y', title: 'Respiração - Parte 1', minutes: 1 },
      { id: 'ny_1FjRorxk', title: 'Problemas Respiratórios - Parte 1', minutes: 25 },
      { id: 'wlCvJZcshoE', title: 'Problemas Respiratórios - Parte 2', minutes: 21 },
      { id: 'cbpFAaGTo0c', title: 'Fisioterapia respiratória: Covid-19 - Parte 1', minutes: 3 },
      { id: 'SOdIoT8zzWQ', title: 'Tratamentos para ALERGIA e RESFRIADO', minutes: 38 },
      { id: 'R6AWgIW3MDc', title: 'Tratamentos naturais para gripe - Parte 1', minutes: 40 },
      { id: 'WzJHwsBKA7c', title: 'Claramente: Importância de fazer reparações - Infecções respiratórias na infância-Parte 3', minutes: 11 },
      { id: 'tDFMExbHh8s', title: 'Infecções respiratórias na infância - Parte 2', minutes: 23 },
      { id: 'lLICd7i3qns', title: 'Infecções respiratórias na infância - Parte 1', minutes: 2 },
      { id: 'jPMKNAE7XgQ', title: 'Alergias e problemas respiratórios – Parte 1', minutes: 1 },
      { id: 'NRHailA-uyc', title: 'Alergias e problemas respiratórios – Parte 2', minutes: 23 },
      { id: 'SE-CmKIt4hw', title: 'Câncer de pulmão - Parte 1', minutes: 1 },
      { id: '47bLL4kX9oU', title: 'Câncer de pulmão - Parte 2', minutes: 23 },
      { id: 'fCrW3dnbRAw', title: 'Pneumonia e Tuberculose - Parte 3', minutes: 16 },
      { id: 'Y4aAyS8HqOE', title: 'Pneumonia e Tuberculose - Parte 2', minutes: 23 },
      { id: '8Vf3ntBWiT0', title: 'Pneumonia e Tuberculose - Parte 1', minutes: 1 },
      { id: 'kVqZaL2MFXs', title: 'Chás para gripe', minutes: 8 },
      { id: 'w9YaKNCU4WQ', title: 'Tratamento natural para sinusite', minutes: 10 },
      { id: 'SoQGEvSo_hM', title: 'Gripe e resfriado', minutes: 14 },
      { id: 'wDMK2kpPKOo', title: 'Convivendo com a Asma', minutes: 3 },
      { id: 'ia0qYIosdzY', title: 'Como conviver com a asma', minutes: 19 },
      { id: '2NjZLDfUhsU', title: 'Vilões da enxaqueca e asma', minutes: 5 },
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
      { id: 'xXZVdX6DlMw', title: 'Como vencer O VÍCIO EM CIGARRO', minutes: 50 },
      { id: 'fWl1k-7xuJs', title: 'Cigarro: um vício que resiste ao tempo', minutes: 11 },
      { id: 'e8wNrD38Fjo', title: 'Como parar de fumar - Parte 1', minutes: 28 },
      { id: 'f8e7GIVtz_k', title: 'Como parar de fumar - Parte 2', minutes: 28 },
      { id: 'ZUYMNX1S0M8', title: 'Depois de 35 anos José conseguiu parar de fumar', minutes: 3 },
      { id: 'S5WWkRtF8vc', title: 'Como parar de fumar', minutes: 12 },
      { id: '7FtUxm14Al4', title: 'Como parar de fumar em 5 dias', minutes: 12 },
      { id: 'VGOzXe7DUTE', title: 'Por que é tão difícil parar de fumar?', minutes: 18 },
      { id: 'gVGgGirdfBs', title: 'Efeitos do cigarro no corpo', minutes: 17 },
      { id: 'w4GGU-yXGuM', title: 'Controle da asma - Parte 2', minutes: 21 },
      { id: '2XIR63I_Nj4', title: 'Controle da asma - Parte 1', minutes: 22 },
      { id: 'BCynDFJ_Kgw', title: 'Claramente: Como o fumo afeta a saúde do bebê', minutes: 13 },
      { id: 'NGT6aN1RKd8', title: 'Dia Nacional do Controle da Asma - Parte 2', minutes: 23 },
      { id: 'cc5QxOh8vcs', title: 'Dia Nacional do Controle da Asma - Parte 1', minutes: 2 },
      { id: 'TBoPG4QqxTo', title: 'Dia nacional de controle da asma - Parte 2', minutes: 24 },
      { id: 'G2Gvj72fLHc', title: 'Dia nacional de controle da asma - Parte 1', minutes: 3 },
      { id: 'rnFOIzRKDHc', title: 'Dia do "Não Fumar" - Parte 2', minutes: 24 },
      { id: 'FbJKAnOA4-4', title: 'Dia do "Não Fumar" - Parte 1', minutes: 3 },
      { id: 'UrXYJQhCsW0', title: 'Tabagismo - Parte 3', minutes: 11 },
      { id: '24dlKfOVSaw', title: 'Asma e Alergias - Parte 3', minutes: 10 },
      { id: 'eE2dQDUeaGs', title: 'Asma e Alergias - Parte 2', minutes: 24 },
      { id: 'MjmsL0N15W4', title: 'Asma e Alergias - Parte 1', minutes: 1 },
      { id: 'DAcYx3YgLRg', title: 'Curso como parar de fumar 4º e 5º dia', minutes: 12 },
      { id: 'UquNjeNqRWs', title: 'Panorama sobre o fumo', minutes: 12 },
    ],
  },
];

export default function AirScreen() {
  return (
    <ChecklistScreen
      section="air"
      hintKeys={hintKeys}
      hintVariant="light"
      items={checklistItems}
    />
  );
}
