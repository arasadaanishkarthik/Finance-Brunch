import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

const base = process.env.VITE_BASE || '/';

// Vite does not prefix public-folder paths written as strings in source code, so
// "/images/..." would 404 when the site is hosted under a subpath such as GitHub Pages.
const publicPathsUnderBase = (): Plugin => ({
  name: 'public-paths-under-base',
  enforce: 'pre',
  transform(code, id) {
    if (base === '/' || !/\/src\/.*\.(ts|tsx)$/.test(id)) return;
    return { code: code.replace(/(["'`])\/(images|assets|lovable-uploads)\//g, `$1${base}$2/`), map: null };
  },
});

export default defineConfig(() => ({
  base,
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    publicPathsUnderBase(),
    react(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
