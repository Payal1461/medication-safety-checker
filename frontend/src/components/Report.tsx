import { useMemo } from 'react';
import type { CheckResponse, FlagType } from '@/types';
import { FlagCard, FLAG_TYPE_ORDER } from '@/components/FlagCard';
import { Printer, Share2 } from 'lucide-react';

interface ReportProps {
  report: CheckResponse;
  onRestart: () => void;
  onGoBackToConditions: () => void;
}

const GROUP_TITLES: Record<FlagType, string> = {
  duplicate: 'Possible duplicate',
  interaction: 'Medicines that may not mix well',
  age_risk: 'Often reviewed for older adults',
  missing: 'Something may be missing',
};

const TYPE_LABELS: Record<FlagType, string> = {
  duplicate: 'duplicates',
  interaction: 'interactions',
  age_risk: 'often-reviewed',
  missing: 'possibly missing',
};

export function Report({ report, onRestart, onGoBackToConditions }: ReportProps) {
  const grouped = useMemo(() => {
    const map = new Map<FlagType, typeof report.flags>();
    for (const f of report.flags) {
      const arr = map.get(f.type) ?? [];
      arr.push(f);
      map.set(f.type, arr);
    }
    return FLAG_TYPE_ORDER.filter((t) => map.has(t)).map((t) => ({ type: t, flags: map.get(t)! }));
  }, [report]);

  const uniqueQuestions = useMemo(() => {
    const seen = new Set<string>();
    return report.flags.filter((f) => {
      if (seen.has(f.question)) return false;
      seen.add(f.question);
      return true;
    });
  }, [report]);

  const shareText = useMemo(() => {
    const lines = uniqueQuestions.map((f, i) => `${i + 1}. ${f.question}`);
    return `Questions to take to the doctor:\n${lines.join('\n')}\n\nThis list came from the Medication Safety Checker, a screening aid. It does not replace medical advice.`;
  }, [uniqueQuestions]);

  const waLink = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  return (
    <div className="space-y-10">
      <section className="print-plain rounded-lg border-2 border-navy bg-card p-6">
        <h2 className="text-h1 text-navy">
          {report.flags.length === 0
            ? 'We found nothing that needs a doctor visit right now'
            : `We found ${report.flags.length} thing${report.flags.length > 1 ? 's' : ''} worth asking your doctor about`}
        </h2>
        {report.flags.length > 0 && (
          <ul className="mt-4 space-y-1 text-body text-navy">
            {grouped.map((g) => (
              <li key={g.type}>
                {g.flags.length} {TYPE_LABELS[g.type]} flag{g.flags.length > 1 ? 's' : ''}
              </li>
            ))}
          </ul>
        )}
        {report.prototype_notice && (
          <p className="mt-4 border-l-4 border-copper pl-4 text-body font-bold text-navy">
            {report.prototype_notice}
          </p>
        )}
      </section>

      {report.flags.length > 0 && (
        <section aria-label="Flagged medicines" className="space-y-10">
          {grouped.map((g) => (
            <div key={g.type} className="space-y-5">
              <h2 className="text-h2 text-navy">{GROUP_TITLES[g.type]}</h2>
              {g.flags.map((f) => (
                <FlagCard key={f.rule_id} flag={f} />
              ))}
            </div>
          ))}
        </section>
      )}

      {uniqueQuestions.length > 0 && (
        <section className="print-plain rounded-lg border-2 border-navy bg-card p-6">
          <h2 className="text-h2 text-navy">Questions to take to the doctor</h2>
          <ol className="mt-4 list-decimal space-y-3 pl-8 text-body text-navy">
            {uniqueQuestions.map((f) => (
              <li key={f.rule_id}>{f.question}</li>
            ))}
          </ol>
          <div className="no-print mt-6 flex flex-col gap-4 sm:flex-row">
            <button
              onClick={() => window.print()}
              className="flex min-h-[56px] items-center justify-center gap-2 rounded-lg bg-copper px-8 text-label font-bold text-white hover:bg-copperdark"
            >
              <Printer className="h-6 w-6" aria-hidden="true" />
              Print / save as PDF
            </button>
            <a
              href={waLink}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[56px] items-center justify-center gap-2 rounded-lg border-2 border-navy bg-white px-8 text-label font-bold text-navy hover:bg-card"
            >
              <Share2 className="h-6 w-6" aria-hidden="true" />
              Share on WhatsApp
            </a>
          </div>
        </section>
      )}

      {report.not_assessed.length > 0 && (
        <section className="rounded-lg border-2 border-cardborder bg-card p-6">
          <h2 className="text-h2 text-navy">Checks we could not do</h2>
          <ul className="mt-4 space-y-2 text-body text-navy">
            {report.not_assessed.map((n) => (
              <li key={n.rule_id}>
                <span className="font-bold">{n.rule_id}:</span> {n.reason}
              </li>
            ))}
          </ul>
        </section>
      )}

      {report.unrecognised.length > 0 && (
        <section className="rounded-lg border-2 border-cardborder bg-card p-6">
          <h2 className="text-h2 text-navy">Medicines we did not recognise</h2>
          <p className="mt-4 text-body text-navy">
            We could not check these: {report.unrecognised.join(', ')}. Try the generic name printed on the
            strip.
          </p>
        </section>
      )}

      {report.checks_needing_conditions.length > 0 && !report.conditions_provided && (
        <section className="rounded-lg border-2 border-flagreview bg-card p-6">
          <h2 className="text-h2 text-flagreview">
            {report.checks_needing_conditions.length} more check
            {report.checks_needing_conditions.length > 1 ? 's' : ''} need health conditions
          </h2>
          <p className="mt-4 text-body text-navy">
            Go back and tick any conditions that apply, so we can run these checks.
          </p>
          <button
            onClick={onGoBackToConditions}
            className="no-print mt-5 min-h-[56px] rounded-lg border-2 border-navy bg-white px-8 text-label font-bold text-navy hover:bg-card"
          >
            Go back and tick conditions
          </button>
        </section>
      )}

      <section className="print-plain rounded-lg border-2 border-navy bg-card p-6">
        <h2 className="text-h2 text-navy">Please remember</h2>
        <p className="mt-4 text-body text-navy">{report.disclaimer}</p>
      </section>

      <div className="no-print flex flex-col gap-4 sm:flex-row">
        <button
          onClick={onRestart}
          className="min-h-[56px] rounded-lg border-2 border-navy bg-white px-8 text-label font-bold text-navy hover:bg-card"
        >
          Start a new check
        </button>
      </div>
    </div>
  );
}
