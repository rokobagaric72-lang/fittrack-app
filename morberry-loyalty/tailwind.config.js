/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        plum: {
          950: '#120a1a',
          900: '#1a1024',
          800: '#2b1a3d',
          700: '#40265a',
          600: '#5e3a7c',
          500: '#6c3b9b',
          400: '#9163b8',
          300: '#c187c3',
        },
        mist: {
          50: '#fdfaff',
          100: '#f5eefa',
          200: '#eadcf5',
          300: '#d9c2ec',
          400: '#c4a5dd',
        },
        lilac: '#d9a3e6',
        sun: '#eddb8d',
      },
      fontFamily: {
        display: ['"Playfair Display Variable"', '"Playfair Display"', 'ui-serif', 'Georgia', 'serif'],
        logo: ['"Anton"', '"Arial Narrow"', 'Impact', 'sans-serif'],
        sans: ['"Geist Variable"', '"Geist"', '-apple-system', 'BlinkMacSystemFont', 'system-ui', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 0 rgba(255,255,255,0.35) inset, 0 30px 60px -20px rgba(26,16,36,0.55), 0 12px 24px -12px rgba(26,16,36,0.35)',
        glass: '0 1px 0 rgba(255,255,255,0.6) inset, 0 10px 30px -12px rgba(26,16,36,0.25)',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        stampPop: {
          '0%': { opacity: '0', transform: 'scale(1.8) rotate(-18deg)' },
          '55%': { opacity: '1', transform: 'scale(0.92) rotate(4deg)' },
          '75%': { transform: 'scale(1.04) rotate(-1deg)' },
          '100%': { opacity: '1', transform: 'scale(1) rotate(0deg)' },
        },
        ripple: {
          '0%': { opacity: '0.55', transform: 'scale(0.6)' },
          '100%': { opacity: '0', transform: 'scale(1.9)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        sheen: {
          '0%': { transform: 'translateX(-120%) skewX(-18deg)' },
          '100%': { transform: 'translateX(220%) skewX(-18deg)' },
        },
        glow: {
          '0%, 100%': { opacity: '0.55' },
          '50%': { opacity: '0.9' },
        },
      },
      animation: {
        'fade-up': 'fadeUp 0.8s cubic-bezier(0.22,1,0.36,1) both',
        'stamp-pop': 'stampPop 0.9s cubic-bezier(0.34,1.4,0.64,1) both',
        ripple: 'ripple 1.1s ease-out both',
        float: 'float 6s ease-in-out infinite',
        sheen: 'sheen 2.4s cubic-bezier(0.4,0,0.2,1) 1.2s both',
        glow: 'glow 3.5s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
