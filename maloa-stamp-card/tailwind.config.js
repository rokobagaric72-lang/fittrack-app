/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // MA'LOA – Markenfarben von maloa.com: Petrol #004443, Logo-Grün #1a483e, Gold #b3936d, Hellgrau-Mint #d8e2e2.
        ink: '#011716',
        lagoon: { 950: '#012221', 900: '#023130', 800: '#004443', 700: '#1a483e', 500: '#2e7a6e' },
        foam: '#cfe4df',
        sand: '#f4f0e8',
        gold: '#c9a87e',
      },
      fontFamily: {
        sans: [
          '-apple-system', 'BlinkMacSystemFont', '"SF Pro Display"', '"SF Pro Text"',
          '"Inter Variable"', 'Inter', 'system-ui', 'sans-serif',
        ],
      },
      letterSpacing: { brand: '0.32em' },
      transitionTimingFunction: { apple: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    },
  },
  plugins: [],
};
