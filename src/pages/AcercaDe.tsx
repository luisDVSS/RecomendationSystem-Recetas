import { BookOpen, GraduationCap, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { RECIPES, SIM_USERS } from "../data/catalog";

const INTEGRANTES = [
  {
    nombre: "Díaz Mondaca José Luis",
    iniciales: "JM",
    rol: "Arquitectura, motor de recomendación y validación",
    color: "#C5A376",
  },
  {
    nombre: "Cervantez López Raúl",
    iniciales: "RC",
    rol: "Catálogo culinario, usuarios simulados y pruebas",
    color: "#B88B72",
  },
  {
    nombre: "Muro López Sean Josué",
    iniciales: "SM",
    rol: "Diseño editorial, módulo explicativo y despliegue",
    color: "#B0935B",
  },
];

/**
 * Página "Acerca de":
 * Contexto académico de EatTeam, materia, universidad y tarjetas del equipo.
 */
export default function AcercaDe() {
  return (
    <section className="section">
      <div className="container">
        <div className="page-head">
          <span className="eyebrow">
            <GraduationCap size={14} aria-hidden="true" />
            Proyecto universitario
          </span>
          <h1>Acerca de EatTeam</h1>
          <p className="lead">
            <strong>EatTeam</strong> (juego de palabras con <em>“eat ’em”</em>, cómetelos) es
            un sistema de recomendación de recetas del mundo construido para demostrar cómo
            funciona el <strong>filtrado colaborativo con similitud del coseno ajustado</strong>{" "}
            y la prevención del arranque en frío en tiempo real.
          </p>
        </div>

        <div className="about-info-grid">
          <article className="card about-box">
            <BookOpen size={20} aria-hidden="true" />
            <h3>Datos académicos</h3>
            <ul className="about-list">
              <li>
                <strong>Universidad:</strong> Universidad Autónoma de Sinaloa (UAS)
              </li>
              <li>
                <strong>Facultad:</strong> Facultad de Ingeniería Mochis
              </li>
              <li>
                <strong>Carrera:</strong> Licenciatura en Ingeniería de Software
              </li>
              <li>
                <strong>Materia:</strong> Sistemas para la Toma de Decisiones · Grupo 401
              </li>
              <li>
                <strong>Actividad:</strong> Tarea 12 · Implementación de un sistema de
                recomendación simulado
              </li>
            </ul>
          </article>

          <article className="card about-box">
            <Sparkles size={20} aria-hidden="true" />
            <h3>¿Qué incluye la simulación?</h3>
            <ul className="about-list">
              <li>{RECIPES.length} recetas internacionales reales con categorías, ingredientes y pasos.</li>
              <li>{SIM_USERS.length} comensales simulados con personalidades contrastantes.</li>
              <li>Motor híbrido por etapas implementado desde cero sin librerías externas.</li>
              <li>Módulo didáctico interactivo con matriz, similitudes y fórmula paso a paso.</li>
            </ul>
            <div style={{ marginTop: "14px", display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <Link to="/como-recomendamos" className="btn btn--dark btn--sm">
                Ver módulo explicativo
              </Link>
              <Link to="/presentacion" className="btn btn--ghost btn--sm">
                Hoja de presentación
              </Link>
            </div>
          </article>
        </div>

        <div className="page-head" style={{ marginTop: "48px" }}>
          <span className="eyebrow">Equipo</span>
          <h2>Integrantes del Grupo 401</h2>
        </div>

        <div className="team-grid">
          {INTEGRANTES.map((persona) => (
            <article key={persona.nombre} className="card team-card">
              <div
                className="team-avatar"
                style={{ backgroundColor: persona.color }}
                aria-hidden="true"
              >
                {persona.iniciales}
              </div>
              <h3>{persona.nombre}</h3>
              <p className="muted-sm">{persona.rol}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
