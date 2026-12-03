/**
 * Verifica que cada URL de imagen en src/data/recipes.json responda con HTTP 2xx.
 * Usa HEAD y cae a GET si el servidor no soporta HEAD, con User-Agent y pausa breve.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const recipesPath = resolve(process.cwd(), "src/data/recipes.json");
const recipes = JSON.parse(readFileSync(recipesPath, "utf8"));
const urls = [...new Set(recipes.map((r) => r.imagen))];

const headers = { "User-Agent": "EatTeam/1.0 (proyecto escolar UAS)" };
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

let ok = 0;
const fallidas = [];

for (const url of urls) {
  try {
    let res = await fetch(url, { method: "HEAD", headers });
    if (res.status === 405 || res.status === 403) {
      res = await fetch(url, { method: "GET", headers });
    }
    if (res.status === 429) {
      await dormir(3000);
      res = await fetch(url, { method: "HEAD", headers });
    }
    if (res.ok) {
      ok += 1;
    } else {
      fallidas.push({ url, status: res.status });
    }
  } catch (err) {
    fallidas.push({ url, status: err instanceof Error ? err.message : "error de red" });
  }
  await dormir(150);
}

console.log(`[images:check] ${ok}/${urls.length} URLs únicas respondieron OK.`);
if (fallidas.length > 0) {
  console.warn("[images:check] URLs con problema:");
  for (const f of fallidas) {
    console.warn(` - ${f.status}: ${f.url}`);
  }
  process.exit(1);
}
