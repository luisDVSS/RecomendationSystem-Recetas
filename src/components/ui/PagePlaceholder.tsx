import type { ReactNode } from "react";

type PagePlaceholderProps = {
  eyebrow: string;
  title: string;
  description: string;
  /** Fase del proyecto en la que se construirá esta pantalla. */
  phase: string;
  children?: ReactNode;
};

/**
 * Estructura temporal para las páginas que se completan en fases posteriores.
 * Mantiene el encabezado editorial y deja claro qué falta por construir.
 */
export default function PagePlaceholder({
  eyebrow,
  title,
  description,
  phase,
  children,
}: PagePlaceholderProps) {
  return (
    <div className="container">
      <header className="page-head">
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p className="lead">{description}</p>
      </header>

      <div className="placeholder-panel">
        <span className="chip chip--accent">{phase}</span>
        <h2>En construcción</h2>
        <p>
          Esta sección se implementa más adelante. Por ahora la navegación, el diseño y las
          rutas ya funcionan.
        </p>
        {children}
      </div>
    </div>
  );
}
