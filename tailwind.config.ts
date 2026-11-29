import type { Config } from "tailwindcss";
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: { extend: { colors: { brand: { DEFAULT: "#EA580C", dark: "#C2410C" }, accent: "#F59E0B", ink: "#1F2937", cream: "#FFFDF9" } } },
  plugins: [],
} satisfies Config;
