import { Calculator, Info, Layers, Sparkles, Table2, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useEatTeam } from "../context/useEatTeam";
import { RECIPES, SIM_USERS } from "../data/catalog";
import {
  BETA_PROMEDIO,
  MIN_ITEMS_COMUN,
  N_SIGNIFICANCIA,
  calcularPromedioAjustado,
} from "../lib/recommender";

/**
 * Módulo didáctico "¿Cómo te recomendamos?"
 * Muestra en vivo:
 *  a) Matriz de calificaciones usuarios × recetas (heatmap con celdas vacías visibles)
 *  b) Promedio ajustado r̄ de cada usuario y matriz centrada (r - r̄)
 *  c) Similitud del coseno ajustado con todos los usuarios (barras -1 a 1, k vecinos y usados en p)
 *  d) Paso a paso numérico de la predicción p(u, i) para cualquier receta recomendada
 *  e) Etapas de arranque en frío e híbrido
 */
export default function ComoRecomendamos() {
  const {
    usuario,
    kVecinos,
    setKVecinos,
    etapa,
    promedioUsuario,
    promedioGlobal,
    avisoColaborativo,
    vecinos,
    recomendaciones,
    calificacionesEfectivas,
  } = useEatTeam();

  const [modoMatriz, setModoMatriz] = useState<"bruta" | "centrada">("bruta");
  const [recetaElegidaId, setRecetaElegidaId] = useState<string>("");

  const valoresUsuario = Object.values(calificacionesEfectivas);
  const sumaUsuario = valoresUsuario.reduce((acc, v) => acc + v, 0);
  const numCalifUsuario = valoresUsuario.length;

  // Recetas visibles en la matriz: priorizamos las calificadas por el usuario
  const columnasMatriz = useMemo(() => {
    const calificadas = new Set(Object.keys(calificacionesEfectivas));
    const ordenadas = [...RECIPES].sort((a, b) => {
      const aCal = calificadas.has(a.id) ? 1 : 0;
      const bCal = calificadas.has(b.id) ? 1 : 0;
      return bCal - aCal;
    });
    return ordenadas.slice(0, 22);
  }, [calificacionesEfectivas]);

  const filasUsuarios = useMemo(() => {
    const filas = SIM_USERS.map((u) => ({
      id: u.id,
      nombre: u.nombre,
      subtitulo: u.personalidad,
      promedio: calcularPromedioAjustado(u.calificaciones, promedioGlobal),
      calificaciones: u.calificaciones,
      esActual: false,
    }));

    const actual = {
      id: usuario?.id ?? "u_invitado",
      nombre: usuario ? `${usuario.nombre} (Tú)` : "Tú (Invitado)",
      subtitulo: usuario ? "Usuario actual" : "Sin sesión",
      promedio: promedioUsuario,
      calificaciones: calificacionesEfectivas,
      esActual: true,
    };

    return [actual, ...filas];
  }, [usuario, promedioUsuario, promedioGlobal, calificacionesEfectivas]);

  const recomendacionActiva = useMemo(() => {
    if (recomendaciones.length === 0) return null;
    const encontrada = recomendaciones.find((r) => r.receta.id === recetaElegidaId);
    return encontrada ?? recomendaciones[0];
  }, [recomendaciones, recetaElegidaId]);

  const usadosEnPrediccion = useMemo(() => {
    if (!recomendacionActiva) return new Set<string>();
    return new Set(recomendacionActiva.traza.aportes.map((a) => a.userId));
  }, [recomendacionActiva]);

  const colorCelda = (valor: number | undefined, promedio: number) => {
    if (valor === undefined) return "transparent";
    if (modoMatriz === "bruta") {
      const intensidades: Record<number, string> = {
        1: "rgba(164, 74, 63, 0.28)",
        2: "rgba(184, 139, 114, 0.30)",
        3: "rgba(197, 163, 118, 0.35)",
        4: "rgba(176, 147, 91, 0.55)",
        5: "rgba(95, 122, 82, 0.45)",
      };
      return intensidades[Math.round(valor)] ?? "rgba(197, 163, 118, 0.35)";
    }
    const diff = valor - promedio;
    if (diff > 0.25) return "rgba(95, 122, 82, 0.38)";
    if (diff < -0.25) return "rgba(164, 74, 63, 0.28)";
    return "rgba(197, 163, 118, 0.22)";
  };

  return (
    <section className="section">
      <div className="container">
        <div className="page-head">
          <span className="eyebrow">
            <Sparkles size={14} aria-hidden="true" />
            Transparencia algorítmica
          </span>
          <h1>¿Cómo te recomendamos?</h1>
          <p className="lead">
            Cada interacción tuya recalcula en vivo la matriz, las similitudes del coseno
            ajustado y la fórmula de predicción. Aquí puedes ver los números exactos.
          </p>
        </div>

        {/* e) Etapas de arranque en frío */}
        <div className="stages-grid">
          <article className={`card stage-card${etapa === "arranque-en-frio" ? " is-active" : ""}`}>
            <span className="stage-badge">0 calificaciones</span>
            <h3>1. Arranque en frío</h3>
            <p className="muted-sm">
              Usa tus categorías del onboarding y preferencias + popularidad bayesiana para
              recomendar desde el segundo uno.
            </p>
          </article>

          <article className={`card stage-card${etapa === "transicion" ? " is-active" : ""}`}>
            <span className="stage-badge">1–2 calificaciones o sin vecinos</span>
            <h3>2. Transición híbrida</h3>
            <p className="muted-sm">
              Mezcla contenido (categorías y vistas) con las primeras similitudes colaborativas.
            </p>
          </article>

          <article className={`card stage-card${etapa === "colaborativo" ? " is-active" : ""}`}>
            <span className="stage-badge">3+ calificaciones y ≥1 vecino</span>
            <h3>3. Coseno ajustado</h3>
            <p className="muted-sm">
              Domina el filtrado colaborativo usuario-usuario con los k = {kVecinos} vecinos
              más cercanos; las categorías solo desempatan.
            </p>
          </article>
        </div>

        {/* Fórmula del promedio ajustado */}
        <div className="card module-block">
          <div className="section-head-row" style={{ marginBottom: "0.75rem" }}>
            <div>
              <span className="eyebrow">
                <Info size={14} aria-hidden="true" />
                Promedio suavizado
              </span>
              <h2>Tu promedio ajustado (r̄_u)</h2>
            </div>
          </div>
          <div className="formula-box">
            <code>
              r̄_u = (Σ r_ui + β·C) / (n + β)
              {numCalifUsuario > 0
                ? ` = (${sumaUsuario} + ${BETA_PROMEDIO}·${promedioGlobal.toFixed(2)}) / (${numCalifUsuario} + ${BETA_PROMEDIO}) = ${promedioUsuario.toFixed(2)}`
                : `  (C = ${promedioGlobal.toFixed(2)}, β = ${BETA_PROMEDIO})`}
            </code>
          </div>
          <p className="muted-sm" style={{ marginTop: "0.7rem" }}>
            Acercar r̄ hacia la media global C = {promedioGlobal.toFixed(2)} (con peso β ={" "}
            {BETA_PROMEDIO}) evita que varias calificaciones iguales (como tres 5★) den 0/0
            en el coseno ajustado; conforme calificas más platillos, domina tu propio promedio.
          </p>
        </div>

        {/* c) Similitud del usuario actual con todos los demás */}
        <div className="card module-block">
          <div className="section-head-row">
            <div>
              <span className="eyebrow">
                <Users size={14} aria-hidden="true" />
                Similitud usuario-usuario
              </span>
              <h2>Tu similitud con los {SIM_USERS.length} comensales</h2>
              <p className="muted-sm">
                Se requieren ≥{MIN_ITEMS_COMUN} recetas en común; la similitud se pondera
                por min(n, {N_SIGNIFICANCIA}) / {N_SIGNIFICANCIA}. Top k = los k más
                parecidos en general; para cada receta se usan los k más parecidos que sí la
                calificaron.
              </p>
            </div>

            <label className="k-control">
              <span>Vecinos k = {kVecinos}</span>
              <input
                type="range"
                min={1}
                max={8}
                value={kVecinos}
                onChange={(e) => setKVecinos(Number(e.target.value))}
              />
            </label>
          </div>

          {avisoColaborativo && (
            <div className="collab-notice" role="status">
              <Info size={16} aria-hidden="true" />
              <span>{avisoColaborativo}</span>
            </div>
          )}

          {numCalifUsuario === 0 ? (
            <div className="empty-state">
              <p className="muted-sm">
                Aún estás en arranque en frío (0 calificaciones).{" "}
                <Link to="/explorar">Califica o guarda en favoritos al menos 1 receta</Link>{" "}
                para calcular tu similitud del coseno ajustado en vivo.
              </p>
            </div>
          ) : (
            <div className="sim-bars">
              {vecinos.map((v) => {
                const anchoPct = Math.abs(v.similitud) * 50;
                const esPos = v.similitud >= 0;
                const usado = usadosEnPrediccion.has(v.userId);
                return (
                  <div
                    key={v.userId}
                    className={`sim-row${v.esTopK ? " is-topk" : ""}${usado ? " is-used" : ""}`}
                  >
                    <div className="sim-user">
                      <span
                        className="sim-avatar"
                        style={{ backgroundColor: v.avatarColor }}
                        aria-hidden="true"
                      >
                        {v.iniciales}
                      </span>
                      <div>
                        <strong>{v.nombre}</strong>
                        <span className="muted-xs">
                          {v.personalidad} · {v.itemsEnComun} en común · bruta{" "}
                          {v.similitudBruta.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <div className="sim-track" aria-label={`Similitud ${v.similitud.toFixed(2)}`}>
                      <div className="sim-zero" />
                      <div
                        className={`sim-fill ${esPos ? "is-pos" : "is-neg"}`}
                        style={{
                          width: `${anchoPct}%`,
                          left: esPos ? "50%" : `${50 - anchoPct}%`,
                        }}
                      />
                    </div>

                    <div className="sim-val">
                      <span>{v.similitud.toFixed(3)}</span>
                      {v.esTopK && <span className="topk-badge">Top k</span>}
                      {usado && <span className="used-badge">Usado en p(u,i)</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* d) Paso a paso numérico de una recomendación */}
        {recomendacionActiva && (
          <div className="card module-block">
            <div className="section-head-row">
              <div>
                <span className="eyebrow">
                  <Calculator size={14} aria-hidden="true" />
                  Fórmula con números reales
                </span>
                <h2>Paso a paso de una recomendación</h2>
              </div>

              <label className="select-recipe-label">
                <span>Receta recomendada:</span>
                <select
                  value={recomendacionActiva.receta.id}
                  onChange={(e) => setRecetaElegidaId(e.target.value)}
                >
                  {recomendaciones.slice(0, 12).map((r) => (
                    <option key={r.receta.id} value={r.receta.id}>
                      {r.receta.titulo}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="formula-box">
              <code>
                p(u, i) = r̄_u + Σ [ sim(u, v) · (r_vi − r̄_v) ] / Σ |sim(u, v)|
              </code>
            </div>

            {recomendacionActiva.traza.aportes.length === 0 ? (
              <p className="muted-sm" style={{ marginTop: "14px" }}>
                Para <strong>{recomendacionActiva.receta.titulo}</strong> aún no hay vecinos
                con similitud positiva que la hayan calificado (etapa:{" "}
                <strong>{recomendacionActiva.etapa}</strong>). Se usa tu puntaje de
                contenido (<strong>{recomendacionActiva.traza.puntajeContenido.toFixed(2)}</strong>)
                y popularidad bayesiana (
                <strong>{recomendacionActiva.traza.puntajeBayesiano.toFixed(2)}</strong>) →
                puntaje final <strong>{recomendacionActiva.puntaje.toFixed(2)}</strong>.
              </p>
            ) : (
              <div className="trace-wrap">
                <p className="muted-sm">
                  Tu promedio ajustado actual es{" "}
                  <strong>r̄_u = {recomendacionActiva.traza.promedioUsuario.toFixed(2)}</strong>.
                  Vecinos seleccionados (sim &gt; 0) que calificaron{" "}
                  <strong>{recomendacionActiva.receta.titulo}</strong>:
                </p>

                <div className="table-scroll">
                  <table className="trace-table">
                    <thead>
                      <tr>
                        <th>Vecino v</th>
                        <th>sim(u, v)</th>
                        <th>r_vi</th>
                        <th>r̄_v (ajustado)</th>
                        <th>r_vi − r̄_v</th>
                        <th>sim · (r_vi − r̄_v)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recomendacionActiva.traza.aportes.map((a) => (
                        <tr key={a.userId}>
                          <td>{a.nombre}</td>
                          <td>{a.similitud.toFixed(3)}</td>
                          <td>{a.calificacionVecino}</td>
                          <td>{a.promedioVecino.toFixed(2)}</td>
                          <td>
                            {a.diferenciaCentrada >= 0
                              ? `+${a.diferenciaCentrada.toFixed(2)}`
                              : a.diferenciaCentrada.toFixed(2)}
                          </td>
                          <td>
                            {a.productoPonderado >= 0
                              ? `+${a.productoPonderado.toFixed(3)}`
                              : a.productoPonderado.toFixed(3)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="trace-result">
                  <span>
                    p(u, i) = {recomendacionActiva.traza.promedioUsuario.toFixed(2)} + (
                    {recomendacionActiva.traza.numerador.toFixed(3)} /{" "}
                    {recomendacionActiva.traza.denominador.toFixed(3)}) ={" "}
                    <strong>
                      {recomendacionActiva.traza.prediccionColaborativa?.toFixed(2)} ★
                    </strong>
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* a y b) Matriz de calificaciones y matriz centrada */}
        <div className="card module-block">
          <div className="section-head-row">
            <div>
              <span className="eyebrow">
                <Table2 size={14} aria-hidden="true" />
                Matriz usuarios × recetas
              </span>
              <h2>
                {modoMatriz === "bruta"
                  ? "Matriz de calificaciones (1–5)"
                  : "Matriz centrada (r − r̄ ajustado)"}
              </h2>
              <p className="muted-sm">
                Las celdas vacías muestran ítems aún no calificados. Mostrando 22 recetas
                representativas (priorizando las que ya calificaste).
              </p>
            </div>

            <div className="auth-tabs" style={{ marginBottom: 0 }}>
              <button
                type="button"
                className={`auth-tab${modoMatriz === "bruta" ? " is-active" : ""}`}
                onClick={() => setModoMatriz("bruta")}
              >
                <Layers size={15} aria-hidden="true" />
                Original (r)
              </button>
              <button
                type="button"
                className={`auth-tab${modoMatriz === "centrada" ? " is-active" : ""}`}
                onClick={() => setModoMatriz("centrada")}
              >
                Centrada (r − r̄)
              </button>
            </div>
          </div>

          <div className="table-scroll">
            <table className="heatmap-table">
              <thead>
                <tr>
                  <th className="sticky-col">Usuario</th>
                  <th>r̄ (ajustado)</th>
                  {columnasMatriz.map((r) => (
                    <th key={r.id} title={r.titulo}>
                      <Link to={`/receta/${r.id}`}>{r.id.toUpperCase()}</Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filasUsuarios.map((fila) => (
                  <tr key={fila.id} className={fila.esActual ? "is-current-user" : ""}>
                    <td className="sticky-col">
                      <strong>{fila.nombre}</strong>
                      <span className="muted-xs">{fila.subtitulo}</span>
                    </td>
                    <td className="mean-cell">
                      {fila.promedio > 0 ? fila.promedio.toFixed(2) : "—"}
                    </td>
                    {columnasMatriz.map((receta) => {
                      const val = fila.calificaciones[receta.id];
                      const texto =
                        val === undefined
                          ? "·"
                          : modoMatriz === "bruta"
                            ? String(val)
                            : (val - fila.promedio >= 0 ? "+" : "") +
                              (val - fila.promedio).toFixed(1);
                      return (
                        <td
                          key={receta.id}
                          className={val === undefined ? "is-empty" : ""}
                          style={{ backgroundColor: colorCelda(val, fila.promedio) }}
                          title={`${fila.nombre} · ${receta.titulo}: ${texto}`}
                        >
                          {texto}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
