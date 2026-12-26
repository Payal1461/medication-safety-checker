import { Logo } from '@/components/Logo';
import type { CheckResponse } from '@/types';

const TITLES: Record<string, string> = {
  duplicate: 'Possible duplicate',
  interaction: 'Medicines that may not mix well',
  age_risk: 'Often reviewed for older adults',
  missing: 'Something may be missing',
};
const cap = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

export function PrintReport({ report }: { report: CheckResponse }) {
  const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const questions = [...new Set(report.flags.map((f) => f.question))];
  return (
    <article className="formal">
      <hr />
      <div className="head">
        <Logo className="h-14 w-14" />
        <h1>Medication Review Report</h1>
      </div>
      <p className="sub">Medication Safety Checker · Screening summary for discussion with a doctor · {date}</p>
      <p>Patient name: ______________________ &nbsp; Age: ______ &nbsp; Doctor: ______________________</p>

      <h2>1. Medicines reviewed</h2>
      <table>
        <thead><tr><th>Medicine</th><th>Active ingredient(s)</th></tr></thead>
        <tbody>
          {report.medicines.map((m) => (
            <tr key={m.input}>
              <td>{cap(m.input)}</td>
              <td>{m.ingredients.length ? cap(m.ingredients.join(', ')) : 'Not recognised, not checked'}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>2. Findings ({report.flags.length})</h2>
      {report.flags.length === 0 && <p>No matching concern was found. This does not mean the list is safe.</p>}
      {report.flags.map((f, i) => (
        <section key={i}>
          <h3>2.{i + 1} {TITLES[f.type] ?? f.type}: {cap(f.medicines.join(', '))}</h3>
          <p><b>Observation:</b> {f.message}</p>
          <p><b>Reason:</b> {f.why}</p>
          <p className="src">
            Source: {f.source_detail.code}, {f.source_detail.section}. {f.source_detail.citation}
          </p>
        </section>
      ))}

      {questions.length > 0 && (
        <section>
          <h2>3. Questions for the doctor</h2>
          <ol>{questions.map((q) => <li key={q}>{q}</li>)}</ol>
        </section>
      )}

      {(report.not_assessed.length > 0 || report.checks_needing_conditions.length > 0) && (
        <section>
          <h2>Checks not completed</h2>
          <ul>{report.not_assessed.map((n) => <li key={n.rule_id}>{n.rule_id}: {n.reason}</li>)}</ul>
          {!report.conditions_provided && report.checks_needing_conditions.length > 0 && (
            <p>{report.checks_needing_conditions.length} further checks require health conditions, which were not selected.</p>
          )}
        </section>
      )}

      <p className="note">{report.disclaimer}</p>
    </article>
  );
}
