/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
    './game/**/*.{js,ts,jsx,tsx}',
    './entities/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      // Giữ nguyên các phần mở rộng nếu có
    },
  },
  plugins: [],
};
