import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/three/") || id.includes("node_modules/three-stdlib/")) {
            return "three-core";
          }
          if (id.includes("node_modules/@react-three/")) {
            return "r3f-ecosystem";
          }
          if (id.includes("node_modules/framer-motion/") || id.includes("node_modules/lucide-react/")) {
            return "ui-motion";
          }
          return undefined;
        },
      },
    },
  },
});
