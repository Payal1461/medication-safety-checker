import { useState } from 'react';
import type { NormalizedMedicine } from '@/types';
import { AlertTriangle, Check, X } from 'lucide-react';

interface ConfirmListProps {
  medicines: NormalizedMedicine[];
  onBack: () => void;
  onConfirm: (corrections: Record<number, string>) => void;
}

export function ConfirmList({ medicines, onBack, onConfirm }: ConfirmListProps) {
  const [overrides, setOverrides] = useState<Record<number, string>>({});
  const [checked, setChecked] = useState(false);
  const allResolved = medicines.every(
    (m, i) => m.match_type !== 'unknown' || (overrides[i] ?? '').trim().length > 0
  );

  return (
    <div className="space-y-8">
      <p className="text-body text-secondary">
        Please check we have recognised each medicine correctly before we run the checks.
      </p>

      <ul className="space-y-4">
        {medicines.map((m, i) => (
          <li key={`${m.input}-${i}`} className="rounded-lg border-2 border-cardborder bg-card p-5">
            <p className="text-label font-bold text-navy">{titleCase(m.input)}</p>
            <div className="mt-3">
              {m.match_type === 'exact' && (
                <MatchLine
                  tone="ok"
                  icon={<Check className="h-6 w-6" strokeWidth={3} aria-hidden="true" />}
                  text={`Contains: ${m.ingredients.map(titleCase).join(', ')}`}
                />
              )}
              {m.match_type === 'fuzzy' && (
                <MatchLine
                  tone="check"
                  icon={<AlertTriangle className="h-6 w-6" aria-hidden="true" />}
                  text={`Looks like ${titleCase(m.matched_name ?? m.input)}. Contains: ${m.ingredients.map(titleCase).join(', ').replace(/_/g, ' ')}. Is this right?`}
                />
              )}
              {m.match_type === 'unknown' && (
                <div>
                  <MatchLine
                    tone="unknown"
                    icon={<X className="h-6 w-6" aria-hidden="true" />}
                    text="We could not recognise this. Try the generic name printed on the strip."
                  />
                  <label htmlFor={`fix-${i}`} className="mt-3 block text-lg font-bold text-navy">
                    Type the correct name here
                  </label>
                  <input
                    id={`fix-${i}`}
                    type="text"
                    value={overrides[i] ?? ''}
                    onChange={(e) => setOverrides({ ...overrides, [i]: e.target.value })}
                    className="mt-2 w-full rounded-lg border-2 border-cardborder bg-white p-4 text-body text-navy"
                  />
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>

      <div className="rounded-xl border-4 border-flagreview bg-white p-5">
        <p className="text-label font-bold text-navy">Check each strip before you continue</p>
        <p className="mt-2 text-body">
          Our list may miss an ingredient or be wrong. If a strip shows more, go back and add that
          ingredient name as a separate medicine.
        </p>
        <label className="mt-3 flex min-h-[56px] items-center gap-4 text-body font-bold">
          <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="h-7 w-7" />
          I have compared the ingredients with the strips
        </label>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row">
        <button
          onClick={onBack}
          className="min-h-[56px] rounded-lg border-2 border-navy bg-white px-8 text-label font-bold text-navy hover:bg-card"
        >
          Back to edit
        </button>
        <button
          onClick={() => onConfirm(overrides)}
          disabled={!checked}
          className="disabled:cursor-not-allowed disabled:opacity-50 min-h-[56px] rounded-lg bg-copper px-8 text-label font-bold text-white hover:bg-copperdark"
        >
          Looks right, continue
        </button>
      </div>
      {!allResolved && (
        <p className="text-body text-secondary">
          Unrecognised medicines can stay, but checks for them may be skipped.
        </p>
      )}
    </div>
  );
}

function MatchLine({
  tone,
  icon,
  text,
}: {
  tone: 'ok' | 'check' | 'unknown';
  icon: React.ReactNode;
  text: string;
}) {
  const styles = {
    ok: 'border-flagduplicate bg-white text-flagduplicate',
    check: 'border-flagreview bg-white text-flagreview',
    unknown: 'border-flaginteraction bg-white text-flaginteraction',
  }[tone];
  return (
    <p className={`flex items-center gap-3 rounded-lg border-2 px-4 py-3 text-body font-bold ${styles}`}>
      {icon}
      <span>{text}</span>
    </p>
  );
}

export function titleCase(s: string): string {
  return s.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1));
}
