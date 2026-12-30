# Estudio IA — guía para agentes (y personas)

Web de estudio del curso de especialización en IA y Big Data (2026-27). Sintetiza el temario de cada asignatura en temas con **explicaciones propias, visualizadores, Python ejecutable en el navegador y cuestionarios de diagnóstico**. Se publica en GitHub Pages (`https://pmocete.github.io/estudio-ia/`) y la usa toda la clase.

- Diseño: `docs/superpowers/specs/2026-12-28-plataforma-estudio-design.md`
- Plan de la plataforma: `docs/superpowers/plans/2026-12-28-plataforma-y-tema-referencia.md`
- Tema de referencia (cópialo como plantilla): `src/content/docs/saa/05-clustering.mdx`

## Reglas que no se rompen

1. **Nunca se publica el material de los profesores.** Todo lo que hay en `Asignaturas/*/Temario/` (PDFs, notebooks, CSV, exportaciones de Aules con correos) es solo fuente de trabajo local y está en `.gitignore`. No se copia a `src/` ni a `public/`, ni se cita literalmente: se explica **con palabras propias** y el código de ejemplo se escribe de nuevo.
2. **Antes de cada commit:** `git status --porcelain | grep -i temario` no debe devolver nada.
3. **El contenido tiene que ser correcto.** Un error enseñado es peor que un hueco. Toda cifra de una respuesta o de una comprobación se obtiene **ejecutando el código**, no a mano.
4. **Fuentes abiertas:**
   - Modelos de IA (`https://lawer.github.io/mia/`, Carles Gonzàlez): CC BY-NC-SA 4.0. Se puede adaptar citando al autor, sin uso comercial y con la misma licencia.
   - Programación de IA (B) (`https://github.com/gerardfp/programacion_ia`): sin licencia declarada. Solo se enlaza; el contenido se escribe desde cero.
5. **Datos de los ejercicios**, por orden de preferencia: `sklearn.datasets.load_*` → datos sintéticos (`make_blobs`, `make_moons`, …) → datasets públicos de UCI/Kaggle con licencia clara, citando su origen (en `public/datasets/<asignatura>/`). Nunca `fetch_*` (descargan de internet). Ningún CSV del profesor.
6. Idioma: **castellano**, aunque la fuente esté en valenciano/catalán.

## Estructura

```
src/content/docs/<asignatura>/<NN-slug>.mdx   # un tema = una página
src/content/docs/<asignatura>/index.mdx       # inicio de la asignatura (lista de temas)
src/content/docs/<asignatura>/progreso.mdx    # Mi progreso
src/content/quizzes/<asignatura>/<NN-slug>.json
src/content/exercises/<asignatura>/<NN-slug>.yaml
src/data/asignaturas.ts        # tarjetas de la portada (disponible: true/false)
src/components/                # Quiz, PythonCell, Exercise, ProgressMap, visualizadores en viz/
src/lib/                       # lógica pura y probada: progress, quiz, content-checks, python/runner, viz/*
tests/unit|content|python|e2e  # Vitest (unit, content, python) y Playwright (e2e)
```

Ids de asignatura: `saa`, `mia`, `sbd`, `bda`, `pia-a`, `pia-b`. El id de un tema es `<asignatura>/<NN-slug>` y **coincide con la ruta del MDX** (lo comprueba un test).

## Cómo añadir un tema

1. **Lee la fuente** en `Asignaturas/<Asignatura>/Temario/`. Extrae el texto con `python3 -I scripts/extraer-fuente.py "<fichero>"` (un `.ipynb` da solo markdown y código, sin salidas ni imágenes en base64; un `.pdf` pasa por `pdftotext -layout`).
2. **Crea el MDX** copiando la estructura de `saa/05-clustering.mdx`:
   - Frontmatter: `title: "N. Título"`, `description`, `tema: <asignatura>/<NN-slug>`, `sidebar.order: N`, `conceptos` (de 3 a 8) y `fuentes` (nombres de fichero, sin enlace).
   - `<ConceptList />` al principio; **una sección `##` por concepto**; `<QuizBlock tema="..." />` y `<Fuentes />` al final.
   - En cada concepto: intuición → definición o fórmula (KaTeX con `$...$` / `$$...$$`) → ejemplo → errores típicos y límites.
   - `PythonCell` y visualizadores solo donde ayuden a entender algo.
3. **Regla de los ids de concepto:** el `id` es **exactamente el slug del encabezado `##`** (github-slugger: minúsculas, conserva tildes, quita la puntuación). Por ejemplo, `## Elegir k: el método del codo` tiene el id `elegir-k-el-método-del-codo`. El test de integridad lo hace cumplir.
4. **Cuestionario** (`src/content/quizzes/...json`): **entre 10 y 15 preguntas**, al menos una por concepto, mezclando tipos. Formato:
   ```json
   { "tema": "saa/05-clustering", "preguntas": [
     { "id": "corto-kebab", "concepto": "<id de concepto>", "tipo": "unica", "enunciado": "…", "opciones": ["…","…"], "correcta": 1, "explicacion": "…" },
     { "…": "…", "tipo": "multiple", "opciones": ["…"], "correcta": [0, 2] },
     { "…": "…", "tipo": "vf", "correcta": false },
     { "…": "…", "tipo": "numerica", "correcta": 0.6, "tolerancia": 0.005 }
   ]}
   ```
   Los enunciados, opciones y explicaciones admiten `código`, **negrita** y *cursiva*. También fórmulas en línea con `$...$` (KaTeX, renderizadas al generar la página): no uses `$$`, no rodees una fórmula con `**`, y un `$` de moneda va dentro de `código` o se escribe «€». Un test falla si una fórmula no se puede renderizar. La explicación tiene que enseñar, no solo decir "es la B".
