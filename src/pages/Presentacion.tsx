import { Printer } from "lucide-react";
import { useState } from "react";

/**
 * Hoja de presentación imprimible a PDF (Fase Final).
 * Incluye todos los datos institucionales, integrantes, enlace al sitio y código QR.
 */
export default function Presentacion() {
  const defaultUrl =
    typeof window !== "undefined" ? window.location.origin : "https://eatteam.netlify.app";

  const [profesor, setProfesor] = useState("M.C. / Profesor de la materia");
  const [urlSitio, setUrlSitio] = useState(defaultUrl);
  const [fecha, setFecha] = useState("Diciembre de 2026");

  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=170x170&data=${encodeURIComponent(
    urlSitio
  )}`;

  return (
    <section className="section">
      <div className="container">
        <div className="print-controls card no-print">
          <div className="print-fields">
            <label className="field">
              <span>Nombre del profesor</span>
              <input
                type="text"
                value={profesor}
                onChange={(e) => setProfesor(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Enlace público del sitio (para el QR)</span>
              <input
                type="url"
                value={urlSitio}
                onChange={(e) => setUrlSitio(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Fecha</span>
              <input
                type="text"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
              />
            </label>
          </div>
          <button
            type="button"
            className="btn btn--dark"
            onClick={() => window.print()}
          >
            <Printer size={16} aria-hidden="true" />
            Imprimir / Guardar como PDF
          </button>
        </div>

        <article className="card cover-sheet">
          <header className="cover-head">
            <p className="cover-uni">Universidad Autónoma de Sinaloa</p>
            <p className="cover-fac">Facultad de Ingeniería Mochis</p>
            <p className="cover-career">Licenciatura en Ingeniería de Software</p>
          </header>

          <div className="cover-divider" />

          <div className="cover-main">
            <span className="eyebrow">Sistemas para la Toma de Decisiones · Grupo 301</span>
            <h1>Tarea 12. Implementación de un sistema de recomendación simulado</h1>
            <p className="cover-project">
              Proyecto web: <strong>EatTeam</strong> — Recomendador de recetas del mundo
              con Similitud del Coseno Ajustado y prevención de arranque en frío
            </p>
          </div>

          <div className="cover-details">
            <div>
              <h2>Integrantes del equipo</h2>
              <ul>
                <li>Díaz Mondaca José Luis</li>
                <li>Cervantez López Raúl</li>
                <li>Muro López Sean Josué</li>
              </ul>

              <h2 style={{ marginTop: "20px" }}>Docente</h2>
              <p>{profesor}</p>

              <h2 style={{ marginTop: "20px" }}>Fecha</h2>
              <p>{fecha}</p>
            </div>

            <div className="cover-qr-box">
              <img
                src={qrUrl}
                alt={`Código QR para acceder a ${urlSitio}`}
                width={170}
                height={170}
              />
              <span>Escanea para abrir EatTeam</span>
              <a href={urlSitio} target="_blank" rel="noreferrer">
                {urlSitio}
              </a>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
