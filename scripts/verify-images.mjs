/**
 * Verifica que cada URL de imagen en src/data/recipes.json responda con HTTP 2xx.
 * Usa HEAD y cae a GET si el servidor no soporta HEAD.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const recipesPath = resolve(process.cwd(), "src/data/recipes.json");
const recipes = JSON.parse(readFileSync(recipesPath, "utf8"));
const urls = [...new Set(recipes.map((r) => r.imagen))];

let ok = 0;
const fallidas = [];

for (const url of urls) {
  try {
    let res = await fetch(url, { method: "HEAD" });
    if (res.status === 405 || res.status === 403) {
      res = await fetch(url, { method: "GET" });
    }
    if (res.ok) {
      ok += 1;
    } else {
      fallidas.push({ url, status: res.status });
    }
  } catch (err) {
    fallidas.push({ url, status: err instanceof Error ? err.message : "error de red" });
  }
}

console.log(`[images:check] ${ok}/${urls.length} URLs únicas respondieron OK.`);
if (fallidas.length > 0) {
  console.warn("[images:check] URLs con problema:");
  for (const f of fallidas) {
    console.warn(` - ${f.status}: ${f.url}`);
  }
  process.exit(1);
}
