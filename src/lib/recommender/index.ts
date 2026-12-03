/**
 * Motor de recomendación de EatTeam (implementado a mano, sin librerías externas).
 *
 * Algoritmo principal:
 *   Filtrado colaborativo usuario-usuario con Similitud del Coseno Ajustado:
 *     sim(u, v) = Σ_i (r_ui - r̄_u)(r_vi - r̄_v) / ( √Σ_i (r_ui - r̄_u)² · √Σ_i (r_vi - r̄_v)² )
 *   Predicción para un ítem no calificado i:
 *     p(u, i) = r̄_u + Σ_v sim(u, v)·(r_vi - r̄_v) / Σ_v |sim(u, v)|
 *   usando los k vecinos más similares (k = 5 por defecto) con sim(u, v) > 0.
 *
 * Variantes implementadas para robustez práctica:
 *   1. Promedio ajustado (suavizado bayesiano hacia la media global C con β = 2):
 *      r̄_u = (Σ r_ui + β·C) / (n + β).
 *      Se usa para todos los usuarios (activo y simulados) y evita que calificaciones
 *      sin variación (p. ej. tres 5★ seguidas) produzcan división 0/0.
 *   2. Umbral mínimo de ítems en común (MIN_ITEMS_COMUN = 2) y ponderación por
 *      significancia: sim = simBruta · min(n, 4) / 4, para evitar similitudes
 *      extremas (±1) con apenas 1 o 2 platillos compartidos.
 *
 * Estrategia híbrida por etapas:
 *   - 0 calificaciones ("arranque-en-frio"): categorías del onboarding + popularidad bayesiana.
 *   - 1–2 calificaciones o sin vecinos positivos ("transicion"): mezcla contenido y colaborativo.
 *   - 3+ calificaciones y ≥1 vecino positivo ("colaborativo"): domina el coseno ajustado.
 */

import type {
  AporteVecino,
  EtapaHibrida,
  Receta,
  Recomendacion,
  TrazaPrediccion,
  UsuarioActivo,
  UsuarioSimulado,
  VecinoSimilitud,
} from "../../types/eatteam";

export interface OpcionesRecomendador {
  k?: number;
  limite?: number;
  mBayes?: number;
}

const DEFAULT_K = 5;
const DEFAULT_M_BAYES = 4;

/** Peso del suavizado hacia el promedio global C en el cálculo de r̄. */
export const BETA_PROMEDIO = 2;
/** Mínimo de recetas calificadas en común para calcular similitud no nula. */
export const MIN_ITEMS_COMUN = 2;
/** Cantidad de ítems compartidos a partir de la cual la similitud tiene peso completo. */
export const N_SIGNIFICANCIA = 4;

/**
 * Construye el mapa de calificaciones efectivas de un usuario:
 * - Si tiene calificación explícita (1–5 estrellas), esa tiene prioridad.
 * - Si la guardó en favoritos sin estrellas, cuenta como calificación implícita de 4.
 */
export function obtenerCalificacionesEfectivas(usuario: {
  calificaciones: Record<string, number>;
  favoritos: string[];
}): Record<string, number> {
  const efectivas: Record<string, number> = {};
  for (const favId of usuario.favoritos) {
    efectivas[favId] = 4;
  }
  for (const [recetaId, estrellas] of Object.entries(usuario.calificaciones)) {
    efectivas[recetaId] = estrellas;
  }
  return efectivas;
}

/**
 * Calcula el promedio simple de calificaciones de un usuario.
 * Si no tiene calificaciones, devuelve 0.
 */
export function calcularPromedioUsuario(calificaciones: Record<string, number>): number {
  const valores = Object.values(calificaciones);
  if (valores.length === 0) return 0;
  const suma = valores.reduce((acc, v) => acc + v, 0);
  return suma / valores.length;
}

/**
 * Calcula el promedio global C sobre todas las calificaciones de los usuarios
 * simulados. Si no hay calificaciones, devuelve 3.5.
 */
export function calcularPromedioGlobal(
  usuarios: Array<{ calificaciones: Record<string, number> }>
): number {
  let suma = 0;
  let total = 0;
  for (const u of usuarios) {
    for (const valor of Object.values(u.calificaciones)) {
      suma += valor;
      total += 1;
    }
  }
  return total > 0 ? suma / total : 3.5;
}

