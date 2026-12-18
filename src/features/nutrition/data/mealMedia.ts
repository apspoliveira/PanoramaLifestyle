// Meal photos and videos. Recipes without their own photo borrow the one of a similar recipe
// (scripts/build-image-fallbacks.mjs); the video follows the photo that is shown.

import { mealImageFallbacks } from './mealImageFallbacks.generated';
import { mealImages } from './mealImages.generated';
import { mealVideoFiles } from './mealVideoFiles.generated';

export { mealImages };

/** YouTube videos, used when a recipe has no local video. */
export const mealVideos: Record<string, string> = {
  "PT_AVEIA_MIRTILOS": "41Xy3SihQfs",
  "PT_PANQUECAS_INTEGRAIS": "FcvDYecIcAs"
};

/** Photo of the recipe, or of the similar recipe it borrows from. */
export function mealImageFor(id: string | undefined): number | undefined {
  if (!id) return undefined;
  return mealImages[id] ?? mealImages[mealImageFallbacks[id]];
}

/** Local video of the recipe, or of the recipe whose photo it borrows. */
export function mealVideoFileFor(id: string | undefined): number | undefined {
  if (!id) return undefined;
  return mealVideoFiles[id] ?? mealVideoFiles[mealImageFallbacks[id]];
}
