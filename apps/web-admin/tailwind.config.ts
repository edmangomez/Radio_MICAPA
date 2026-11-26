import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        micapa: {
          navy: "#0B1426",
          blue: "#0055A4",
          amber: "#F59E0B",
          cream: "#FDFBF7"
        }
      }
    }
  },
  plugins: []
};

export default config;
