# Plataforma de estudio — diseño

Fecha: 2026-12-28 · Estado: aprobado

**Contexto de prioridades:** el examen de SAA ya pasó (antes de Navidad); el objetivo es aprender de verdad, no llegar a una fecha. Sin fecha límite: se construye primero la plataforma completa y luego se rellenan los temas en orden (1→7), priorizando profundidad y calidad de las explicaciones sobre velocidad.

**Repo:** `pmocete/estudio-ia` → `https://pmocete.github.io/estudio-ia/` (base `/estudio-ia/`). Crear el repo remoto, hacerlo público y activar Pages se hace solo con el visto bueno explícito del autor en ese momento.

## 1. Intención

Una web de estudio para el curso de especialización en IA y Big Data (IES, curso 2026-27), hecha por un alumno y usada por toda la clase. Sustituye "leerse los PDFs" por temas sintetizados con buenas explicaciones, visualizadores interactivos, código Python ejecutable en el navegador y cuestionarios que dicen en qué conceptos flojeas.

Se publica en GitHub Pages. Se construye con una asignatura piloto completa — **Sistemas de Aprendizaje Automático (SAA)** — y después se rellena asignatura a asignatura.

**Éxito:** un compañero entra una semana antes del examen de SAA, lee los temas, juega con los visualizadores, hace los cuestionarios y sale sabiendo qué conceptos tiene que repasar, sin abrir el material original.

## 2. Objetivos, no-objetivos y anti-objetivos

**Objetivos (v1, piloto SAA)**
- Contenido sintetizado por tema: explica lo importante con ejemplos, no copia el temario.
- Visualizadores interactivos donde aporten comprensión.
- Celdas de Python ejecutables en el navegador (ejemplos vivos) y ejercicios prácticos autocorregidos.
- Cuestionario de diagnóstico al final de cada tema; cada pregunta ligada a un concepto; resultado = conceptos flojos con enlace a su sección.
- Página "Mi progreso" por asignatura (verde/amarillo/rojo por tema y concepto).
- Estructura preparada para añadir las otras 5 asignaturas sin tocar la plataforma.
- `AGENTS.md` (+ `CLAUDE.md` que apunta a él) para que agentes de IA puedan añadir contenido siguiendo las reglas.

**No-objetivos (por ahora)**
- Exámenes globales (se harán al final; los de clase son muy distintos y hay que pensarlos aparte).
- Flashcards / repetición espaciada (posible ampliación, reutilizando los conceptos de los cuestionarios).
- Cuentas de usuario, servidor, sincronización entre dispositivos, rankings.
- Las otras 5 asignaturas (llegan después del piloto).

**Anti-objetivos (fracaso aunque "funcione")**
- Publicar el material de los profesores (PDFs, notebooks, exportaciones de Aules con correos) en el repo o en la web.
- Contenido que sea un resumen plano o un copia-pega: si no explica mejor que el PDF, no aporta.
- Contenido incorrecto: es material de estudio para examen; un error enseñado es peor que un hueco.
- Que leer la teoría obligue a descargar Python (la web debe ser ligera para quien solo lee).

## 3. Restricciones

- **Hosting:** GitHub Pages, repo público (cuenta gratuita). Todo lo que esté en el repo es público.
- **Material no publicable:** todas las carpetas `Asignaturas/*/Temario/` (y `Asignaturas/` entera) quedan fuera vía `.gitignore`. Son la fuente de trabajo local, nunca se suben ni se copian literalmente. Tampoco se publican datasets de origen dudoso.
- **Licencias de las fuentes abiertas:**
  - Modelos de IA (lawer/mia, Carles Gonzàlez): CC BY-NC-SA 4.0 según la web → se puede adaptar citando autor, sin uso comercial, misma licencia para lo derivado.
  - Programación de IA (B) (gerardfp/programacion_ia): sin licencia declarada → solo enlazar y escribir contenido propio, no copiar textos.
- **Idioma:** castellano (parte del temario está en catalán/valenciano).
- **Sin backend:** el progreso vive en `localStorage` del navegador de cada uno.

## 4. Enfoques considerados

| Enfoque | Pros | Contras |
|---|---|---|
| **A. Astro + Starlight** (MDX + componentes) | Menú, buscador estático, modo oscuro, KaTeX; componentes interactivos dentro del Markdown; añadir asignatura = añadir carpeta | Necesita Node y build (lo hace GitHub Actions) |
| B. Quarto (como lawer/mia) | Ejecuta Python al generar; gráficas de notebooks casi directas | Interactividad en navegador y progreso agregado incómodos |
| C. HTML/JS a mano | Sin build | Menú, buscador y coherencia a mano; no escala a 6 asignaturas |

**Elegido: A + Pyodide.** Starlight para la estructura e interactividad; Pyodide (Python compilado a WebAssembly, con numpy/pandas/scikit-learn/matplotlib) para ejecutar código real en el navegador. Esto recoge lo bueno de B sin sus problemas. Descartados también MkDocs (misma pega que Quarto) y Docusaurus (más pesado que Starlight para lo mismo).

