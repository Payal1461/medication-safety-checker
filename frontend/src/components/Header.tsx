import { useNav, PAGES } from '@/nav';
import { LogoWordmark } from '@/components/Logo';
import { TextSizeControl } from '@/components/TextSizeControl';
import { Volume2, Square } from 'lucide-react';

interface HeaderProps {
  onReadAloud: () => void;
  readingAloud: boolean;
}

export function Header({ onReadAloud, readingAloud }: HeaderProps) {
  const { path, navigate } = useNav();

  return (
    <header className="no-print bg-navy text-white">
      <div className="mx-auto max-w-4xl px-4 py-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            onClick={() => navigate('/')}
            className="rounded-lg text-left hover:opacity-90"
            aria-label="Go to the home page"
          >
            <LogoWordmark compact />
          </button>
          <div className="flex flex-wrap items-center gap-3">
            <TextSizeControl />
            <button
              onClick={onReadAloud}
              aria-pressed={readingAloud}
              className="flex min-h-[56px] items-center gap-2 rounded-lg border-2 border-white bg-transparent px-5 text-lg font-bold text-white hover:bg-white hover:text-navy"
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
        <nav aria-label="Main navigation" className="mt-4">
          <ul className="flex flex-wrap gap-2">
            {PAGES.filter((p) => p.nav).map((p) => (
              <li key={p.path}>
                <button
                  onClick={() => navigate(p.path)}
                  aria-current={path === p.path ? 'page' : undefined}
                  className={`min-h-[56px] rounded-lg border-2 px-5 text-lg font-bold ${
                    path === p.path
                      ? 'border-copper bg-copper text-white'
                      : 'border-white bg-transparent text-white hover:bg-white hover:text-navy'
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
