interface StepIndicatorProps {
  step: number;
  total: number;
  label: string;
}

export function StepIndicator({ step, total, label }: StepIndicatorProps) {
  return (
    <div className="mb-6" data-step>
      <p className="text-lg font-bold uppercase tracking-wide text-navy">Step {step} of {total}</p>
      <h1 className="mt-1 text-h1 text-navy">{label}</h1>
      <div className="mt-4 flex gap-2" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <div
            key={i}
            className={`h-2 flex-1 rounded-full ${i < step ? 'bg-copper' : 'bg-cardborder'}`}
          />
        ))}
      </div>
    </div>
  );
}
