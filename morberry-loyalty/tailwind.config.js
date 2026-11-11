/**
 * MORBERRY design tokens.
 *   plum      Deep Berry Purple → Royal Purple (brand #6C3B9B = plum-500)
 *   mist      Soft Lavender / Light Lilac surfaces
 *   ivory     Warm Off-White page background
 *   champagne Gold & champagne accents (rewards only)
 * Radii: card 28 · panel 24 · tile 20 · control 14 · pill full
 */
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
          300: '#b896d9',
        },
        mist: {
          50: '#fdfaff',
          100: '#f5eefa',
          200: '#eadcf5',
          300: '#d9c2ec',
          400: '#c4a5dd',
        },
        ivory: '#fbf8f4',
        lilac: '#d9a3e6',
        champagne: {
          100: '#f6ecd6',
          200: '#ecdcb6',
          300: '#e2c993',
          400: '#d4b26a',
          500: '#b8924a',
        },
      },
      fontFamily: {
        display: ['"Playfair Display Variable"', '"Playfair Display"', 'ui-serif', 'Georgia', 'serif'],
        logo: ['"Anton"', '"Arial Narrow"', 'Impact', 'sans-serif'],
        sans: ['"Geist Variable"', '"Geist"', '-apple-system', 'BlinkMacSystemFont', 'system-ui', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
      borderRadius: {
        card: '28px',
        panel: '24px',
        tile: '20px',
        control: '14px',
      },
      boxShadow: {
        card: '0 1px 0 rgba(255,255,255,0.28) inset, 0 32px 64px -28px rgba(26,16,36,0.6), 0 14px 28px -16px rgba(26,16,36,0.4)',
        glass: '0 1px 0 rgba(255,255,255,0.7) inset, 0 18px 36px -24px rgba(38,18,60,0.28), 0 2px 6px -3px rgba(38,18,60,0.08)',
        soft: '0 1px 2px rgba(26,16,36,0.04), 0 8px 24px -14px rgba(38,18,60,0.18)',
        lift: '0 2px 4px rgba(26,16,36,0.05), 0 18px 40px -20px rgba(38,18,60,0.35)',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        stampPop: {
          '0%': { opacity: '0', transform: 'scale(1.7) rotate(-16deg)' },
          '55%': { opacity: '1', transform: 'scale(0.93) rotate(3deg)' },
          '78%': { transform: 'scale(1.03) rotate(-1deg)' },
          '100%': { opacity: '1', transform: 'scale(1) rotate(0deg)' },
        },
        ripple: {
          '0%': { opacity: '0.6', transform: 'scale(0.7)' },
          '100%': { opacity: '0', transform: 'scale(1.8)' },
        },
        flash: {
          '0%': { opacity: '0' },
          '30%': { opacity: '1' },
          '100%': { opacity: '0' },
        },
        cardPulse: {
          '0%': { transform: 'scale(1)' },
          '35%': { transform: 'scale(1.012)' },
          '100%': { transform: 'scale(1)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        sheen: {
          '0%': { transform: 'translateX(-120%) skewX(-18deg)' },
          '100%': { transform: 'translateX(320%) skewX(-18deg)' },
        },
        toastIn: {
          '0%': { opacity: '0', transform: 'translateY(-24px) scale(0.96)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        toastOut: {
          '0%': { opacity: '1', transform: 'translateY(0) scale(1)' },
          '100%': { opacity: '0', transform: 'translateY(-16px) scale(0.97)' },
        },
        confetti: {
          '0%': { opacity: '1', transform: 'translate3d(0,0,0) rotate(0deg)' },
          '100%': { opacity: '0', transform: 'translate3d(var(--dx), var(--dy), 0) rotate(var(--rot))' },
        },
        shimmer: {
          '0%': { backgroundPosition: '150% 0' },
          '100%': { backgroundPosition: '-50% 0' },
        },
        checkPop: {
          '0%': { opacity: '0', transform: 'scale(0.5)' },
          '60%': { opacity: '1', transform: 'scale(1.08)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      },
      animation: {
        'fade-up': 'fadeUp 0.7s cubic-bezier(0.22,1,0.36,1) both',
        'stamp-pop': 'stampPop 0.75s cubic-bezier(0.34,1.4,0.64,1) both',
        ripple: 'ripple 0.9s ease-out both',
        flash: 'flash 0.9s ease-out both',
        'card-pulse': 'cardPulse 0.6s cubic-bezier(0.22,1,0.36,1)',
        float: 'float 6s ease-in-out infinite',
        sheen: 'sheen 1.8s cubic-bezier(0.4,0,0.2,1) both',
        'toast-in': 'toastIn 0.45s cubic-bezier(0.22,1,0.36,1) both',
        'toast-out': 'toastOut 0.3s ease-in both',
        confetti: 'confetti 1.6s cubic-bezier(0.2,0.7,0.3,1) both',
        shimmer: 'shimmer 1.6s linear infinite',
        'check-pop': 'checkPop 0.45s cubic-bezier(0.34,1.4,0.64,1) both',
      },
    },
  },
  plugins: [],
};
