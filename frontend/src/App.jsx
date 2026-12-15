import { useEffect, useMemo, useState } from "react";
import { getConditions, normalize, getQuestions, runCheck } from "./api.js";

const TYPE_LABEL = {
  duplicate: "Possible duplicate",
  age_risk: "Often reviewed for older adults",
  interaction: "Possible interaction",
  missing: "Possibly missing",
};
const TYPE_ORDER = ["duplicate", "interaction", "age_risk", "missing"];

export default function App() {
  const [step, setStep] = useState(1);
  const [age, setAge] = useState("");
  const [meds, setMeds] = useState([]);
  const [draft, setDraft] = useState("");
  const [matches, setMatches] = useState([]);
  const [allConditions, setAllConditions] = useState([]);
  const [conditions, setConditions] = useState([]);
  const [filter, setFilter] = useState("");
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [report, setReport] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getConditions().then((d) => setAllConditions(d.conditions)).catch(() => setError("Cannot reach the server. Is the backend running?"));
  }, []);

  const shownConditions = useMemo(
    () => allConditions.filter((c) => c.label.toLowerCase().includes(filter.toLowerCase())),
    [allConditions, filter]
  );

  const addMed = () => {
    const parts = draft.split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
    if (parts.length) setMeds((m) => [...new Set([...m, ...parts])]);
    setDraft("");
  };
  const toggle = (key) => setConditions((c) => (c.includes(key) ? c.filter((k) => k !== key) : [...c, key]));
  const run = async (fn) => {
    setBusy(true); setError("");
    try { await fn(); } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  const goConfirm = () => run(async () => {
    const d = await normalize(meds);
    setMatches(d.medicines);
    setStep(2);
  });

  const goQuestions = () => run(async () => {
    const usable = matches.filter((m) => m.match_type !== "unknown").map((m) => m.input);
    const d = await getQuestions({ age: Number(age), medicines: usable.length ? usable : meds, conditions });
    setQuestions(d.questions);
    if (d.questions.length === 0) await finish({});
    else setStep(3);
  });

  const finish = async (ans) => {
    const d = await runCheck({ age: Number(age), medicines: meds, conditions, answers: ans });
    setReport(d);
    setStep(4);
  };

  const reset = () => { setStep(1); setAge(""); setMeds([]); setConditions([]); setAnswers({}); setReport(null); setQuestions([]); };
  const ageOk = Number(age) >= 1 && Number(age) <= 120;

  return (
    <div className="page">
      <header>
        <h1>Medication Safety Checker</h1>
        <p className="sub">A screening aid for families of older adults. It never says to stop a medicine and stores nothing.</p>
        <div className="steps">
          {["Medicines", "Confirm", "A few questions", "Report"].map((s, i) => (
            <span key={s} className={step === i + 1 ? "on" : step > i + 1 ? "done" : ""}>{i + 1}. {s}</span>
          ))}
        </div>
      </header>

      {error && <div className="error" role="alert">{error}</div>}

      {step === 1 && (
        <section className="card">
          <label>Age of the person
            <input type="number" min="1" max="120" value={age} onChange={(e) => setAge(e.target.value)} placeholder="e.g. 72" />
          </label>
          <label>Medicines (type a name, press Enter or Add; commas work too)
            <div className="row">
              <input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addMed())} placeholder="e.g. Dolo 650, Combiflam" />
              <button type="button" onClick={addMed}>Add</button>
            </div>
          </label>
          <div className="chips">
            {meds.map((m) => <span key={m} className="chip">{m}<button aria-label={`Remove ${m}`} onClick={() => setMeds(meds.filter((x) => x !== m))}>×</button></span>)}
          </div>
          <details>
            <summary>Known health conditions (optional, tick any that apply) {conditions.length > 0 && `- ${conditions.length} ticked`}</summary>
            <p className="hint">Some checks only run for conditions you tick. Skipping this is fine, but fewer checks will run.</p>
            <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Search conditions" />
            <div className="conds">
              {shownConditions.map((c) => (
                <label key={c.key} className="check"><input type="checkbox" checked={conditions.includes(c.key)} onChange={() => toggle(c.key)} />{c.label}</label>
              ))}
            </div>
          </details>
          <button className="primary" disabled={!ageOk || meds.length === 0 || busy} onClick={goConfirm}>{busy ? "Checking..." : "Next"}</button>
        </section>
      )}

      {step === 2 && (
        <section className="card">
          <h2>Did we understand the medicines?</h2>
          <ul className="matches">
            {matches.map((m) => (
              <li key={m.input} className={m.match_type}>
                <strong>{m.input}</strong>
                {m.match_type === "exact" && <span> contains: {m.ingredients.join(", ").replaceAll("_", " ")}</span>}
                {m.match_type === "fuzzy" && <span> looks like <em>{m.matched_name}</em> ({m.ingredients.join(", ").replaceAll("_", " ")}). Is that right?</span>}
                {m.match_type === "unknown" && <span> was not recognised, so it cannot be checked. Try the generic name printed on the strip.</span>}
              </li>
            ))}
          </ul>
          <div className="row">
            <button onClick={() => setStep(1)}>Back to edit</button>
            <button className="primary" disabled={busy} onClick={goQuestions}>{busy ? "Working..." : "Looks right, continue"}</button>
          </div>
        </section>
      )}

      {step === 3 && (
        <section className="card">
          <h2>A few quick questions</h2>
          <p className="hint">Only asked because of the medicines you entered. Choose "Not sure" to skip: that check will be listed as not assessed.</p>
          {questions.map((q) => (
            <fieldset key={q.key}>
              <legend>{q.question}</legend>
              {[["yes", true], ["no", false], ["unsure", undefined]].map(([label, val]) => (
                <label key={label} className="radio">
                  <input type="radio" name={q.key} checked={label === "unsure" ? !(q.key in answers) : answers[q.key] === val}
                    onChange={() => setAnswers((a) => { const n = { ...a }; if (val === undefined) delete n[q.key]; else n[q.key] = val; return n; })} />
                  {label === "unsure" ? "Not sure" : label === "yes" ? "Yes" : "No"}
                </label>
              ))}
            </fieldset>
          ))}
          <div className="row">
            <button onClick={() => setStep(2)}>Back</button>
            <button className="primary" disabled={busy} onClick={() => run(() => finish(answers))}>{busy ? "Checking..." : "Show report"}</button>
          </div>
        </section>
      )}

      {step === 4 && report && <Report report={report} onReset={reset} meds={meds} age={age} />}

      <footer>Source criteria: STOPP/START version 3 (O'Mahony et al., Eur Geriatr Med 2023). Built for the SciX India Hackathon.</footer>
    </div>
  );
}

