import { UtensilsCrossed } from "lucide-react";
import { Link } from "react-router-dom";

/** Logotipo del sitio: marca gráfica + wordmark editorial. */
export function Brand() {
  return (
    <Link to="/" className="brand" aria-label="EatTeam, ir al inicio">
      <span className="brand-mark" aria-hidden="true">
        <UtensilsCrossed size={18} strokeWidth={2.1} />
      </span>
      <span className="brand-name">
        Eat<em>Team</em>
      </span>
    </Link>
  );
}
