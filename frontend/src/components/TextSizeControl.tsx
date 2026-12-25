import { useTextScale } from '@/context/TextScaleContext';
import type { TextScale } from '@/context/TextScaleContext';

const OPTIONS: { key: TextScale; label: string; textClass: string }[] = [
  { key: 'normal', label: 'A', textClass: 'text-base' },
  { key: 'large', label: 'A+', textClass: 'text-xl' },
  { key: 'xlarge', label: 'A++', textClass: 'text-2xl' },
];

export function TextSizeControl() {
  const { scale, setScale } = useTextScale();

  return (
    <div
      role="group"
      aria-label="Text size"
      className="flex min-h-[56px] items-center gap-1 rounded-full border-2 border-cardborder px-2"
    >
      {OPTIONS.map((opt) => (
        <button
          key={opt.key}
          onClick={() => setScale(opt.key)}
          aria-pressed={scale === opt.key}
          aria-label={`Text size: ${opt.key === 'normal' ? 'normal' : opt.key === 'large' ? 'large' : 'extra large'}`}
          className={`min-h-[44px] min-w-[44px] rounded-full font-bold leading-none ${opt.textClass} ${
            scale === opt.key ? 'bg-navy text-white' : 'text-navy hover:bg-card'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