## 5. Diseño

### 5.1 Estructura del repo

Esta misma carpeta (`Web estudio/`) es el repo.

```
Web estudio/
├─ AGENTS.md                 # reglas para agentes (y humanos)
├─ CLAUDE.md                 # → "lee AGENTS.md"
├─ .gitignore                # incluye Asignaturas/, */Temario/, node_modules, dist
├─ Asignaturas/<Asignatura>/Temario/  # material original, LOCAL, ignorado
├─ docs/superpowers/specs/   # este documento
├─ site/  (o raíz del proyecto Astro — a elección del builder)
│  ├─ src/content/docs/<asignatura>/<NN-tema>.mdx
│  ├─ src/data/quizzes/<asignatura>/<NN-tema>.(json|yaml)
│  ├─ src/components/       # Quiz, PythonCell, Exercise, Progress, visualizadores
│  └─ public/datasets/<asignatura>/   # solo datasets públicos
└─ .github/workflows/deploy.yml
```

### 5.2 Navegación

- Portada: tarjetas de asignaturas; las no disponibles aparecen como "próximamente".
- Menú lateral por asignatura → temas en orden → secciones.
- Cada asignatura tiene: página de inicio (temas + enlace a progreso), temas, "Mi progreso".

### 5.3 Página de tema

```
SAA › 5. Clustering
├─ Qué vas a aprender (conceptos del tema, 3–8)
├─ Secciones de explicación (cada una = un concepto, con ancla)
│   ├─ texto + fórmulas (KaTeX) + ejemplo
│   ├─ [Visualizador]            (donde aporte)
│   └─ [PythonCell ejemplo vivo] (donde aporte)
├─ Ejercicios prácticos (Exercise: enunciado + código a medias + comprobaciones)
├─ Cuestionario de diagnóstico
└─ Fuentes: referencias al material original (nombre del fichero, sin enlace si no es público)
```

### 5.4 Cuestionarios y diagnóstico

- Preguntas en ficheros de datos por tema, no en el MDX.
- Cada pregunta: `id`, `concepto` (id que coincide con el ancla de la sección), tipo, enunciado, opciones/respuesta, explicación de la respuesta.
- Tipos v1: opción única, opción múltiple, verdadero/falso, respuesta numérica (con tolerancia). Opcional: predecir la salida de un fragmento de código.
- Al terminar: puntuación, explicación de cada fallo, y lista "Flojo en: X, Y" con enlace a `#concepto`.
- Se guarda en `localStorage` por pregunta: último resultado y fecha. Repetir el cuestionario actualiza.
- Umbrales de color (propuesta, ajustable): concepto verde ≥ 80 % de aciertos en su último intento, amarillo 50–79 %, rojo < 50 %, gris sin intentar. El color de un tema = agregado de sus conceptos.

### 5.5 Mi progreso

Por asignatura: lista de temas con su color y, desplegando, sus conceptos con color y enlace. Botón para borrar el progreso. Sin exportar/importar en v1.

### 5.6 Python en el navegador (Pyodide)

- `PythonCell`: código precargado y editable, botón "Ejecutar", muestra stdout, errores y figuras de matplotlib.
- Pyodide se carga **solo al pulsar Ejecutar la primera vez** (indicador de carga); una única instancia compartida por página; paquetes (numpy, pandas, scikit-learn, matplotlib) cargados bajo demanda.
- `Exercise`: enunciado + código inicial + comprobaciones ocultas en Python (asserts con mensajes en castellano) → "Correcto" o la pista del primer assert que falle. Botón "Ver solución". El resultado del ejercicio cuenta para el progreso del concepto asociado.
- Datasets: servidos desde `public/datasets/` y cargados en el sistema de ficheros de Pyodide. Solo datasets públicos y conocidos (Iris, Mall Customers, heart, etc.) o sintéticos generados en el propio código.

### 5.7 Visualizadores

JavaScript puro en el navegador (instantáneos, sin Pyodide). Cada uno es un componente reutilizable con controles (sliders, botones paso a paso). Propuesta para SAA:

| Tema | Visualizador |
|---|---|
| 2. Regresión | Descenso del gradiente: recta que se ajusta + curva de coste, con tasa de aprendizaje ajustable |
| 4. Reducción de dimensionalidad | PCA en 2D: nube de puntos + ejes principales + proyección |
| 5. Clustering | K-means paso a paso (asignar / mover centroides), elegir k |
| 6. Supervisado | Frontera de decisión de KNN según k; overfitting vs. underfitting con grado del polinomio |
| 7. Métricas | Umbral de clasificación → matriz de confusión, precisión/recall y punto en la curva ROC |

### 5.8 Contenido piloto: SAA

