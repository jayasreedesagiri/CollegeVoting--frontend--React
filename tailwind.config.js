/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        primary: {
          50: '#eef2ff',
          100: '#e0e7ff',
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
          900: '#312e81',
        },
      },
      animation: {
        'gradient-shift': 'gradient-shift 15s ease infinite',
        'shimmer': 'shimmer 1.5s infinite',
        'winner-glow': 'winner-glow 2s ease-in-out infinite alternate',
        'winner-shine': 'winner-shine 3s linear infinite',
        'progress-shine': 'progress-shine 2s linear infinite',
        'subtle-pulse': 'subtle-pulse 3s ease-in-out infinite',
        'pulse-glow': 'pulse-glow 2s infinite',
        'loading-dots': 'loading-dots 1.4s infinite ease-in-out',
        'shake': 'shake 0.5s ease-in-out',
        'fadeIn': 'fadeIn 0.6s cubic-bezier(0.33, 1, 0.68, 1)',
        'slideInLeft': 'slideInLeft 0.5s cubic-bezier(0.33, 1, 0.68, 1)',
        'slideInRight': 'slideInRight 0.5s cubic-bezier(0.33, 1, 0.68, 1)',
        'scaleIn': 'scaleIn 0.4s cubic-bezier(0.33, 1, 0.68, 1)',
      },
      keyframes: {
        'gradient-shift': {
          '0%': { 'background-position': '0% 50%' },
          '50%': { 'background-position': '100% 50%' },
          '100%': { 'background-position': '0% 50%' },
        },
        shimmer: {
          '0%': { 'background-position': '-200px 0' },
          '100%': { 'background-position': 'calc(200px + 100%) 0' },
        },
        'winner-glow': {
          '0%': { 'box-shadow': '0 25px 50px -12px rgb(0 0 0 / 0.25)' },
          '100%': { 'box-shadow': '0 25px 50px -12px rgba(251, 191, 36, 0.4)' },
        },
        'winner-shine': {
          '0%': { transform: 'translateX(-100%) translateY(-100%) rotate(45deg)' },
          '100%': { transform: 'translateX(100%) translateY(100%) rotate(45deg)' },
        },
        'progress-shine': {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
        'subtle-pulse': {
          '0%, 100%': { 'box-shadow': '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)' },
          '50%': { 'box-shadow': '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)' },
        },
        'pulse-glow': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.7' },
        },
        'loading-dots': {
          '0%, 80%, 100%': { transform: 'scale(0)', opacity: '0.5' },
          '40%': { transform: 'scale(1)', opacity: '1' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '10%, 30%, 50%, 70%, 90%': { transform: 'translateX(-2px)' },
          '20%, 40%, 60%, 80%': { transform: 'translateX(2px)' },
        },
        fadeIn: {
          from: { opacity: '0', transform: 'translateY(20px) scale(0.95)' },
          to: { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        slideInLeft: {
          from: { opacity: '0', transform: 'translateX(-30px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
        slideInRight: {
          from: { opacity: '0', transform: 'translateX(30px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
        scaleIn: {
          from: { opacity: '0', transform: 'scale(0.9)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
      boxShadow: {
        'glass': '0 8px 32px 0 rgba(31, 38, 135, 0.37)',
        'glow': '0 0 20px rgba(99, 102, 241, 0.3)',
        'glow-lg': '0 0 40px rgba(99, 102, 241, 0.4)',
      },
    },
  },
  plugins: [],
}