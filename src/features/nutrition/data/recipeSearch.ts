/** Lower case without accents, so "pao" finds "Pão". */
export function foldText(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

/**
 * Recipes whose title or ingredients contain every word of the query, title matches first.
 * An empty query keeps the whole list.
 */
export function searchRecipes<
  T extends { title: string; ingredients: { items: string[] }[] },
>(recipes: readonly T[], query: string): T[] {
  const words = foldText(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [...recipes];
  const inTitle: T[] = [];
  const elsewhere: T[] = [];
  for (const recipe of recipes) {
    const title = foldText(recipe.title);
    if (words.every((word) => title.includes(word))) {
      inTitle.push(recipe);
      continue;
    }
    const all = `${title} ${foldText(recipe.ingredients.flatMap((section) => section.items).join(' '))}`;
    if (words.every((word) => all.includes(word))) elsewhere.push(recipe);
  }
  return [...inTitle, ...elsewhere];
}
