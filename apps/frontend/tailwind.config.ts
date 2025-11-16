import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#5b8dff",
          foreground: "#f4f7ff"
        },
        surface: {
          DEFAULT: "#0f172a",
          muted: "#1e293b",
          accent: "#312e81"
        }
      },
      boxShadow: {
        card: "0 20px 45px rgba(15, 23, 42, 0.55)"
      }
    }
  },
  plugins: []
};

export default config;
