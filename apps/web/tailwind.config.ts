import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        paper: '#F7F6F0',
        surface: '#FFFFFF',
        'surface-muted': '#F0EFE8',
        ink: '#263B32',
        'ink-soft': '#52645A',
        muted: '#858B80',
        line: '#E5E3D9',
        forest: '#354F42',
        'forest-hover': '#293F35',
        terracotta: '#C8795D',
        sage: '#DCE6D9',
        cream: '#EEE9DA',
      },
      fontFamily: {
        sans: ['var(--font-geist-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-geist-mono)', 'monospace'],
      },
      borderRadius: {
        control: '10px',
        card: '16px',
        feature: '22px',
      },
      boxShadow: {
        soft: '0 8px 28px rgba(38, 59, 50, 0.06)',
        floating: '0 16px 44px rgba(38, 59, 50, 0.10)',
      },
      maxWidth: {
        content: '1240px',
      },
    },
  },
  plugins: [],
};

export default config;
