/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        bg: 'var(--dm-bg)',
        sidebar: 'var(--dm-sidebar)',
        card: 'var(--dm-card)',
        surface: 'var(--dm-surface)',
        accent: 'var(--dm-accent)',
        primary: {
          DEFAULT: 'var(--dm-primary)',
          hover: 'var(--dm-primary-hover)',
          soft: 'var(--dm-primary-soft)',
        },
        text: {
          DEFAULT: 'var(--dm-text)',
          secondary: 'var(--dm-text-secondary)',
          muted: 'var(--dm-text-muted)',
        },
        border: {
          DEFAULT: 'var(--dm-border)',
          strong: 'var(--dm-border-strong)',
        },
        status: {
          success: 'var(--dm-success)',
          'success-soft': 'var(--dm-success-soft)',
          warning: 'var(--dm-warning)',
          'warning-soft': 'var(--dm-warning-soft)',
          danger: 'var(--dm-danger)',
          'danger-soft': 'var(--dm-danger-soft)',
        },
      },
      borderRadius: {
        sm: '6px',
        md: '8px',
        lg: '10px',
        xl: '12px',
      },
      boxShadow: {
        subtle: 'var(--dm-shadow-subtle)',
        card: 'var(--dm-shadow-card)',
        popover: 'var(--dm-shadow-popover)',
      },
      spacing: {
        sidebar: '240px',
        'sidebar-collapsed': '72px',
        topbar: '60px',
      },
    },
  },
  plugins: [],
};
