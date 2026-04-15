/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
        },
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
      animation: {
        'fade-in':  'fadeIn .25s ease',
        'slide-up': 'slideUp .3s ease',
      },
      keyframes: {
        fadeIn:  { from: { opacity: 0 },           to: { opacity: 1 } },
        slideUp: { from: { transform: 'translateY(16px)', opacity: 0 },
                   to:   { transform: 'translateY(0)',    opacity: 1 } },
      },
    },
  },
  plugins: [],
};
