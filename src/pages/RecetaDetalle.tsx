import { ArrowLeft, Clock, DollarSign, Flame, Heart, Users } from "lucide-react";
import { useEffect, useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { RatingStars } from "../components/ui/RatingStars";
import { RecipeCard } from "../components/ui/RecipeCard";
import { RecipeImage } from "../components/ui/RecipeImage";
import { useEatTeam } from "../context/useEatTeam";
import { RECIPE_BY_ID, RECIPES } from "../data/catalog";
import { recomendarSimilares } from "../lib/recommender";

/**
 * Detalle completo de una receta:
 * foto en marco editorial, datos nutricionales/costo, ingredientes, pasos,
 * calificación con estrellas, favorito y recetas similares.
 * Al abrirla registra una vista (señal implícita para sus categorías).
 */
export default function RecetaDetalle() {
  const { id } = useParams();
  const {
    usuario,
    calificarReceta,
    alternarFavorito,
    registrarVista,
    popularidad,
  } = useEatTeam();

  const receta = id ? RECIPE_BY_ID[id] : undefined;
  const recetaId = receta?.id;
  const usuarioId = usuario?.id;

  useEffect(() => {
    if (recetaId && usuarioId) {
      registrarVista(recetaId);
    }
  }, [recetaId, usuarioId, registrarVista]);

  const similares = useMemo(() => {
    if (!receta) return [];
    return recomendarSimilares(receta, RECIPES, 3);
  }, [receta]);

  if (!receta) {
    return (
      <section className="section">
        <div className="container card empty-state">
          <h2>Receta no encontrada</h2>
          <p className="lead">El platillo que buscas no existe en el catálogo.</p>
          <Link to="/explorar" className="btn btn--dark">
            Volver a Explorar
          </Link>
        </div>
      </section>
    );
  }

  const califExplicita = usuario?.calificaciones[receta.id] ?? 0;
  const esFavorito = usuario?.favoritos.includes(receta.id) ?? false;
  const esImplicita = califExplicita === 0 && esFavorito;
  const valorMostrado = califExplicita > 0 ? califExplicita : esFavorito ? 4 : 0;
  const pop = popularidad[receta.id];

  return (
    <section className="section">
      <div className="container">
        <Link to="/explorar" className="back-link">
          <ArrowLeft size={16} aria-hidden="true" />
          Volver al catálogo
        </Link>

        <div className="detail-grid">
          <div className="detail-visual">
            <div className="arch-frame detail-arch">
              <div className="arch">
                <RecipeImage
                  src={receta.imagen}
                  alt={receta.titulo}
                  titulo={receta.titulo}
                />
              </div>
            </div>
          </div>

          <div className="detail-copy">
            <div className="detail-cats">
              {receta.categorias.map((cat) => (
                <span key={cat} className="pill-tag">
                  {cat}
                </span>
              ))}
            </div>

            <h1>{receta.titulo}</h1>
            <p className="lead">{receta.descripcion}</p>

            <div className="detail-stats">
              <div className="stat-box">
                <Clock size={17} aria-hidden="true" />
                <span>{receta.tiempoMin} min</span>
              </div>
              <div className="stat-box">
                <Users size={17} aria-hidden="true" />
                <span>{receta.porciones} porciones</span>
              </div>
              <div className="stat-box">
                <Flame size={17} aria-hidden="true" />
                <span>{receta.calorias} kcal</span>
              </div>
              <div className="stat-box">
                <DollarSign size={17} aria-hidden="true" />
                <span>~${receta.costoMxn} MXN</span>
              </div>
            </div>

            <div className="card detail-interact">
              {usuario ? (
                <>
                  <div>
                    <span className="muted-sm">Tu calificación</span>
                    <RatingStars
                      valor={valorMostrado}
                      esImplicita={esImplicita}
                      size={22}
                      onChange={(estrellas) => calificarReceta(receta.id, estrellas)}
                      label={`Calificar ${receta.titulo}`}
                    />
                    {esImplicita && (
                      <span className="rate-hint">
                        Guardada en favoritos (cuenta como 4★ implícitas)
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    className={`btn ${esFavorito ? "btn--dark" : "btn--ghost"}`}
                    onClick={() => alternarFavorito(receta.id)}
                  >
                    <Heart
                      size={16}
                      fill={esFavorito ? "currentColor" : "none"}
                      aria-hidden="true"
                    />
                    {esFavorito ? "En favoritos" : "Guardar en favoritos"}
                  </button>
                </>
              ) : (
                <div className="detail-guest">
                  <span>
                    Promedio de comensales: <strong>{pop.puntaje.toFixed(1)} ★</strong> (
                    {pop.votos} votos)
                  </span>
                  <Link to="/entrar" className="btn btn--dark btn--sm">
                    Entra para calificar
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="detail-body-grid">
          <div className="card detail-panel">
            <h2>Ingredientes</h2>
            <ul className="ingredient-list">
              {receta.ingredientes.map((ing) => (
                <li key={ing}>{ing}</li>
              ))}
            </ul>
          </div>

          <div className="card detail-panel">
            <h2>Preparación</h2>
            <ol className="steps-list">
              {receta.pasos.map((paso) => (
                <li key={paso}>{paso}</li>
              ))}
            </ol>
          </div>
        </div>

        {similares.length > 0 && (
          <div className="detail-similar">
            <h2>Recetas similares</h2>
            <div className="recipe-grid">
              {similares.map((sim) => (
                <RecipeCard
                  key={sim.id}
                  receta={sim}
                  motivo={`Comparte estilo con ${receta.titulo}`}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
