import { categories } from "./gameSubjects";
import "./subject-categories.css";

type Props = {
  selected: string[];
  onChange: (next: string[]) => void;
  label?: string;
};

// Each game chooses its defaults and filters its own eligible subject pool.
export function SubjectCategories({ selected, onChange, label = "Subjects" }: Props) {
  const all = categories.every(category => selected.includes(category));
  return <fieldset className="subject-categories">
    <legend>{label}</legend>
    <button type="button" aria-pressed={all} onClick={() => onChange(all ? [] : categories)}>
      All categories <span aria-hidden="true">{all ? "✓" : "+"}</span>
    </button>
    <div className="subject-categories__options">
      {categories.map(category => <label key={category}>
        <input type="checkbox" checked={selected.includes(category)} onChange={e => onChange(
          e.target.checked ? [...selected, category] : selected.filter(value => value !== category)
        )} />
        {category}
      </label>)}
    </div>
  </fieldset>;
}
