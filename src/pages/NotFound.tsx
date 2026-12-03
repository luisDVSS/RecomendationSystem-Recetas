import { Link } from "react-router-dom";

/** Página 404 con la estética del sitio. */
export default function NotFound() {
  return (
    <div className="container">
      <div className="page-head">
        <span className="eyebrow">Error 404</span>
        <h1>Este platillo no está en el menú</h1>
        <p className="lead">
          La página que buscas no existe o cambió de lugar. Vuelve al inicio o revisa el
          catálogo completo.
        </p>
        <div className="row">
          <Link to="/" className="btn btn--dark">
            Ir al inicio
          </Link>
          <Link to="/explorar" className="btn btn--ghost">
            Explorar recetas
          </Link>
        </div>
      </div>
    </div>
  );
}
