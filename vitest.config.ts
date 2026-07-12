import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Vitest doesn't read tsconfig `paths` automatically, so we mirror the
// "@/*" → "src/*" alias here so tests can import via "@/…" like the app does.
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
