import { Menu, User, X } from "lucide-react";
import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useEatTeam } from "../../context/EatTeamContext";
import { Brand } from "./Brand";
import { NAV_LINKS } from "./navLinks";

/**
 * Cabecera fija con navegación principal.
 * En pantallas pequeñas se sustituye por un menú desplegable.
 */
export default function Header() {
  const [open, setOpen] = useState(false);
  const { usuario } = useEatTeam();

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `nav-link${isActive ? " is-active" : ""}`;

  const closeMenu = () => setOpen(false);
  const primerNombre = usuario?.nombre.split(" ")[0] ?? "";

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Brand />

        <nav className="main-nav" aria-label="Navegación principal">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={"end" in link ? link.end : false}
              className={linkClass}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="header-actions">
          {usuario ? (
            <Link to="/perfil" className="btn btn--dark btn--sm">
              <User size={15} aria-hidden="true" />
              {primerNombre}
            </Link>
          ) : (
            <Link to="/entrar" className="btn btn--dark btn--sm">
              Entrar
            </Link>
          )}
          <button
            type="button"
            className="nav-toggle"
            aria-expanded={open}
            aria-controls="menu-principal"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {open && (
        <nav id="menu-principal" className="mobile-nav" aria-label="Navegación móvil">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={"end" in link ? link.end : false}
              className={linkClass}
              onClick={closeMenu}
            >
              {link.label}
            </NavLink>
          ))}
          {usuario ? (
            <Link to="/perfil" className="btn btn--dark btn--block" onClick={closeMenu}>
              Mi perfil ({primerNombre})
            </Link>
          ) : (
            <Link to="/entrar" className="btn btn--dark btn--block" onClick={closeMenu}>
              Entrar / Crear cuenta
            </Link>
          )}
        </nav>
      )}
    </header>
  );
}
