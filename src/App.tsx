import { Route, Routes } from "react-router-dom";
import Layout from "./components/layout/Layout";
import AcercaDe from "./pages/AcercaDe";
import ComoRecomendamos from "./pages/ComoRecomendamos";
import Entrar from "./pages/Entrar";
import Explorar from "./pages/Explorar";
import Inicio from "./pages/Inicio";
import NotFound from "./pages/NotFound";
import Onboarding from "./pages/Onboarding";
import Perfil from "./pages/Perfil";
import Presentacion from "./pages/Presentacion";
import RecetaDetalle from "./pages/RecetaDetalle";

/**
 * Mapa de rutas del sitio.
 * Cada página vive en src/pages y comparte la cabecera y el pie de página.
 */
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Inicio />} />
        <Route path="explorar" element={<Explorar />} />
        <Route path="receta/:id" element={<RecetaDetalle />} />
        <Route path="perfil" element={<Perfil />} />
        <Route path="como-recomendamos" element={<ComoRecomendamos />} />
        <Route path="acerca-de" element={<AcercaDe />} />
        <Route path="entrar" element={<Entrar />} />
        <Route path="onboarding" element={<Onboarding />} />
        <Route path="presentacion" element={<Presentacion />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
