# EatTeam · Sistema de Recomendación de Recetas

Proyecto universitario para la **Tarea 12: Implementación de un sistema de recomendación simulado** de la materia *Sistemas para la Toma de Decisiones* (Licenciatura en Ingeniería de Software, Facultad de Ingeniería Mochis, UAS · Grupo 301).

**Profesor:** Alan David Ramírez Noriega

**Equipo:**
- Díaz Mondaca José Luis
- Cervantez López Raúl
- Muro López Sean Josué

---

## Cómo correrlo en local

Requisitos: Node.js 20+ y npm.

```bash
npm install
npm run seed:check   # Valida 58 recetas (imágenes únicas) y 12 usuarios simulados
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

El sitio es una SPA estática en React + Vite con los datos simulados incluidos en el bundle, por lo que no requiere backend ni base de datos externa para funcionar en producción.

> **Nota sobre autenticación en la demo:** las cuentas y contraseñas se guardan únicamente en `localStorage` del navegador (texto plano) para facilitar la demostración académica sin servidor.

### Opción 1: Netlify (recomendado)
1. Conecta el repositorio en Netlify o arrastra la carpeta `dist/` tras correr `npm run build`.
2. Configuración de build: `npm run build`, directorio de publicación `dist`.
3. `public/_redirects` ya incluye `/* /index.html 200` para que funcionen todas las rutas de React Router.

### Opción 2: Vercel
1. Importa el repositorio en Vercel (detecta Vite automáticamente).
2. Comando de build: `npm run build`, salida: `dist`.

### Opción 3: GitHub Pages
1. Compila pasando la ruta base y la URL pública para el QR de la hoja de presentación:
   ```bash
   VITE_BASE=/tu-repo/ VITE_PUBLIC_URL=https://usuario.github.io/tu-repo/ npm run build
   ```
2. El script `scripts/postbuild.mjs` copia automáticamente `dist/index.html` a `dist/404.html` para soportar rutas directas.

---

## Estructura del proyecto

```text
├── scripts/
│   ├── check-seed.mjs       # Valida catálogo (58 recetas, imágenes únicas) y 12 usuarios
│   ├── find-images.mjs      # Consulta TheMealDB y Wikimedia Commons por platillo
│   ├── postbuild.mjs        # Copia index.html a 404.html para SPA fallback
│   └── verify-images.mjs    # Verifica respuesta HTTP de las URLs de imágenes
├── src/
│   ├── components/
│   │   ├── layout/          # Header, Footer, Brand, Layout (onboarding obligatorio)
│   │   └── ui/              # RecipeCard, RecipeImage (con onError), RatingStars
│   ├── context/
│   │   ├── eatTeamContextDef.ts # Definición del contexto y tipos
│   │   ├── EatTeamContext.tsx   # Proveedor con localStorage y recálculo en vivo
│   │   └── useEatTeam.ts        # Hook de acceso al estado global
│   ├── data/
│   │   ├── catalog.ts       # Exportaciones tipadas del catálogo y categorías
│   │   ├── recipes.json     # 58 recetas internacionales reales
│   │   └── simUsers.json    # 12 comensales simulados con personalidades y ruido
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

1. **Calificaciones efectivas**: las estrellas explícitas (1–5) tienen prioridad; guardar en favoritos sin calificar cuenta como calificación implícita de **4 estrellas**; abrir el detalle de una receta suma peso implícito a sus categorías (acotado a las últimas 10 vistas).
2. **Popularidad bayesiana**:
   $$B(i) = \frac{v_i}{v_i + m} R_i + \frac{m}{v_i + m} C$$
   donde $R_i$ es el promedio de la receta, $v_i$ sus votos, $C$ el promedio global y $m = 4$. Evita que una receta con un solo voto de 5 supere a una con muchos votos de 4.6.
3. **Promedio ajustado** ($\beta = 2$):
   $$\bar{r}_u = \frac{\sum_{i} r_{ui} + \beta \cdot C}{n_u + \beta}$$
   Se aplica a todos los usuarios (activo y simulados). Suaviza hacia la media global $C$ cuando hay pocas calificaciones y evita que varias notas iguales (por ejemplo, tres 5★ seguidas) produzcan $0/0$ en el coseno ajustado.
4. **Similitud del coseno ajustado con mínimo de ítems y ponderación**:
   $$\text{sim}_{\text{bruta}}(u, v) = \frac{\sum_i (r_{ui} - \bar{r}_u)(r_{vi} - \bar{r}_v)}{\sqrt{\sum_i (r_{ui} - \bar{r}_u)^2} \cdot \sqrt{\sum_i (r_{vi} - \bar{r}_v)^2}}$$
   Requiere al menos $2$ recetas calificadas en común ($\text{sim} = 0$ si hay $< 2$) y aplica ponderación por significancia:
   $$\text{sim}(u, v) = \text{sim}_{\text{bruta}}(u, v) \cdot \frac{\min(n_{\text{común}}, 4)}{4}$$
5. **Predicción colaborativa** con los $k = 5$ vecinos más similares ($\text{sim}(u,v) > 0$) que sí calificaron el ítem $i$:
   $$p(u, i) = \bar{r}_u + \frac{\sum_v \text{sim}(u, v)(r_{vi} - \bar{r}_v)}{\sum_v |\text{sim}(u, v)|}$$
6. **Estrategia híbrida por etapas**:
   - **0 calificaciones (arranque en frío)**: categorías del onboarding + preferencias + popularidad bayesiana.
   - **1–2 calificaciones o sin vecinos positivos (transición)**: mezcla de contenido y colaborativo.
   - **3+ calificaciones y $\ge 1$ vecino positivo (colaborativo)**: domina el coseno ajustado; las categorías solo desempatan o rellenan. Nunca se recomiendan recetas ya calificadas.

---

## Créditos de imágenes

Las fotografías de los platillos provienen de:
- **Wikimedia Commons**: imágenes bajo licencias Creative Commons (el autor y la licencia específica figuran en la página de cada archivo en `commons.wikimedia.org`).
- **TheMealDB**: fotografías de recetas públicas en `themealdb.com`.
