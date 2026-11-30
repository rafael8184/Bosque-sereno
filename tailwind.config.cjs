/** @type {import('tailwindcss').Config} */
const c = (name) => `rgb(var(--${name}) / <alpha-value>)`;
module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        bg: c('bg'),
        surface: c('surface'),
        surface2: c('surface-2'),
        line: c('line'),
        ink: c('ink'),
        muted: c('muted'),
        faint: c('faint'),
        moss: c('moss'),
        mossdeep: c('moss-deep'),
        earth: c('earth'),
        sky: c('sky'),
        sos: c('sos'),
        sosink: c('sos-ink'),
        mist: c('mist'),
      },
      fontFamily: {
        sans: ['"Nunito Variable"', '"Segoe UI"', 'system-ui', 'sans-serif'],
        serif: ['"Lora Variable"', 'Georgia', 'serif'],
      },
      borderRadius: {
        xl2: '1.25rem',
      },
      boxShadow: {
        soft: '0 8px 30px -12px rgb(0 0 0 / 0.35)',
        glow: '0 0 0 4px rgb(var(--moss) / 0.18)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        'pop': {
          '0%': { transform: 'scale(0.6)', opacity: '0' },
          '60%': { transform: 'scale(1.08)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        'pulse-soft': {
          '0%, 100%': { boxShadow: '0 0 0 0 rgb(var(--sos) / 0.45)' },
          '50%': { boxShadow: '0 0 0 14px rgb(var(--sos) / 0)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 380ms cubic-bezier(.2,.8,.2,1) both',
        'fade-in': 'fade-in 300ms ease-out both',
        'pop': 'pop 520ms cubic-bezier(.2,.8,.2,1) both',
        'pulse-soft': 'pulse-soft 2.8s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
