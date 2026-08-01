/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["'Plus Jakarta Sans'", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
      },
      colors: {
        // Primary — Blue #2563EB (brand core)
        primary: {
          50: "#eff6ff",
          100: "#dbeafe",
          400: "#60a5fa",
          500: "#2563eb",
          600: "#1d4ed8",
          700: "#1e40af",
        },
        // Secondary — Blue #3B82F6 (lighter companion to primary, used in gradients)
        secondary: {
          50: "#eff8ff",
          100: "#dceeff",
          400: "#60b0fb",
          500: "#3b82f6",
          600: "#2f6ee0",
          700: "#2657b8",
        },
        // AI Cyan #06B6D4 — used specifically for AI feature accents (scam
        // detection, chatbot, price prediction) to visually distinguish
        // "AI-powered" moments from standard brand blue
        ai: {
          50: "#ecfeff",
          100: "#cffafe",
          400: "#22d3ee",
          500: "#06b6d4",
          600: "#0891b2",
          700: "#0e7490",
        },
        // Emerald #10B981 — success states, verified badges, "safe" signals
        accent: {
          50: "#ecfdf5",
          100: "#d1fae5",
          400: "#34d399",
          500: "#10b981",
          600: "#059669",
          700: "#047857",
        },
        // Slate — text and neutral surfaces per the new design system
        ink: {
          900: "#0f172a", // slate-900, primary text
          500: "#64748b", // slate-500, secondary text
        },
        canvas: "#f8fafc", // slate-50/F8FAFC, page background
        surface: {
          light: "rgba(255, 255, 255, 0.7)",
          dark: "rgba(17, 25, 40, 0.65)",
        },
      },
      backgroundImage: {
        "brand-gradient": "linear-gradient(135deg, #2563eb 0%, #06b6d4 100%)",
        "brand-gradient-soft": "linear-gradient(135deg, #eff6ff 0%, #ecfeff 100%)",
        "hero-glow": "radial-gradient(circle at 25% 20%, rgba(37,99,235,0.14), transparent 50%), radial-gradient(circle at 75% 65%, rgba(6,182,212,0.12), transparent 50%), radial-gradient(circle at 50% 100%, rgba(16,185,129,0.08), transparent 50%)",
      },
      backdropBlur: {
        xs: "2px",
      },
      boxShadow: {
        glass: "0 8px 32px 0 rgba(15, 23, 42, 0.1)",
        premium: "0 20px 40px -12px rgba(37, 99, 235, 0.22)",
        "premium-lg": "0 30px 60px -15px rgba(37, 99, 235, 0.28)",
        "glow-cyan": "0 10px 40px -8px rgba(6, 182, 212, 0.35)",
      },
      borderRadius: {
        xl2: "1.25rem",
        xl3: "1.75rem",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: 0, transform: "translateY(8px)" },
          "100%": { opacity: 1, transform: "translateY(0)" },
        },
        floatSlow: {
          "0%, 100%": { transform: "translateY(0px) rotate(0deg)" },
          "50%": { transform: "translateY(-14px) rotate(2deg)" },
        },
        floatSlowReverse: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(12px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        gradientMove: {
          "0%, 100%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
        },
      },
      animation: {
        fadeIn: "fadeIn 0.4s ease-out forwards",
        floatSlow: "floatSlow 6s ease-in-out infinite",
        floatSlowReverse: "floatSlowReverse 7s ease-in-out infinite",
        shimmer: "shimmer 2.5s linear infinite",
        gradientMove: "gradientMove 6s ease infinite",
      },
    },
  },
  plugins: [],
};
