import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    coverage: {
      include: ["src/**/*.ts"],
      reporter: ["text-summary"],
      thresholds: { statements: 78, branches: 59, functions: 65, lines: 79 },
    },
  },
});
