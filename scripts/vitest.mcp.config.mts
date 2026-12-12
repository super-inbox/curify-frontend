import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
export default defineConfig({
  root, resolve: { alias: { "@": root } }, esbuild: { jsx: "automatic" },
  test: { environment: "jsdom", include: ["lib/__tests__/asl-mcp.test.tsx", "lib/__tests__/packaging-mcp.test.tsx"] },
});
