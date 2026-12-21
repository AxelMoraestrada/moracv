import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './features/**/*.{ts,tsx}', './shared-ui/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F2F4F8', // fondo general (papel frío)
        surface: '#FFFFFF',
        ink: '#14213D', // texto principal
        muted: '#566074', // texto secundario (contraste AA sobre paper)
        line: '#D5DAE3',
        crimson: { DEFAULT: '#9B1B30', dark: '#7A1526' }, // acento único (carmesí Harvard)
        ok: '#2F6B4F',
      },
      fontFamily: {
        serif: ['"Source Serif 4 Variable"', 'Georgia', 'serif'],
        sans: ['"Public Sans Variable"', 'system-ui', 'Segoe UI', 'Arial', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
export default config;
