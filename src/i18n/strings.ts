import { pt as sharedPt, en as sharedEn } from './sections/shared';
import { pt as homePt, en as homeEn } from './sections/home';
import { pt as navigationPt, en as navigationEn } from './sections/navigation';
import { pt as notificationsPt, en as notificationsEn } from './sections/notifications';
import { pt as nutritionPt, en as nutritionEn } from './sections/nutrition';
import { pt as recipePt, en as recipeEn } from './sections/recipe';
import { pt as workoutPt, en as workoutEn } from './sections/workout';
import { pt as airPt, en as airEn } from './sections/air';
import { pt as restPt, en as restEn } from './sections/rest';
import { pt as sunPt, en as sunEn } from './sections/sun';
import { pt as temperancePt, en as temperanceEn } from './sections/temperance';
import { pt as trustPt, en as trustEn } from './sections/trust';
import { pt as waterPt, en as waterEn } from './sections/water';
import { pt as settingsPt, en as settingsEn } from './sections/settings';
import { pt as setupPt, en as setupEn } from './sections/setup';
import { pt as generalPt, en as generalEn } from './sections/general';
import { pt as sitePt, en as siteEn } from './sections/site';
import { pt as hintsPt, en as hintsEn } from './sections/hints';

export const pt = {
  ...sharedPt,
  ...homePt,
  ...navigationPt,
  ...notificationsPt,
  ...nutritionPt,
  ...recipePt,
  ...workoutPt,
  ...airPt,
  ...restPt,
  ...sunPt,
  ...temperancePt,
  ...trustPt,
  ...waterPt,
  ...settingsPt,
  ...setupPt,
  ...generalPt,
  ...sitePt,
  ...hintsPt,
};

export type StringKey = keyof typeof pt;

export const en: Record<StringKey, string> = {
  ...sharedEn,
  ...homeEn,
  ...navigationEn,
  ...notificationsEn,
  ...nutritionEn,
  ...recipeEn,
  ...workoutEn,
  ...airEn,
  ...restEn,
  ...sunEn,
  ...temperanceEn,
  ...trustEn,
  ...waterEn,
  ...settingsEn,
  ...setupEn,
  ...generalEn,
  ...siteEn,
  ...hintsEn,
};
