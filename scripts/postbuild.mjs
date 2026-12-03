/**
 * Paso posterior al build (lo ejecuta `npm run build` automáticamente).
 *
 * Copia index.html como 404.html para que GitHub Pages, que no permite
 * reescrituras, sirva la aplicación también en rutas profundas como
 * /receta/pasta-carbonara. El router del lado del cliente hace el resto.
 */
import { copyFileSync, existsSync } from "node:fs";

const ORIGEN = "dist/index.html";
const DESTINO = "dist/404.html";

if (!existsSync(ORIGEN)) {
  console.error("[postbuild] No se encontró dist/index.html. ¿Falló el build?");
  process.exit(1);
}

copyFileSync(ORIGEN, DESTINO);
console.log("[postbuild] dist/index.html copiado a dist/404.html (fallback SPA).");