/**
 * Calcula el promedio ajustado r̄_u = (Σ r_ui + β·C) / (n + β).
 * Suaviza hacia la media global C cuando hay pocas calificaciones y evita
 * que calificaciones constantes (p.ej. solo 5★) anulen el centrado.
 */
export function calcularPromedioAjustado(
  calificaciones: Record<string, number>,
  promedioGlobal: number,
  beta: number = BETA_PROMEDIO
): number {
  const valores = Object.values(calificaciones);
  const n = valores.length;
  if (n === 0) return promedioGlobal;
  const suma = valores.reduce((acc, v) => acc + v, 0);
  return (suma + beta * promedioGlobal) / (n + beta);
}

/**
 * Devuelve las calificaciones centradas (r_ui - r̄_u) respecto al promedio indicado.
 */
export function centrarCalificaciones(
  calificaciones: Record<string, number>,
  promedio: number
): Record<string, number> {
  const centradas: Record<string, number> = {};
  for (const [id, valor] of Object.entries(calificaciones)) {
    centradas[id] = valor - promedio;
  }
  return centradas;
}

/**
 * Calcula el promedio bayesiano de cada receta usando exclusivamente las
 * calificaciones de los usuarios simulados que se le pasan.
 *
 * Fórmula: B(i) = (v_i / (v_i + m)) * R_i + (m / (v_i + m)) * C
 * donde C es el promedio global y m es el umbral mínimo de votos.
 */
export function calcularPopularidadBayesiana(
  recetas: Receta[],
  usuarios: Array<{ calificaciones: Record<string, number> }>,
  m: number = DEFAULT_M_BAYES
): Record<string, { puntaje: number; votos: number; promedioSimple: number }> {
  const sumaPorReceta: Record<string, number> = {};
  const conteoPorReceta: Record<string, number> = {};
  let sumaGlobal = 0;
  let totalVotos = 0;

  for (const u of usuarios) {
    for (const [recetaId, valor] of Object.entries(u.calificaciones)) {
      sumaPorReceta[recetaId] = (sumaPorReceta[recetaId] ?? 0) + valor;
      conteoPorReceta[recetaId] = (conteoPorReceta[recetaId] ?? 0) + 1;
      sumaGlobal += valor;
      totalVotos += 1;
    }
  }

  const C = totalVotos > 0 ? sumaGlobal / totalVotos : 3.5;
  const resultado: Record<string, { puntaje: number; votos: number; promedioSimple: number }> = {};

  for (const receta of recetas) {
    const v = conteoPorReceta[receta.id] ?? 0;
    const R = v > 0 ? sumaPorReceta[receta.id] / v : C;
    const bayes = (v / (v + m)) * R + (m / (v + m)) * C;
    resultado[receta.id] = {
      puntaje: bayes,
      votos: v,
      promedioSimple: R,
    };
  }

  return resultado;
}

/**
 * Similitud del coseno ajustado entre dos usuarios u y v usando promedios ajustados:
 *   simBruta(u, v) = Σ_i (r_ui - r̄_u)(r_vi - r̄_v) / ( √Σ_i (r_ui - r̄_u)² · √Σ_i (r_vi - r̄_v)² )
 * Requiere al menos MIN_ITEMS_COMUN recetas compartidas y aplica ponderación por
 * significancia: sim = simBruta · min(n, N_SIGNIFICANCIA) / N_SIGNIFICANCIA.
 */
export function calcularSimilitudCosenoAjustado(
  califU: Record<string, number>,
  califV: Record<string, number>,
  promU: number,
  promV: number
): { similitudBruta: number; similitud: number; itemsEnComun: number } {
  let numerador = 0;
  let sumaCuadradosU = 0;
  let sumaCuadradosV = 0;
  let itemsEnComun = 0;

  for (const [recetaId, rUi] of Object.entries(califU)) {
    if (!(recetaId in califV)) continue;
    const rVi = califV[recetaId];
    const diffU = rUi - promU;
    const diffV = rVi - promV;

    numerador += diffU * diffV;
    sumaCuadradosU += diffU * diffU;
    sumaCuadradosV += diffV * diffV;
    itemsEnComun += 1;
  }

  if (itemsEnComun < MIN_ITEMS_COMUN) {
    return { similitudBruta: 0, similitud: 0, itemsEnComun };
  }

  const denominador = Math.sqrt(sumaCuadradosU) * Math.sqrt(sumaCuadradosV);
  if (denominador === 0) {
    return { similitudBruta: 0, similitud: 0, itemsEnComun };
  }

  const similitudBruta = numerador / denominador;
  const factorSignificancia = Math.min(itemsEnComun, N_SIGNIFICANCIA) / N_SIGNIFICANCIA;
  return {
    similitudBruta,
    similitud: similitudBruta * factorSignificancia,
    itemsEnComun,
  };
}

