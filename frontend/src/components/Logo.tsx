interface LogoProps {
  className?: string;
}

export function Logo({ className }: LogoProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      role="img"
      aria-label="Medication Safety Checker logo: a shield with a pill and a check mark"
    >
      <path d="M32 3 L57 12 V33 C57 47.5 46.5 57.5 32 61.5 C17.5 57.5 7 47.5 7 33 V12 Z" fill="#17284A" />
      <g transform="rotate(-28 32 24)">
        <rect x="17" y="18" width="30" height="12" rx="6" fill="#FFFFFF" />
        <line x1="32" y1="18" x2="32" y2="30" stroke="#CBD6EA" strokeWidth="2.5" />
      </g>
      <path d="M20 45 L27 52 L44 33" stroke="#B5471A" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function LogoWordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      <Logo className={compact ? 'h-10 w-10 shrink-0' : 'h-12 w-12 shrink-0'} />
      <span className={`font-heading font-bold text-white leading-tight ${compact ? 'text-lg' : 'text-xl'}`}>
        Medication Safety Checker
      </span>
    </span>
  );
}
