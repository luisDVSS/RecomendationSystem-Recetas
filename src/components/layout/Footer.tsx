import { Link } from "react-router-dom";
import { Brand } from "./Brand";

/** Año de la entrega, calculado una sola vez al cargar el módulo. */
const YEAR = new Date().getFullYear();

/** Pie de página: marca, navegación secundaria y datos del proyecto académico. */
export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Brand />
            <p className="footer-tagline">
              Recetas del mundo que aprenden de tus gustos. Un sistema de recomendación
              explicado paso a paso.
            </p>
          </div>

          <div className="footer-col">
            <h4>Explorar</h4>
            <ul>
              <li>
                <Link to="/explorar">Catálogo de recetas</Link>
              </li>
              <li>
                <Link to="/perfil">Mi perfil</Link>
              </li>
              <li>
                <Link to="/como-recomendamos">¿Cómo te recomendamos?</Link>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Proyecto</h4>
            <ul>
              <li>
                <Link to="/acerca-de">Acerca de EatTeam</Link>
              </li>
              <li>
                <Link to="/presentacion">Hoja de presentación</Link>
              </li>
              <li>Sistemas para la Toma de Decisiones</li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {YEAR} EatTeam · Grupo 401</span>
          <span>Facultad de Ingeniería Mochis · Universidad Autónoma de Sinaloa</span>
        </div>
      </div>
    </footer>
  );
}
