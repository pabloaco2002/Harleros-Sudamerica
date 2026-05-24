/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        harley: {
          orange: '#F25C05',
          'orange-bright': '#FF5A00',
          'orange-dark': '#B34000',
          dark: '#0A0A0B',
          'dark-card': '#121214',
          'dark-input': '#1E1E22',
          gray: '#2C2C32',
          silver: '#A0AEC0',
          chrome: '#E2E8F0',
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        display: ['Outfit', 'Montserrat', 'sans-serif'],
      },
      boxShadow: {
        'glow-orange': '0 0 15px rgba(242, 92, 5, 0.45)',
        'glow-orange-lg': '0 0 25px rgba(242, 92, 5, 0.6)',
        'glow-chrome': '0 0 15px rgba(226, 232, 240, 0.25)',
      },
      backgroundImage: {
        'leather-pattern': "radial-gradient(circle, #1a1a1a 10%, transparent 11%)",
      }
    },
  },
  plugins: [],
}
