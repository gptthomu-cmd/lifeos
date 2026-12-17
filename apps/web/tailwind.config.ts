import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: "#0D0F12",
          secondary: "#15191E",
          card: "#1B2027",
        },
        accent: {
          cyan: "#22D3EE",
          teal: "#14B8A6",
          gold: "#D6B56D",
        },
        text: {
          primary: "#F4F7FA",
          secondary: "#9AA6B2",
        },
        border: {
          subtle: "#29313A",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
