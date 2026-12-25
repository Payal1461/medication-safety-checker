import { useNav } from '@/nav';
import { Logo } from '@/components/Logo';

export function Footer() {
  const { navigate } = useNav();

  const footerLinks: { name: string; path: string }[] = [
    { name: 'How it works', path: '/how-it-works' },
    { name: 'Sources', path: '/sources' },
    { name: 'About', path: '/about' },
    { name: 'Privacy', path: '/privacy' },
  ];

  return (
    <footer className="print-plain bg-navy text-white">
      <div className="mx-auto max-w-4xl px-4 py-10 text-lg leading-relaxed">
        <div className="flex items-center gap-3">
          <Logo className="h-12 w-12" />
          <span className="font-heading text-xl font-bold">Medication Safety Checker</span>
        </div>

        <p className="mt-6">A screening aid. It never tells you to stop a medicine and stores nothing.</p>

        <nav aria-label="Footer navigation" className="mt-4">
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {footerLinks.map((l) => (
              <li key={l.path}>
                <button
                  onClick={() => navigate(l.path)}
                  className="min-h-[48px] font-bold underline decoration-2 underline-offset-4 hover:text-page"
                >
                  {l.name}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <p className="mt-6">
          Citation:{' '}
          <a
            href="https://link.springer.com/doi/10.1007/s41999-023-00777-y"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold underline decoration-2 underline-offset-4 hover:text-page"
          >
            STOPP/START criteria version 3, O&#39;Mahony et al., European Geriatric Medicine, 2023
          </a>
        </p>

        <p className="mt-4 border-l-4 border-copper pl-4 font-bold">
          Prototype: rules are pending pharmacist review. Always talk to your doctor or pharmacist.
        </p>

        <p className="mt-4">
          Contact:{' '}
          <a
            href="mailto:team@example.org"
            className="font-bold underline decoration-2 underline-offset-4 hover:text-page"
          >
            team@example.org
          </a>{' '}
          (placeholder)
        </p>

        <p className="mt-6">Built for the SciX India Hackathon.</p>
      </div>
    </footer>
  );
}
