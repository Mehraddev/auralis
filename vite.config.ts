import { defineConfig } from "vitest/config";
import { offlinePwa } from "./scripts/pwa-plugin";

export default defineConfig({
  base: "./",
  plugins: [offlinePwa()],
  server: { port: 5173, strictPort: true },
  test: { environment: "jsdom", include: ["src/**/*.test.ts"] },
});
