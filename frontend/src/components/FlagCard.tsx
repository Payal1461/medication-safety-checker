import type { Flag, FlagType } from '@/types';
import { SourceBlock } from '@/components/SourceBlock';
import { titleCase } from '@/components/ConfirmList';
import { Copy, ShieldAlert, UserCheck, PackagePlus } from 'lucide-react';
import type { ReactNode } from 'react';

const TYPE_META: Record<FlagType, { title: string; color: string; icon: ReactNode; label: string }> = {
  duplicate: { title: 'Possible duplicate', color: 'text-flagduplicate', icon: <Copy className="h-7 w-7" aria-hidden="true" />, label: 'Duplicate' },
  interaction: { title: 'Medicines that may not mix well', color: 'text-flaginteraction', icon: <ShieldAlert className="h-7 w-7" aria-hidden="true" />, label: 'Interaction' },
  age_risk: { title: 'Often reviewed for older adults', color: 'text-flagreview', icon: <UserCheck className="h-7 w-7" aria-hidden="true" />, label: 'Often reviewed' },
  missing: { title: 'Something may be missing', color: 'text-flagmissing', icon: <PackagePlus className="h-7 w-7" aria-hidden="true" />, label: 'Possibly missing' },
};

export const FLAG_TYPE_ORDER: FlagType[] = ['duplicate', 'interaction', 'age_risk', 'missing'];

export function FlagCard({ flag }: { flag: Flag }) {
  const meta = TYPE_META[flag.type];
  const draft = flag.review_status !== 'verified';

  return (
    <article className="print-plain rounded-lg border-2 border-cardborder bg-card p-5">
      <div className="flex flex-wrap items-center gap-3">
        <span className={`flex min-h-[48px] items-center gap-2 rounded-lg border-2 border-current px-4 text-lg font-bold ${meta.color}`}>
          {meta.icon}
          {meta.label}
        </span>
        <span className="text-lg font-bold text-secondary">Rule {flag.rule_id}</span>
        {draft && (
          <span className="rounded-lg border-2 border-flagreview px-3 py-1 text-base font-bold text-flagreview">
            Draft: not yet reviewed by a pharmacist
          </span>
        )}
      </div>

      <h3 className={`mt-4 text-h2 ${meta.color}`}>{meta.title}</h3>

      <p className="mt-3 text-label text-navy">
        <span className="font-bold">Medicines: </span>
        {flag.medicines.map(titleCase).join(', ')}
      </p>

      <div className="mt-5 space-y-4">
        <div>
          <p className="text-lg font-bold uppercase tracking-wide text-navy">What we noticed</p>
          <p className="text-body text-navy">{flag.message}</p>
        </div>
        <div>
          <p className="text-lg font-bold uppercase tracking-wide text-navy">Why this was flagged</p>
          <p className="text-body text-navy">{flag.why}</p>
        </div>
        <div>
          <p className="text-lg font-bold uppercase tracking-wide text-navy">Ask your doctor</p>
          <p className="text-body text-navy">&ldquo;{flag.question}&rdquo;</p>
        </div>
      </div>

      <SourceBlock source={flag.source_detail} />
    </article>
  );
}
