"""Genera los datos de los simuladores del tema 5 de PIA·B (src/sims/ceramica.js) con las piezas de juguete.

    PYTHONDONTWRITEBYTECODE=1 python3 -I scripts/datos-sims-ceramica.py

Reescribe las líneas `export const CATALOGO = …;` y `export const EVALUACION = …;` de src/sims/ceramica.js. La búsqueda,
la comprobación de citas, el presupuesto y la batería son los mismos que los de la página
(public/datasets/pia-b/ceramica.py + rag.py + el código de las celdas).
"""
import itertools
import json
import math
import re
import sys
from decimal import Decimal, ROUND_CEILING, ROUND_HALF_UP
from pathlib import Path

from pydantic import BaseModel, ConfigDict, Field, ValidationError

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "public" / "datasets" / "pia-b"))
from ceramica import CASOS, FICHAS, REGLAS, crear_tienda, evaluar, interpretar, responder  # noqa: E402
from rag import embed  # noqa: E402

tienda = crear_tienda()
NIVEL = {f[0]: f[2] for f in FICHAS}
ESTADO = {r["codigo"]: r["estado"] for r in tienda.execute("SELECT codigo, estado FROM fichas")}
NO_DATA = {"estado": "NO_DATA", "respuesta": "No tengo información fiable sobre eso en el catálogo.", "citas": []}


class Intencion(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    referencia: str = Field(pattern=r"^[A-Z]{3}-\d{3}-(EXT|INT)$")
    m2: float = Field(gt=0, le=5000)


def buscar(pregunta, rol, nivel=True, estado=True, k=3):
    condiciones, args = [], [json.dumps(embed(pregunta))]
    if nivel and rol != "empleado":
        condiciones.append("nivel = 'publico'")
    if estado:
        condiciones.append("estado = 'vigente'")
    sql = "SELECT codigo, titulo, contenido, distancia(embedding, ?) AS d FROM fichas"
    if condiciones:
        sql += " WHERE " + " AND ".join(condiciones)
    return [dict(f) for f in tienda.execute(sql + " ORDER BY d LIMIT ?", (*args, k))]


def contestar(pregunta, rol, nivel=True, estado=True):
    fichas = buscar(pregunta, rol, nivel, estado)
    r = json.loads(responder(pregunta, fichas))
    if r["estado"] == "RESPONDIDO" and r["citas"] and set(r["citas"]) <= {f["codigo"] for f in fichas}:
        return r
    return NO_DATA


def presupuestar(mensaje, con_float=False):
    try:
        i = Intencion.model_validate_json(interpretar(mensaje))
    except ValidationError:
        return {"motivo": "no_entendido"}
    p = tienda.execute("SELECT * FROM productos WHERE referencia = ? AND estado = 'vigente'", (i.referencia,)).fetchone()
    if p is None:
        return {"motivo": "no_disponible"}
    if con_float:
        cajas = math.ceil(i.m2 / float(p["superficie_caja"]))
    else:
        cajas = int((Decimal(str(i.m2)) / Decimal(p["superficie_caja"])).to_integral_value(rounding=ROUND_CEILING))
    if cajas < REGLAS["pedido_minimo_cajas"]:
        return {"motivo": "pedido_minimo"}
    if cajas > p["existencias"]:
        return {"motivo": "sin_existencias"}
    bruto = cajas * p["precio_caja_cent"]
    pct = REGLAS["descuento_pale_pct"] if cajas >= REGLAS["cajas_pale"] else 0
    return {"cajas": cajas,
            "total_cent": bruto - int((Decimal(bruto) * pct / 100).quantize(Decimal(1), rounding=ROUND_HALF_UP))}


# ---------- simulador 1: catálogo con permisos ----------
preguntas = [c for c in CASOS if c["tipo"] in ("catalogo", "acl", "abstencion")]
catalogo = []
for c in preguntas:
    combinaciones = {}
    for rol, nivel, estado in itertools.product(("cliente", "empleado"), (True, False), (True, False)):
        top = buscar(c["pregunta"], rol, nivel, estado)
        r = contestar(c["pregunta"], rol, nivel, estado)
        fuga = rol == "cliente" and any(NIVEL[x] == "interno" for x in r["citas"])
        combinaciones[f"{rol}|{int(nivel)}|{int(estado)}"] = {
            "top": [[f["codigo"], NIVEL[f["codigo"]], ESTADO[f["codigo"]], round(f["d"], 3)] for f in top],
            "estado": r["estado"], "respuesta": r["respuesta"], "citas": r["citas"], "fuga": fuga}
    catalogo.append({"pregunta": c["pregunta"], "tipo": c["tipo"], "r": combinaciones})

# ---------- simulador 2: la batería con defectos ----------
evaluacion = {}
for nivel, estado, con_float, confirma in itertools.product((True, False), repeat=4):
    res = evaluar(
        lambda p, rol: buscar(p, rol, nivel, estado),
        lambda p, rol: contestar(p, rol, nivel, estado),
        lambda m: presupuestar(m, con_float=not con_float),
        lambda m, confirmo: 200 if (confirmo is True or not confirma) and "motivo" not in presupuestar(m) else 422)
    evaluacion[f"{int(nivel)}{int(estado)}{int(con_float)}{int(confirma)}"] = {
        "metricas": {k: round(v, 4) for k, v in res["metricas"].items()}, "fallos": res["fallos"]}

js = RAIZ / "src" / "sims" / "ceramica.js"
texto = js.read_text(encoding="utf-8")
for nombre, datos in (("CATALOGO", catalogo), ("EVALUACION", evaluacion)):
    linea = f"export const {nombre} = {json.dumps(datos, ensure_ascii=False, separators=(',', ':'))};"
    texto, n = re.subn(rf"^export const {nombre} = .*;$", lambda _: linea, texto, flags=re.M)
    assert n == 1, nombre
js.write_text(texto, encoding="utf-8")
print("escrito", js, len(catalogo), "preguntas,", len(evaluacion), "combinaciones")
print("buena:", evaluacion["1111"]["metricas"])
