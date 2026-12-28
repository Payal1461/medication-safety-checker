import { useEffect, useState } from 'react';
import type { Condition } from '@/types';
import { PhotoInput } from '@/components/PhotoInput';
import { fetchConditions } from '@/api';
import { X, Search, Check } from 'lucide-react';

interface MedicineInputProps {
  age: number | null;
  setAge: (n: number | null) => void;
  medicines: string[];
  setMedicines: (m: string[]) => void;
  conditions: string[];
  setConditions: (c: string[]) => void;
  onContinue: () => void;
}

export function MedicineInput(props: MedicineInputProps) {
  return (
    <div className="space-y-10">
      <AgeStep {...props} />
      <MedicineStep {...props} />
      <ConditionStep {...props} />
      <ContinueRow onContinue={props.onContinue} canContinue={props.medicines.length > 0 && !!props.age} />
    </div>
  );
}

function AgeStep({ age, setAge }: Pick<MedicineInputProps, 'age' | 'setAge'>) {
  return (
    <section>
      <h2 className="text-h2 text-navy">The person&#39;s age</h2>
      <label htmlFor="age-input" className="mt-3 block text-label font-bold text-navy">
        Age in years
      </label>
      <input
        id="age-input"
        type="number"
        inputMode="numeric"
        min={40}
        max={120}
        value={age ?? ''}
        onChange={(e) => {
          const v = e.target.value;
          setAge(v === '' ? null : Math.max(0, Math.min(120, Number(v))));
        }}
        className="mt-2 block w-full max-w-xs rounded-lg border-2 border-cardborder bg-white p-4 text-body text-navy"
      />
    </section>
  );
}

