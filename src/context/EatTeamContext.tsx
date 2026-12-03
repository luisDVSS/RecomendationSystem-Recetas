import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { RECIPES, SIM_USERS } from "../data/catalog";
import {
  calcularPopularidadBayesiana,
  generarRecomendaciones,
  obtenerCalificacionesEfectivas,
} from "../lib/recommender";
import type {
  EtapaHibrida,
  PreferenciasUsuario,
  Recomendacion,
  UsuarioActivo,
  VecinoSimilitud,
} from "../types/eatteam";

const STORAGE_USER_KEY = "eatteam_usuario_activo_v1";
const STORAGE_ACCOUNTS_KEY = "eatteam_cuentas_v1";

interface RegistroPayload {
  nombre: string;
  correo: string;
  contrasena: string;
}

interface EatTeamContextValue {
  usuario: UsuarioActivo | null;
  kVecinos: number;
  setKVecinos: (k: number) => void;
  etapa: EtapaHibrida;
  promedioUsuario: number;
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

const EatTeamContext = createContext<EatTeamContextValue | null>(null);

function leerJson<T>(clave: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(clave);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function guardarJson(clave: string, valor: unknown): void {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    // Ignoramos errores de cuota en modo privado
  }
}

const USUARIO_INVITADO_BASE: UsuarioActivo = {
  id: "u_invitado",
  nombre: "Invitado",
  correo: "",
  contrasena: "",
  categoriasFavoritas: ["Mexicana", "Saludable", "Rápida"],
  preferencias: { vegetariano: false, rapido30Min: false },
  onboardingCompletado: false,
  calificaciones: {},
  favoritos: [],
  vistas: [],
};

/**
 * Proveedor global de EatTeam.
 * Mantiene el usuario actual, sus interacciones en localStorage y recalcula
 * las recomendaciones al instante ante cada vista, favorito o calificación.
 */
export function EatTeamProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<UsuarioActivo | null>(() =>
    leerJson<UsuarioActivo | null>(STORAGE_USER_KEY, null)
  );
  const [kVecinos, setKVecinos] = useState<number>(5);

  // Sincroniza el usuario activo con localStorage y con el directorio de cuentas
  useEffect(() => {
    if (usuario) {
      guardarJson(STORAGE_USER_KEY, usuario);
      const cuentas = leerJson<Record<string, UsuarioActivo>>(STORAGE_ACCOUNTS_KEY, {});
      cuentas[usuario.correo.toLowerCase()] = usuario;
      guardarJson(STORAGE_ACCOUNTS_KEY, cuentas);
    } else {
      localStorage.removeItem(STORAGE_USER_KEY);
    }
  }, [usuario]);

  const registrarUsuario = useCallback((datos: RegistroPayload) => {
    const correoNorm = datos.correo.trim().toLowerCase();
    const cuentas = leerJson<Record<string, UsuarioActivo>>(STORAGE_ACCOUNTS_KEY, {});

    if (!datos.nombre.trim() || !correoNorm || !datos.contrasena.trim()) {
      return { ok: false, error: "Completa nombre, correo y contraseña." };
    }
    if (cuentas[correoNorm]) {
      return {
        ok: false,
        error: "Ese correo ya está registrado. Inicia sesión con tu contraseña.",
      };
    }

    const nuevo: UsuarioActivo = {
      id: `u_${Date.now()}`,
      nombre: datos.nombre.trim(),
      correo: correoNorm,
      contrasena: datos.contrasena,
      categoriasFavoritas: [],
      preferencias: { vegetariano: false, rapido30Min: false },
      onboardingCompletado: false,
      calificaciones: {},
      favoritos: [],
      vistas: [],
    };

    setUsuario(nuevo);
    return { ok: true };
  }, []);

