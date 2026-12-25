import { createContext, useContext } from 'react';

export interface Page {
  name: string;
  path: string;
  nav?: boolean;
}

export const PAGES: Page[] = [
  { name: 'Check medicines', path: '/', nav: true },
  { name: 'How it works', path: '/how-it-works', nav: true },
  { name: 'Sources', path: '/sources', nav: true },
  { name: 'About', path: '/about', nav: true },
  { name: 'Privacy', path: '/privacy' },
];

interface NavContextValue {
  path: string;
  navigate: (to: string) => void;
}

export const NavContext = createContext<NavContextValue>({
  path: '/',
  navigate: () => {},
});

export function useNav() {
  return useContext(NavContext);
}
