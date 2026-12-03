import { Check, Clock, Leaf, Sparkles } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useEatTeam } from "../context/EatTeamContext";
import { ALL_CATEGORIES, RECIPES } from "../data/catalog";

const DESCRIPCIONES_CATEGORIA: Record<string, string> = {
  Mexicana: "Tacos, chilaquiles, pozole y salsas",
  Italiana: "Pastas, pizzas, risotto y tiramisú",
  Asiática: "Ramen, pad thai, curry y wok",
  Mediterránea: "Falafel, ensaladas, salmón y hummus",
  Americana: "Hamburguesas, hotcakes y alitas",
  Postres: "Chocolate, flan, tartas y mousse",
  Saludable: "Bowls frescos y cocina ligera",
  Vegana: "100% basado en plantas",
  Vegetariana: "Sin carne ni mariscos",
  Desayunos: "Para empezar la mañana",
  Bebidas: "Aguas frescas, smoothies y cafés",
  Picante: "Con chile y especias intensas",
  Rápida: "Listas en 25 min o menos",
  "Plato fuerte": "Comidas completas y sustanciosas",
  Económica: "Ingredientes accesibles",
  Sopa: "Caldos y cremas calientes",
  Tradicional: "Recetas clásicas de casa",
};

/**
 * Onboarding inicial (prevención de arranque en frío):
 * El usuario elige al menos 3 categorías favoritas y preferencias opcionales.
 */
export default function Onboarding() {
  const { usuario, completarOnboarding } = useEatTeam();
  const navigate = useNavigate();

  const [seleccionadas, setSeleccionadas] = useState<string[]>(
    usuario?.categoriasFavoritas ?? []
  );
  const [vegetariano, setVegetariano] = useState(
    usuario?.preferencias.vegetariano ?? false
  );
  const [rapido30Min, setRapido30Min] = useState(
    usuario?.preferencias.rapido30Min ?? false
  );

  if (!usuario) {
    return (
      <section className="section">
        <div className="container card empty-state">
          <h2>Primero crea tu cuenta</h2>
          <p className="lead">
            Para guardar tus categorías favoritas y calcular tus recomendaciones iniciales,
            regístrate o inicia sesión.
          </p>
          <Link to="/entrar" className="btn btn--dark">
            Ir a Entrar
          </Link>
        </div>
      </section>
    );
  }

  const toggleCategoria = (cat: string) => {
    setSeleccionadas((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat]
    );
  };

  const puedeContinuar = seleccionadas.length >= 3;

  const manejarGuardar = (e: FormEvent) => {
    e.preventDefault();
    if (!puedeContinuar) return;
    completarOnboarding(seleccionadas, { vegetariano, rapido30Min });
    navigate("/");
  };

  const conteoPorCat = (cat: string) =>
    RECIPES.filter((r) => r.categorias.includes(cat)).length;

  return (
    <section className="section">
      <div className="container">
        <div className="page-head">
          <span className="eyebrow">
            <Sparkles size={14} aria-hidden="true" />
            Paso único · Arranque en frío
          </span>
          <h1>Hola {usuario.nombre.split(" ")[0]}, ¿qué se te antoja?</h1>
          <p className="lead">
            Elige <strong>mínimo 3 categorías</strong> para armar tus primeras
            recomendaciones desde el instante en que entres al inicio.
          </p>
        </div>

        <form onSubmit={manejarGuardar}>
          <div className="onboarding-grid">
            {ALL_CATEGORIES.map((cat) => {
              const activa = seleccionadas.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  className={`cat-card${activa ? " is-selected" : ""}`}
                  onClick={() => toggleCategoria(cat)}
                  aria-pressed={activa}
                >
                  <div className="cat-card-top">
                    <strong>{cat}</strong>
                    <span className="cat-check" aria-hidden="true">
                      {activa && <Check size={14} />}
                    </span>
                  </div>
                  <p className="cat-card-desc">
                    {DESCRIPCIONES_CATEGORIA[cat] ?? "Recetas variadas"}
                  </p>
                  <span className="cat-card-count">{conteoPorCat(cat)} recetas</span>
                </button>
              );
            })}
          </div>

          <div className="card prefs-bar">
            <div>
              <h3>Preferencias opcionales</h3>
              <p className="muted-sm">
                Ayudan a afinar tus sugerencias iniciales antes de calificar platillos.
              </p>
            </div>
            <div className="prefs-toggles">
              <button
                type="button"
                className={`chip-toggle${vegetariano ? " is-selected" : ""}`}
                onClick={() => setVegetariano((v) => !v)}
                aria-pressed={vegetariano}
              >
                <Leaf size={16} aria-hidden="true" />
                Solo vegetariano / vegano
              </button>
              <button
                type="button"
                className={`chip-toggle${rapido30Min ? " is-selected" : ""}`}
                onClick={() => setRapido30Min((v) => !v)}
                aria-pressed={rapido30Min}
              >
                <Clock size={16} aria-hidden="true" />
                Menos de 30 minutos
              </button>
            </div>
          </div>

          <div className="onboarding-footer">
            <span className="muted-sm">
              Seleccionadas: <strong>{seleccionadas.length}</strong> / mínimo 3
            </span>
            <button
              type="submit"
              className="btn btn--dark"
              disabled={!puedeContinuar}
            >
              Ver mis recomendaciones
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