/**
 * Calcula la similitud del usuario activo contra todos los usuarios simulados,
 * ordenados de mayor a menor similitud y marcando los k vecinos elegibles (sim > 0).
 */
export function calcularVecinosSimilares(
  califUsuario: Record<string, number>,
  promUsuario: number,
  simUsers: UsuarioSimulado[],
  promedioGlobal: number,
  k: number = DEFAULT_K
): VecinoSimilitud[] {
  const lista = simUsers.map((simUser) => {
    const promVecino = calcularPromedioAjustado(simUser.calificaciones, promedioGlobal);
    const { similitudBruta, similitud, itemsEnComun } = calcularSimilitudCosenoAjustado(
      califUsuario,
      simUser.calificaciones,
      promUsuario,
      promVecino
    );
    return {
      userId: simUser.id,
      nombre: simUser.nombre,
      personalidad: simUser.personalidad,
      iniciales: simUser.iniciales,
      avatarColor: simUser.avatarColor,
      similitudBruta,
      similitud,
      promedio: promVecino,
      itemsEnComun,
      esTopK: false,
    };
  });

  lista.sort((a, b) => b.similitud - a.similitud);

  let marcados = 0;
  for (const vecino of lista) {
    if (vecino.similitud > 0 && marcados < k) {
      vecino.esTopK = true;
      marcados += 1;
    }
  }

  return lista;
}

/**
 * Calcula el puntaje de contenido (0 a 5) para una receta según:
 * - Categorías elegidas en el onboarding
 * - Categorías de las últimas 10 recetas vistas (señal implícita acotada)
 * - Preferencias opcionales (vegetariano, menos de 30 min)
 */
export function calcularPuntajeContenido(
  receta: Receta,
  usuario: UsuarioActivo,
  recetaPorId: Record<string, Receta>
): { puntaje: number; categoriasCoincidentes: string[] } {
  const pesoCategoria: Record<string, number> = {};

  // Peso base por categorías elegidas en onboarding
  for (const cat of usuario.categoriasFavoritas) {
    pesoCategoria[cat] = (pesoCategoria[cat] ?? 0) + 2;
  }

  // Señal implícita acotada a las últimas 10 vistas para no opacar el onboarding
  for (const vistaId of usuario.vistas.slice(-10)) {
    const rec = recetaPorId[vistaId];
    if (!rec) continue;
    for (const cat of rec.categorias) {
      pesoCategoria[cat] = (pesoCategoria[cat] ?? 0) + 0.6;
    }
  }

  const maxPeso = Math.max(1, ...Object.values(pesoCategoria));
  let sumaCoincidencia = 0;
  const categoriasCoincidentes: string[] = [];

  for (const cat of receta.categorias) {
    if (pesoCategoria[cat]) {
      sumaCoincidencia += pesoCategoria[cat] / maxPeso;
      if (usuario.categoriasFavoritas.includes(cat)) {
        categoriasCoincidentes.push(cat);
      }
    }
  }

  // Normalizamos a escala 0..5
  let puntaje = Math.min(5, (sumaCoincidencia / Math.max(1, receta.categorias.length)) * 5 * 1.4);

  // Ajuste por preferencias opcionales
  if (usuario.preferencias.vegetariano) {
    const esVeg =
      receta.categorias.includes("Vegetariana") || receta.categorias.includes("Vegana");
    puntaje += esVeg ? 0.8 : -1.2;
  }
  if (usuario.preferencias.rapido30Min) {
    puntaje += receta.tiempoMin <= 30 ? 0.6 : -0.8;
  }

  return {
    puntaje: Math.max(0, Math.min(5, puntaje)),
    categoriasCoincidentes,
  };
}

