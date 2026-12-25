# Medication Safety Checker - web interface

React + Vite + TypeScript + Tailwind. Designed with Bolt, then wired to the real API.

```bash
cp .env.example .env     # VITE_API_URL points to the backend
npm install
npm run dev              # http://localhost:5173  (start the backend first)
```

- The app never shows sample data unless `VITE_USE_MOCK=true`. If the backend is unreachable it shows an error.
- "Not sure" answers are not sent; the backend lists those checks as "not assessed".
- Text size buttons: A (normal), A+ (large, 115%), A++ (extra large, 130%).
