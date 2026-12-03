import recipesRaw from "./recipes.json";
import simUsersRaw from "./simUsers.json";
import type { Receta, UsuarioSimulado } from "../types/eatteam";

/** Catálogo completo de recetas (58 platillos reales). */
export const RECIPES: Receta[] = recipesRaw as Receta[];

/** Los 12 comensales simulados con personalidades coherentes. */
export const SIM_USERS: UsuarioSimulado[] = simUsersRaw as unknown as UsuarioSimulado[];

/** Categorías disponibles para onboarding y exploración, ordenadas alfabéticamente. */
export const ALL_CATEGORIES: string[] = Array.from(
  new Set(RECIPES.flatMap((r) => r.categorias))
).sort((a, b) => a.localeCompare(b, "es"));

/** Mapa rápido id -> Receta. */
export const RECIPE_BY_ID: Record<string, Receta> = Object.fromEntries(
  RECIPES.map((r) => [r.id, r])
);
