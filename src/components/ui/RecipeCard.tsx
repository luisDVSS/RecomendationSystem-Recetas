import { Clock, Flame, Heart, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { useEatTeam } from "../../context/EatTeamContext";
import type { Receta } from "../../types/eatteam";
import { RatingStars } from "./RatingStars";
import { RecipeImage } from "./RecipeImage";

interface RecipeCardProps {
  receta: Receta;
  motivo?: string;
  prediccion?: number | null;
}

/**
 * Tarjeta editorial de receta.
 * Permite marcar favorito, calificar con estrellas al instante y navegar al detalle.
 */
export function RecipeCard({ receta, motivo, prediccion }: RecipeCardProps) {
  const { usuario, calificarReceta, alternarFavorito, popularidad } = useEatTeam();

  const califExplicita = usuario?.calificaciones[receta.id] ?? 0;
  const esFavorito = usuario?.favoritos.includes(receta.id) ?? false;
  const esImplicita = califExplicita === 0 && esFavorito;
  const valorMostrado = califExplicita > 0 ? califExplicita : esFavorito ? 4 : 0;
  const pop = popularidad[receta.id];

  return (
    <article className="card recipe-card">
      <div className="recipe-media">
        <Link to={`/receta/${receta.id}`} className="recipe-media-link">
          <RecipeImage src={receta.imagen} alt={receta.titulo} titulo={receta.titulo} />
        </Link>

        {usuario && (
          <button
            type="button"
            className={`fav-btn${esFavorito ? " is-active" : ""}`}
            onClick={() => alternarFavorito(receta.id)}
            aria-label={esFavorito ? "Quitar de favoritos" : "Guardar en favoritos"}
            aria-pressed={esFavorito}
          >
            <Heart
              size={17}
              fill={esFavorito ? "currentColor" : "none"}
              aria-hidden="true"
            />
          </button>
        )}

        <span className="recipe-cuisine-pill">{receta.cocina}</span>
      </div>

      <div className="recipe-body">
        {motivo && (
          <div className="why-chip" title="Explicación de la recomendación">
            <Sparkles size={13} aria-hidden="true" />
            <span>{motivo}</span>
          </div>
        )}

        <h3 className="recipe-title">
          <Link to={`/receta/${receta.id}`}>{receta.titulo}</Link>
        </h3>

        <p className="recipe-desc">{receta.descripcion}</p>

        <div className="recipe-meta">
          <span>
            <Clock size={14} aria-hidden="true" />
            {receta.tiempoMin} min
          </span>
          <span>
            <Flame size={14} aria-hidden="true" />
            {receta.calorias} kcal
          </span>
          <span>${receta.costoMxn} MXN</span>
        </div>

        <div className="recipe-footer">
          {usuario ? (
            <div className="recipe-rate-box">
              <RatingStars
                valor={valorMostrado}
                esImplicita={esImplicita}
                onChange={(estrellas) => calificarReceta(receta.id, estrellas)}
                label={`Calificar ${receta.titulo}`}
              />
              {esImplicita && (
                <span className="rate-hint">Favorito (4★ implícitas)</span>
              )}
            </div>
          ) : (
            <span className="rate-hint">
              Promedio: {pop ? pop.puntaje.toFixed(1) : "4.0"} ★ ({pop?.votos ?? 0})
            </span>
          )}

          {typeof prediccion === "number" && (
            <span className="pred-badge" title="Predicción p(u, i)">
              p = {prediccion.toFixed(1)}★
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
