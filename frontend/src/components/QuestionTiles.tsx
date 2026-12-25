import { scanned } from '@/api';
import type { AnswerValue, Question } from '@/types';

interface QuestionTilesProps {
  questions: Question[];
  answers: Record<string, AnswerValue>;
  setAnswers: (a: Record<string, AnswerValue>) => void;
  onBack: () => void;
  onContinue: () => void;
}

export function QuestionTiles({ questions, answers, setAnswers, onBack, onContinue }: QuestionTilesProps) {
  const answeredAll = questions.every((q) => q.key in answers);

  return (
    <div className="space-y-8">
      <p className="text-body text-secondary">Not sure is fine; that check will be listed as not done.</p>

      <ul className="space-y-8">
        {questions.map((q) => (
          <li key={q.key} className="rounded-lg border-2 border-cardborder bg-card p-5">
            <fieldset>
              <legend className="text-label font-bold text-navy">{q.question}</legend>
              {[...scanned.values()].some((d) => d.suggests.includes(q.key)) && (
                <p className="mt-2 text-tiny text-secondary">Yes was filled in from the prescription. Change it if that is wrong.</p>
              )}
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {(
                  [
                    { value: true, label: 'Yes' },
                    { value: false, label: 'No' },
                    { value: 'unsure', label: 'Not sure' },
                  ] as { value: AnswerValue; label: string }[]
                ).map((opt) => {
                  const selected = answers[q.key] === opt.value;
                  return (
                    <button
                      key={opt.label}
                      onClick={() => setAnswers({ ...answers, [q.key]: opt.value })}
                      aria-pressed={selected}
                      className={`min-h-[56px] rounded-lg border-2 px-6 text-label font-bold ${
                        selected
                          ? 'border-copper bg-copper text-white'
                          : 'border-navy bg-white text-navy hover:bg-card'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </li>
        ))}
      </ul>

      <div className="flex flex-col gap-4 sm:flex-row">
        <button
          onClick={onBack}
          className="min-h-[56px] rounded-lg border-2 border-navy bg-white px-8 text-label font-bold text-navy hover:bg-card"
        >
          Back
        </button>
        <button
          onClick={onContinue}
          disabled={!answeredAll}
          className={`min-h-[56px] rounded-lg px-8 text-label font-bold ${
            answeredAll ? 'bg-copper text-white hover:bg-copperdark' : 'cursor-not-allowed bg-cardborder text-white'
          }`}
        >
          See the report
        </button>
      </div>
      {!answeredAll && (
        <p className="text-body text-secondary">Please answer each question. Not sure is a valid answer.</p>
      )}
    </div>
  );
}
