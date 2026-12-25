/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        cream: "rgb(var(--theme-cream, 255 249 240) / <alpha-value>)",
        ink: "rgb(var(--color-ink, 41 74 96) / <alpha-value>)",
        leaf: "rgb(var(--theme-leaf, 101 168 120) / <alpha-value>)",
        forest: "rgb(var(--theme-forest, 23 63 48) / <alpha-value>)",
        sage: "rgb(var(--theme-sage, 169 197 169) / <alpha-value>)",
        muted: "rgb(var(--color-muted, 83 107 115) / <alpha-value>)",
        mist: "#557186",
        placeholder: "#718897",
        sprout: "rgb(var(--theme-sprout, 44 122 75) / <alpha-value>)",
      },
      fontFamily: {
        display: ["Nunito_800ExtraBold"],
        brand: ["Nunito_700Bold"],
        soft: ["Nunito_500Medium"],
        body: ["Nunito_500Medium"],
        strong: ["Nunito_700Bold"],
      },
    },
  },
  plugins: [],
};