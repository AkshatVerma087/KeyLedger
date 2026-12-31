import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const BACKEND = "http://localhost:4000";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Fail if 5173 is busy. On another port the backend's origin check
    // would refuse every login.
    strictPort: true,
    // The browser's Origin header is passed on unchanged.
    proxy: {
      "/api": BACKEND,
      "/v1": BACKEND,
    },
  },
});
