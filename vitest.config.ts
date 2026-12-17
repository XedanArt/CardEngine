import { defineConfig } from "vitest/config";

// Config Vitest dédiée : les tests vivent dans tests/ à la racine,
// indépendamment du root Vite (src/renderer) utilisé pour l'app.
export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
  },
});