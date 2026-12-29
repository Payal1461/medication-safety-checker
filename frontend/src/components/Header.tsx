import { useNav, PAGES } from '@/nav';
import { LogoWordmark } from '@/components/Logo';
import { Volume2, Square } from 'lucide-react';

interface HeaderProps {
  onReadAloud: () => void;
  readingAloud: boolean;
}

export function Header({ onReadAloud, readingAloud }: HeaderProps) {
  const { path, navigate } = useNav();

  return (
    <header className="no-print md:sticky md:top-0 z-20 px-3 pt-3">
      <div className="mx-auto max-w-6xl rounded-3xl border border-cardborder bg-white/90 px-5 py-3 shadow-lg shadow-navy/5 backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            onClick={() => navigate('/')}
            className="rounded-full text-left hover:opacity-90"
            aria-label="Go to the home page"
          >
            <LogoWordmark compact />
          </button>
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={onReadAloud}
              aria-pressed={readingAloud}
              className="flex min-h-[56px] items-center gap-2 rounded-full border-2 border-navy px-5 text-lg font-bold text-navy hover:bg-card"
            >
              {readingAloud ? (
                <Square className="h-6 w-6" aria-hidden="true" />
              ) : (
                <Volume2 className="h-6 w-6" aria-hidden="true" />
              )}
              {readingAloud ? 'Stop reading' : 'Read aloud'}
            </button>
          </div>
        </div>
        <nav aria-label="Main navigation" className="mt-2">
          <ul className="flex flex-wrap gap-2">
            {PAGES.filter((p) => p.nav).map((p) => (
              <li key={p.path}>
                <button
                  onClick={() => {
                    navigate(p.path);
                    // "Check medicines" goes straight down to the form
                    if (p.path === '/') {
                      setTimeout(() => document.getElementById('age-input')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 150);
                    }
                  }}
                  aria-current={path === p.path ? 'page' : undefined}
                  className={`min-h-[56px] rounded-full border-2 px-5 text-lg font-bold ${
                    path === p.path
                      ? 'border-navy bg-navy text-white'
                      : 'border-transparent text-navy hover:bg-card'
                  }`}
                >
                  {p.name}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
