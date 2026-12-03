import { Star } from "lucide-react";
import { useState } from "react";

interface RatingStarsProps {
  valor: number;
  onChange?: (estrellas: number) => void;
  size?: number;
  label?: string;
  esImplicita?: boolean;
}

/**
 * Selector interactivo de 1 a 5 estrellas con color Latón Envejecido.
 */
export function RatingStars({
  valor,
  onChange,
  size = 16,
  label = "Calificación",
  esImplicita = false,
}: RatingStarsProps) {
  const [hover, setHover] = useState(0);
  const activo = hover > 0 ? hover : valor;

  return (
    <div
      className={`stars-row${esImplicita ? " is-implicit" : ""}`}
      role="group"
      aria-label={label}
      onMouseLeave={() => setHover(0)}
    >
      {[1, 2, 3, 4, 5].map((num) => {
        const llena = num <= activo;
        return (
          <button
            key={num}
            type="button"
            className={`star-btn${llena ? " is-filled" : ""}`}
            onMouseEnter={() => onChange && setHover(num)}
            onClick={() => onChange?.(num === valor ? 0 : num)}
            disabled={!onChange}
            aria-label={`${num} ${num === 1 ? "estrella" : "estrellas"}`}
            aria-pressed={num === valor}
          >
            <Star
              size={size}
              fill={llena ? "currentColor" : "none"}
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </button>
        );
      })}
    </div>
  );
}