/**
 * Determina la etapa del motor híbrido según la cantidad de calificaciones
 * efectivas y si existen vecinos con similitud positiva.
 */
export function determinarEtapa(
  numCalificaciones: number,
  hayVecinoPositivo: boolean
): EtapaHibrida {
  if (numCalificaciones === 0) return "arranque-en-frio";
  if (numCalificaciones <= 2 || !hayVecinoPositivo) return "transicion";
  return "colaborativo";
}

/**
 * Predice la calificación p(u, i) para una receta usando los k vecinos más similares
 * con similitud > 0 que sí calificaron la receta i.
 */
export function predecirParaReceta(
  recetaId: string,
  promedioUsuario: number,
  vecinosOrdenados: VecinoSimilitud[],
  simUsersPorId: Record<string, UsuarioSimulado>,
  k: number = DEFAULT_K
): {
  prediccion: number | null;
  aportes: AporteVecino[];
  numerador: number;
  denominador: number;
} {
  // Seleccionamos hasta k vecinos con similitud > 0 que hayan calificado esta receta
  const elegibles = vecinosOrdenados
    .filter((v) => v.similitud > 0 && recetaId in (simUsersPorId[v.userId]?.calificaciones ?? {}))
    .slice(0, k);

  if (elegibles.length === 0) {
    return { prediccion: null, aportes: [], numerador: 0, denominador: 0 };
  }

  let numerador = 0;
  let denominador = 0;
  const aportes: AporteVecino[] = [];

  for (const vecino of elegibles) {
    const simUser = simUsersPorId[vecino.userId];
    const rVi = simUser.calificaciones[recetaId];
    const diff = rVi - vecino.promedio;
    const producto = vecino.similitud * diff;

    numerador += producto;
    denominador += Math.abs(vecino.similitud);

    aportes.push({
      userId: vecino.userId,
      nombre: vecino.nombre,
      similitud: vecino.similitud,
      calificacionVecino: rVi,
      promedioVecino: vecino.promedio,
      diferenciaCentrada: diff,
      productoPonderado: producto,
    });
  }

  if (denominador === 0) {
    return { prediccion: null, aportes, numerador: 0, denominador: 0 };
  }

  const cruda = promedioUsuario + numerador / denominador;
  const acotada = Math.max(1, Math.min(5, cruda));

  return {
    prediccion: acotada,
    aportes,
    numerador,
    denominador,
  };
}

/**
 * Genera recomendaciones personalizadas para el usuario activo.
 * Nunca recomienda recetas que el usuario ya calificó (explícita o implícitamente).
 */
