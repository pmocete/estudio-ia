"""Genera los datos de los simuladores del tema 2 de PIA·B (src/sims/rag.js) ejecutando el RAG de juguete.

    PYTHONDONTWRITEBYTECODE=1 python3 -I scripts/datos-sims-rag.py

Reescribe la línea `export const DATOS = …;` de src/sims/rag.js.

Los simuladores no calculan embeddings en JavaScript: usan estas distancias, obtenidas con public/datasets/pia-b/rag.py,
para que lo que se ve en el simulador coincida con lo que sale al ejecutar el código de la página.
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "public" / "datasets" / "pia-b"))
import rag  # noqa: E402

conn = rag.crear_bd()
CODIGOS = [d["codigo"] for d in rag.CORPUS]


def distancias(pregunta):
    v = json.dumps(rag.embed(pregunta))
    filas = conn.execute("SELECT codigo, distancia(embedding, ?) FROM fragmentos", (v,)).fetchall()
    return {c: round(d, 3) for c, d in filas}


def ilike(palabras):
    """Lo que devolvería WHERE contenido ILIKE '%p1%' OR ... (ILIKE no distingue mayúsculas, sí tildes)."""
    fuera = []
    for d in rag.CORPUS:
        texto = f"{d['titulo']}. {d['contenido']}".lower()
        if any(p.lower() in texto for p in palabras):
            fuera.append(d["codigo"])
    return fuera


def lexico(consulta, departamentos):
    """Ranking de FTS5 (bm25: más negativo = más relevante) entre los departamentos dados.

    Como plainto_tsquery de PostgreSQL: quita las palabras vacías y exige TODAS las demás (AND)."""
    tokens = [t for t in re.findall(r"\w+", consulta.lower()) if t not in rag._VACIAS and len(t) >= 2]
    if not tokens:
        return []
    q = " ".join(f'"{t}"' for t in tokens)
    marcas = ",".join("?" * len(departamentos))
    filas = conn.execute(f"SELECT codigo FROM fragmentos_fts WHERE fragmentos_fts MATCH ? AND departamento IN ({marcas}) "
                         "ORDER BY bm25(fragmentos_fts), codigo", (q, *departamentos)).fetchall()
    return [c for (c,) in filas]


def semantico(consulta, departamentos):
    d = distancias(consulta)
    dep = {x["codigo"]: x["departamento"] for x in rag.CORPUS}
    return sorted((c for c in CODIGOS if dep[c] in departamentos), key=lambda c: (d[c], c))


BRECHA = [
    {"id": "piscina", "pregunta": "¿Qué suelo pongo en el borde de una piscina para no resbalar?",
     "palabras": ["piscina", "borde", "resbalar"], "esperado": "TEC-01"},
    {"id": "nieve", "pregunta": "Busco un pavimento para una casa en el Pirineo que aguante la nieve.",
     "palabras": ["Pirineo", "nieve"], "esperado": "TEC-02"},
    {"id": "rotas", "pregunta": "A un cliente le han llegado baldosas rotas en el camión, ¿hasta cuándo puede reclamar?",
     "palabras": ["rotas", "camión", "reclamar"], "esperado": "COM-03"},
    {"id": "sku", "pregunta": "ESP-105-INT", "palabras": ["ESP-105-INT"], "esperado": "TEC-04"},
    {"id": "paella", "pregunta": "¿Qué ingredientes lleva una paella valenciana de leña?",
     "palabras": ["paella", "ingredientes"], "esperado": None},
]
for b in BRECHA:
    b["ilike"] = ilike(b["palabras"])
    b["dist"] = distancias(b["pregunta"])
    b["ideas"] = rag.ideas(b["pregunta"])

FILTRO = [
    {"id": "descuento", "pregunta": "¿Qué descuento máximo puedo hacer en la Serie Costa?"},
    {"id": "cajas", "pregunta": "¿Cuántas cajas entran en un palé?"},
    {"id": "gas", "pregunta": "¿Cuánto pagamos por el gas del horno?"},
]
for f in FILTRO:
    f["dist"] = distancias(f["pregunta"])

EVAL = []
for c in rag.EVALUACION:
    d = distancias(c["pregunta"])
    dep = [x["codigo"] for x in rag.CORPUS if x["departamento"] == c["departamento"]]
    EVAL.append({**c, "ranking": sorted(([k, d[k]] for k in dep), key=lambda t: (t[1], t[0]))})

HIBRIDA = []
DEPS = ["tecnico", "comercial"]
for q in [("coloquial", "¿Qué suelo pongo en el borde de una piscina para no resbalar?", "TEC-01"),
          ("sku", "ESP-105-INT", "TEC-04"),
          ("norma", "ISO 10545-12", "TEC-02"),
          ("mixta", "COS-310-EXT descuento por palé", "COM-01")]:
    HIBRIDA.append({"id": q[0], "consulta": q[1], "esperado": q[2],
                    "semantico": semantico(q[1], DEPS), "lexico": lexico(q[1], DEPS)})

DOCS = [{"codigo": d["codigo"], "departamento": d["departamento"], "titulo": d["titulo"], "contenido": d["contenido"]}
        for d in rag.CORPUS]
datos = json.dumps({"docs": DOCS, "brecha": BRECHA, "filtro": FILTRO, "eval": EVAL, "hibrida": HIBRIDA},
                   ensure_ascii=False)
js = Path(__file__).resolve().parent.parent / "src" / "sims" / "rag.js"
lineas = js.read_text(encoding="utf-8").split("\n")
i = next(k for k, l in enumerate(lineas) if l.startswith("export const DATOS = "))
lineas[i] = f"export const DATOS = {datos};"
js.write_text("\n".join(lineas), encoding="utf-8")
print(f"Datos escritos en {js.name} ({len(datos)} caracteres)")
