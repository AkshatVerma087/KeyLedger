import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const BACKEND = "http://localhost:4000";

// Vite puts the stylesheet in the head, where the browser shows nothing until
// it has arrived. This moves it below the loader, so the loader shows first.
// lib/startup.js keeps the app hidden until the stylesheet is there.
const stylesheetAfterLoader = {
  name: "stylesheet-after-loader",
  apply: "build",
  transformIndexHtml: {
    order: "post",
    handler(html) {
      const link = html.match(/<link rel="stylesheet"[^>]*>/)?.[0];
      if (!link) throw new Error("No stylesheet found in index.html");
      return html
        .replace(link, "")
        .replace('<div id="root">', `${link}\n    <div id="root">`);
    },
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), stylesheetAfterLoader],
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
