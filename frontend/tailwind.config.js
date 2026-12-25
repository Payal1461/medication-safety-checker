/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#17284A',
        navydark: '#0F1B36',
        page: '#F2F3EC',
        card: '#E8ECE3',
        cardborder: '#C5CCBD',
        secondary: '#465160',
        copper: '#B5471A',
        copperdark: '#93380F',
        flaginteraction: '#A8321B',
        flagduplicate: '#2E5AA8',
        flagreview: '#8A5A00',
        flagmissing: '#5B4B9A',
      },
      fontFamily: {
        body: ['"Lexend"', 'Arial', 'sans-serif'],
        heading: ['"Newsreader"', 'Georgia', 'serif'],
      },
      fontSize: {
        tiny: ['1.125rem', { lineHeight: '1.6' }],
        body: ['1.25rem', { lineHeight: '1.6' }],
        label: ['1.375rem', { lineHeight: '1.6' }],
        h2: ['2.125rem', { lineHeight: '1.25' }],
        h1: ['2.625rem', { lineHeight: '1.2' }],
      },
      borderRadius: {
        lg: '16px',
        xl: '24px',
      },
    },
  },
  plugins: [],
};
