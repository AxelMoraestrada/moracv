import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './features/**/*.{ts,tsx}', './shared-ui/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F4F0FF', // fondo general (lila muy claro)
        surface: '#FFFFFF',
        ink: '#150A40', // texto principal (violeta casi negro del logo)
        muted: '#544C78', // texto secundario
        line: '#DBD2F3',
        deep: '#0F0630', // fondo profundo del logo
        brand: { DEFAULT: '#6A24F5', dark: '#4A15BD', light: '#A883FF' }, // morado del logo
        danger: '#B42318', // solo errores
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
