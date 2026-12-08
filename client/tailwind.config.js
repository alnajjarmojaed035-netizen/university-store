/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#061224',
          900: '#0B1D3A',
          800: '#132B52',
          700: '#1A3E75',
          600: '#1A56A0',
        },
      },
      fontFamily: {
        cairo: ['Cairo', 'Tahoma', 'sans-serif'],
      },
    },
  },
  plugins: [],
};