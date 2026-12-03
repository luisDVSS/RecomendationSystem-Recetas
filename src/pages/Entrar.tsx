import { LogIn, Sparkles, UserPlus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useEatTeam } from "../context/EatTeamContext";

/**
 * Página de acceso: registro sencillo (nombre, correo, contraseña) o inicio de sesión.
 * Al registrarse, redirige al onboarding para evitar el arranque en frío.
 */
export default function Entrar() {
  const { usuario, registrarUsuario, iniciarSesion } = useEatTeam();
  const navigate = useNavigate();

  const [modo, setModo] = useState<"registro" | "login">("registro");
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (usuario && usuario.onboardingCompletado) {
    return <Navigate to="/" replace />;
  }
  if (usuario && !usuario.onboardingCompletado) {
    return <Navigate to="/onboarding" replace />;
  }

  const manejarEnvio = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (modo === "registro") {
      const res = registrarUsuario({ nombre, correo, contrasena });
      if (!res.ok) {
        setError(res.error ?? "No se pudo crear la cuenta.");
        return;
      }
      navigate("/onboarding");
      return;
    }

    const res = iniciarSesion(correo, contrasena);
    if (!res.ok) {
      setError(res.error ?? "No se pudo iniciar sesión.");
      return;
    }
    navigate("/");
  };

  return (
    <section className="section">
      <div className="container auth-wrap">
        <div className="page-head">
          <span className="eyebrow">
            <Sparkles size={14} aria-hidden="true" />
            Tu mesa personalizada
          </span>
          <h1>{modo === "registro" ? "Crea tu cuenta" : "Bienvenido de vuelta"}</h1>
          <p className="lead">
            {modo === "registro"
              ? "En menos de un minuto elegiremos tus sabores favoritos para recomendarte desde el primer momento."
              : "Ingresa con tu correo y contraseña para recuperar tus calificaciones y favoritos."}
          </p>
        </div>

        <div className="card auth-card">
          <div className="auth-tabs" role="tablist" aria-label="Modo de acceso">
            <button
              type="button"
              role="tab"
              aria-selected={modo === "registro"}
              className={`auth-tab${modo === "registro" ? " is-active" : ""}`}
              onClick={() => {
                setModo("registro");
                setError(null);
              }}
            >
              <UserPlus size={16} aria-hidden="true" />
              Crear cuenta
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={modo === "login"}
              className={`auth-tab${modo === "login" ? " is-active" : ""}`}
              onClick={() => {
                setModo("login");
                setError(null);
              }}
            >
              <LogIn size={16} aria-hidden="true" />
              Iniciar sesión
            </button>
          </div>

          <form onSubmit={manejarEnvio} className="auth-form">
            {modo === "registro" && (
              <label className="field">
                <span>Nombre completo</span>
                <input
                  type="text"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Ej. Prof. Ana Martínez"
                  required
                />
              </label>
            )}

            <label className="field">
              <span>Correo electrónico</span>
              <input
                type="email"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="correo@ejemplo.com"
                required
              />
            </label>

            <label className="field">
              <span>Contraseña</span>
              <input
                type="password"
                value={contrasena}
                onChange={(e) => setContrasena(e.target.value)}
                placeholder="Mínimo 4 caracteres"
                minLength={4}
                required
              />
            </label>

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <button type="submit" className="btn btn--dark btn--block">
              {modo === "registro" ? "Continuar a mis gustos" : "Entrar a EatTeam"}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
