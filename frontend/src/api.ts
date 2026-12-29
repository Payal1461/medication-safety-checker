import type { CheckResponse, Condition, NormalizedMedicine, Question } from '@/types';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';
const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

class ApiError extends Error {}

async function request<T>(path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      'We could not reach the checking service. Check your internet connection and try again.'
    );
  }
  if (!res.ok) {
    throw new ApiError('The checking service returned a problem. Please try again.');
  }
  try {
    return (await res.json()) as T;
  } catch {
    throw new ApiError('The checking service sent a reply we could not read. Please try again.');
  }
}

// ---- Mock data (used when the real backend is unreachable or VITE_USE_MOCK=true) ----

const MOCK_CONDITIONS: Condition[] = [
  { key: 'vascular_disease', label: 'Heart attack, stroke, heart stent or narrowed leg arteries' },
  { key: 'diabetes', label: 'Diabetes (sugar disease)' },
  { key: 'high_blood_pressure', label: 'High blood pressure' },
  { key: 'stomach_ulcer', label: 'Stomach ulcer or serious stomach bleeding in the past' },
  { key: 'kidney_disease', label: 'Long-lasting kidney disease' },
  { key: 'heart_failure', label: 'Heart failure (the heart does not pump well)' },
  { key: 'asthma_copd', label: 'Asthma or a long-lasting chest/lung disease' },
  { key: 'fall_history', label: 'One or more falls in the past year' },
  { key: 'dementia', label: 'Memory loss or dementia diagnosed by a doctor' },
  { key: 'constipation', label: 'Long-lasting constipation' },
];

function mockNormalize(inputs: string[]): NormalizedMedicine[] {
  const exact: Record<string, { matched: string; ingredients: string[] }> = {
    'dolo 650': { matched: 'dolo 650', ingredients: ['paracetamol'] },
    combiflam: { matched: 'combiflam', ingredients: ['ibuprofen', 'paracetamol'] },
    'crocin advance': { matched: 'crocin advance', ingredients: ['paracetamol'] },
    metformin: { matched: 'metformin', ingredients: ['metformin'] },
    amlong: { matched: 'amlong', ingredients: ['amlodipine'] },
  };
  const fuzzy: Record<string, { matched: string; ingredients: string[] }> = {
    'ecosprn 75': { matched: 'ecosprin 75', ingredients: ['aspirin'] },
    ecosprn: { matched: 'ecosprin', ingredients: ['aspirin'] },
  };
  return inputs.map((raw) => {
    const input = raw.trim();
    const key = input.toLowerCase();
    const ex = exact[key];
    if (ex) return { input, matched_name: ex.matched, ingredients: ex.ingredients, match_type: 'exact' as const };
    const fz = fuzzy[key];
    if (fz) return { input, matched_name: fz.matched, ingredients: fz.ingredients, match_type: 'fuzzy' as const };
    return { input, matched_name: input.toLowerCase(), ingredients: [], match_type: 'unknown' as const };
  });
}

const FLAG_DUPLICATE: CheckResponse['flags'][number] = {
  rule_id: 'DUP-001',
  type: 'duplicate',
  medicines: ['combiflam', 'dolo 650'],
  ingredients: ['paracetamol'],
  message: 'These medicines may share the same active ingredient. (shared ingredient: paracetamol)',
  question: 'Do I need both of these medicines?',
  why: 'These medicines share an active ingredient, so taking both can mean taking more of it than intended.',
  source: 'Own check (project team)',
  source_detail: {
    code: 'Own check',
    family: 'Project',
    section: 'Same active ingredient in more than one medicine',
    citation: 'Rule written by the project team (not from a published criterion).',
    url: '',
  },
  review_status: 'drafted',
};

const FLAG_START_F3: CheckResponse['flags'][number] = {
  rule_id: 'START-F3',
  type: 'missing',
  medicines: ['combiflam'],
  message: 'PPI with an NSAID: a medicine usually considered in this situation was not found on the list.',
  question: 'Should I be taking a medicine for this, or is there a reason I am not?',
  why: 'The criteria recommend a stomach-protecting medicine (a PPI) alongside an anti-inflammatory pain medicine (an NSAID).',
  source: 'START F3 (O\'Mahony et al., Eur Geriatr Med 2023)',
  source_detail: {
    code: 'START F3',
    family: 'START',
    section: 'Section F: Gastrointestinal system',
    citation: 'O\'Mahony D, et al. STOPP/START criteria for potentially inappropriate prescribing in older people: version 3. Eur Geriatr Med 2023;14(4):625-632.',
    url: 'https://link.springer.com/doi/10.1007/s41999-023-00777-y',
  },
  review_status: 'drafted',
};

