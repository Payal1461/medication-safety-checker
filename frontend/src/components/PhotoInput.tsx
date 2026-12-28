import { useEffect, useRef, useState } from 'react';
import { extractMedicines, scanned, type ScanDetail } from '@/api';

type Photo = { id: number; url: string; note: string; details: ScanDetail[]; text: string };

// Draws the photo turned by `deg` degrees, no larger than 2000px
async function turned(file: File, deg: number): Promise<HTMLCanvasElement> {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 2000 / Math.max(img.width, img.height));
  const w = img.width * k;
  const h = img.height * k;
  const canvas = document.createElement('canvas');
  canvas.width = deg % 180 ? h : w;
  canvas.height = deg % 180 ? w : h;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((deg * Math.PI) / 180);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  return canvas;
}

// Tries each direction and keeps the reading with the most known medicines
async function readPhoto(file: File) {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng');
  try {
    let best = { found: [] as string[], age: null as number | null, details: [] as ScanDetail[], text: '' };
    for (const deg of [0, 90, 270, 180]) {
      const { data } = await worker.recognize(await turned(file, deg));
      const scan = await extractMedicines(data.text);
      if (deg === 0 || scan.details.length > best.details.length) best = { ...scan, text: data.text };
      else if (best.age === null) best = { ...best, age: scan.age };
      // A clear reading with medicines in it needs no more turning
      if (best.details.length && data.confidence > 70) break;
    }
    return best;
  } finally {
    await worker.terminate();
  }
}

export function PhotoInput({ onAdd, age, onAge }: {
  onAdd: (names: string[]) => void;
  age: number | null;
  onAge: (n: number) => void;
}) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [added, setAdded] = useState<string[]>([]);
  const [ageNote, setAgeNote] = useState('');
  const [open, setOpen] = useState<number | null>(null);
  const nextId = useRef(0);
  const queue = useRef(Promise.resolve());
  const ageRef = useRef(age);
  ageRef.current = age;
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach(URL.revokeObjectURL), []);

  const update = (id: number, change: Partial<Photo>) =>
    setPhotos((list) => list.map((p) => (p.id === id ? { ...p, ...change } : p)));

  const addFiles = (files: File[]) =>
    files.forEach((file) => {
      const id = nextId.current++;
      const url = URL.createObjectURL(file);
      urls.current.push(url);
      setPhotos((list) => [...list, { id, url, note: 'Reading…', details: [], text: '' }]);
      // one photo at a time, so a phone does not run out of memory
      queue.current = queue.current.then(async () => {
        try {
          const scan = await readPhoto(file);
          scan.details.forEach((d) => scanned.set(d.name, d));
          update(id, { details: scan.details, text: scan.text, note: scan.details.length ? `${scan.details.length} found` : 'Nothing found' });
          if (scan.age && ageRef.current === null) {
            ageRef.current = scan.age;
            onAge(scan.age);
            setAgeNote(`Age ${scan.age} was filled in from a photo. Please check it.`);
          } else if (scan.age && scan.age !== ageRef.current) {
            setAgeNote(`A photo says age ${scan.age}, but the age box says ${ageRef.current}. Please check.`);
          }
        } catch {
          update(id, { note: 'Could not read' });
        }
      });
    });

  const all = new Map<string, ScanDetail>();
  const insideOf = new Map<string, string>();
  photos.forEach((p) =>
    p.details.forEach((d) => {
      all.set(d.name, d);
      // an ingredient printed under its brand on the same strip is probably not a second medicine
      const brand = p.details.find(
        (o) => o.name !== d.name && d.ingredients.every((i) => o.ingredients.includes(i)) &&
          (o.ingredients.length > d.ingredients.length || d.ingredients.includes(d.name))
      );
      if (brand) insideOf.set(d.name, brand.name);
    })
  );
  const waiting = [...all.values()].filter((d) => !added.includes(d.name));
  const safe = waiting.filter((d) => !insideOf.has(d.name)).map((d) => d.name);

  const add = (names: string[]) => {
    onAdd(names);
    setAdded((list) => [...list, ...names]);
  };

  const picker = (label: string, camera: boolean) => (
    <label className="flex min-h-[56px] cursor-pointer items-center rounded-full bg-navy px-6 font-bold text-white focus-within:ring-4 focus-within:ring-copper">
      {label}
      <input
        type="file"
        accept="image/*"
        capture={camera ? 'environment' : undefined}
        multiple={!camera}
        className="sr-only"
        onChange={(e) => {
          addFiles(Array.from(e.target.files ?? []));
          e.target.value = '';
        }}
      />
    </label>
  );

  return (
    <div className="mt-4 rounded-xl border-2 border-dashed border-cardborder bg-white p-5">
      <p className="text-label font-bold">Add photos of medicine strips or printed prescriptions</p>
      <div className="mt-3 flex flex-wrap gap-3">
        {picker('Take photo', true)}
        {picker('Choose from gallery', false)}
      </div>

      <ul className="mt-4 flex flex-wrap gap-3" aria-live="polite">
        {photos.map((p, i) => (
          <li key={p.id} className="w-32">
            <button onClick={() => setOpen(p.id)} aria-label={`Open photo ${i + 1}`}>
              <img src={p.url} alt={`Photo ${i + 1}`} className="h-32 w-32 rounded-xl border-2 border-cardborder object-cover" />
            </button>
            <p className="text-tiny">{p.note}</p>
            <button onClick={() => setPhotos((l) => l.filter((x) => x.id !== p.id))} className="min-h-[48px] text-tiny underline">
              Remove
            </button>
          </li>
        ))}
      </ul>

      {photos.filter((p) => p.id === open).map((p) => (
        <div key={p.id} role="dialog" aria-modal="true" aria-label="Photo and what was read" className="fixed inset-0 z-50 overflow-y-auto bg-white p-4">
          <button autoFocus onClick={() => setOpen(null)} className="sticky top-0 min-h-[56px] rounded-full bg-navy px-8 font-bold text-white">
            Close
          </button>
          <img src={p.url} alt="Your photo, full size" className="mx-auto mt-4 w-full max-w-2xl" />
          <h3 className="mt-5 text-label font-bold">Medicines found in this photo</h3>
          <ul className="mt-2">
            {p.details.map((d) => (
              <li key={d.name} className="text-body"><b>{d.name}</b>: {d.ingredients.join(', ')}</li>
            ))}
            {p.details.length === 0 && <li className="text-body">{p.note}</li>}
          </ul>
          <h3 className="mt-5 text-label font-bold">All the text read from it</h3>
          <pre className="mt-2 whitespace-pre-wrap break-words text-tiny">{p.text || 'No text yet.'}</pre>
        </div>
      ))}

      {ageNote && <p role="status" className="mt-2 text-tiny text-secondary">{ageNote}</p>}
      {waiting.length > 0 && <p className="mt-3 text-tiny">Compare with your photos, then add the correct names.</p>}
      {safe.length > 1 && (
        <button onClick={() => add(safe)} className="mt-3 min-h-[56px] rounded-full bg-navy px-6 font-bold text-white">
          Add all {safe.length}
        </button>
      )}
      <ul className="mt-3 flex flex-wrap gap-3">
        {waiting.map((d) => (
          <li key={d.name}>
            <button onClick={() => add([d.name])} className="min-h-[56px] rounded-full border-2 border-navy px-5 font-bold hover:bg-card">
              Add {d.name}
              <span className="block text-tiny font-normal">
                {insideOf.has(d.name)
                  ? `May be part of ${insideOf.get(d.name)}. Add only if separate.`
                  : d.ingredients.join(', ')}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
