/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // MA'LOA – reduzierte Palette: tiefe Lagune, Meeresschaum, Sand, ein warmer Akzent.
        ink: '#041816',
        lagoon: { 950: '#05201e', 900: '#082c29', 800: '#0c3d39', 700: '#12554f', 500: '#1f8a7d' },
        foam: '#a8e3d4',
        sand: '#f5ecdd',
        coral: '#ff8f6e',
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
