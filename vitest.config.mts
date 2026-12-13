import { defineConfig } from "vitest/config";

// Unit tests cover server actions and utilities only (no component tests), so tests run in Node.
export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    alias: {
      "@/": new URL("./src/", import.meta.url).pathname,
    },
    clearMocks: true,
    restoreMocks: true,
  },
});
