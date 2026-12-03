/**
 * Tipos principales de EatTeam.
 * Definen la estructura del catálogo de recetas, los usuarios simulados,
 * las interacciones del usuario actual y las salidas del motor de recomendación.
 */

export type Dificultad = "Fácil" | "Media" | "Difícil";

export interface Receta {
  id: string;
  titulo: string;
  descripcion: string;
  imagen: string;
  categorias: string[];
  cocina: string;
  tiempoMin: number;
  dificultad: Dificultad;
  porciones: number;
  calorias: number;
  costoMxn: number;
  ingredientes: string[];
  pasos: string[];
}

export interface UsuarioSimulado {
  id: string;
  nombre: string;
  personalidad: string;
  descripcion: string;
  avatarColor: string;
  iniciales: string;
  categoriasFavoritas: string[];
  calificaciones: Record<string, number>;
  favoritos: string[];
  vistas: string[];
}

export interface PreferenciasUsuario {
  vegetariano: boolean;
  rapido30Min: boolean;
}

export interface UsuarioActivo {
  id: string;
  nombre: string;
  correo: string;
  contrasena: string;
  categoriasFavoritas: string[];
  preferencias: PreferenciasUsuario;
  onboardingCompletado: boolean;
  /** Calificaciones explícitas (1 a 5 estrellas). */
  calificaciones: Record<string, number>;
  /** Recetas guardadas en favoritos (si no tienen estrellas, valen 4 implícitas). */
  favoritos: string[];
  /** Historial de IDs de recetas visitadas (más reciente al final). */
  vistas: string[];
}

export type EtapaHibrida = "arranque-en-frio" | "transicion" | "colaborativo";

export interface VecinoSimilitud {
  userId: string;
  nombre: string;
  personalidad: string;
  iniciales: string;
  avatarColor: string;
  similitudBruta: number;
  similitud: number;
  promedio: number;
  itemsEnComun: number;
  esTopK: boolean;
}

export interface AporteVecino {
  userId: string;
  nombre: string;
  similitud: number;
  calificacionVecino: number;
  promedioVecino: number;
  diferenciaCentrada: number;
  productoPonderado: number;
}

export interface TrazaPrediccion {
  recetaId: string;
  promedioUsuario: number;
  promedioGlobal: number;
  numCalificaciones: number;
  aportes: AporteVecino[];
  numerador: number;
  denominador: number;
  prediccionColaborativa: number | null;
  puntajeContenido: number;
  puntajeBayesiano: number;
  puntajeFinal: number;
  etapa: EtapaHibrida;
}

export interface Recomendacion {
  receta: Receta;
  puntaje: number;
  motivo: string;
  etapa: EtapaHibrida;
  prediccionEstrellas: number | null;
  traza: TrazaPrediccion;
}
