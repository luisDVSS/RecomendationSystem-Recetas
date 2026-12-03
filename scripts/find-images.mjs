/**
 * Busca imágenes reales para cada una de las 58 recetas en TheMealDB
 * y Wikimedia Commons (secuencial con pausa para evitar rate limit).
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const TERMINOS = {
  r01: "tacos al pastor",
  r02: "chilaquiles",
  r03: "enchiladas verdes",
  r04: "pozole rojo",
  r05: "quesadilla",
  r06: "ceviche",
  r07: "spaghetti carbonara",
  r08: "pizza margherita",
  r09: "mushroom risotto",
  r10: "lasagna bolognese",
  r11: "penne pesto basil",
  r12: "bruschetta",
  r13: "pork ramen",
  r14: "pad thai",
  r15: "chicken teriyaki",
  r16: "vegetable fried rice egg",
  r17: "thai green curry",
  r18: "gyoza",
  r19: "falafel",
  r20: "horiatiki greek salad",
  r21: "baked salmon",
  r22: "shakshuka",
  r23: "hummus",
  r24: "tabbouleh",
  r25: "cheeseburger",
  r26: "macaroni cheese",
  r27: "chicken wings bbq",
  r28: "banana pancakes",
  r29: "club sandwich",
  r30: "tiramisu",
  r31: "chocolate brownies",
  r32: "berry cheesecake",
  r33: "creme caramel flan",
  r34: "churros",
  r35: "mango mousse",
  r36: "chocolate chip cookies",
  r37: "quinoa bowl",
  r38: "cauliflower tacos",
  r39: "lentil soup",
  r40: "caesar salad",
  r41: "hummus wrap",
  r42: "avocado toast",
  r43: "overnight oats",
  r44: "huevos rancheros",
  r45: "spinach omelette",
  r46: "molletes mexicanos",
  r47: "green smoothie",
  r48: "horchata",
  r49: "iced matcha latte",
  r50: "mint lemonade glass",
  r51: "dalgona coffee",
  r52: "tortilla soup",
  r53: "chicken tikka masala",
  r54: "seafood paella",
  r55: "gnocchi alla sorrentina",
  r56: "bibimbap bowl",
  r57: "pumpkin soup",
  r58: "apple tart",
};

const recipes = JSON.parse(
  readFileSync(resolve(process.cwd(), "src/data/recipes.json"), "utf8")
);

const UA = { "User-Agent": "EatTeam/1.0 (proyecto escolar UAS)" };
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const filtroIds = process.argv[2] ? new Set(process.argv[2].split(",")) : null;

async function buscarMealDB(term) {
  try {
    const res = await fetch(
      `https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(term)}`
    );
    if (!res.ok) return [];
    const data = await res.json();
    return (data.meals ?? []).slice(0, 2).map((m) => ({
      fuente: "TheMealDB",
      titulo: m.strMeal,
      url: m.strMealThumb,
    }));
  } catch {
    return [];
  }
}

async function buscarWikimedia(term, intento = 1) {
  try {
    const url =
      `https://commons.wikimedia.org/w/api.php?action=query&format=json` +
      `&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(term)}` +
      `&gsrlimit=6&prop=imageinfo&iiprop=url&iiurlwidth=800`;
    const res = await fetch(url, { headers: UA });
    if (res.status === 429 && intento <= 3) {
      await dormir(3500 * intento);
      return buscarWikimedia(term, intento + 1);
    }
    if (!res.ok) {
      return [{ fuente: "Wikimedia-ERR", titulo: `HTTP ${res.status}`, url: "" }];
    }
    const data = await res.json();
    const pages = Object.values(data?.query?.pages ?? {});
    return pages
      .map((p) => {
        const info = p.imageinfo?.[0];
        const imgUrl = info?.thumburl || info?.url || "";
        return {
          fuente: "Wikimedia",
          titulo: p.title?.replace(/^File:/, "") ?? "",
          url: imgUrl,
        };
      })
      .filter((x) => /\.(jpe?g|png|webp)(\?|$)/i.test(x.url) && !/\.pdf/i.test(x.url))
      .slice(0, 2);
  } catch (e) {
    return [{ fuente: "Wikimedia-ERR", titulo: String(e), url: "" }];
  }
}

for (const r of recipes) {
  if (filtroIds && !filtroIds.has(r.id)) continue;
  const term = TERMINOS[r.id] || r.titulo;
  const mdb = await buscarMealDB(term);
  const wiki = mdb.length > 0 ? [] : await buscarWikimedia(term);
  if (wiki.length > 0) await dormir(2500);

  console.log(`\n=== ${r.id} | ${r.titulo} ("${term}") ===`);
  for (const c of [...mdb, ...wiki]) {
    console.log(`  [${c.fuente}] ${c.titulo} -> ${c.url}`);
  }
}
