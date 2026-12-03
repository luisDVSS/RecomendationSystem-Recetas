import { ArrowRight, Flame, Info, Sparkles, Star } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router-dom";
import { RecipeCard } from "../components/ui/RecipeCard";
import { useEatTeam } from "../context/useEatTeam";
import { RECIPE_BY_ID, RECIPES } from "../data/catalog";
import { recomendarSimilares } from "../lib/recommender";

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1200&q=80";

const ETIQUETA_ETAPA = {
  "arranque-en-frio": "Etapa 1 · Arranque en frío (categorías + popularidad bayesiana)",
  transicion: "Etapa 2 · Transición híbrida (contenido + colaborativo)",
  colaborativo: "Etapa 3 · Filtrado colaborativo (coseno ajustado, k = 5)",
};

/**
 * Página de inicio:
 * Hero editorial + "Recomendado para ti" + "Lo más popular" + "Porque te gustó X".
 */
export default function Inicio() {
  const {
    usuario,
    etapa,
    avisoColaborativo,
    recomendaciones,
    popularidad,
    calificacionesEfectivas,
  } = useEatTeam();

  const recomendadasTop = recomendaciones.slice(0, 6);

  const masPopulares = useMemo(() => {
    return [...RECIPES]
      .sort(
        (a, b) =>
          (popularidad[b.id]?.puntaje ?? 0) - (popularidad[a.id]?.puntaje ?? 0)
      )
      .slice(0, 6);
  }, [popularidad]);

  const anclaGusto = useMemo(() => {
    if (!usuario) return null;
    const mejorCalificada = Object.entries(calificacionesEfectivas)
      .filter(([, score]) => score >= 4)
      .sort((a, b) => b[1] - a[1])[0]?.[0];

    const ultimaVista = usuario.vistas[usuario.vistas.length - 1];
    const idOrigen = mejorCalificada ?? ultimaVista;
    return idOrigen ? RECIPE_BY_ID[idOrigen] ?? null : null;
  }, [usuario, calificacionesEfectivas]);

  const similaresAAncla = useMemo(() => {
    if (!anclaGusto) return [];
    const excluir = new Set(Object.keys(calificacionesEfectivas));
    return recomendarSimilares(anclaGusto, RECIPES, 3, excluir);
  }, [anclaGusto, calificacionesEfectivas]);

  return (
    <>
      <section className="hero">
        <div className="hero-glow hero-glow--one" aria-hidden="true" />
        <div className="hero-glow hero-glow--two" aria-hidden="true" />

        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">
              <Sparkles size={14} aria-hidden="true" />
              {usuario
                ? ETIQUETA_ETAPA[etapa]
                : "Sistemas para la Toma de Decisiones · Tarea 12"}
            </span>

            <h1 className="hero-title">
              Recetas que te <em>encuentran</em> a ti.
            </h1>

            <p className="lead">
              {usuario
                ? `Hola ${usuario.nombre.split(" ")[0]}, cada receta que ves, guardas o calificas recalcula tu menú en vivo usando similitud del coseno ajustado.`
                : "EatTeam aprende de tus gustos y te arma el menú. Detrás de cada sugerencia hay un sistema de recomendación que puedes revisar, con fórmula y números reales."}
            </p>

            <div className="hero-actions">
              {usuario ? (
                <>
                  <Link to="/explorar" className="btn btn--dark">
                    Explorar {RECIPES.length} recetas
                  </Link>
                  <Link to="/como-recomendamos" className="btn btn--ghost">
                    Ver cómo te recomendamos
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/entrar" className="btn btn--dark">
                    Comenzar
                  </Link>
                  <Link to="/explorar" className="btn btn--ghost">
                    Explorar recetas
                  </Link>
                </>
              )}
            </div>

            <p className="hero-note">
              <Star size={15} fill="currentColor" aria-hidden="true" />
              Recomendaciones desde el primer clic, sin esperar a calificar.
            </p>
          </div>

          <div className="hero-visual">
            <div className="arch-frame">
              <div className="arch">
                <img
                  src={HERO_IMAGE}
                  alt="Platillo saludable con vegetales frescos"
                  fetchPriority="high"
                />
              </div>
            </div>

            <div className="hero-float" aria-hidden="true">
              <span className="hero-float-icon">
                <Star size={18} />
              </span>
              <span>
                <strong>Recomendado para ti</strong>
                <span>
                  {recomendadasTop[0]?.motivo ?? "A 3 usuarios parecidos les encantó"}
                </span>
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head-row">
            <div>
              <span className="eyebrow">
                <Sparkles size={14} aria-hidden="true" />
                Para ti
              </span>
              <h2>Recomendado para ti</h2>
              <p className="muted-sm">
                {usuario
                  ? "Actualizado al instante con tus categorías, vistas, favoritos y calificaciones."
                  : "Vista previa basada en popularidad y categorías iniciales. Crea tu cuenta para personalizarlo."}
              </p>
            </div>
            <Link to="/como-recomendamos" className="btn btn--ghost btn--sm">
              ¿Cómo funciona?
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          {usuario && avisoColaborativo && (
            <div className="collab-notice" role="status">
              <Info size={16} aria-hidden="true" />
              <span>{avisoColaborativo}</span>
            </div>
          )}

          <div className="recipe-grid">
            {recomendadasTop.map((item) => (
              <RecipeCard
                key={item.receta.id}
                receta={item.receta}
                motivo={item.motivo}
                prediccion={item.prediccionEstrellas}
              />
            ))}
          </div>
        </div>
      </section>

      {anclaGusto && similaresAAncla.length > 0 && (
        <section className="section section--tinted">
          <div className="container">
            <div className="section-head-row">
              <div>
                <span className="eyebrow">Basado en tu historial</span>
                <h2>Porque te gustó {anclaGusto.titulo}</h2>
              </div>
              <Link to={`/receta/${anclaGusto.id}`} className="btn btn--ghost btn--sm">
                Ver receta origen
              </Link>
            </div>

            <div className="recipe-grid">
              {similaresAAncla.map((receta) => (
                <RecipeCard
                  key={receta.id}
                  receta={receta}
                  motivo={`Similar a ${anclaGusto.titulo}`}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section">
        <div className="container">
          <div className="section-head-row">
            <div>
              <span className="eyebrow">
                <Flame size={14} aria-hidden="true" />
                Promedio bayesiano
              </span>
              <h2>Lo más popular</h2>
              <p className="muted-sm">
                Ordenado con promedio bayesiano para equilibrar calificación y número de votos.
              </p>
            </div>
            <Link to="/explorar" className="btn btn--ghost btn--sm">
              Ver catálogo completo
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          <div className="recipe-grid">
            {masPopulares.map((receta) => {
              const pop = popularidad[receta.id];
              return (
                <RecipeCard
                  key={receta.id}
                  receta={receta}
                  motivo={`${pop.puntaje.toFixed(1)}★ bayesiano · ${pop.votos} votos`}
                />
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
