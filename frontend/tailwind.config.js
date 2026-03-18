/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg:      '#080c14',
        surface: '#0d1421',
        card:    '#111827',
        border:  '#1e2d4a',
        accent:  '#00d4ff',
        red:     '#ff3b3b',
        orange:  '#ff8c00',
        yellow:  '#ffd600',
        green:   '#00ff88',
        muted:   '#6b7a99',
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', 'monospace'],
        sans: ['"DM Sans"', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
