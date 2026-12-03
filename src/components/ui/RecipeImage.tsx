import { Utensils } from "lucide-react";
import { useState } from "react";

interface RecipeImageProps {
  src: string;
  alt: string;
  titulo: string;
  className?: string;
}

const PALETA_FALLBACK = ["#E2D9C8", "#D9CCB6", "#E5D2C4", "#D8DEC9"];

/**
 * Imagen de receta con respaldo elegante (onError).
 * Si la URL externa falla o no hay red, muestra un bloque con la paleta del sitio y el título.
 */
export function RecipeImage({ src, alt, titulo, className = "" }: RecipeImageProps) {
  const [fallo, setFallo] = useState(false);

  if (fallo || !src) {
    const idx = titulo.length % PALETA_FALLBACK.length;
    return (
      <div
        className={`recipe-img-fallback ${className}`.trim()}
        style={{ backgroundColor: PALETA_FALLBACK[idx] }}
        role="img"
        aria-label={alt}
      >
        <Utensils size={28} aria-hidden="true" />
        <span>{titulo}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      className={className}
      onError={() => setFallo(true)}
    />
  );
}
