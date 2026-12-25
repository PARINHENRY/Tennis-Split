import { useFamilyColor } from '../utils/familyUtils.js';

/** Colored dot for a family member; neutral gray dot when solo and `showSolo`. */
export function FamilyDot({ group, showSolo = false }) {
  const c = useFamilyColor()(group);
  if (!c && !showSolo) return null;
  return <span aria-hidden="true" className={`inline-block w-2.5 h-2.5 rounded-full shrink-0 ${c ? c.dot : 'bg-slate-300 dark:bg-slate-600'}`} />;
}

export default function FamilyBadge({ group, showSolo = false }) {
  const c = useFamilyColor()(group);
  if (!c) {
    return showSolo ? <span className="inline-block ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium align-middle bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">Solo</span> : null;
  }
  return <span className={`inline-flex items-center gap-1 ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium align-middle ${c.badge}`}><span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />{group}</span>;
}