export function generarRecomendaciones(
  usuario: UsuarioActivo,
  recetas: Receta[],
  simUsers: UsuarioSimulado[],
  opciones: OpcionesRecomendador = {}
): {
  etapa: EtapaHibrida;
  promedioUsuario: number;
  promedioGlobal: number;
  avisoColaborativo: string | null;
  vecinos: VecinoSimilitud[];
  recomendaciones: Recomendacion[];
} {
  const k = opciones.k ?? DEFAULT_K;
  const limite = opciones.limite ?? 12;
  const mBayes = opciones.mBayes ?? DEFAULT_M_BAYES;

  const califEfectivas = obtenerCalificacionesEfectivas(usuario);
  const numCalificaciones = Object.keys(califEfectivas).length;
  const promedioGlobal = calcularPromedioGlobal(simUsers);
  const promedioUsuario =
    numCalificaciones > 0
      ? calcularPromedioAjustado(califEfectivas, promedioGlobal)
      : 0;

  const recetaPorId = Object.fromEntries(recetas.map((r) => [r.id, r]));
  const simUsersPorId = Object.fromEntries(simUsers.map((u) => [u.id, u]));

  const popularidad = calcularPopularidadBayesiana(recetas, simUsers, mBayes);
  const vecinos =
    numCalificaciones > 0
      ? calcularVecinosSimilares(califEfectivas, promedioUsuario, simUsers, promedioGlobal, k)
      : [];

  const hayVecinoPositivo = vecinos.some((v) => v.similitud > 0);
  const etapa = determinarEtapa(numCalificaciones, hayVecinoPositivo);
  const avisoColaborativo =
    numCalificaciones >= 1 && !hayVecinoPositivo
      ? "Aún no hay comensales con al menos 2 recetas en común y gustos parecidos; califica más recetas, incluidas algunas que no te gusten."
      : null;

  const candidatas = recetas.filter((r) => !(r.id in califEfectivas));

  const evaluadas: Recomendacion[] = candidatas.map((receta) => {
    const pop = popularidad[receta.id]?.puntaje ?? 3.5;
    const { puntaje: contenido, categoriasCoincidentes } = calcularPuntajeContenido(
      receta,
      usuario,
      recetaPorId
    );

    const { prediccion, aportes, numerador, denominador } =
      etapa === "arranque-en-frio"
        ? { prediccion: null, aportes: [], numerador: 0, denominador: 0 }
        : predecirParaReceta(receta.id, promedioUsuario, vecinos, simUsersPorId, k);

    let puntajeFinal = 0;
    if (etapa === "arranque-en-frio") {
      // 65% categorías/preferencias + 35% popularidad bayesiana
      puntajeFinal = contenido * 0.65 + pop * 0.35;
    } else if (etapa === "transicion") {
      // 50% colaborativo (si existe) + 35% contenido + 15% popularidad
      const baseColab = prediccion ?? pop;
      puntajeFinal = baseColab * 0.5 + contenido * 0.35 + pop * 0.15;
    } else {
      // 3+ calificaciones con vecinos positivos: domina el colaborativo (80%)
      const baseColab = prediccion ?? pop * 0.9;
      puntajeFinal = baseColab * 0.8 + contenido * 0.12 + pop * 0.08;
    }

    const motivo = construirMotivo(etapa, aportes, categoriasCoincidentes, pop);

    const traza: TrazaPrediccion = {
      recetaId: receta.id,
      promedioUsuario,
      promedioGlobal,
      numCalificaciones,
      aportes,
      numerador,
      denominador,
      prediccionColaborativa: prediccion,
      puntajeContenido: contenido,
      puntajeBayesiano: pop,
      puntajeFinal,
      etapa,
    };

    return {
      receta,
      puntaje: puntajeFinal,
      motivo,
      etapa,
      prediccionEstrellas: prediccion,
      traza,
    };
  });

  evaluadas.sort((a, b) => b.puntaje - a.puntaje);

  return {
    etapa,
    promedioUsuario,
    promedioGlobal,
    avisoColaborativo,
    vecinos,
    recomendaciones: evaluadas.slice(0, limite),
  };
}

function construirMotivo(
  etapa: EtapaHibrida,
  aportes: AporteVecino[],
  categoriasCoincidentes: string[],
  popularidad: number
): string {
  const fans = aportes.filter((a) => a.calificacionVecino >= 4).length;

  if (etapa !== "arranque-en-frio" && fans > 0) {
    return fans === 1
      ? "A 1 usuario parecido a ti le encantó"
      : `A ${fans} usuarios parecidos a ti les encantó`;
  }

  if (categoriasCoincidentes.length > 0) {
    const lista = categoriasCoincidentes.slice(0, 2).join(" y ");
    return `Porque elegiste ${lista}`;
  }

  if (popularidad >= 4.2) {
    return "De lo mejor calificado en EatTeam";
  }

  return "Descubrimiento recomendado para ti";
}

/**
 * Encuentra recetas similares a una receta dada según categorías compartidas y tipo de cocina.
 * Útil para "Recetas similares" en el detalle y "Porque te gustó X" en Inicio.
 */
export function recomendarSimilares(
  origen: Receta,
  todas: Receta[],
  limite: number = 4,
  excluirIds: Set<string> = new Set()
): Receta[] {
  const catsOrigen = new Set(origen.categorias);

  return todas
    .filter((r) => r.id !== origen.id && !excluirIds.has(r.id))
    .map((r) => {
      const comunes = r.categorias.filter((c) => catsOrigen.has(c)).length;
      const mismaCocina = r.cocina === origen.cocina ? 1.5 : 0;
      return { receta: r, score: comunes * 2 + mismaCocina };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limite)
    .map((item) => item.receta);
}
