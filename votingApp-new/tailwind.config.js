/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./App.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      fontFamily: {
        /** IBM Plex Sans SemiBold — titles and section headers */
        heading: ["IBMPlexSans_600SemiBold"],
        /** IBM Plex Sans Regular — paragraphs, labels, inputs */
        body: ["IBMPlexSans_400Regular"],
        /** IBM Plex Sans Medium — CTAs and tab labels */
        button: ["IBMPlexSans_500Medium"],
        sans: ["IBMPlexSans_400Regular"],
      },
      colors: {
        primary: {
          DEFAULT: "#7134B0",
          dark: "#5a2a92",
        },
      },
    },
  },
  plugins: [],
};
