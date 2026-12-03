import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/**
 * Configuración de Vite.
 *
 * `base` se deja configurable con la variable VITE_BASE para poder publicar
 * el sitio en una subruta (por ejemplo GitHub Pages: VITE_BASE=/eatteam/).
 */
export default defineConfig({
  base: process.env.VITE_BASE ?? "/",
  plugins: [react()],
});
