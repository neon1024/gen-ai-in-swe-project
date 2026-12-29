import { Check } from 'lucide-react'
import { categoryKey } from '../../../lib/category'
import { CATEGORIES, type Category } from '../api/authoring'

/** One tile per category, in the color the event will have. Submitted under the name "category". */
export function CategoryPicker({ defaultValue }: { defaultValue: Category }) {
  return (
    <fieldset>
      <legend className="font-semibold">Category</legend>
      <div className="category-picker">
        {CATEGORIES.map((category) => (
          <label key={category} className="category-option" data-category={categoryKey(category)}>
            <input type="radio" name="category" value={category} defaultChecked={category === defaultValue} className="sr-only" />
            {category}
            <Check size={18} strokeWidth={3} aria-hidden="true" />
          </label>
        ))}
      </div>
    </fieldset>
  )
}
