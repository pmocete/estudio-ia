"""Genera las trazas del simulador «El bucle» del tema 3 de PIA·B (src/sims/herramientas.js) con el agente de juguete.

    PYTHONDONTWRITEBYTECODE=1 python3 -I scripts/datos-sims-herramientas.py

Reescribe la línea `export const TRAZAS = …;` de src/sims/herramientas.js. El bucle y las herramientas son los mismos que
los de la página (public/datasets/pia-b/agente.py + el código de las celdas).
"""
import json
import sys
from decimal import Decimal, ROUND_CEILING
from pathlib import Path

from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, ValidationError

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "public" / "datasets" / "pia-b"))
from agente import Proveedor, crear_catalogo, herramienta, modelo  # noqa: E402

Serie = Annotated[str, Field(min_length=3, max_length=40)]


class PideStock(BaseModel):
    """Existencias, precio y formato de caja de una serie del catálogo."""
    model_config = ConfigDict(extra="forbid", strict=True)
    serie: Serie


class PideCajas(BaseModel):
    """Cajas enteras necesarias para cubrir unos m² de una serie, con su peso y su importe en céntimos."""
    model_config = ConfigDict(extra="forbid", strict=True)
    serie: Serie
    m2: float = Field(gt=0, le=5000)


class PideTotal(BaseModel):
    """Importe final en céntimos: mercancía más transporte."""
    model_config = ConfigDict(extra="forbid", strict=True)
    mercancia_cent: int = Field(ge=0)
    porte_cent: int = Field(ge=0)


cat, prov = crear_catalogo(), Proveedor()
LOCALES = {}


def local(Modelo):
    def registrar(funcion):
        LOCALES[funcion.__name__] = (Modelo, funcion)
        return funcion
    return registrar


def fila_de(serie):
    f = cat.execute("SELECT * FROM productos WHERE nombre = ? COLLATE NOCASE", (serie,)).fetchone()
    if f is None:
        raise ValueError("No hay ninguna serie con ese nombre en el catálogo.")
    return dict(f)


@local(PideStock)
def consultar_stock(a):
    return fila_de(a.serie)


@local(PideCajas)
def calcular_cajas(a):
    f = fila_de(a.serie)
    cajas = int((Decimal(str(a.m2)) / Decimal(f["superficie_caja"])).to_integral_value(rounding=ROUND_CEILING))
    return {"serie": f["nombre"], "cajas": cajas, "kg_total": cajas * f["kg_caja"],
            "mercancia_cent": cajas * f["precio_centimos"], "quedan": f["existencias"],
            "hay_stock": cajas <= f["existencias"]}


@local(PideTotal)
def totalizar(a):
    return {"total_cent": a.mercancia_cent + a.porte_cent}


TOOLS = [herramienta(n, M.__doc__, M.model_json_schema()) for n, (M, _) in LOCALES.items()] + [
    herramienta("cotizar_envio", prov.cotizar_envio.__doc__,
                {"type": "object", "properties": {"cp": {"type": "string"}, "kg": {"type": "integer"}},
                 "required": ["cp", "kg"]})]


def ejecutar(nombre, args):
    try:
        if nombre in LOCALES:
            Modelo, funcion = LOCALES[nombre]
            return funcion(Modelo.model_validate(args))
        if nombre == "cotizar_envio":
            return prov.cotizar_envio(**args)
        raise ValueError("Herramienta desconocida.")
    except ValidationError as e:
        err = e.errors()[0]
        campo = ".".join(str(x) for x in err["loc"]) or "argumentos"
        return {"correcto": False, "error": f"Argumento {campo} no válido: {err['msg']}"}
    except (ValueError, TypeError) as e:
        return {"correcto": False, "error": str(e)}


def traza(pedido, fallo=None, limite=5):
    historial = [{"role": "system", "content": "Eres el asistente de una fábrica de cerámica. Usa las herramientas."},
                 {"role": "user", "content": pedido}]
    pasos, peticiones = [], 0
    for _ in range(limite):
        m = modelo(historial, TOOLS, fallo=fallo)
        peticiones += 1
        historial.append(m)
        llamadas = m.get("tool_calls") or []
        pasos.append({"rol": "assistant", "texto": m.get("content", ""),
                      "llamadas": [[c["function"]["name"], c["function"]["arguments"]] for c in llamadas]})
        if not llamadas:
            return {"pasos": pasos, "peticiones": peticiones, "fin": "respuesta"}
        for c in llamadas:
            r = ejecutar(c["function"]["name"], c["function"]["arguments"])
            historial.append({"role": "tool", "tool_name": c["function"]["name"],
                              "content": json.dumps(r, ensure_ascii=False)})
            pasos.append({"rol": "tool", "nombre": c["function"]["name"], "resultado": r})
    return {"pasos": pasos, "peticiones": peticiones, "fin": "limite"}


ESCENARIOS = [
    ("stock", "¿Cuántas cajas de la Serie Costa tenemos?", None),
    ("presupuesto", "Prepara un presupuesto: 38 m² de la Serie Costa con entrega en el CP 46002.", None),
    ("sin_cp", "Prepara un presupuesto: 38 m² de la Serie Costa.", None),
    ("sin_stock", "Prepara un presupuesto: 20 m² de la Serie Cumbre al CP 12540.", None),
    ("argumentos", "Prepara un presupuesto: 38 m² de la Serie Costa con entrega en el CP 46002.", "argumentos_mal"),
    ("inventa", "¿Cuántas cajas de la Serie Costa tenemos?", "sin_herramienta"),
    ("bucle", "¿Cuántas cajas de la Serie Costa tenemos?", "bucle"),
]
trazas = {}
for clave, pedido, fallo in ESCENARIOS:
    trazas[clave] = {"pedido": pedido, "fallo": fallo, **traza(pedido, fallo)}

datos = json.dumps(trazas, ensure_ascii=False)
js = Path(__file__).resolve().parent.parent / "src" / "sims" / "herramientas.js"
lineas = js.read_text(encoding="utf-8").split("\n")
i = next(k for k, l in enumerate(lineas) if l.startswith("export const TRAZAS = "))
lineas[i] = f"export const TRAZAS = {datos};"
js.write_text("\n".join(lineas), encoding="utf-8")
print(f"Trazas escritas en {js.name} ({len(datos)} caracteres)")
