/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        tie: {
          forest: '#0C310A',
          forestHover: '#164513',
          lime: '#CBE282',
          canvas: '#F6F4EC',
          surface: '#FFFFFF',
          warm: '#FAF8F1',
          border: '#E5E0D5',
          ink: '#182218',
          muted: '#5C655B',
          accent: '#2F5D28',
        },
      },
    },
  },
  plugins: [],
};
