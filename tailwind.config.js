/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        cairo: ['Cairo', 'sans-serif'],
      },
      colors: {
        arena: {
          bg: '#070b14',
          surface: '#0e1627',
          card: '#131d33',
          gold: '#fbbf24',
          cyan: '#22d3ee',
        },
      },
      boxShadow: {
        glowGold: '0 0 30px rgba(251, 191, 36, 0.22)',
        glowCyan: '0 0 28px rgba(34, 211, 238, 0.2)',
      },
    },
  },
  plugins: [],
};
