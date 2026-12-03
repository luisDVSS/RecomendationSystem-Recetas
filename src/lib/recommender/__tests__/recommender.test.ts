import { describe, expect, it } from "vitest";
import { RECIPES, SIM_USERS } from "../../../data/catalog";
import type { UsuarioActivo } from "../../../types/eatteam";
import {
  BETA_PROMEDIO,
  calcularPopularidadBayesiana,
  calcularPromedioAjustado,
  calcularPromedioUsuario,
  calcularSimilitudCosenoAjustado,
  generarRecomendaciones,
  obtenerCalificacionesEfectivas,
  predecirParaReceta,
} from "../index";

function crearUsuarioPrueba(parcial: Partial<UsuarioActivo> = {}): UsuarioActivo {
  return {
    id: "u_test",
    nombre: "Profesor Prueba",
    correo: "profesor@uas.edu.mx",
    contrasena: "demo",
    categoriasFavoritas: ["Mexicana", "Picante", "Saludable"],
    preferencias: { vegetariano: false, rapido30Min: false },
    onboardingCompletado: true,
    calificaciones: {},
    favoritos: [],
    vistas: [],
    ...parcial,
  };
}

describe("Motor de recomendación EatTeam", () => {
  it("prioriza calificaciones explícitas sobre favoritos implícitos (4 estrellas)", () => {
    const efectivas = obtenerCalificacionesEfectivas({
      favoritos: ["r01", "r02"],
      calificaciones: { r01: 2, r03: 5 },
    });

    expect(efectivas).toEqual({
      r01: 2,
      r02: 4,
      r03: 5,
    });
  });

  it("aplica promedio bayesiano para evitar que 1 voto de 5 gane a muchos de 4.7", () => {
    const recetas = RECIPES.slice(0, 3);
    const usuarios = [
      { calificaciones: { [recetas[0].id]: 5 } },
      ...Array.from({ length: 15 }, () => ({
        calificaciones: { [recetas[1].id]: 4.7 },
      })),
      ...Array.from({ length: 20 }, () => ({
        calificaciones: { [recetas[2].id]: 2.5 },
      })),
    ];

    const pop = calcularPopularidadBayesiana(recetas, usuarios, 4);
    expect(pop[recetas[1].id].puntaje).toBeGreaterThan(pop[recetas[0].id].puntaje);
  });

  it("calcula el promedio ajustado suavizado hacia la media global C", () => {
    const prom = calcularPromedioAjustado({ a: 5, b: 5, c: 5 }, 3.7, BETA_PROMEDIO);
    expect(prom).toBeCloseTo((15 + 7.4) / 5, 5);
    expect(calcularPromedioAjustado({}, 3.7, BETA_PROMEDIO)).toBeCloseTo(3.7, 5);
  });

  it("calcula similitud del coseno ajustado (+1, -1, ponderación 0.75 y mínimo de 2 en común)", () => {
    const u = { r01: 5, r02: 3, r03: 1 }; // promedio 3
    const vIgual = { r01: 4, r02: 3, r03: 2 }; // promedio 3
    const vOpuesto = { r01: 1, r02: 3, r03: 5 }; // promedio 3
    const vUnComun = { r01: 5, r10: 4, r11: 3 }; // solo 1 en común

    const resIgual = calcularSimilitudCosenoAjustado(u, vIgual, 3, 3);
    expect(resIgual.similitudBruta).toBeCloseTo(1, 5);
    expect(resIgual.similitud).toBeCloseTo(0.75, 5); // 3 ítems comunes => factor 3/4

    const resOpuesto = calcularSimilitudCosenoAjustado(u, vOpuesto, 3, 3);
    expect(resOpuesto.similitudBruta).toBeCloseTo(-1, 5);
    expect(resOpuesto.similitud).toBeCloseTo(-0.75, 5);

    const resUno = calcularSimilitudCosenoAjustado(u, vUnComun, 3, 4);
    expect(resUno.itemsEnComun).toBe(1);
    expect(resUno.similitudBruta).toBe(0);
    expect(resUno.similitud).toBe(0);
  });

  it("calcula la predicción p(u, i) con la fórmula de coseno ajustado", () => {
    const vecinos = [
      {
        userId: "v1",
        nombre: "Vecino 1",
        personalidad: "Test",
        iniciales: "V1",
        avatarColor: "#000",
        similitudBruta: 0.8,
        similitud: 0.8,
        promedio: 3.0,
        itemsEnComun: 4,
        esTopK: true,
      },
      {
        userId: "v2",
        nombre: "Vecino 2",
        personalidad: "Test",
        iniciales: "V2",
        avatarColor: "#000",
        similitudBruta: 0.2,
        similitud: 0.2,
        promedio: 4.0,
        itemsEnComun: 4,
        esTopK: true,
      },
    ];
    const simPorId = {
      v1: {
        id: "v1",
        nombre: "Vecino 1",
        personalidad: "Test",
        descripcion: "",
        avatarColor: "#000",
        iniciales: "V1",
        categoriasFavoritas: [],
        calificaciones: { r99: 5 },
        favoritos: [],
        vistas: [],
      },
      v2: {
        id: "v2",
        nombre: "Vecino 2",
        personalidad: "Test",
        descripcion: "",
        avatarColor: "#000",
        iniciales: "V2",
        categoriasFavoritas: [],
        calificaciones: { r99: 3 },
        favoritos: [],
        vistas: [],
      },
    };

    const res = predecirParaReceta("r99", 3.5, vecinos, simPorId, 5);
    expect(res.prediccion).toBeCloseTo(4.9, 5);
    expect(calcularPromedioUsuario({ a: 4, b: 3 })).toBe(3.5);
  });

  it("maneja arranque en frío (0 calificaciones) priorizando categorías del onboarding", () => {
    const usuario = crearUsuarioPrueba({
      categoriasFavoritas: ["Vegana", "Saludable", "Mediterránea"],
    });
    const res = generarRecomendaciones(usuario, RECIPES, SIM_USERS, { limite: 6 });

    expect(res.etapa).toBe("arranque-en-frio");
    expect(res.recomendaciones).toHaveLength(6);
    expect(
      res.recomendaciones.some((r) => r.receta.categorias.includes("Vegana"))
    ).toBe(true);
  });

  it("pasa a etapa colaborativa con tres 5★ gracias al promedio ajustado", () => {
    const usuario = crearUsuarioPrueba({
      categoriasFavoritas: ["Italiana", "Postres", "Rápida"],
      calificaciones: { r07: 5, r30: 5, r08: 5 },
    });
    const res = generarRecomendaciones(usuario, RECIPES, SIM_USERS, { limite: 12 });

    expect(res.etapa).toBe("colaborativo");
    expect(res.vecinos.some((v) => v.similitud > 0)).toBe(true);
    expect(res.recomendaciones.some((r) => r.traza.aportes.length > 0)).toBe(true);
  });

  it("exige ≥2 ítems en común al primer vecino y nunca recomienda recetas calificadas", () => {
    const usuario = crearUsuarioPrueba({
      categoriasFavoritas: ["Italiana", "Postres", "Rápida"],
      calificaciones: { r07: 5, r30: 5, r01: 2 },
    });
    const res = generarRecomendaciones(usuario, RECIPES, SIM_USERS, { limite: 12 });

    expect(res.etapa).toBe("colaborativo");
    expect(res.vecinos[0].itemsEnComun).toBeGreaterThanOrEqual(2);
    expect(res.vecinos[0].similitud).toBeGreaterThan(0);

    const recomendadosIds = new Set(res.recomendaciones.map((r) => r.receta.id));
    for (const calificadoId of Object.keys(usuario.calificaciones)) {
      expect(recomendadosIds.has(calificadoId)).toBe(false);
    }
  });
});
