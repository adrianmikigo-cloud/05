import { defineConfig } from "vite";
import { execSync } from "node:child_process";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// BASE jest wstrzykiwane przez workflow Pages (`BASE=/05/ATLAS/`).
// Lokalnie / bez zmiennej aplikacja działa pod katalogiem głównym.
const env = (globalThis as unknown as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
const base = env.BASE || "/";

function gitSha(): string {
  if (env.GITHUB_SHA) return env.GITHUB_SHA.slice(0, 7);
  try {
    return execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return "local";
  }
}

export default defineConfig({
  base,
  define: {
    // Znacznik budowy widoczny w konsoli i w stopce — pozwala potwierdzić,
    // że przeglądarka nie trzyma starej wersji z cache.
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
    __BUILD_SHA__: JSON.stringify(gitSha()),
  },
  build: {
    outDir: "dist",
    chunkSizeWarningLimit: 1200,
  },
  plugins: [react(), tailwindcss()],
});
