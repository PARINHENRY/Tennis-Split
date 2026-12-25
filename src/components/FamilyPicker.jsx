import { familyKey } from '../utils/balanceUtils.js';
import { useFamilyColor } from '../utils/familyUtils.js';

/** Optional family field with chips of existing families to avoid typos. */
export default function FamilyPicker({ value, onChange, families, className = '' }) {
  const colorOf = useFamilyColor();
  return (
    <div className={className}>
      <input value={value} maxLength={40} placeholder="Family group (optional)" onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-base" />
      {families.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-1.5">
          {families.map((f) => {
            const on = familyKey(f) === familyKey(value);
            return (
              <button type="button" key={f} onClick={() => onChange(on ? '' : f)} aria-pressed={on}
                className={`px-2 py-0.5 rounded-full text-xs border ${on ? `${colorOf(f).badge} border-current font-semibold` : 'border-slate-300 dark:border-slate-700'}`}>{f}</button>
            );
          })}
        </div>
      )}
    </div>
  );
}
