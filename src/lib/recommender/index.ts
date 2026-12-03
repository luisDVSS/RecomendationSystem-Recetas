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
 * Estrategia híbrida por etapas:
 *   - 0 calificaciones ("arranque-en-frio"): categorías del onboarding + popularidad bayesiana.
 *   - 1–2 calificaciones ("transicion"): mezcla equilibrada de contenido y colaborativo.
 *   - 3+ calificaciones ("colaborativo"): domina el coseno ajustado; categorías desempatan o rellenan.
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
 * Calcula el promedio de calificaciones r̄_u de un usuario.
 * Si no tiene calificaciones, devuelve 0.
 */
export function calcularPromedioUsuario(calificaciones: Record<string, number>): number {
  const valores = Object.values(calificaciones);
  if (valores.length === 0) return 0;
  const suma = valores.reduce((acc, v) => acc + v, 0);
  return suma / valores.length;
}

/**
 * Devuelve la matriz centrada (r_ui - r̄_u) para un conjunto de calificaciones.
 */
export function centrarCalificaciones(
  calificaciones: Record<string, number>
): Record<string, number> {
  const promedio = calcularPromedioUsuario(calificaciones);
  const centradas: Record<string, number> = {};
  for (const [id, valor] of Object.entries(calificaciones)) {
    centradas[id] = valor - promedio;
  }
  return centradas;
}

/**
 * Calcula el promedio bayesiano de cada receta usando las calificaciones
 * de los usuarios simulados (más las del usuario activo si las tiene).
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
 * Similitud del coseno ajustado entre dos usuarios u y v:
 *   sim(u, v) = Σ_i (r_ui - r̄_u)(r_vi - r̄_v) / ( √Σ_i (r_ui - r̄_u)² · √Σ_i (r_vi - r̄_v)² )
 * sobre los ítems i calificados por ambos usuarios.
 */
export function calcularSimilitudCosenoAjustado(
  califU: Record<string, number>,
  califV: Record<string, number>
): { similitud: number; itemsEnComun: number } {
  const promU = calcularPromedioUsuario(califU);
  const promV = calcularPromedioUsuario(califV);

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

  if (itemsEnComun === 0) {
    return { similitud: 0, itemsEnComun: 0 };
  }

  const denominador = Math.sqrt(sumaCuadradosU) * Math.sqrt(sumaCuadradosV);
  if (denominador === 0) {
    return { similitud: 0, itemsEnComun };
  }

  return {
    similitud: numerador / denominador,
    itemsEnComun,
  };
}

/**
 * Calcula la similitud del usuario activo contra todos los usuarios simulados,
 * ordenados de mayor a menor similitud y marcando los k vecinos elegibles (sim > 0).
 */
export function calcularVecinosSimilares(
  califUsuario: Record<string, number>,
  simUsers: UsuarioSimulado[],
  k: number = DEFAULT_K
): VecinoSimilitud[] {
  const lista = simUsers.map((simUser) => {
    const { similitud, itemsEnComun } = calcularSimilitudCosenoAjustado(
      califUsuario,
      simUser.calificaciones
    );
    return {
      userId: simUser.id,
      nombre: simUser.nombre,
      personalidad: simUser.personalidad,
      iniciales: simUser.iniciales,
      avatarColor: simUser.avatarColor,
      similitud,
      promedio: calcularPromedioUsuario(simUser.calificaciones),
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
 * - Categorías de las recetas vistas (señal implícita)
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

  // Señal implícita: ver una receta suma +0.6 a sus categorías
  for (const vistaId of usuario.vistas) {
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
 * Determina la etapa del motor híbrido según la cantidad de calificaciones efectivas.
 */
export function determinarEtapa(numCalificaciones: number): EtapaHibrida {
  if (numCalificaciones === 0) return "arranque-en-frio";
  if (numCalificaciones <= 2) return "transicion";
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
  vecinos: VecinoSimilitud[];
  recomendaciones: Recomendacion[];
} {
  const k = opciones.k ?? DEFAULT_K;
  const limite = opciones.limite ?? 12;
  const mBayes = opciones.mBayes ?? DEFAULT_M_BAYES;

  const califEfectivas = obtenerCalificacionesEfectivas(usuario);
  const numCalificaciones = Object.keys(califEfectivas).length;
  const etapa = determinarEtapa(numCalificaciones);
  const promedioUsuario = calcularPromedioUsuario(califEfectivas);

  const recetaPorId = Object.fromEntries(recetas.map((r) => [r.id, r]));
  const simUsersPorId = Object.fromEntries(simUsers.map((u) => [u.id, u]));

  const popularidad = calcularPopularidadBayesiana(recetas, simUsers, mBayes);
  const vecinos =
    numCalificaciones > 0 ? calcularVecinosSimilares(califEfectivas, simUsers, k) : [];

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
      // 3+ calificaciones: domina el colaborativo (80%), contenido/popularidad desempatan (20%)
      const baseColab = prediccion ?? pop * 0.9;
      puntajeFinal = baseColab * 0.8 + contenido * 0.12 + pop * 0.08;
    }

    const motivo = construirMotivo(etapa, aportes, categoriasCoincidentes, pop);

    const traza: TrazaPrediccion = {
      recetaId: receta.id,
      promedioUsuario,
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