5. **Ejercicios** (`src/content/exercises/...yaml`): `{ tema, ejercicios: [{ id, concepto, titulo, enunciado (markdown), inicial, solucion, comprobaciones, paquetes?, datasets? }] }`.
   - `comprobaciones` es Python con `assert condición, "pista en castellano"`. Se ejecuta después del código del alumno, con sus mismas variables.
   - El código `inicial` **no debe lanzar errores** (usa `...` como hueco y no hagas `print` de variables sin rellenar). Tiene que fallar en las comprobaciones con una pista útil.
   - Se insertan con `<ExerciseBlock tema="..." id="..." />`.
   - **Prácticas:** los ejercicios de clase (cuadernos del profesor, ejercicios de la web de MIA) se adaptan como una práctica larga al final del tema, en una sección `## Práctica: …` justo antes del cuestionario. Cada paso es un ejercicio con `practica: "<título de la práctica>"` (su insignia pasa a «Práctica · Paso N») y su `inicial`/`solucion` empiezan con el código **ya resuelto** de los pasos anteriores, porque las celdas no comparten estado. Lo que no puede ejecutarse en Pyodide (PyTorch, YOLO, OpenCV con vídeo, modelos de Hugging Face, `aitk`, paquetes de GitHub) se enlaza en la introducción de la práctica para abrirlo en Colab: `https://colab.research.google.com/github/lawer/mia/blob/main/apunts/...`.
6. **Verifica:** `npm test && npm run test:python && npm run test:e2e`.
7. **Revisión independiente:** otro agente lee la fuente y el tema y busca errores, conceptos que falten, respuestas discutibles y texto demasiado parecido al original. Corrige lo que encuentre y vuelve al paso 6.
8. Commit. Si es el primer tema de la asignatura, pon `disponible: true` en `src/data/asignaturas.ts`, crea su `index.mdx` y su `progreso.mdx` (copia los de `saa/`) y añade el grupo al `sidebar` de `astro.config.mjs`.

## Estilo de redacción

- Escribe para que **se entienda**, no para que se memorice: primero el porqué (la intuición o un problema concreto), luego la definición.
- Párrafos cortos, ejemplos con números y una tabla cuando haya que comparar.
- Cuenta los **límites y errores típicos** de cada técnica: es lo que más se olvida y lo que más se pregunta.
- Términos técnicos en inglés solo cuando son los habituales (clustering, linkage), explicados la primera vez.
- Si los apuntes simplifican algo o lo cuentan de forma discutible, explica la versión correcta y avisa con un `<Aside>`.

## Componentes

| Componente | Uso en MDX |
|---|---|
| `ConceptList.astro` | `<ConceptList />`: "Qué vas a aprender", sacado del frontmatter |
| `QuizBlock.astro` | `<QuizBlock tema="saa/05-clustering" />` |
| `ExerciseBlock.astro` | `<ExerciseBlock tema="..." id="..." />` |
| `PythonCell` | `<PythonCell client:visible codigo={\`...\`} paquetes={[...]} datasets={["saa/x.csv"]} />` (`datasets` es relativo a `public/datasets/`) |
| `Simuladores.astro` | `<Simuladores tema="clustering" />` (todas las pestañas del tema) o `<Simuladores tema="clustering" solo={2} />` (solo una, sin pestañas). Los simuladores están en `src/sims/<tema>.js` (estilo del artefacto «Repaso de Machine Learning»: canvas + la mini librería `SIM` de `src/sims/registro.js`, sin preguntas). La lógica que merezca test va pura en `src/lib/viz/`. Cada página con simuladores se lista en `tests/e2e/simuladores.spec.ts` |
| `viz/KMeansViz` | `<KMeansViz client:visible />`: el visualizador original de K-means, que se conserva a petición del usuario |
| `Fuentes.astro` | `<Fuentes />` al final |

Notas técnicas:
- Python corre con **Pyodide** en un Web Worker y se descarga solo al pulsar "Ejecutar". La versión está en `src/lib/python/version.ts` y tiene que coincidir con el paquete npm `pyodide` (lo comprueba un test).
- Cada ejecución usa variables nuevas (las celdas no comparten estado). Las figuras de matplotlib se muestran solas.
- Dentro de `codigo={\`...\`}` no uses `${`: es interpolación de JavaScript.
- Toda URL interna pasa por `url()` de `src/lib/url.ts` (base `/estudio-ia`).
- Progreso: `localStorage['estudio-ia:progreso:v1']`. Verde ≥ 80 %, ámbar ≥ 50 %, rojo < 50 %.

## Comandos

```bash
npm run dev          # servidor de desarrollo (http://localhost:4321/estudio-ia/)
npm run build        # build de producción en dist/
npm test             # unit + integridad del contenido (rápido)
npm run test:python  # runner de Python, coherencia de TODOS los ejercicios y que TODAS las celdas `PythonCell` (tests/python/celdas.test.ts) se ejecuten sin error, sin stderr y en < 15 s (Pyodide en Node)
npm run test:e2e     # build con páginas de prueba + Playwright (usa Chrome del sistema o CHROME_PATH)
```

El despliegue es automático: cada push a `main` ejecuta `.github/workflows/deploy.yml`.