Fuente: `Asignaturas/Sistemas de Aprendizaje Automático/Temario/` (PDFs 1–1.3 y notebooks 2–7 con sus ejercicios).

| # | Tema | Conceptos principales |
|---|---|---|
| 1 | Introducción + NumPy, Pandas, Matplotlib | qué es ML, tipos de aprendizaje, arrays, DataFrames, gráficas básicas |
| 2 | Regresión | función de coste, descenso del gradiente (batch/estocástico/minilotes), R², polinómica, múltiple, logística |
| 3 | Preparación de datos | inspección, variables categóricas (ordinal, label, one-hot), NaN e imputación, bins, estandarización, train/test |
| 4 | Reducción de dimensionalidad | filtrado por correlación, wrapper (backward, RFE), embebidos (Lasso/Ridge), PCA, LDA, PCA vs LDA |
| 5 | Clustering | K-means, DBSCAN, elegir k (silhouette, inercia), jerárquico |
| 6 | Aprendizaje supervisado | overfitting/underfitting, sesgo y varianza, Ridge/Lasso, SVM, KNN, árboles de decisión |
| 7 | Métricas | accuracy, matriz de confusión, precisión/recall/especificidad, F1, micro/macro, ROC/AUC, MSE/MAE/R², métricas de clustering |

Cada tema: explicación de todos sus conceptos, cuestionario (~10–15 preguntas cubriendo todos los conceptos), al menos un ejercicio práctico cuando el tema tenga ejercicios en el original, visualizador donde lo indica la tabla 5.7.

**Alcance del piloto (decisión del diseñador):** el plan cubre la plataforma **y** los 7 temas completos de SAA, escritos por agentes de IA a partir del temario local. Primero se construyen la plataforma y un tema completo de referencia (que sirve de plantilla); después, el resto de temas uno a uno, publicables por separado.

**Corrección del contenido (decisión del diseñador):** cada tema pasa, antes de publicarse, una revisión independiente (otro agente) contra el material original: conceptos que falten, errores, fórmulas y respuestas del cuestionario. El autor del proyecto hace una lectura final por tema. Ninguna respuesta de cuestionario ni comprobación de ejercicio se da por buena sin ejecutarla o contrastarla.

**Ejercicios y datasets (decisión del diseñador):** los ejercicios se reescriben con enunciados propios, inspirados en los del profesor (mismo objetivo de aprendizaje, sin copiar texto ni código). Datos permitidos, por orden de preferencia: (1) datasets incluidos en scikit-learn (`load_iris`, `load_wine`, `load_breast_cancer`, `load_diabetes`; los `fetch_*` no, porque descargan de internet), (2) datos sintéticos (`make_blobs`, `make_moons`, `make_regression`…), (3) datasets públicos de UCI/Kaggle con licencia clara, citando origen. Los CSV del profesor de origen dudoso (casas rurales, parques eólicos, BigML LOL, train/test, data(2)/(3), etc.) no se publican.

### 5.9 Despliegue

GitHub Actions: en cada push a `main`, build de Astro y publicación en GitHub Pages. La URL base del proyecto (`/<repo>/`) configurada en Astro. El `.gitignore` con `Asignaturas/` y `*/Temario/` debe existir **antes** del primer commit (las exportaciones de Aules contienen correos de profesores); comprobar con `git status` que ningún fichero de `Temario/` está en el índice antes de cada push inicial.

### 5.9b Otras asignaturas

"Sin tocar la plataforma" significa: carpetas de contenido, navegación, cuestionarios, diagnóstico y progreso funcionan para cualquier asignatura. Los componentes de código de v1 son específicos de Python/Pyodide; no se construye una abstracción de ejecutores. Cuando lleguen Big Data (SQL, MongoDB, HDFS) se decidirá su interactividad (p. ej. SQL en el navegador o simuladores) en su propio diseño. (Decisión del diseñador.)

### 5.10 AGENTS.md

Debe cubrir: propósito del proyecto; estructura de carpetas; regla de no publicar `Temario/` ni copiar texto literal; licencias de las fuentes abiertas; cómo añadir una asignatura y un tema (plantilla de tema); formato de preguntas y de ejercicios; convención de ids de concepto = anclas; estilo de redacción (castellano, explicar con ejemplos, verificar corrección contra la fuente); comandos (dev, build).

## 6. Qué queda a criterio del builder

- Versión de Astro/Starlight, estructura exacta dentro del proyecto, si el proyecto Astro vive en la raíz o en `site/`.
- Formato de los ficheros de preguntas (JSON o YAML) y su esquema exacto, respetando los campos de 5.4.
- Librería de gráficos para visualizadores (canvas/SVG a mano, D3, etc.).
- Diseño visual dentro del tema de Starlight.
- Cómo pasar la salida de matplotlib desde Pyodide (p. ej. PNG en base64).
- Testing: al menos que el build pase y que las comprobaciones de los ejercicios aceptan la solución y rechazan el código inicial.
