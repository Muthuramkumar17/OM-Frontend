/**
 * @file vite.config.js
 * @description Vite React app with a dev proxy to the DC backend.
 */
import { tmpdir } from "node:os";
import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const viteCacheDir = path.join(
  process.env.LOCALAPPDATA || tmpdir(),
  "DC-Frontend-main",
  "vite",
);

export default defineConfig({
  plugins: [react()],
  cacheDir: viteCacheDir,
  appType: "spa",
  optimizeDeps: {
    // Scan lazy-loaded routes up front so their MUI imports do not trigger
    // dependency re-optimization when the user navigates to them.
    entries: ["src/**/*.{js,jsx}"],
    include: ["@mui/material", "@mui/icons-material/CloseRounded"],
  },
  build: {
    chunkSizeWarningLimit: 600,
  },
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true,
      },
    },
  },
});
