/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#4F8EF7",
        active: "#2EC4B6",
        background: "#0A0F1E",
        surface: "#131D35",
        "card-border": "rgba(255, 255, 255, 0.07)",
        danger: "#E24B4A",
        warning: "#F5A623",
        health: "#7B5EA7"
      },
      fontFamily: {
        display: ['Space Grotesk', 'sans-serif'],
        body: ['DM Sans', 'sans-serif']
      }
    },
  },
  plugins: [],
}
