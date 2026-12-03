# EatTeam · Sistema de Recomendación de Recetas

Proyecto universitario para la **Tarea 12: Implementación de un sistema de recomendación simulado** de la materia *Sistemas para la Toma de Decisiones* (Licenciatura en Ingeniería de Software, Facultad de Ingeniería Mochis, UAS · Grupo 401).

**Equipo:**
- Díaz Mondaca José Luis
- Cervantez López Raúl
- Muro López Sean Josué

---

## Cómo correrlo en local

Requisitos: Node.js 20+ y npm.

```bash
npm install
npm run seed:check   # Valida 58 recetas y 12 usuarios simulados
npm test             # Ejecuta las pruebas unitarias del motor en Vitest
npm run lint         # Verifica reglas con oxlint
npm run dev          # Inicia el servidor de desarrollo en Vite
```

Para generar la build de producción:

```bash
npm run build
npm run preview
```

---

## Cómo desplegarlo gratis en internet

El sitio es una SPA estática en React + Vite con los datos simulados incluidos en el bundle, por lo que no requiere backend ni base de datos externa para funcionar en producción:

### Opción 1: Netlify (recomendado)
1. Conecta el repositorio en Netlify o arrastra la carpeta `dist/` tras correr `npm run build`.
2. Configuración de build: `npm run build`, directorio de publicación `dist`.
3. `public/_redirects` ya incluye `/* /index.html 200` para que funcionen todas las rutas de React Router.

### Opción 2: Vercel
1. Importa el repositorio en Vercel (detecta Vite automáticamente).
2. Comando de build: `npm run build`, salida: `dist`.

### Opción 3: GitHub Pages
1. Compila pasando la ruta base del repositorio: `VITE_BASE=/tu-repo/ npm run build`.
2. El script `scripts/postbuild.mjs` copia automáticamente `dist/index.html` a `dist/404.html` para soportar rutas directas.

---

## Estructura del proyecto

```text
├── scripts/
│   ├── check-seed.mjs       # Valida catálogo (58 recetas) y 12 usuarios simulados
│   ├── postbuild.mjs        # Copia index.html a 404.html para SPA fallback
│   └── verify-images.mjs    # Verifica respuesta HTTP de las URLs de imágenes
├── src/
│   ├── components/
│   │   ├── layout/          # Header, Footer, Brand, Layout
│   │   └── ui/              # RecipeCard, RecipeImage (con onError), RatingStars
│   ├── context/
│   │   └── EatTeamContext.tsx  # Estado global en localStorage + recálculo en vivo
│   ├── data/
│   │   ├── catalog.ts       # Exportaciones tipadas del catálogo y categorías
│   │   ├── recipes.json     # 58 recetas internacionales reales
│   │   └── simUsers.json    # 12 comensales simulados con personalidades
│   ├── lib/
│   │   └── recommender/
│   │       ├── index.ts     # Motor implementado a mano (sin librerías externas)
│   │       └── __tests__/   # Pruebas unitarias en Vitest
│   ├── pages/               # Inicio, Explorar, RecetaDetalle, Perfil, Entrar,
│   │                        # Onboarding, ComoRecomendamos, AcercaDe, Presentacion
│   ├── styles/              # tokens.css, base.css, components.css (paleta Modern Boho)
│   └── types/               # Definiciones TypeScript
```

---

## Explicación del algoritmo (`src/lib/recommender/index.ts`)

1. **Calificaciones efectivas**: las estrellas explícitas (1–5) tienen prioridad; guardar en favoritos sin calificar cuenta como calificación implícita de **4 estrellas**; abrir el detalle de una receta suma peso implícito a sus categorías.
2. **Popularidad bayesiana**:
   $$B(i) = \frac{v_i}{v_i + m} R_i + \frac{m}{v_i + m} C$$
   donde $R_i$ es el promedio de la receta, $v_i$ sus votos, $C$ el promedio global y $m = 4$. Evita que una receta con un solo voto de 5 supere a una con muchos votos de 4.6.
3. **Similitud del coseno ajustado** (sobre ítems calificados por ambos usuarios $u$ y $v$):
   $$\text{sim}(u, v) = \frac{\sum_i (r_{ui} - \bar{r}_u)(r_{vi} - \bar{r}_v)}{\sqrt{\sum_i (r_{ui} - \bar{r}_u)^2} \cdot \sqrt{\sum_i (r_{vi} - \bar{r}_v)^2}}$$
4. **Predicción colaborativa** con los $k = 5$ vecinos más similares ($\text{sim}(u,v) > 0$):
   $$p(u, i) = \bar{r}_u + \frac{\sum_v \text{sim}(u, v)(r_{vi} - \bar{r}_v)}{\sum_v |\text{sim}(u, v)|}$$
5. **Estrategia híbrida por etapas**:
   - **0 calificaciones (arranque en frío)**: categorías del onboarding + preferencias + popularidad bayesiana.
   - **1–2 calificaciones (transición)**: mezcla de contenido y colaborativo.
   - **3+ calificaciones (colaborativo)**: domina el coseno ajustado; las categorías solo desempatan o rellenan. Nunca se recomiendan recetas ya calificadas.
