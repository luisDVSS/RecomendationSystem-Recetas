import { useContext } from "react";
import { EatTeamContext, type EatTeamContextValue } from "./eatTeamContextDef";

/** Hook de acceso al estado global de EatTeam. */
export function useEatTeam(): EatTeamContextValue {
  const ctx = useContext(EatTeamContext);
  if (!ctx) {
    throw new Error("useEatTeam debe usarse dentro de EatTeamProvider");
  }
  return ctx;
}
