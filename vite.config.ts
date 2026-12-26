import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // No runtime @jabali imports in this project; types are ambient in jabali-env.d.ts
  // IMPORTANT: Keep base "./" for subdirectory deployments and assetsDir "" (empty)
  // so CSS url() references resolve correctly relative to images at the root level.
  base: "./",
  build: {
    assetsDir: "",
  },
});
