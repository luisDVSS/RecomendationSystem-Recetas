import { describe, expect, it } from "vitest";
import { RECIPES, SIM_USERS } from "../../../data/catalog";
import type { UsuarioActivo } from "../../../types/eatteam";
import {
  calcularPopularidadBayesiana,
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
      { calificaciones: { [recetas[0].id]: 5 } }, // 1 voto de 5
      ...Array.from({ length: 15 }, () => ({
        calificaciones: { [recetas[1].id]: 4.7 },
      })),
      // Votos base para que el promedio global C sea realista (~3.5)
      ...Array.from({ length: 20 }, () => ({
        calificaciones: { [recetas[2].id]: 2.5 },
      })),
    ];

    const pop = calcularPopularidadBayesiana(recetas, usuarios, 4);
    expect(pop[recetas[1].id].puntaje).toBeGreaterThan(pop[recetas[0].id].puntaje);
  });

  it("calcula correctamente la similitud del coseno ajustado (+1, -1 y 0)", () => {
    const u = { r01: 5, r02: 3, r03: 1 }; // promedio 3 -> centradas: +2, 0, -2
    const vIgual = { r01: 4, r02: 3, r03: 2 }; // promedio 3 -> centradas: +1, 0, -1
    const vOpuesto = { r01: 1, r02: 3, r03: 5 }; // promedio 3 -> centradas: -2, 0, +2
    const vSinComun = { r10: 5, r11: 4 };

    expect(calcularSimilitudCosenoAjustado(u, vIgual).similitud).toBeCloseTo(1, 5);
    expect(calcularSimilitudCosenoAjustado(u, vOpuesto).similitud).toBeCloseTo(-1, 5);
    expect(calcularSimilitudCosenoAjustado(u, vSinComun).similitud).toBe(0);
  });

  it("calcula la predicción p(u, i) con la fórmula de coseno ajustado", () => {
    const vecinos = [
      {
        userId: "v1",
        nombre: "Vecino 1",
        personalidad: "Test",
        iniciales: "V1",
        avatarColor: "#000",
        similitud: 0.8,
        promedio: 3.0,
        itemsEnComun: 3,
        esTopK: true,
      },
      {
        userId: "v2",
        nombre: "Vecino 2",
        personalidad: "Test",
        iniciales: "V2",
        avatarColor: "#000",
        similitud: 0.2,
        promedio: 4.0,
        itemsEnComun: 3,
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

    // r̄_u = 3.5; v1: 0.8*(5-3)=1.6; v2: 0.2*(3-4)=-0.2; suma=1.4 / 1.0 = +1.4 -> 4.9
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

  it("pasa a etapa colaborativa con 3+ calificaciones y nunca recomienda ítems ya calificados", () => {
    const usuario = crearUsuarioPrueba({
      calificaciones: {
        r01: 5,
        r02: 5,
        r04: 5,
        r35: 1,
      },
    });
    const res = generarRecomendaciones(usuario, RECIPES, SIM_USERS, { limite: 12 });

    expect(res.etapa).toBe("colaborativo");
    expect(res.vecinos.length).toBe(SIM_USERS.length);

    const recomendadosIds = new Set(res.recomendaciones.map((r) => r.receta.id));
    for (const calificadoId of Object.keys(usuario.calificaciones)) {
      expect(recomendadosIds.has(calificadoId)).toBe(false);
    }
  });
});
