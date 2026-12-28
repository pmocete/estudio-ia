# Plataforma de estudio + tema de referencia (Clustering) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir la web `estudio-ia` (Astro + Starlight + Pyodide) con todos sus componentes —cuestionario con diagnóstico, progreso, celdas Python, ejercicios autocorregidos, visualizador— y un tema completo de referencia: SAA › 5. Clustering.

**Architecture:** Proyecto Astro en la raíz del repo (`Web estudio/`). Los temas son MDX en `src/content/docs/<asignatura>/`, con los conceptos declarados en el frontmatter; preguntas y ejercicios viven en colecciones de datos validadas con zod. La interactividad son islas Preact apoyadas en módulos TS puros (probados con Vitest). Python corre en un Web Worker con Pyodide cargado desde CDN solo al pulsar "Ejecutar".

**Tech Stack:** Node ≥ 22 (local: 26), Astro 7, @astrojs/starlight 0.43, @astrojs/preact + Preact, Pyodide (CDN jsDelivr, versión fijada = la del paquete npm `pyodide` instalado para tests), Vitest, Playwright, github-slugger, GitHub Actions (`withastro/action`).

**Spec:** `docs/superpowers/specs/2026-12-28-plataforma-estudio-design.md`

**Fuera de este plan:** temas 1–4, 6, 7 de SAA y sus visualizadores (spec §5.7; plan 2, usando este tema como plantilla), otras asignaturas, exámenes, flashcards.

## Global Constraints

- Todas las carpetas `*/Temario/` en `.gitignore` **antes del primer commit**; nunca se publica ni se copia literalmente su contenido (las exportaciones de Aules contienen correos de profesores).
- Repo `pmocete/estudio-ia`; `site: 'https://pmocete.github.io'`, `base: '/estudio-ia'`. Toda URL interna (enlaces, datasets) se construye con `import.meta.env.BASE_URL`.
- Idioma de la interfaz y del contenido: castellano.
- Sin backend: progreso en `localStorage`, clave `estudio-ia:progreso:v1`.
- Colores de progreso: verde ≥ 0.80, amarillo ≥ 0.50, rojo < 0.50, gris sin intentar.
- Pyodide se descarga solo al primer "Ejecutar"; leer teoría no carga Python.
- Datos de ejercicios, por preferencia: `sklearn.datasets.load_*` → sintéticos (`make_blobs`, `make_moons`…) → públicos UCI/Kaggle con licencia clara citada. Nunca `fetch_*`. Ningún CSV del profesor.
- Cada cuestionario: 10–15 preguntas, todos los conceptos del tema cubiertos.
- Crear el repo remoto / hacerlo público / activar Pages solo con visto bueno explícito del autor en ese momento.

## Review Focus

1. **`localStorage` corrupto, de otra versión o inaccesible** (modo privado, JSON roto) → la web funciona, el progreso se trata como vacío y no hay excepción. Test en Task 3.
2. **Rutas bajo `/estudio-ia/`** → enlaces, anclas del diagnóstico y fetch de datasets funcionan en el build de producción, no solo en dev. E2E en Task 1 (base) y Task 7 (dataset).
3. **Código Python que no termina o lanza excepción** → se ve el traceback; "Detener" termina el worker y la celda vuelve a poder ejecutarse. Test en Task 6/7.
4. **Ids de concepto que no coinciden con las anclas** (acentos, mayúsculas: "Elección de k") → el enlace "Flojo en" lleva a la sección. Test de integridad en Task 2.
5. **Pyodide no carga** (sin red, CDN bloqueado) → mensaje claro en la celda; el resto de la página sigue usable. Test en Task 7.

---

## File Structure

