import type { Config } from 'tailwindcss'

export default {
  content: ['./src/**/*.{ts,tsx,html}'],
  theme: {
    extend: {
      colors: {
        bg: {
          DEFAULT: 'var(--bg)',
          deep: 'var(--bg-deep)'
        },
        surface: {
          DEFAULT: 'var(--surface)',
          2: 'var(--surface-2)',
          3: 'var(--surface-3)'
        },
        border: {
          DEFAULT: 'var(--border)',
          strong: 'var(--border-strong)'
        },
        text: {
          DEFAULT: 'var(--text)',
          dim: 'var(--text-dim)',
          mute: 'var(--text-mute)'
        },
        accent: {
          DEFAULT: 'rgb(var(--accent-rgb) / <alpha-value>)',
          glow: 'var(--accent-glow)',
          2: 'rgb(var(--accent-2-rgb) / <alpha-value>)'
        },
        danger: 'rgb(var(--danger-rgb) / <alpha-value>)',
        warn: 'rgb(var(--warn-rgb) / <alpha-value>)',
        ok: 'rgb(var(--ok-rgb) / <alpha-value>)'
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
        serif: ['Lora', 'Georgia', 'serif'],
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        ar: ['Cairo', 'Tajawal', 'Amiri', 'sans-serif']
      },
      boxShadow: {
        glow: '0 0 0 1px var(--accent-glow), 0 8px 32px -12px var(--accent-glow)',
        soft: '0 8px 32px -12px rgba(0,0,0,0.5)',
        'inner-glow': 'inset 0 0 0 1px rgba(255,255,255,0.04)'
      },
      backdropBlur: {
        xs: '2px'
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' }
        },
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' }
        }
      },
      animation: {
        shimmer: 'shimmer 2.5s linear infinite',
        fadeIn: 'fadeIn 200ms ease-out'
      }
    }
  },
  plugins: []
} satisfies Config
