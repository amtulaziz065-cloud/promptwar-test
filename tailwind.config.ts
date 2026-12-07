import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
      },
      colors: {
        brand: {
          50: 'var(--mm-brand-50)',
          100: 'var(--mm-brand-100)',
          300: 'var(--mm-brand-300)',
          400: 'var(--mm-brand-400)',
          500: 'var(--mm-brand-500)',
          600: 'var(--mm-brand-600)',
        },
        emerald: {
          400: 'var(--mm-emerald-400)',
          500: 'var(--mm-emerald-500)',
          600: 'var(--mm-emerald-600)',
        },
        surface: {
          canvas: 'var(--mm-bg-canvas)',
          sidebar: 'var(--mm-bg-sidebar)',
          card: 'var(--mm-bg-card)',
          'card-hover': 'var(--mm-bg-card-hover)',
          elevated: 'var(--mm-bg-elevated)',
          input: 'var(--mm-bg-input)',
          overlay: 'var(--mm-bg-overlay)',
        },
        ink: {
          primary: 'var(--mm-text-primary)',
          secondary: 'var(--mm-text-secondary)',
          muted: 'var(--mm-text-muted)',
          'on-brand': 'var(--mm-text-on-brand)',
        },
        line: {
          subtle: 'var(--mm-border-subtle)',
          DEFAULT: 'var(--mm-border-default)',
          strong: 'var(--mm-border-strong)',
          brand: 'var(--mm-border-brand)',
        },
        status: {
          success: 'var(--mm-success)',
          'success-soft': 'var(--mm-success-soft)',
          warning: 'var(--mm-warning)',
          'warning-soft': 'var(--mm-warning-soft)',
          danger: 'var(--mm-danger)',
          'danger-soft': 'var(--mm-danger-soft)',
          info: 'var(--mm-info)',
          'info-soft': 'var(--mm-info-soft)',
          ai: 'var(--mm-ai)',
          'ai-soft': 'var(--mm-ai-soft)',
        },
      },
      borderRadius: {
        sm: 'var(--mm-radius-sm)',
        md: 'var(--mm-radius-md)',
        lg: 'var(--mm-radius-lg)',
        xl: 'var(--mm-radius-xl)',
      },
      boxShadow: {
        card: 'var(--mm-shadow-card)',
        modal: 'var(--mm-shadow-modal)',
        glow: 'var(--mm-shadow-glow)',
      },
    },
  },
  plugins: [],
};

export default config;
