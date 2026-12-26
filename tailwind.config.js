/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          green: '#009c3b',
          yellow: '#ffdf00',
          blue: '#002776',
          dark: '#0a0f18',
          card: '#111827'
        }
      }
    },
  },
  plugins: [],
}
