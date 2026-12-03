# Pendientes del proyecto

<!-- Mantenido por la skill `pending`. Los pendientes abiertos van en `## Pendientes`. -->

## Pendientes

- [ ] Verificación visual y despliegue público — Qué: revisar la app en navegador real y publicar el enlace público en Netlify/Vercel/GitHub Pages (ver `README.md`), luego imprimir la hoja `/presentacion` con el enlace final; Por qué: requiere cuenta/navegador del usuario para el hosting final (media: 2026-12-02)

## Completado

- [x] Fase 2 · Datos base y scripts de validación (`src/data/recipes.json`, `src/data/simUsers.json`, `scripts/check-seed.mjs`, `scripts/verify-images.mjs`)
- [x] Fase 3 · Motor de recomendación (`src/lib/recommender/index.ts` y pruebas en Vitest)
- [x] Fase 4 · Registro y onboarding (`src/context/EatTeamContext.tsx`, `src/pages/Entrar.tsx`, `src/pages/Onboarding.tsx`)
- [x] Fase 5 · Interacciones en vivo (vistas, favoritos implícitos 4★, estrellas 1–5 y recálculo instantáneo)
- [x] Fase 6 · Páginas completas (`Inicio.tsx`, `Explorar.tsx`, `RecetaDetalle.tsx`, `Perfil.tsx`, `AcercaDe.tsx`, `RecipeCard.tsx`, `RecipeImage.tsx`, `RatingStars.tsx`)
- [x] Fase 7 · Módulo didáctico (`src/pages/ComoRecomendamos.tsx`: heatmap, matriz centrada, barras de similitud, paso a paso numérico y etapas)
- [x] Fase final · Hoja de presentación imprimible con QR (`src/pages/Presentacion.tsx`) y `README.md`
- [x] Auditoría y correcciones · Bucle infinito en detalle, promedio ajustado (Opción A), mínimo de ítems en común + ponderación, ruido realista en `simUsers.json`, 58 imágenes únicas verificadas, QR local con profesor Alan David Ramírez Noriega, onboarding obligatorio y 0 warnings de lint