  const iniciarSesion = useCallback((correo: string, contrasena: string) => {
    const correoNorm = correo.trim().toLowerCase();
    const cuentas = leerJson<Record<string, UsuarioActivo>>(STORAGE_ACCOUNTS_KEY, {});
    const encontrada = cuentas[correoNorm];

    if (!encontrada) {
      return { ok: false, error: "No encontramos una cuenta con ese correo." };
    }
    if (encontrada.contrasena !== contrasena) {
      return { ok: false, error: "Contraseña incorrecta." };
    }

    setUsuario(encontrada);
    return { ok: true };
  }, []);

  const cerrarSesion = useCallback(() => {
    setUsuario(null);
  }, []);

  const completarOnboarding = useCallback(
    (categorias: string[], preferencias: PreferenciasUsuario) => {
      setUsuario((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          categoriasFavoritas: categorias,
          preferencias,
          onboardingCompletado: true,
        };
      });
    },
    []
  );

  const actualizarPerfilGusto = useCallback(
    (categorias: string[], preferencias: PreferenciasUsuario) => {
      setUsuario((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          categoriasFavoritas: categorias,
          preferencias,
        };
      });
    },
    []
  );

  const calificarReceta = useCallback((recetaId: string, estrellas: number) => {
    setUsuario((prev) => {
      if (!prev) return prev;
      const siguientes = { ...prev.calificaciones };
      if (estrellas <= 0) {
        delete siguientes[recetaId];
      } else {
        siguientes[recetaId] = Math.min(5, Math.max(1, estrellas));
      }
      return { ...prev, calificaciones: siguientes };
    });
  }, []);

  const alternarFavorito = useCallback((recetaId: string) => {
    setUsuario((prev) => {
      if (!prev) return prev;
      const yaEsFav = prev.favoritos.includes(recetaId);
      const favoritos = yaEsFav
        ? prev.favoritos.filter((id) => id !== recetaId)
        : [...prev.favoritos, recetaId];
      return { ...prev, favoritos };
    });
  }, []);

  const registrarVista = useCallback((recetaId: string) => {
    setUsuario((prev) => {
      if (!prev) return prev;
      const filtradas = prev.vistas.filter((id) => id !== recetaId);
      return { ...prev, vistas: [...filtradas, recetaId] };
    });
  }, []);

  const reiniciarDemo = useCallback(() => {
    setUsuario((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        calificaciones: {},
        favoritos: [],
        vistas: [],
      };
    });
  }, []);

  const popularidad = useMemo(
    () => calcularPopularidadBayesiana(RECIPES, SIM_USERS),
    []
  );

  const usuarioParaMotor = usuario ?? USUARIO_INVITADO_BASE;

  const resultadoMotor = useMemo(
    () =>
      generarRecomendaciones(usuarioParaMotor, RECIPES, SIM_USERS, {
        k: kVecinos,
        limite: RECIPES.length,
      }),
    [usuarioParaMotor, kVecinos]
  );

  const calificacionesEfectivas = useMemo(
    () => obtenerCalificacionesEfectivas(usuarioParaMotor),
    [usuarioParaMotor]
  );

  const value: EatTeamContextValue = {
    usuario,
    kVecinos,
    setKVecinos,
    etapa: resultadoMotor.etapa,
    promedioUsuario: resultadoMotor.promedioUsuario,
    vecinos: resultadoMotor.vecinos,
    recomendaciones: resultadoMotor.recomendaciones,
    popularidad,
    calificacionesEfectivas,
    registrarUsuario,
    iniciarSesion,
    cerrarSesion,
    completarOnboarding,
    actualizarPerfilGusto,
    calificarReceta,
    alternarFavorito,
    registrarVista,
    reiniciarDemo,
  };

  return <EatTeamContext.Provider value={value}>{children}</EatTeamContext.Provider>;
}

export function useEatTeam(): EatTeamContextValue {
  const ctx = useContext(EatTeamContext);
  if (!ctx) {
    throw new Error("useEatTeam debe usarse dentro de EatTeamProvider");
  }
  return ctx;
}
