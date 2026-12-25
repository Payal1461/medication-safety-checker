import { useState } from 'react';
import { extractMedicines, scanned } from '@/api';

export function PhotoInput({ onAdd, age, onAge }: {
  onAdd: (names: string[]) => void;
  age: number | null;
  onAge: (n: number) => void;
}) {
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [found, setFound] = useState<string[]>([]);

  const read = async (file: File) => {
    setBusy(true);
    setFound([]);
    setStatus('Reading the photo. This can take a minute.');
    try {
      // Loaded only when needed. The photo is read inside the browser.
      const { recognize } = await import('tesseract.js');
      const { data } = await recognize(file, 'eng');
      const scan = await extractMedicines(data.text);
      const names = scan.found;
      scan.details.forEach((d) => scanned.set(d.name, d));
      let ageNote = '';
      if (scan.age && age === null) {
        onAge(scan.age);
        ageNote = `Age ${scan.age} was filled in from the photo. Please check it. `;
      } else if (scan.age && scan.age !== age) {
        ageNote = `The photo says age ${scan.age}, but you entered ${age}. Please check. `;
      }
      setFound(names);
      setStatus(
        ageNote + (names.length
          ? 'Compare with the photo. Tap each correct name to add it. Some may be missing, so type those below.'
          : 'No known medicine name was found. Try a clearer photo, or type the names below.')
      );
    } catch {
      setStatus('The photo could not be read. Check your connection, or type the names below.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-4 rounded-xl border-2 border-dashed border-cardborder bg-white p-5">
      <label htmlFor="photo" className="block text-label font-bold">
        Take or upload a photo of a medicine strip or printed prescription
      </label>
      <input
        id="photo"
        type="file"
        accept="image/*"
        disabled={busy}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) read(f);
          e.target.value = '';
        }}
        className="mt-3 block w-full text-tiny file:mr-4 file:min-h-[56px] file:rounded-full file:border-0 file:bg-navy file:px-6 file:font-bold file:text-white"
      />
      <p role="status" className="mt-3 text-tiny text-secondary">{status}</p>
      {found.length > 1 && (
        <button
          onClick={() => { onAdd(found); setFound([]); }}
          className="mt-3 min-h-[56px] rounded-full bg-navy px-6 font-bold text-white"
        >
          Add all {found.length}
        </button>
      )}
      <ul className="mt-3 flex flex-wrap gap-3">
        {found.map((n) => (
          <li key={n}>
            <button
              onClick={() => {
                onAdd([n]);
                setFound((list) => list.filter((x) => x !== n));
              }}
              className="min-h-[56px] rounded-full border-2 border-navy px-5 font-bold hover:bg-card"
            >
              Add {n}
              {scanned.get(n)?.line.toLowerCase() !== n && (
                <span className="block text-tiny font-normal">{scanned.get(n)?.line}</span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
