import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react-swc";
import path from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    // Next resolves this marker in its own build; Vitest has no Next compiler.
    // Keep the alias test-only; production server/client boundaries stay intact.
    alias: { "server-only": path.resolve(__dirname, "./src/test/server-only.ts") },
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});
