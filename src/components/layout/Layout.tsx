import { Outlet } from "react-router-dom";
import Footer from "./Footer";
import Header from "./Header";

/**
 * Estructura común de todas las páginas:
 * enlace de salto accesible, cabecera, contenido y pie.
 */
export default function Layout() {
  return (
    <div className="app-shell">
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <Header />
      <main id="contenido">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
