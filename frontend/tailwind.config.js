/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        arcade: ['"Press Start 2P"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
        display: ['"Orbitron"', '"Chakra Petch"', 'system-ui', 'sans-serif'],
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        arcade: {
          bg: '#090b1a',
          panel: '#121633',
          border: '#2c3575',
          cyan: '#00e5ff',
          pink: '#ff2e63',
          gold: '#ffb703',
          lime: '#b8ff00',
          purple: '#aa00ff',
        },
      },
      boxShadow: {
        neonCyan: '0 0 18px rgba(0, 229, 255, 0.45)',
        neonPink: '0 0 18px rgba(255, 46, 99, 0.45)',
        neonGold: '0 0 22px rgba(255, 183, 3, 0.5)',
      },
    },
  },
  plugins: [],
};