function MedicineStep({ medicines, setMedicines, age, setAge }: Pick<MedicineInputProps, 'medicines' | 'setMedicines' | 'age' | 'setAge'>) {
  const [name, setName] = useState('');
  const [paste, setPaste] = useState('');

  const addMedicines = (raw: string) => {
    const parts = raw
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    if (parts.length === 0) return;
    const existing = new Set(medicines.map((m) => m.toLowerCase()));
    const fresh = parts.filter((p) => !existing.has(p.toLowerCase()));
    if (fresh.length > 0) setMedicines([...medicines, ...fresh]);
  };

  const remove = (m: string) => setMedicines(medicines.filter((x) => x !== m));

  return (
    <section>
      <h2 className="text-h2 text-navy">The medicines</h2>

      <PhotoInput medicines={medicines} age={age} onAge={setAge} onAdd={(names) => addMedicines(names.join(','))} />

      <label htmlFor="med-name" className="mt-3 block text-label font-bold text-navy">
        Add one medicine at a time
      </label>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row">
        <input
          id="med-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && name.trim()) {
              addMedicines(name);
              setName('');
            }
          }}
          placeholder="For example: Dolo 650"
          className="flex-1 rounded-lg border-2 border-cardborder bg-white p-4 text-body text-navy placeholder:text-secondary"
        />
        <button
          onClick={() => {
            if (name.trim()) {
              addMedicines(name);
              setName('');
            }
          }}
          className="min-h-[56px] rounded-lg bg-copper px-8 text-label font-bold text-white hover:bg-copperdark"
        >
          Add
        </button>
      </div>

      <label htmlFor="med-paste" className="mt-8 block text-label font-bold text-navy">
        Or paste several, separated by commas
      </label>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row">
        <input
          id="med-paste"
          type="text"
          value={paste}
          onChange={(e) => setPaste(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && paste.trim()) {
              addMedicines(paste);
              setPaste('');
            }
          }}
          placeholder="For example: Dolo 650, Combiflam, Ecosprn 75"
          className="flex-1 rounded-lg border-2 border-cardborder bg-white p-4 text-body text-navy placeholder:text-secondary"
        />
        <button
          onClick={() => {
            if (paste.trim()) {
              addMedicines(paste);
              setPaste('');
            }
          }}
          className="min-h-[56px] rounded-lg bg-copper px-8 text-label font-bold text-white hover:bg-copperdark"
        >
          Add all
        </button>
      </div>

      {medicines.length > 0 && (
        <div>
          <p className="mt-8 text-label font-bold text-navy">
            Medicines on the list ({medicines.length})
          </p>
          <ul className="mt-3 flex flex-wrap gap-3">
            {medicines.map((m) => (
              <li key={m}>
                <span className="flex min-h-[56px] items-center gap-3 rounded-lg border-2 border-navy bg-white px-5 py-2 text-body font-bold text-navy">
                  {m}
                  <button
                    onClick={() => remove(m)}
                    aria-label={`Remove ${m}`}
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border-2 border-cardborder text-navy hover:bg-card"
                  >
                    <X className="h-6 w-6" aria-hidden="true" />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

    </section>
  );
}

function ConditionStep({ conditions, setConditions }: Pick<MedicineInputProps, 'conditions' | 'setConditions'>) {
  const [all, setAll] = useState<Condition[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    fetchConditions()
      .then((c) => setAll(c))
      .catch(() => setLoadError('We could not load the conditions list. You can continue without ticking any.'));
  }, []);

  const toggle = (key: string) => {
    if (conditions.includes(key)) setConditions(conditions.filter((c) => c !== key));
    else setConditions([...conditions, key]);
  };

  const shown = (all ?? []).filter((c) => c.label.toLowerCase().includes(query.toLowerCase()));

  return (
    <section>
      <h2 className="text-h2 text-navy">Health conditions (optional)</h2>
      <p className="mt-3 text-body text-secondary">
        Some checks only run for conditions you tick.
      </p>

      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="mt-4 flex min-h-[56px] w-full items-center justify-between rounded-lg border-2 border-navy bg-white px-5 text-label font-bold text-navy hover:bg-card"
      >
        <span>
          {conditions.length === 0
            ? 'Tick any conditions that apply'
            : `${conditions.length} condition${conditions.length > 1 ? 's' : ''} ticked`}
        </span>
        <span aria-hidden="true" className="text-navy">
          {open ? 'Close' : 'Open'}
        </span>
      </button>

      {open && (
        <div className="mt-4 rounded-lg border-2 border-cardborder bg-white p-4">
          {loadError && <p className="text-body text-flaginteraction">{loadError}</p>}
          {!loadError && all === null && <p className="text-body text-secondary">Loading conditions…</p>}
          {all !== null && (
            <>
              <div className="flex items-center gap-3 rounded-lg border-2 border-cardborder bg-card px-4">
                <Search className="h-6 w-6 shrink-0 text-secondary" aria-hidden="true" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search conditions"
                  aria-label="Search conditions"
                  className="min-h-[56px] w-full bg-transparent text-body text-navy placeholder:text-secondary focus:outline-none"
                />
              </div>
              <ul className="mt-4 space-y-2">
                {shown.map((c) => {
                  const checked = conditions.includes(c.key);
                  return (
                    <li key={c.key}>
                      <button
                        onClick={() => toggle(c.key)}
                        aria-pressed={checked}
                        className={`flex min-h-[56px] w-full items-center gap-4 rounded-lg border-2 px-4 text-left text-body ${
                          checked ? 'border-copper bg-card' : 'border-cardborder bg-white hover:bg-card'
                        }`}
                      >
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded border-2 ${
                            checked ? 'border-copper bg-copper text-white' : 'border-cardborder bg-white'
                          }`}
                          aria-hidden="true"
                        >
                          {checked && <Check className="h-6 w-6" strokeWidth={3} />}
                        </span>
                        <span className="text-navy">{c.label}</span>
                      </button>
                    </li>
                  );
                })}
                {shown.length === 0 && (
                  <li className="text-body text-secondary">No conditions match your search.</li>
                )}
              </ul>
            </>
          )}
        </div>
      )}
    </section>
  );
}

function ContinueRow({ onContinue, canContinue }: { onContinue: () => void; canContinue: boolean }) {
  return (
    <div className="border-t-2 border-cardborder pt-8">
      <button
        onClick={onContinue}
        disabled={!canContinue}
        className={`min-h-[56px] w-full rounded-lg px-8 text-label font-bold sm:w-auto ${
          canContinue ? 'bg-copper text-white hover:bg-copperdark' : 'cursor-not-allowed bg-cardborder text-white'
        }`}
      >
        Continue
      </button>
      {!canContinue && (
        <p className="mt-3 text-body text-secondary">Enter the age and at least one medicine to continue.</p>
      )}
    </div>
  );
}
