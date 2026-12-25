import { useEffect, useState } from 'react';
import { Hero } from '@/components/Hero';
import { NavContext } from '@/nav';
import { TextScaleProvider, useTextScale } from '@/context/TextScaleContext';
import { ReportProvider, useReport } from '@/context/ReportContext';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { StepIndicator } from '@/components/StepIndicator';
import { MedicineInput } from '@/components/MedicineInput';
import { ConfirmList } from '@/components/ConfirmList';
import { QuestionTiles } from '@/components/QuestionTiles';
import { Report } from '@/components/Report';
import { HowItWorksPage, SourcesPage, AboutPage, PrivacyPage } from '@/components/InfoPages';
import { normalizeMedicines, fetchQuestions, runCheck, scanned } from '@/api';
import type { AnswerValue, CheckResponse, NormalizedMedicine, Question } from '@/types';

type Screen = 'input' | 'confirm' | 'questions' | 'report';

function useSpeech() {
  const [speaking, setSpeaking] = useState(false);
  const [supported] = useState(() => typeof window !== 'undefined' && 'speechSynthesis' in window);

  const stop = () => {
    if (supported) window.speechSynthesis.cancel();
    setSpeaking(false);
  };

  const speak = (text: string) => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.95;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  return { speaking, supported, speak, stop };
}

function reportToText(r: CheckResponse): string {
  const parts: string[] = [];
  parts.push(
    r.flags.length === 0
      ? 'We found nothing that needs a doctor visit right now.'
      : `We found ${r.flags.length} things worth asking your doctor about.`
  );
  for (const f of r.flags) {
    parts.push(
      `Flag: ${f.message} Medicines: ${f.medicines.join(', ')}. Why: ${f.why} Ask your doctor: ${f.question} Source: ${f.source_detail.citation}`
    );
  }
  if (r.not_assessed.length > 0) {
    parts.push(`Checks we could not do: ${r.not_assessed.map((n) => n.reason).join(' ')}`);
  }
  if (r.disclaimer) parts.push(r.disclaimer);
  return parts.join(' ');
}

