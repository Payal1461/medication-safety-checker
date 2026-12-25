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
      className="flex min-h-[56px] items-center gap-1 rounded-lg border-2 border-white px-2"
    >
      {OPTIONS.map((opt) => (
        <button
          key={opt.key}
          onClick={() => setScale(opt.key)}
          aria-pressed={scale === opt.key}
          aria-label={`Text size: ${opt.key === 'normal' ? 'normal' : opt.key === 'large' ? 'large' : 'extra large'}`}
          className={`min-h-[44px] min-w-[44px] rounded-lg font-bold leading-none ${opt.textClass} ${
            scale === opt.key ? 'bg-white text-navy' : 'text-white hover:bg-white/20'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
