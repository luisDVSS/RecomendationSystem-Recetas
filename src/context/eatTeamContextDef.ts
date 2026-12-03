import { createContext } from "react";
import type {
  EtapaHibrida,
  PreferenciasUsuario,
  Recomendacion,
  UsuarioActivo,
  VecinoSimilitud,
} from "../types/eatteam";

export interface RegistroPayload {
  nombre: string;
  correo: string;
  contrasena: string;
}

export interface EatTeamContextValue {
  usuario: UsuarioActivo | null;
  kVecinos: number;
  setKVecinos: (k: number) => void;
  etapa: EtapaHibrida;
  promedioUsuario: number;
  promedioGlobal: number;
  avisoColaborativo: string | null;
  vecinos: VecinoSimilitud[];
  recomendaciones: Recomendacion[];
  popularidad: Record<string, { puntaje: number; votos: number; promedioSimple: number }>;
  calificacionesEfectivas: Record<string, number>;
  registrarUsuario: (datos: RegistroPayload) => { ok: boolean; error?: string };
  iniciarSesion: (correo: string, contrasena: string) => { ok: boolean; error?: string };
  cerrarSesion: () => void;
  completarOnboarding: (categorias: string[], preferencias: PreferenciasUsuario) => void;
  actualizarPerfilGusto: (categorias: string[], preferencias: PreferenciasUsuario) => void;
  calificarReceta: (recetaId: string, estrellas: number) => void;
  alternarFavorito: (recetaId: string) => void;
  registrarVista: (recetaId: string) => void;
  reiniciarDemo: () => void;
}

export const EatTeamContext = createContext<EatTeamContextValue | null>(null);
