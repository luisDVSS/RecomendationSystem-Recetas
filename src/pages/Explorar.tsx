import { RotateCcw, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { RecipeCard } from "../components/ui/RecipeCard";
import { ALL_CATEGORIES, RECIPES } from "../data/catalog";
import type { Dificultad } from "../types/eatteam";

/**
 * Página de exploración: catálogo completo de 58 recetas con búsqueda
 * y filtros por categoría, tiempo máximo, dificultad y calorías.
 */
export default function Explorar() {
  const [busqueda, setBusqueda] = useState("");
  const [categoria, setCategoria] = useState<string>("Todas");
  const [tiempoMax, setTiempoMax] = useState<number>(0);
  const [dificultad, setDificultad] = useState<"Todas" | Dificultad>("Todas");
  const [caloriasMax, setCaloriasMax] = useState<number>(0);

  const filtradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return RECIPES.filter((r) => {
      if (categoria !== "Todas" && !r.categorias.includes(categoria)) return false;
      if (tiempoMax > 0 && r.tiempoMin > tiempoMax) return false;
      if (dificultad !== "Todas" && r.dificultad !== dificultad) return false;
      if (caloriasMax > 0 && r.calorias > caloriasMax) return false;
      if (q) {
        const texto = `${r.titulo} ${r.descripcion} ${r.cocina} ${r.ingredientes.join(" ")}`.toLowerCase();
        if (!texto.includes(q)) return false;
      }
      return true;
    });
  }, [busqueda, categoria, tiempoMax, dificultad, caloriasMax]);

  const limpiarFiltros = () => {
    setBusqueda("");
    setCategoria("Todas");
    setTiempoMax(0);
    setDificultad("Todas");
    setCaloriasMax(0);
  };

  return (
    <section className="section">
      <div className="container">
        <div className="page-head">
          <span className="eyebrow">Catálogo EatTeam</span>
          <h1>Explorar {RECIPES.length} recetas</h1>
          <p className="lead">
            Filtra por cocina, tiempo, dificultad o calorías. Cada calificación o favorito
            que hagas aquí actualiza tus recomendaciones al instante.
          </p>
        </div>

        <div className="card filter-panel">
          <div className="filter-top">
            <label className="search-box">
              <Search size={17} aria-hidden="true" />
              <input
                type="search"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar por platillo, cocina o ingrediente..."
                aria-label="Buscar recetas"
              />
            </label>

            <div className="filter-selects">
              <select
                value={tiempoMax}
                onChange={(e) => setTiempoMax(Number(e.target.value))}
                aria-label="Filtrar por tiempo máximo"
              >
                <option value={0}>Cualquier tiempo</option>
                <option value={15}>Hasta 15 min</option>
                <option value={30}>Hasta 30 min</option>
                <option value={45}>Hasta 45 min</option>
              </select>

              <select
                value={dificultad}
                onChange={(e) => setDificultad(e.target.value as "Todas" | Dificultad)}
                aria-label="Filtrar por dificultad"
              >
                <option value="Todas">Todas las dificultades</option>
                <option value="Fácil">Fácil</option>
                <option value="Media">Media</option>
                <option value="Difícil">Difícil</option>
              </select>

              <select
                value={caloriasMax}
                onChange={(e) => setCaloriasMax(Number(e.target.value))}
                aria-label="Filtrar por calorías máximas"
              >
                <option value={0}>Cualquier caloría</option>
                <option value={300}>Hasta 300 kcal</option>
                <option value={450}>Hasta 450 kcal</option>
              </select>

              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={limpiarFiltros}
              >
                <RotateCcw size={14} aria-hidden="true" />
                Limpiar
              </button>
            </div>
          </div>

          <div className="category-pills" role="group" aria-label="Filtrar por categoría">
            <button
              type="button"
              className={`chip-toggle${categoria === "Todas" ? " is-selected" : ""}`}
              onClick={() => setCategoria("Todas")}
            >
              Todas ({RECIPES.length})
            </button>
            {ALL_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`chip-toggle${categoria === cat ? " is-selected" : ""}`}
                onClick={() => setCategoria(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <p className="results-count">
          Mostrando <strong>{filtradas.length}</strong> de {RECIPES.length} recetas
        </p>

        {filtradas.length === 0 ? (
          <div className="card empty-state">
            <h3>No encontramos recetas con esos filtros</h3>
            <p className="muted-sm">Prueba quitar algún filtro o buscar otro ingrediente.</p>
            <button type="button" className="btn btn--dark" onClick={limpiarFiltros}>
              Ver todas las recetas
            </button>
          </div>
        ) : (
          <div className="recipe-grid">
            {filtradas.map((receta) => (
              <RecipeCard key={receta.id} receta={receta} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
