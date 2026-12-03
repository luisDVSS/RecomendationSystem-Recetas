import { Check, Clock, Eye, Heart, Leaf, LogOut, RotateCcw, Star } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { RecipeCard } from "../components/ui/RecipeCard";
import { useEatTeam } from "../context/useEatTeam";
import { ALL_CATEGORIES, RECIPE_BY_ID } from "../data/catalog";

const NOMBRE_ETAPA = {
  "arranque-en-frio": "Arranque en frío (0 calificaciones)",
  transicion: "Transición híbrida (1–2 calificaciones)",
  colaborativo: "Colaborativo activo (3+ calificaciones)",
};

/**
 * Perfil del usuario activo:
 * Muestra sus calificaciones, favoritos, historial de vistas, categorías editables
 * y el botón "Reiniciar demo" para limpiar sus interacciones en vivo.
 */
export default function Perfil() {
  const {
    usuario,
    etapa,
    promedioUsuario,
    calificacionesEfectivas,
    actualizarPerfilGusto,
    reiniciarDemo,
    cerrarSesion,
  } = useEatTeam();

  const [tab, setTab] = useState<"calificaciones" | "favoritos" | "vistas">("calificaciones");
  const [guardadoOk, setGuardadoOk] = useState(false);

  useEffect(() => {
    if (!guardadoOk) return;
    const timer = setTimeout(() => setGuardadoOk(false), 1800);
    return () => clearTimeout(timer);
  }, [guardadoOk]);

  if (!usuario) {
    return (
      <section className="section">
        <div className="container card empty-state">
          <h2>Aún no has iniciado sesión</h2>
          <p className="lead">
            Crea una cuenta o inicia sesión para ver tus calificaciones, favoritos e
            historial de recetas.
          </p>
          <Link to="/entrar" className="btn btn--dark">
            Entrar o registrarme
          </Link>
        </div>
      </section>
    );
  }

  const toggleCategoria = (cat: string) => {
    const yaEsta = usuario.categoriasFavoritas.includes(cat);
    if (yaEsta && usuario.categoriasFavoritas.length <= 3) return;
    const nuevas = yaEsta
      ? usuario.categoriasFavoritas.filter((c) => c !== cat)
      : [...usuario.categoriasFavoritas, cat];
    actualizarPerfilGusto(nuevas, usuario.preferencias);
    setGuardadoOk(true);
  };

  const togglePreferencia = (campo: "vegetariano" | "rapido30Min") => {
    actualizarPerfilGusto(usuario.categoriasFavoritas, {
      ...usuario.preferencias,
      [campo]: !usuario.preferencias[campo],
    });
  };

  const recetasCalificadas = Object.keys(usuario.calificaciones)
    .map((id) => RECIPE_BY_ID[id])
    .filter(Boolean);

  const recetasFavoritas = usuario.favoritos
    .map((id) => RECIPE_BY_ID[id])
    .filter(Boolean);

  const recetasVistas = [...usuario.vistas]
    .reverse()
    .map((id) => RECIPE_BY_ID[id])
    .filter(Boolean);

  return (
    <section className="section">
      <div className="container">
        <div className="profile-header card">
          <div>
            <span className="eyebrow">{NOMBRE_ETAPA[etapa]}</span>
            <h1>{usuario.nombre}</h1>
            <p className="muted-sm">{usuario.correo}</p>
          </div>

          <div className="profile-actions">
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={reiniciarDemo}
              title="Borra tus calificaciones, favoritos y vistas sin cerrar sesión"
            >
              <RotateCcw size={15} aria-hidden="true" />
              Reiniciar demo
            </button>
            <button
              type="button"
              className="btn btn--dark btn--sm"
              onClick={cerrarSesion}
            >
              <LogOut size={15} aria-hidden="true" />
              Cerrar sesión
            </button>
          </div>
        </div>

        <div className="profile-stats">
          <div className="card stat-card">
            <Star size={18} aria-hidden="true" />
            <strong>{Object.keys(calificacionesEfectivas).length}</strong>
            <span>Calificaciones efectivas</span>
          </div>
          <div className="card stat-card">
            <Heart size={18} aria-hidden="true" />
            <strong>{usuario.favoritos.length}</strong>
            <span>Favoritos guardados</span>
          </div>
          <div className="card stat-card">
            <Eye size={18} aria-hidden="true" />
            <strong>{usuario.vistas.length}</strong>
            <span>Recetas vistas</span>
          </div>
          <div className="card stat-card">
            <span className="stat-symbol">r̄</span>
            <strong>{promedioUsuario > 0 ? promedioUsuario.toFixed(2) : "—"}</strong>
            <span>Tu promedio</span>
          </div>
        </div>

        <div className="card profile-cats">
          <div className="section-head-row">
            <div>
              <h2>Mis categorías favoritas</h2>
              <p className="muted-sm">
                Mínimo 3 categorías. Cada cambio recalcula tus recomendaciones en vivo.
              </p>
            </div>
            {guardadoOk && (
              <span className="save-pill">
                <Check size={14} aria-hidden="true" />
                Actualizado
              </span>
            )}
          </div>

          <div className="category-pills">
            {ALL_CATEGORIES.map((cat) => {
              const activa = usuario.categoriasFavoritas.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  className={`chip-toggle${activa ? " is-selected" : ""}`}
                  onClick={() => toggleCategoria(cat)}
                  aria-pressed={activa}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="prefs-toggles" style={{ marginTop: "14px" }}>
            <button
              type="button"
              className={`chip-toggle${usuario.preferencias.vegetariano ? " is-selected" : ""}`}
              onClick={() => togglePreferencia("vegetariano")}
            >
              <Leaf size={15} aria-hidden="true" />
              Solo vegetariano / vegano
            </button>
            <button
              type="button"
              className={`chip-toggle${usuario.preferencias.rapido30Min ? " is-selected" : ""}`}
              onClick={() => togglePreferencia("rapido30Min")}
            >
              <Clock size={15} aria-hidden="true" />
              Menos de 30 minutos
            </button>
          </div>
        </div>

        <div className="profile-tabs" role="tablist" aria-label="Actividad del usuario">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "calificaciones"}
            className={`chip-toggle${tab === "calificaciones" ? " is-selected" : ""}`}
            onClick={() => setTab("calificaciones")}
          >
            Mis calificaciones ({recetasCalificadas.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "favoritos"}
            className={`chip-toggle${tab === "favoritos" ? " is-selected" : ""}`}
            onClick={() => setTab("favoritos")}
          >
            Mis favoritos ({recetasFavoritas.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "vistas"}
            className={`chip-toggle${tab === "vistas" ? " is-selected" : ""}`}
            onClick={() => setTab("vistas")}
          >
            Historial de vistas ({recetasVistas.length})
          </button>
        </div>

        {tab === "calificaciones" &&
          (recetasCalificadas.length > 0 ? (
            <div className="recipe-grid">
              {recetasCalificadas.map((receta) => (
                <RecipeCard key={receta.id} receta={receta} />
              ))}
            </div>
          ) : (
            <div className="card empty-state">
              <p className="muted-sm">
                Todavía no calificas ninguna receta.{" "}
                <Link to="/explorar">Explora el catálogo</Link> y asigna estrellas.
              </p>
            </div>
          ))}

        {tab === "favoritos" &&
          (recetasFavoritas.length > 0 ? (
            <div className="recipe-grid">
              {recetasFavoritas.map((receta) => (
                <RecipeCard key={receta.id} receta={receta} />
              ))}
            </div>
          ) : (
            <div className="card empty-state">
              <p className="muted-sm">
                Aún no tienes favoritos. Toca el corazón en cualquier receta para guardarla.
              </p>
            </div>
          ))}

        {tab === "vistas" &&
          (recetasVistas.length > 0 ? (
            <div className="recipe-grid">
              {recetasVistas.map((receta) => (
                <RecipeCard key={receta.id} receta={receta} />
              ))}
            </div>
          ) : (
            <div className="card empty-state">
              <p className="muted-sm">
                Tu historial está vacío. Abre cualquier receta para ver sus ingredientes y pasos.
              </p>
            </div>
          ))}
      </div>
    </section>
  );
}
