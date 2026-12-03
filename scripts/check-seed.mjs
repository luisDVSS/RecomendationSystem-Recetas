/**
 * Script de validación del seed (recetas y usuarios simulados).
 * Verifica las reglas obligatorias de la Tarea 12:
 * - Mínimo 55 recetas con campos completos, imágenes únicas y categorías válidas
 * - Regla de consistencia: la categoría "Rápida" requiere tiempoMin <= 25
 * - Mínimo 12 usuarios simulados
 * - Cada usuario con 15 a 25 calificaciones entre 1 y 5, sobre IDs existentes
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const recipesPath = resolve(process.cwd(), "src/data/recipes.json");
const simUsersPath = resolve(process.cwd(), "src/data/simUsers.json");

const recipes = JSON.parse(readFileSync(recipesPath, "utf8"));
const simUsers = JSON.parse(readFileSync(simUsersPath, "utf8"));

const errores = [];

if (!Array.isArray(recipes) || recipes.length < 55) {
  errores.push(`Se requieren mínimo 55 recetas (hay ${recipes?.length ?? 0}).`);
}

const recipeIds = new Set();
const imageUrls = new Map();

for (const r of recipes) {
  if (!r.id || recipeIds.has(r.id)) {
    errores.push(`ID de receta inválido o duplicado: ${r.id}`);
  }
  recipeIds.add(r.id);

  if (!r.titulo || !r.descripcion || !r.imagen) {
    errores.push(`Receta ${r.id} sin título, descripción o imagen.`);
  } else if (imageUrls.has(r.imagen)) {
    errores.push(
      `Imagen duplicada en ${r.id} (${r.titulo}): ya la usa ${imageUrls.get(r.imagen)}`
    );
  } else {
    imageUrls.set(r.imagen, r.id);
  }

  if (!Array.isArray(r.categorias) || r.categorias.length < 2) {
    errores.push(`Receta ${r.id} debe tener al menos 2 categorías.`);
  }
  if (Array.isArray(r.categorias) && r.categorias.includes("Rápida") && r.tiempoMin > 25) {
    errores.push(
      `Receta ${r.id} (${r.titulo}) tiene categoría "Rápida" pero tiempoMin=${r.tiempoMin} (> 25).`
    );
  }
  if (!Array.isArray(r.ingredientes) || r.ingredientes.length < 3) {
    errores.push(`Receta ${r.id} debe tener al menos 3 ingredientes.`);
  }
  if (!Array.isArray(r.pasos) || r.pasos.length < 3) {
    errores.push(`Receta ${r.id} debe tener al menos 3 pasos.`);
  }
}

if (!Array.isArray(simUsers) || simUsers.length < 12) {
  errores.push(`Se requieren mínimo 12 usuarios simulados (hay ${simUsers?.length ?? 0}).`);
}

for (const u of simUsers) {
  const entries = Object.entries(u.calificaciones ?? {});
  if (entries.length < 15 || entries.length > 25) {
    errores.push(
      `Usuario ${u.id} (${u.nombre}) tiene ${entries.length} calificaciones (se piden 15-25).`
    );
  }
  for (const [rid, score] of entries) {
    if (!recipeIds.has(rid)) {
      errores.push(`Usuario ${u.id} calificó receta inexistente: ${rid}`);
    }
    if (typeof score !== "number" || score < 1 || score > 5) {
      errores.push(`Usuario ${u.id} tiene calificación inválida (${score}) en ${rid}`);
    }
  }
  for (const fav of u.favoritos ?? []) {
    if (!recipeIds.has(fav)) {
      errores.push(`Usuario ${u.id} tiene favorito inexistente: ${fav}`);
    }
  }
  for (const vista of u.vistas ?? []) {
    if (!recipeIds.has(vista)) {
      errores.push(`Usuario ${u.id} tiene vista inexistente: ${vista}`);
    }
  }
}

if (errores.length > 0) {
  console.error("[seed:check] Se encontraron errores:\n" + errores.map((e) => ` - ${e}`).join("\n"));
  process.exit(1);
}

console.log(
  `[seed:check] OK: ${recipes.length} recetas (${imageUrls.size} imágenes únicas) y ${simUsers.length} usuarios simulados validados.`
);
