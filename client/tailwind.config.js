/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      colors: {
        navy: {
          50: '#eef2f9',
          100: '#d8e1f0',
          200: '#b3c5e1',
          700: '#1e3a5f',
          800: '#15294a',
          900: '#0f1f3a',
          950: '#0a1529',
        },
        royal: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          500: '#2563eb',
          600: '#1d4ed8',
          700: '#1e40af',
          800: '#1e3a8a',
        },
      },
      boxShadow: {
        card: '0 1px 3px rgba(15, 31, 58, 0.06), 0 1px 2px rgba(15, 31, 58, 0.04)',
        elevated: '0 10px 25px -5px rgba(15, 31, 58, 0.08), 0 4px 10px -6px rgba(15, 31, 58, 0.04)',
      },
    },
  },
  plugins: [],
};
