import { createContext, useContext, useState, type ReactNode } from 'react';
import type { CheckResponse } from '@/types';

interface ReportContextValue {
  report: CheckResponse | null;
  setReport: (r: CheckResponse | null) => void;
}

const ReportContext = createContext<ReportContextValue>({
  report: null,
  setReport: () => {},
});

export function ReportProvider({ children }: { children: ReactNode }) {
  const [report, setReport] = useState<CheckResponse | null>(null);
  return <ReportContext.Provider value={{ report, setReport }}>{children}</ReportContext.Provider>;
}

export function useReport() {
  return useContext(ReportContext);
}
