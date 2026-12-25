import { createContext, useContext, useState, type ReactNode } from 'react';

type TextScale = 'normal' | 'large' | 'xlarge';

interface TextScaleContextValue {
  scale: TextScale;
  setScale: (s: TextScale) => void;
  factor: number;
}

const FACTORS: Record<TextScale, number> = { normal: 1, large: 1.15, xlarge: 1.3 };

const TextScaleContext = createContext<TextScaleContextValue>({
  scale: 'normal',
  setScale: () => {},
  factor: 1,
});

export function TextScaleProvider({ children }: { children: ReactNode }) {
  const [scale, setScale] = useState<TextScale>('normal');
  return (
    <TextScaleContext.Provider value={{ scale, setScale, factor: FACTORS[scale] }}>
      {children}
    </TextScaleContext.Provider>
  );
}

export function useTextScale() {
  return useContext(TextScaleContext);
}

export type { TextScale };
