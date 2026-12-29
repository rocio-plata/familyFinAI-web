// vite.config.ts
import { readFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// las cabeceras se declaran una sola vez, en render.yaml
const securityHeaders = Object.fromEntries(
  [
    ...readFileSync(new URL("./render.yaml", import.meta.url), "utf8").matchAll(
      /name: ([\w-]+-[\w-]+)\n\s+value: "?([^"\n]+)"?/g,
    ),
  ].map(([, name, value]) => [name, value]),
);

export default defineConfig({
  preview: { headers: securityHeaders },
  plugins: [react()],
  // como la reescritura de Render: la API en el mismo origen que la web
  server: {
    proxy: {
      "/api": {
        target: process.env.API_PROXY_TARGET ?? "http://localhost:3000",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["src/test-setup.ts"],
  },
});
