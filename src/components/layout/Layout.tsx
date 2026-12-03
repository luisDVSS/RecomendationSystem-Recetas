import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useEatTeam } from "../../context/useEatTeam";
import Footer from "./Footer";
import Header from "./Header";

/**
 * Estructura común de todas las páginas:
 * enlace de salto accesible, cabecera, contenido y pie.
 * Obliga a completar el onboarding tras registrarse antes de navegar por el sitio.
 */
export default function Layout() {
  const { usuario } = useEatTeam();
  const location = useLocation();

  const enRutaOnboardingOAcceso =
    location.pathname === "/onboarding" || location.pathname === "/entrar";

  if (usuario && !usuario.onboardingCompletado && !enRutaOnboardingOAcceso) {
    return <Navigate to="/onboarding" replace />;
  }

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