function Flow() {
  const [screen, setScreen] = useState<Screen>('input');
  const [age, setAge] = useState<number | null>(null);
  const [medicines, setMedicines] = useState<string[]>([]);
  const [conditions, setConditions] = useState<string[]>([]);
  const [normalized, setNormalized] = useState<NormalizedMedicine[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { report, setReport } = useReport();
  useEffect(() => () => scanned.clear(), []);

  const goConfirm = async () => {
    setError(null);
    setLoading(true);
    try {
      const result = await normalizeMedicines(medicines);
      setNormalized(result);
      setScreen('confirm');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const goQuestions = async (corrections: Record<number, string> = {}) => {
    setError(null);
    setLoading(true);
    try {
      // Apply any names the user corrected on the confirm screen, then re-check how they match.
      let list = medicines;
      if (Object.values(corrections).some((v) => v.trim())) {
        list = medicines.map((m, i) => (corrections[i]?.trim() ? corrections[i].trim() : m));
        setMedicines(list);
        const again = await normalizeMedicines(list);
        setNormalized(again);
        if (again.some((m) => m.match_type === 'unknown')) {
          setLoading(false);
          return; // stay on the confirm screen so the user can see what is still not recognised
        }
      }
      const qs = await fetchQuestions({
        age: age ?? 65,
        medicines: list,
        conditions,
        answers,
      });
      setQuestions(qs);
      // Pre-select "Yes" where the prescription shows a long course. Never pre-select "No".
      const hinted = list.flatMap((m) => scanned.get(m.toLowerCase())?.suggests ?? []);
      setAnswers((old) => {
        const next = { ...old };
        qs.forEach((q) => {
          if (hinted.includes(q.key) && !(q.key in next)) next[q.key] = true;
        });
        return next;
      });
      if (qs.length === 0) {
        await runReport(undefined, list);
      } else {
        setScreen('questions');
        setLoading(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
      setLoading(false);
    }
  };

  const runReport = async (finalAnswers?: Record<string, AnswerValue>, list?: string[]) => {
    setError(null);
    setLoading(true);
    try {
      const result = await runCheck({
        age: age ?? 65,
        medicines: list ?? medicines,
        conditions,
        answers: finalAnswers ?? answers,
      });
      setReport(result);
      setScreen('report');
      window.scrollTo(0, 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (screen === 'input') {
    return (
      <div>
        <StatusNote loading={loading} error={error} />
        <Hero />
        <StepIndicator step={1} total={4} label="Check medicines" />
        <MedicineInput
          age={age}
          setAge={setAge}
          medicines={medicines}
          setMedicines={setMedicines}
          conditions={conditions}
          setConditions={setConditions}
          onContinue={goConfirm}
        />
      </div>
    );
  }

  if (screen === 'confirm') {
    return (
      <div>
        <StatusNote loading={loading} error={error} />
        <StepIndicator step={2} total={4} label="Confirm your medicines" />
        <ConfirmList
          medicines={normalized}
          onBack={() => setScreen('input')}
          onConfirm={(c) => goQuestions(c)}
        />
      </div>
    );
  }

  if (screen === 'questions') {
    return (
      <div>
        <StatusNote loading={loading} error={error} />
        <StepIndicator step={3} total={4} label="A few questions" />
        <QuestionTiles
          questions={questions}
          answers={answers}
          setAnswers={setAnswers}
          onBack={() => setScreen('confirm')}
          onContinue={() => runReport()}
        />
      </div>
    );
  }

  if (report) {
    return (
      <Report
        report={report}
        onRestart={() => {
          setAge(null);
          setMedicines([]);
          setConditions([]);
          setAnswers({});
          setScreen('input');
        }}
        onGoBackToConditions={() => setScreen('input')}
      />
    );
  }

  return null;
}

function StatusNote({ loading, error }: { loading: boolean; error: string | null }) {
  if (loading) {
    return (
      <p role="status" className="mb-6 rounded-lg border-2 border-cardborder bg-card p-4 text-body font-bold text-navy">
        Checking, please wait…
      </p>
    );
  }
  if (error) {
    return (
      <p role="alert" className="mb-6 rounded-lg border-2 border-flaginteraction bg-card p-4 text-body font-bold text-flaginteraction">
        {error}
      </p>
    );
  }
  return null;
}

function Shell() {
  const [path, setPath] = useState('/');
  const [homeKey, setHomeKey] = useState(0);
  const navigate = (to: string) => {
    setPath(to);
    // A new key restarts the flow, so the logo returns to the first screen
    if (to === '/') setHomeKey((k) => k + 1);
    window.scrollTo(0, 0);
  };
  const { factor } = useTextScale();
  const speech = useSpeech();
  const { report } = useReport();
  // Tailwind sizes are in rem, so scale the root element
  useEffect(() => {
    document.documentElement.style.fontSize = `${factor * 100}%`;
  }, [factor]);

  const readAloud = () => {
    if (speech.speaking) {
      speech.stop();
      return;
    }
    // Read the report when it is on screen, otherwise the text of the current page
    const onReport = path === '/' && report && document.querySelector('[data-step]') === null;
    speech.speak(onReport ? reportToText(report) : document.querySelector('main')?.innerText ?? '');
  };

  let content: React.ReactNode;
  if (path === '/how-it-works') content = <HowItWorksPage />;
  else if (path === '/sources') content = <SourcesPage />;
  else if (path === '/about') content = <AboutPage />;
  else if (path === '/privacy') content = <PrivacyPage />;
  else content = <Flow key={homeKey} />;

  return (
    <NavContext.Provider value={{ path, navigate }}>
      <div className="flex min-h-screen flex-col">
        <Header onReadAloud={readAloud} readingAloud={speech.speaking} />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
          {content}
        </main>
        <Footer />
      </div>
    </NavContext.Provider>
  );
}

function App() {
  return (
    <TextScaleProvider>
      <ReportProvider>
        <Shell />
      </ReportProvider>
    </TextScaleProvider>
  );
}

export default App;