```
.gitignore  package.json  astro.config.mjs  tsconfig.json  vitest.config.ts  playwright.config.ts
AGENTS.md  CLAUDE.md  .github/workflows/deploy.yml
src/content.config.ts                    # colecciones: docs (schema extendido), quizzes, exercises
src/data/asignaturas.ts                  # lista de asignaturas para portada
src/content/docs/index.mdx               # portada
src/content/docs/saa/index.mdx           # inicio SAA
src/content/docs/saa/progreso.mdx        # Mi progreso SAA
src/content/docs/saa/05-clustering.mdx   # tema de referencia
src/content/quizzes/saa/05-clustering.json
src/content/exercises/saa/05-clustering.yaml
src/lib/progress.ts                      # estado + puntuación (puro)
src/lib/quiz.ts                          # corrección de preguntas (puro)
src/lib/content-checks.ts                # validaciones de integridad (puro)
src/lib/python/runner.ts                 # ejecutar código en una instancia Pyodide (compartido worker/Node)
src/lib/python/worker.ts                 # Web Worker
src/lib/python/client.ts                 # API de página: run / stop
src/lib/viz/kmeans.ts                    # algoritmo paso a paso (puro)
src/components/Quiz.tsx  ProgressMap.tsx  PythonCell.tsx  Exercise.tsx  ConceptList.astro  SubjectCards.astro
src/components/viz/KMeansViz.tsx
tests/unit/*.test.ts   tests/content/*.test.ts   tests/python/*.test.ts   tests/e2e/*.spec.ts
```

---

### Task 1: Repo, scaffold y despliegue mínimo

