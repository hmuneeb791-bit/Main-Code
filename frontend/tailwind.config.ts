import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      colors: {
        clay: {
          950: "#0f0d0b",
          900: "#1a1714",
          850: "#201e19",
          800: "#252118",
          700: "#2e2a22",
          600: "#3d3830",
          500: "#5a5248",
          400: "#7a6e63",
          300: "#a89b8c",
          200: "#c8b99e",
          100: "#e8ddd0",
          50:  "#f5efe6",
        },
        gold: {
          DEFAULT: "#c8a97e",
          light: "#dfc49a",
          dark:  "#8b6b4a",
        },
        terracotta: {
          DEFAULT: "#c47a5a",
          light: "#d9987a",
          dark:  "#8b4a30",
        },
        sage: {
          DEFAULT: "#7a9b8a",
          light: "#9abfad",
          dark:  "#4a6b5a",
        },
        success: "#6aab7a",
        warning: "#c8a340",
        danger:  "#c46a5a",
      },
      backgroundImage: {
        "clay-gradient": "linear-gradient(135deg, #1a1714 0%, #252118 50%, #1a1714 100%)",
        "gold-gradient": "linear-gradient(135deg, #c8a97e 0%, #dfc49a 50%, #8b6b4a 100%)",
        "glass-gradient": "linear-gradient(135deg, rgba(255,245,235,0.08) 0%, rgba(255,245,235,0.03) 100%)",
      },
      backdropBlur: {
        xs: "2px",
      },
      animation: {
        "fade-in": "fadeIn 0.4s ease-out",
        "slide-up": "slideUp 0.4s ease-out",
        "slide-in": "slideIn 0.3s ease-out",
        "pulse-slow": "pulse 3s infinite",
        "shimmer": "shimmer 2s infinite",
        "spin-slow": "spin 3s linear infinite",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%": { opacity: "0", transform: "translateY(20px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        slideIn: {
          "0%": { opacity: "0", transform: "translateX(-20px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      boxShadow: {
        glass: "0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,245,235,0.1)",
        "glass-lg": "0 16px 48px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,245,235,0.12)",
        "glass-sm": "0 4px 16px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,245,235,0.08)",
        "gold-glow": "0 0 20px rgba(200,169,126,0.3)",
        "gold-glow-lg": "0 0 40px rgba(200,169,126,0.4)",
      },
    },
  },
  plugins: [],
};

export default config;