function Report({ report, onReset, meds, age }) {
  const grouped = TYPE_ORDER.map((t) => [t, report.flags.filter((f) => f.type === t)]).filter(([, l]) => l.length);
  const doctorQs = [...new Set(report.flags.map((f) => f.question))];
  return (
    <section className="card report">
      <h2>Report for age {age}: {meds.join(", ")}</h2>
      {report.prototype_notice && <div className="notice">{report.prototype_notice}</div>}
      {report.flags.length === 0 && <p>No flags were raised by the checks that could run. This does not mean the list is safe.</p>}
      {grouped.map(([type, list]) => (
        <div key={type}>
          <h3>{TYPE_LABEL[type]} ({list.length})</h3>
          {list.map((f, i) => (
            <article key={f.rule_id + i} className={`flag ${type}`}>
              <p>{f.message}</p>
              {f.medicines.length > 0 && <p className="meds">Medicines: {f.medicines.join(", ")}</p>}
              <p className="ask">Ask your doctor: {f.question}</p>
              <p className="src">{f.source.split(" (")[0]}</p>
            </article>
          ))}
        </div>
      ))}
      {doctorQs.length > 0 && (<><h3>Questions to take to the doctor</h3><ol>{doctorQs.map((q) => <li key={q}>{q}</li>)}</ol></>)}
      {report.not_assessed.length > 0 && (<details><summary>{report.not_assessed.length} checks not assessed (no answer given)</summary><ul>{report.not_assessed.map((n) => <li key={n.rule_id}>{n.rule_id}: {n.reason}</li>)}</ul></details>)}
      {!report.conditions_provided && report.checks_needing_conditions.length > 0 && (<p className="hint">{report.checks_needing_conditions.length} more checks need known health conditions. Go back and tick any that apply.</p>)}
      {report.unrecognised.length > 0 && <p className="hint">Not recognised, so not checked: {report.unrecognised.join(", ")}</p>}
      <p className="disclaimer">{report.disclaimer}</p>
      <div className="row"><button onClick={() => window.print()}>Print / save as PDF</button><button className="primary" onClick={onReset}>Check another list</button></div>
    </section>
  );
}