**Files:** Create `.gitignore`, `package.json`, `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `playwright.config.ts`, `src/content/docs/index.mdx`, `tests/e2e/smoke.spec.ts`, `.github/workflows/deploy.yml`

**Interfaces:**
- Produces: scripts npm `dev`, `build`, `preview`, `test` (vitest, excluye `tests/python` y `tests/e2e`), `test:python` (vitest `tests/python`), `test:e2e` (playwright contra `astro preview`).

- [ ] **Step 1:** `git init` y escribir `.gitignore` con `*/Temario/`, `node_modules/`, `dist/`, `.astro/`, `test-results/`, `playwright-report/`. Run `git status --porcelain | grep -c Temario` → Expected: `0`.
- [ ] **Step 2:** Crear el proyecto Astro + Starlight en la raíz (sin sobrescribir carpetas existentes), añadir `@astrojs/preact`, Vitest, Playwright. `astro.config.mjs`: `site`/`base` de Global Constraints, Starlight con `title: 'Estudio IA'`, `defaultLocale: 'root'` con `lang: 'es'`, KaTeX vía `remark-math` + `rehype-katex` (CSS de KaTeX en `customCss`), sidebar con un grupo `Sistemas de Aprendizaje Automático` → `autogenerate: { directory: 'saa' }`.
- [ ] **Step 3: Write the failing test** `tests/e2e/smoke.spec.ts`:
  ```ts
  test('portada bajo /estudio-ia/', async ({ page }) => {
    await page.goto('/estudio-ia/');
    await expect(page).toHaveTitle(/Estudio IA/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  });
  ```
- [ ] **Step 4:** Run `npm run build && npm run test:e2e` → FAIL hasta que exista `src/content/docs/index.mdx` (título "Estudio IA"); crearlo; → PASS.
- [ ] **Step 5:** `.github/workflows/deploy.yml`: on push `main` + `workflow_dispatch`; job build con `withastro/action` (node 22) y job deploy con `actions/deploy-pages`; permisos `pages: write`, `id-token: write`.
- [ ] **Step 6:** Commit. `git add -A && git status --porcelain | grep Temario` → Expected: sin salida. `git commit -m "scaffold Astro + Starlight con base /estudio-ia"`.

### Task 2: Esquemas de contenido e integridad

**Files:** Create `src/content.config.ts`, `src/lib/content-checks.ts`, `tests/unit/content-checks.test.ts`, `tests/content/integrity.test.ts`, stubs `src/content/docs/saa/05-clustering.mdx`, `src/content/quizzes/saa/05-clustering.json`, `src/content/exercises/saa/05-clustering.yaml`

**Interfaces:**
- Produces (frontmatter de tema, extendiendo el schema de Starlight con `docsSchema({ extend })`):
  `conceptos?: { id: string; nombre: string }[]`, `tema?: string` (p. ej. `"saa/05-clustering"`), `fuentes?: string[]`.
- Produces (colección `quizzes`, un JSON por tema): `{ tema: string; preguntas: Pregunta[] }` con
  ```ts
  type Pregunta = { id: string; concepto: string; enunciado: string; explicacion: string } & (
    | { tipo: 'unica'; opciones: string[]; correcta: number }
    | { tipo: 'multiple'; opciones: string[]; correcta: number[] }
    | { tipo: 'vf'; correcta: boolean }
    | { tipo: 'numerica'; correcta: number; tolerancia: number });
  ```
- Produces (colección `exercises`, un YAML por tema, lista de): `{ id; concepto; titulo; enunciado (markdown); inicial: string; solucion: string; comprobaciones: string; paquetes?: string[]; datasets?: string[] }`.
- Produces in `src/lib/content-checks.ts`:
  - `headingSlugs(mdx: string): Set<string>` — slugs de encabezados `##`/`###` con `github-slugger` (el mismo algoritmo que Starlight).
  - `checkTopic(input: { mdx: string; conceptos: {id:string}[]; preguntas: Pregunta[]; ejercicios: {id:string; concepto:string}[] }): string[]` — lista de errores en castellano.

- [ ] **Step 1: Write the failing tests** `tests/unit/content-checks.test.ts`:
  - `headingSlugs('## Elección de k\n### DBSCAN')` contiene `'elección-de-k'` y `'dbscan'`.
  - `checkTopic` devuelve error si: un concepto no tiene encabezado con su id; una pregunta/ejercicio referencia un concepto inexistente; un concepto no tiene ninguna pregunta; hay ids de pregunta duplicados; hay < 10 o > 15 preguntas; `unica` con `correcta` fuera de rango. Devuelve `[]` para un tema válido de fixture.
- [ ] **Step 2:** Run `npm test` → FAIL (módulo no existe).
- [ ] **Step 3:** Implementar `content.config.ts` y `content-checks.ts`.
- [ ] **Step 4:** `tests/content/integrity.test.ts`: para cada MDX con `tema`, carga su quiz y ejercicios desde disco y espera `checkTopic(...)` = `[]`. Crear stubs de Clustering con frontmatter `tema: saa/05-clustering`, conceptos `k-means`, `dbscan`, `elección-de-k`… — **ojo**: el id debe ser el slug real del encabezado (`## Elección de k` → `elección-de-k`); el test lo hace cumplir. Stub de quiz con 10 preguntas mínimas.
- [ ] **Step 5:** Run `npm test && npm run build` → PASS.
- [ ] **Step 6:** Commit `"esquemas de contenido y comprobaciones de integridad"`.

### Task 3: Modelo de progreso

**Files:** Create `src/lib/progress.ts`, `tests/unit/progress.test.ts`

**Interfaces:**
- Produces:
  ```ts
  type Color = 'verde' | 'amarillo' | 'rojo' | 'gris';
  type Intento = { ok: boolean; at: string; concepto: string };
  type Progreso = { version: 1; items: Record<string, Intento> }; // clave: `${tema}#${itemId}`
  const STORAGE_KEY = 'estudio-ia:progreso:v1';
  function cargarProgreso(storage?: Storage): Progreso;
  function registrar(p: Progreso, tema: string, resultados: { itemId: string; concepto: string; ok: boolean }[], ahora: Date): Progreso; // puro
  function guardarProgreso(p: Progreso, storage?: Storage): void;   // nunca lanza
  function puntuacionConcepto(p: Progreso, tema: string, concepto: string): number | null; // aciertos/intentados
  function colorDe(score: number | null): Color;
  function resumenTema(p: Progreso, tema: string, conceptos: string[]): { score: number | null; color: Color; evaluados: number; total: number }; // score = media de conceptos evaluados
  function borrarAsignatura(p: Progreso, asignatura: string): Progreso; // elimina claves que empiezan por `${asignatura}/`
  ```
  Ejercicios usan `itemId = 'ej:' + id`; preguntas `'q:' + id`.

- [ ] **Step 1: Write the failing tests:** `colorDe(0.8)='verde'`, `colorDe(0.79)='amarillo'`, `colorDe(0.5)='amarillo'`, `colorDe(0.49)='rojo'`, `colorDe(null)='gris'`; `registrar` sobrescribe el intento previo del mismo item; `puntuacionConcepto` = 2/3 con dos aciertos y un fallo; `resumenTema` con 1 de 3 conceptos evaluados → `evaluados: 1`; `borrarAsignatura('saa')` no toca `sbd/...`. **Review Focus 1:** `cargarProgreso` devuelve vacío con JSON inválido, con `version: 0`, con `items` no-objeto, y cuando `storage.getItem` lanza; `guardarProgreso` no lanza si `setItem` lanza.
- [ ] **Step 2:** Run `npm test` → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Run `npm test` → PASS.
- [ ] **Step 5:** Commit `"modelo de progreso en localStorage"`.

### Task 4: Cuestionario con diagnóstico

**Files:** Create `src/lib/quiz.ts`, `src/components/Quiz.tsx`, `src/components/QuizBlock.astro`, `tests/unit/quiz.test.ts`, `tests/e2e/quiz.spec.ts`; Modify `src/content/docs/saa/05-clustering.mdx` (insertar `<Quiz tema="saa/05-clustering" client:visible />` al final)

**Interfaces:**
- Consumes: `Pregunta` (Task 2), `cargarProgreso/registrar/guardarProgreso/colorDe` (Task 3).
- Produces: `corregir(p: Pregunta, respuesta: unknown): boolean`; `conceptosFlojos(preguntas: Pregunta[], aciertos: Record<string, boolean>): string[]` (conceptos con < 0.8 de acierto en este intento, en orden de aparición). `<Quiz tema>` recibe las preguntas como prop (el wrapper Astro lee la colección `quizzes` en build; ver Step 3).

- [ ] **Step 1: Write the failing tests** `quiz.test.ts`: `multiple` correcta solo si el conjunto coincide exactamente (orden indiferente); `numerica` acepta `correcta ± tolerancia` inclusive y rechaza fuera; respuesta `undefined` → `false`; `conceptosFlojos` con 1/2 aciertos en `dbscan` y 2/2 en `k-means` → `['dbscan']`.
- [ ] **Step 2:** Run `npm test` → FAIL; implementar `quiz.ts`; → PASS.
- [ ] **Step 3:** Implementar `Quiz.tsx` + wrapper `src/components/QuizBlock.astro` (`getEntry('quizzes', tema)` → `<Quiz preguntas={...} tema={...} client:visible />`; el MDX usa `<QuizBlock tema="..." />`). Comportamiento: "Corregir" deshabilitado hasta responder todas; tras corregir, cada pregunta marca ✓/✗ y muestra `explicacion` en las falladas; bloque "Flojo en:" con enlaces `#<concepto>` y el `nombre` del concepto; guarda con `registrar`; botón "Repetir" limpia respuestas. Enunciados admiten `código` en línea (renderizar backticks como `<code>`).
- [ ] **Step 4: E2E** `quiz.spec.ts`: responder todas mal a propósito → aparece "Flojo en:"; el primer enlace apunta a un `id` existente en la página (`page.locator('#' + id)` visible); recargar → `localStorage['estudio-ia:progreso:v1']` contiene items `saa/05-clustering#q:...`. Precarga `localStorage` con `"{no json"` y comprueba que el cuestionario sigue funcionando (Review Focus 1).
- [ ] **Step 5:** Run `npm test && npm run build && npm run test:e2e` → PASS.
- [ ] **Step 6:** Commit `"cuestionario con diagnóstico de conceptos"`.

### Task 5: Portada, inicio de asignatura y Mi progreso

**Files:** Create `src/data/asignaturas.ts`, `src/components/SubjectCards.astro`, `src/components/ConceptList.astro`, `src/components/ProgressMap.tsx`, `src/content/docs/saa/index.mdx`, `src/content/docs/saa/progreso.mdx`, `tests/e2e/progress.spec.ts`; Modify `src/content/docs/index.mdx`, `05-clustering.mdx`

**Interfaces:**
- Produces `asignaturas: { id: string; nombre: string; disponible: boolean; fuenteAbierta?: { nombre: string; url: string; licencia?: string } }[]` con: `saa` (disponible), `sbd` Sistemas de Big Data, `bda` Big Data Aplicado, `mia` Modelos de IA (fuente `https://lawer.github.io/mia/`, CC BY-NC-SA 4.0, Carles Gonzàlez), `pia-a` Programación de IA (A), `pia-b` Programación de IA (B) (fuente `https://github.com/gerardfp/programacion_ia`) — las cinco últimas `disponible: false`.
- `<ConceptList />` (Astro): lee `conceptos` del frontmatter de la página actual y pinta "Qué vas a aprender" con enlaces a anclas. Se usa al inicio de cada tema.
- `<ProgressMap asignatura temas client:load />`: `temas: { tema: string; titulo: string; href: string; conceptos: {id;nombre}[] }[]` calculado en build desde la colección docs (los MDX con `tema` que empiezan por la asignatura, ordenados por slug). Lista temas con color y `evaluados/total`, desplegable con conceptos coloreados y enlazados; botón "Borrar mi progreso" con `confirm()` → `borrarAsignatura`.

- [ ] **Step 1: Write the failing e2e** `progress.spec.ts`: con `localStorage` vacío, `/estudio-ia/saa/progreso/` muestra Clustering en gris "0/N"; tras inyectar intentos correctos para todas las preguntas de un concepto, ese concepto aparece verde; "Borrar mi progreso" (aceptando el diálogo) vuelve a gris. La portada muestra 6 tarjetas, 5 con "Próximamente" y sin enlace.
- [ ] **Step 2:** Run → FAIL; implementar; → PASS (`npm run build && npm run test:e2e`).
- [ ] **Step 3:** Commit `"portada, inicio de SAA y página de progreso"`.

### Task 6: Ejecutor de Python (Pyodide)

**Files:** Create `src/lib/python/runner.ts`, `src/lib/python/worker.ts`, `src/lib/python/client.ts`, `tests/python/runner.test.ts`

**Interfaces:**
- Produces:
  ```ts
  type PeticionPython = { codigo: string; comprobaciones?: string; paquetes?: string[]; archivos?: { ruta: string; url: string }[] };
  type ResultadoPython = { ok: boolean; stdout: string; stderr: string; imagenes: string[]; error?: string; fallo?: 'codigo' | 'comprobacion' | 'carga' };
  // runner.ts — sin dependencias de DOM; `py` es una instancia ya cargada; `leer(url)` devuelve bytes
  function ejecutar(py: PyodideInterface, req: PeticionPython, leer: (url: string) => Promise<Uint8Array>): Promise<ResultadoPython>;
  // client.ts (página)
  function ejecutarEnNavegador(req: PeticionPython, onEstado?: (e: 'cargando' | 'ejecutando') => void): Promise<ResultadoPython>;
  function detener(): void; // termina el worker; la próxima ejecución crea otro
  const PYODIDE_VERSION: string; // = versión del paquete npm instalado
  ```
- Semántica de `ejecutar`: globals nuevos en cada llamada (celdas independientes); `MPLBACKEND=Agg`; carga `paquetes` + `loadPackagesFromImports(codigo)`; escribe `archivos` en el FS en `ruta`; ejecuta `codigo`; si lanza → `ok:false, fallo:'codigo', error` = traceback; si no y hay `comprobaciones`, las ejecuta en los mismos globals; `AssertionError` → `ok:false, fallo:'comprobacion', error` = solo el mensaje del assert; al final recoge cada figura abierta de matplotlib como `data:image/png;base64,...` y las cierra.
- Worker: carga `pyodide.mjs` desde `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/` (verificar con `curl -I` que esa URL existe para la versión instalada; si el esquema de URL cambió, usar el que documente Pyodide); si la carga falla → `{ ok:false, fallo:'carga', error:'No se pudo cargar Python. Comprueba tu conexión.' }`. Las URLs de `archivos` se resuelven en el cliente con `BASE_URL`.

- [ ] **Step 1: Write the failing tests** (`tests/python/runner.test.ts`, usando `loadPyodide` del paquete npm; timeout 120 s): `print(2+3)` → `stdout` `"5\n"`; `1/0` → `fallo:'codigo'` y `error` contiene `ZeroDivisionError`; `x=1` + comprobaciones `assert x==2, "x debería valer 2"` → `fallo:'comprobacion'`, `error === 'x debería valer 2'`; matplotlib `plt.plot([1,2])` → 1 imagen que empieza por `data:image/png;base64,`; dos llamadas seguidas no comparten variables; `archivos: [{ ruta: 'd.csv', url: 'x' }]` con `leer` devolviendo `"a,b\n1,2"` → `pandas.read_csv('d.csv').shape == (1,2)`; `from sklearn.cluster import KMeans` funciona.
- [ ] **Step 2:** Run `npm run test:python` → FAIL; implementar `runner.ts`; → PASS.
- [ ] **Step 3:** Implementar `worker.ts` (mensajes `{ id, req }` → `{ id, res }`) y `client.ts` (singleton, cola de peticiones, `detener()` hace `terminate()` y rechaza pendientes con `fallo:'codigo', error:'Ejecución detenida.'`).
- [ ] **Step 4:** Commit `"ejecutor de Python con Pyodide"`.

### Task 7: PythonCell y Exercise

**Files:** Create `src/components/PythonCell.tsx`, `src/components/Exercise.tsx`, `src/components/ExerciseBlock.astro`, `tests/python/exercises.test.ts`, `tests/e2e/python.spec.ts`, `public/datasets/test/mini.csv`; Modify `05-clustering.mdx`

**Interfaces:**
- Consumes: `ejecutarEnNavegador`, `detener` (Task 6); `registrar/guardarProgreso` (Task 3); colección `exercises` (Task 2).
- Produces: `<PythonCell codigo={string} paquetes?={string[]} datasets?={string[]} client:visible />` — `datasets` son rutas relativas a `public/datasets/` (p. ej. `"saa/x.csv"`), montadas en el FS con su nombre de fichero. `<ExerciseBlock tema id />` → `<Exercise ... client:visible />`.
- PythonCell: editor `<textarea>` monoespaciado (Tab inserta 4 espacios), "Ejecutar" / "Detener" (visible mientras ejecuta), estados "Cargando Python (solo la primera vez, ~20–30 MB)…" / "Ejecutando…", salida stdout, error en rojo, imágenes.
- Exercise: título, enunciado (markdown → HTML en build), PythonCell con `inicial`, botón "Comprobar" (ejecuta con `comprobaciones`), "Correcto ✓" o "Aún no: <mensaje>", "Ver solución" (pide confirmación), "Restaurar". Al comprobar registra `ej:<id>` con su concepto.

- [ ] **Step 1: Write the failing test** `tests/python/exercises.test.ts`: para cada ejercicio de todas las colecciones: `ejecutar({codigo: solucion, comprobaciones})` → `ok:true`; `ejecutar({codigo: inicial, comprobaciones})` → `ok:false`. Añadir un ejercicio provisional en `05-clustering.yaml` (concepto `k-means`) para que el test tenga casos.
- [ ] **Step 2:** Run `npm run test:python` → FAIL hasta implementar el ejercicio coherente; → PASS.
- [ ] **Step 3:** Implementar componentes e insertar una `PythonCell` y el `ExerciseBlock` en el tema.
- [ ] **Step 4: E2E** `python.spec.ts` (etiqueta `@red`, necesita Internet): ejecutar `print(1+1)` → aparece `2`; ejecutar `while True: pass`, pulsar "Detener" → mensaje "Ejecución detenida." y volver a ejecutar `print(3)` → `3` (Review Focus 3); celda con `datasets={["test/mini.csv"]}` lee el CSV en el build de preview (Review Focus 2). Sin red (`page.route('**/cdn.jsdelivr.net/**', r => r.abort())`): "Ejecutar" muestra "No se pudo cargar Python" y el cuestionario de la página sigue funcionando (Review Focus 5) — este caso no necesita red.
- [ ] **Step 5:** Run `npm run build && npm run test:e2e` → PASS. Comprobar en la pestaña Network que cargar la página sin pulsar "Ejecutar" no pide nada a `cdn.jsdelivr.net` (assert en el e2e sin red: 0 peticiones antes del click).
- [ ] **Step 6:** Commit `"celdas Python y ejercicios autocorregidos"`.

### Task 8: Visualizador K-means

**Files:** Create `src/lib/viz/kmeans.ts`, `src/components/viz/KMeansViz.tsx`, `tests/unit/kmeans.test.ts`

**Interfaces:**
- Produces:
  ```ts
  type P = [number, number];
  function rng(semilla: number): () => number;                  // determinista (mulberry32)
  function generarBlobs(semilla: number, centros: number, n: number): P[]; // en [0,1]²
  function inicializar(puntos: P[], k: number, semilla: number): P[];     // k puntos distintos del dataset
  function asignar(puntos: P[], centroides: P[]): number[];
  function actualizar(puntos: P[], etiquetas: number[], centroides: P[]): P[]; // cluster vacío conserva su centroide
  function inercia(puntos: P[], etiquetas: number[], centroides: P[]): number;
  ```
- `<KMeansViz client:visible />`: SVG responsive; controles: k (1–8), centros reales del dataset (2–6), "Nuevo dataset", "Paso" (alterna *asignar* / *mover centroides*, mostrando qué fase toca), "Hasta converger", "Otros centroides iniciales"; muestra iteración, inercia y "Convergido" cuando las etiquetas no cambian. Colores accesibles y legibles en modo claro/oscuro (usar variables CSS de Starlight).

- [ ] **Step 1: Write the failing tests:** `rng(1)` produce la misma secuencia dos veces; `asignar` asigna al centroide más cercano (caso de 4 puntos a mano); `actualizar` calcula medias y conserva el centroide de un cluster vacío; `inercia` = suma de distancias² (caso a mano); con `generarBlobs(7,3,150)` y k=3, iterar asignar/actualizar nunca aumenta la inercia y converge en < 50 iteraciones.
- [ ] **Step 2:** Run `npm test` → FAIL; implementar; → PASS.
- [ ] **Step 3:** Implementar el componente e insertarlo en la sección K-means del tema; comprobar a mano en `npm run dev` que los controles funcionan en ancho de móvil (375 px) y escritorio.
- [ ] **Step 4:** Commit `"visualizador K-means paso a paso"`.

### Task 9: Tema de referencia — 5. Clustering

**Files:** Modify `src/content/docs/saa/05-clustering.mdx`, `src/content/quizzes/saa/05-clustering.json`, `src/content/exercises/saa/05-clustering.yaml`

**Fuente (local, no publicar):** `Sistemas de Aprendizaje Automático/Temario/5. Aprendizaje no supervisado (Clustering) (1).ipynb` y `Ejercicio Clustering - Cancer dataset (1).ipynb`; métricas de clustering en `7. Métricas.ipynb` solo como referencia cruzada.

**Conceptos (ids = slug del encabezado, los hace cumplir Task 2):** ¿Qué es el clustering? · K-means · Problemas de K-means (inicialización, forma, escala) · DBSCAN · Elección de k: inercia (codo) · Elección de k: silhouette · Clustering jerárquico (dendrograma, enlaces).

- [ ] **Step 1:** Escribir el tema: frontmatter (`title`, `tema`, `conceptos`, `fuentes` con los nombres de fichero), `<ConceptList />`, una sección por concepto con explicación propia (intuición → definición/fórmula en KaTeX → ejemplo → errores típicos), `KMeansViz` en K-means, `PythonCell` con sklearn en K-means, DBSCAN (`make_moons`, donde K-means falla) y silhouette; nota "Fuentes" al final. Redactado con palabras propias, sin copiar texto ni código del notebook.
- [ ] **Step 2:** Ejercicios (≥ 2): p. ej. clustering de `load_breast_cancer` con estandarización + K-means k=2 comparando con las etiquetas reales; elegir k con silhouette sobre `make_blobs`. Comprobaciones con mensajes-pista en castellano.
- [ ] **Step 3:** Cuestionario de 12–15 preguntas mezclando tipos, ≥ 1 por concepto, cada una con `explicacion`. Cualquier valor numérico de una respuesta se obtiene ejecutándolo, no a mano.
- [ ] **Step 4:** Run `npm test && npm run test:python && npm run build` → PASS (integridad + ejercicios).
- [ ] **Step 5: Revisión independiente:** despachar un subagente que lea el notebook fuente y el tema publicado y reporte: conceptos del original que faltan, afirmaciones incorrectas, respuestas de cuestionario discutibles, texto demasiado parecido al original. Corregir lo que reporte; volver a pasar Step 4.
- [ ] **Step 6:** Commit `"tema de referencia: Clustering"`. Avisar al autor para su lectura final del tema.

### Task 10: AGENTS.md y comprobación de despliegue

**Files:** Create `AGENTS.md`, `CLAUDE.md`

- [ ] **Step 1:** `AGENTS.md` (castellano) con lo listado en la spec §5.10, más: plantilla de tema copiada de la estructura real de `05-clustering.mdx`; esquemas de pregunta/ejercicio (Task 2); regla "ids de concepto = slug del encabezado"; flujo para un tema nuevo (escribir → `npm test && npm run test:python && npm run build` → revisión independiente contra la fuente → commit); comandos. `CLAUDE.md`: una línea, `Lee AGENTS.md.`
- [ ] **Step 2:** Run `npm test && npm run test:python && npm run build && npm run test:e2e` → todo PASS. `git ls-files | grep -c Temario` → `0`.
- [ ] **Step 3:** Commit `"AGENTS.md"`.

### Task 11: Publicación (requiere visto bueno explícito)

- [ ] **Step 1:** Preguntar al autor: "¿Creo el repo público `pmocete/estudio-ia`, subo `main` y activo GitHub Pages?" y esperar un sí.
- [ ] **Step 2:** `git ls-files | grep -ci temario` → `0`; `git log -p | grep -cE '[A-Za-z0-9._%+-]+@edu\.gva\.es'` → `0`.
- [ ] **Step 3:** `gh repo create pmocete/estudio-ia --public --source . --push`; activar Pages con origen GitHub Actions (`gh api -X POST repos/pmocete/estudio-ia/pages -f build_type=workflow`).
- [ ] **Step 4:** Esperar el workflow (`gh run watch`) y comprobar que `https://pmocete.github.io/estudio-ia/saa/05-clustering/` responde 200 y el cuestionario funciona.
