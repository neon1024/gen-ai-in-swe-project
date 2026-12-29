const CATEGORIES = ['workshop', 'conference', 'training', 'social', 'competition']

/** Key of a category's color. Accepts both API spellings ("Workshop" and "WORKSHOP"). */
export function categoryKey(category: string): string {
  const key = category.toLowerCase()
  return CATEGORIES.includes(key) ? key : 'other'
}
