import { useNav, PAGES } from '@/nav';
import { Logo } from '@/components/Logo';

export function Footer() {
  const { navigate } = useNav();
  return (
    <footer className="print-plain mt-24 rounded-t-[2.5rem] bg-navy text-white">
      <div className="mx-auto max-w-6xl px-6 py-16">
        <p className="max-w-3xl font-heading text-4xl leading-tight md:text-5xl">
          Take the whole list to the doctor, not just one medicine.
        </p>
        <div className="mt-12 grid gap-10 border-t border-white/25 pt-10 md:grid-cols-3">
          <div>
            <span className="inline-block rounded-2xl bg-white p-2"><Logo className="h-14 w-14" /></span>
            <p className="mt-4 font-bold">Medication Safety Checker</p>
            <p className="mt-2 text-tiny">A screening aid. It never tells you to stop a medicine and stores nothing.</p>
          </div>
          <nav aria-label="Footer navigation">
            <h2 className="text-2xl">Pages</h2>
            <ul className="mt-3">
              {PAGES.map((p) => (
                <li key={p.path}>
                  <button onClick={() => navigate(p.path)} className="min-h-[48px] underline-offset-4 hover:underline">{p.name}</button>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <h2 className="text-2xl">Where the rules come from</h2>
            <a href="https://link.springer.com/doi/10.1007/s41999-023-00777-y" target="_blank" rel="noopener noreferrer" className="mt-3 block underline underline-offset-4">
              STOPP/START criteria version 3, O’Mahony et al., European Geriatric Medicine, 2023
            </a>
          </div>
        </div>
        <p className="mt-10 border-l-4 border-copper pl-4 font-bold">
          Prototype: rules are pending pharmacist review. Always talk to your doctor or pharmacist.
        </p>
        <p className="mt-6 text-tiny">Built for the SciX India Hackathon.</p>
      </div>
    </footer>
  );
}