function mockCheck(body: {
  age: number;
  medicines: string[];
  conditions: string[];
  answers: Record<string, boolean | 'unsure'>;
}): CheckResponse {
  const medicines = mockNormalize(body.medicines);
  const ingredients = new Set(medicines.flatMap((m) => m.ingredients));
  const flags: CheckResponse['flags'] = [];

  if (ingredients.has('paracetamol')) flags.push(FLAG_DUPLICATE);
  if (ingredients.has('ibuprofen') && body.age >= 65) flags.push(FLAG_START_F3);
  if (ingredients.has('aspirin') && body.answers.has_vascular_disease === false && body.age >= 65) {
    flags.push({
      rule_id: 'STOPP-C16',
      type: 'age_risk',
      medicines: medicines.filter((m) => m.ingredients.includes('aspirin')).map((m) => m.matched_name ?? m.input),
      ingredients: ['aspirin'],
      message: 'Aspirin for first-time heart disease prevention: doctors often review this in older adults.',
      question: 'Is this still the right medicine for me, given my age and health?',
      why: 'The criteria say aspirin taken only to prevent a first heart attack or stroke, in someone who has not had one, has no proven benefit.',
      source: 'STOPP v3 C16 (O\'Mahony et al., Eur Geriatr Med 2023)',
      source_detail: {
        code: 'STOPP C16',
        family: 'STOPP',
        section: 'Section C: Coagulation system',
        citation: 'O\'Mahony D, et al. STOPP/START criteria for potentially inappropriate prescribing in older people: version 3. Eur Geriatr Med 2023;14(4):625-632.',
        url: 'https://link.springer.com/doi/10.1007/s41999-023-00777-y',
      },
      review_status: 'drafted',
    });
  }

  const notAssessed: CheckResponse['not_assessed'] = [];
  const vascularAnswer = body.answers['has_vascular_disease'];
  if (vascularAnswer === undefined || vascularAnswer === 'unsure') {
    notAssessed.push({
      rule_id: 'STOPP-C16',
      reason: 'No answer to: Has the person had a heart attack, stroke, heart stent or narrowed leg arteries?',
    });
  }

  return {
    flags,
    not_assessed: notAssessed,
    unrecognised: medicines.filter((m) => m.match_type === 'unknown').map((m) => m.input),
    conditions_provided: body.conditions.length > 0,
    checks_needing_conditions: body.conditions.length === 0 ? ['STOPP-B17', 'STOPP-B19'] : [],
    prototype_notice: 'Prototype: the rules behind these flags have not yet been reviewed by a pharmacist or doctor.',
    disclaimer:
      'This is a screening aid. It does not diagnose or prescribe. Do not stop or change any medicine without talking to your doctor.',
    medicines,
  };
}

// Mock data is used ONLY when VITE_USE_MOCK=true. If the real service is unreachable we show an
// error: a medicine-safety tool must never show made-up results as if they were real.
async function withMockFallback<T>(real: () => Promise<T>, mock: () => T): Promise<T> {
  if (USE_MOCK) return mock();
  return real();
}

// The service only understands true/false. "Not sure" means "no answer", so we leave it out and the
// service lists that check as not assessed.
function cleanAnswers(answers: Record<string, boolean | 'unsure'>): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  for (const [k, v] of Object.entries(answers)) if (typeof v === 'boolean') out[k] = v;
  return out;
}

// ---- Public API ----

export async function fetchConditions(): Promise<Condition[]> {
  const data = await withMockFallback<{ conditions: Condition[] }>(
    () => request<{ conditions: Condition[] }>('/conditions'),
    () => ({ conditions: MOCK_CONDITIONS })
  );
  return data.conditions;
}

export async function normalizeMedicines(medicines: string[]): Promise<NormalizedMedicine[]> {
  const data = await withMockFallback<{ medicines: NormalizedMedicine[] }>(
    () => request<{ medicines: NormalizedMedicine[] }>('/normalize', { medicines }),
    () => ({ medicines: mockNormalize(medicines) })
  );
  return data.medicines;
}

export async function fetchQuestions(body: {
  age: number;
  medicines: string[];
  conditions: string[];
  answers: Record<string, boolean | 'unsure'>;
}): Promise<Question[]> {
  const data = await withMockFallback<{ questions: Question[] }>(
    () => request<{ questions: Question[] }>('/questions', { ...body, answers: cleanAnswers(body.answers) }),
    () => ({
      questions: body.conditions.includes('vascular_disease')
        ? [
            {
              key: 'has_vascular_disease',
              question: 'Has the person had a heart attack, stroke, heart stent or narrowed leg arteries?',
              rule_id: 'STOPP-C16',
            },
          ]
        : [],
    })
  );
  return data.questions;
}

export async function runCheck(body: {
  age: number;
  medicines: string[];
  conditions: string[];
  answers: Record<string, boolean | 'unsure'>;
}): Promise<CheckResponse> {
  return withMockFallback<CheckResponse>(
    () => request<CheckResponse>('/check', { ...body, answers: cleanAnswers(body.answers) }),
    () => mockCheck(body)
  );
}

export interface ScanDetail { name: string; ingredients: string[]; line: string; suggests: string[] }
export interface Scan { found: string[]; age: number | null; details: ScanDetail[]; brand: string | null }

export function extractMedicines(text: string): Promise<Scan> {
  return request<Scan>('/extract', { text: text.slice(0, 5000) });
}

// Directions read from photos during the current check
export const scanned = new Map<string, ScanDetail>();

export { ApiError };
