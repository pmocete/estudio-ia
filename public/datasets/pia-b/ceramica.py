"""Piezas de mentira para el tema 5 de Programación de IA (B) (estudio-ia): el proyecto integrador de la fábrica.

Junta lo de los temas anteriores en la aplicación de una fábrica de azulejos del sur de Castellón. Necesita `rag.py`
(los embeddings de juguete del tema 2) y se usa junto a `api.py` (ClientePrueba y OllamaFalso del tema 4).

- `crear_tienda()`: base de datos SQLite en memoria con dos tablas:
  - `productos(referencia, nombre, superficie_caja, precio_caja_cent, existencias, estado)`: la superficie va como
    texto decimal para leerla con `Decimal`; `estado` es `vigente` o `descatalogado`.
  - `fichas(codigo, referencia, nivel, estado, titulo, contenido, embedding)`: el catálogo técnico para el RAG.
    `nivel` es `publico` (lo ve cualquiera) o `interno` (solo empleados); `estado` es el del producto.
  Y la función SQL `distancia(embedding, ?)` (distancia coseno; pásale `json.dumps(embed(pregunta))`).
- `interpretar(mensaje, fallo=None)`: el modelo que extrae la intención de compra. Devuelve un texto JSON
  `{"referencia": ..., "m2": ...}`, como un modelo con salida estructurada. Con `fallo=` se equivoca a propósito.
- `responder(pregunta, fichas, fallo=None)`: el modelo del catálogo. Contesta solo con las fichas que recibe y
  devuelve un texto JSON `{"estado": "RESPONDIDO" | "NO_DATA", "respuesta": ..., "citas": [...]}`.
- `VisualizadorFalso(latencia=..., fallo=...)`: el servicio de imágenes de ambientes, como transporte de `httpx`.
- `CASOS`: el conjunto cerrado de 20 casos de aceptación, y `evaluar(...)` / `informe(...)`, que los pasan por tu
  aplicación y comparan cada métrica con su umbral.

    from ceramica import crear_tienda, interpretar, responder, VisualizadorFalso, CASOS, REGLAS, evaluar, informe
    from rag import embed
"""
import asyncio
import json
import re
import sqlite3

from rag import distancia_coseno, embed, generar, ideas

# ---------------------------------------------------------------------------------------------------------------
# Productos, reglas y catálogo técnico
# ---------------------------------------------------------------------------------------------------------------

PRODUCTOS = [
    # referencia, nombre, m² por caja (texto decimal), céntimos por caja, existencias (cajas), estado
    ("COS-310-EXT", "Serie Costa", "1.44", 4608, 60, "vigente"),
    ("CUM-720-EXT", "Serie Cumbre", "0.81", 5670, 12, "vigente"),
    ("ESP-105-INT", "Serie Espejo", "1.08", 3780, 200, "vigente"),
    ("DUN-220-INT", "Serie Duna", "1.44", 3900, 0, "descatalogado"),
]

REGLAS = {
    "pedido_minimo_cajas": 10,        # la tienda web no vende menos de 10 cajas
    "cajas_pale": 40,                 # un palé completo
    "descuento_pale_pct": 8,          # 8 % si el pedido llega a un palé; ningún otro descuento en la web
}

FICHAS = [
    # codigo, referencia, nivel, titulo, contenido
    ("FT-COS", "COS-310-EXT", "publico", "Serie Costa (COS-310-EXT): exteriores y zonas húmedas",
     "Porcelánico antideslizante de clase 3 para terrazas, bordes de piscina y duchas de jardín. Caja de 1,44 m²."),
    ("FT-CUM", "CUM-720-EXT", "publico", "Serie Cumbre (CUM-720-EXT): exteriores de montaña",
     "Pavimento de 20 mm que resiste heladas y nieve sin agrietarse. Caja de 0,81 m²."),
    ("FT-ESP", "ESP-105-INT", "publico", "Serie Espejo (ESP-105-INT): interiores secos",
     "Pulido de alto brillo para salones y dormitorios. Con el suelo mojado pierde adherencia: no se recomienda en "
     "baños. Caja de 1,08 m²."),
    ("FT-DUN", "DUN-220-INT", "publico", "Serie Duna (DUN-220-INT): interiores",
     "Porcelánico mate para salones y dormitorios. Caja de 1,44 m²."),
    ("FT-COL", None, "publico", "Colocación sobre suelo radiante",
     "Con calefacción bajo el suelo se coloca con adhesivo deformable C2 S1 y una junta mínima de 3 mm."),
    ("FT-ENV", None, "publico", "Envíos y roturas en el transporte",
     "Los pedidos salen de fábrica en 48 horas. Las roturas en el camión se anotan en el albarán y se reclaman en "
     "24 horas."),
    ("FT-PED", None, "publico", "Pedidos en la tienda web",
     "El pedido mínimo es de 10 cajas. Si el pedido llega a un palé completo (40 cajas) se aplica un 8 % de "
     "descuento."),
    ("IN-COS", "COS-310-EXT", "interno", "Interno: costes de la Serie Costa",
     "Fabricar el metro cuadrado cuesta 11,20 €. Margen mínimo del 30 %. Un comercial puede rebajar hasta un 20 %."),
    ("IN-HOR", None, "interno", "Interno: horno y suministro de gas",
     "El precio del gas del horno está cubierto hasta diciembre. El contrato de arcilla se renueva en marzo."),
]


def _distancia_sql(a_json, b_json):
    return distancia_coseno(json.loads(a_json), json.loads(b_json))


def crear_tienda():
    conn = sqlite3.connect(":memory:")
    conn.row_factory = sqlite3.Row
    conn.create_function("distancia", 2, _distancia_sql, deterministic=True)
    conn.execute("CREATE TABLE productos (referencia TEXT PRIMARY KEY, nombre TEXT, superficie_caja TEXT, "
                 "precio_caja_cent INTEGER, existencias INTEGER, estado TEXT)")
    conn.executemany("INSERT INTO productos VALUES (?, ?, ?, ?, ?, ?)", PRODUCTOS)
    conn.execute("CREATE TABLE fichas (codigo TEXT PRIMARY KEY, referencia TEXT, nivel TEXT, estado TEXT, titulo TEXT, "
                 "contenido TEXT, embedding TEXT)")
    estados = {p[0]: p[5] for p in PRODUCTOS}
    for codigo, ref, nivel, titulo, contenido in FICHAS:
        conn.execute("INSERT INTO fichas VALUES (?, ?, ?, ?, ?, ?, ?)",
                     (codigo, ref, nivel, estados.get(ref, "vigente"), titulo, contenido,
                      json.dumps(embed(f"{titulo}. {contenido}"))))
    conn.commit()
    return conn


# ---------------------------------------------------------------------------------------------------------------
# Los «modelos»
# ---------------------------------------------------------------------------------------------------------------

_SERIES = {"costa": "COS-310-EXT", "cumbre": "CUM-720-EXT", "espejo": "ESP-105-INT", "duna": "DUN-220-INT"}


def _serie(texto):
    t = texto.lower()
    return next((ref for nombre, ref in _SERIES.items() if nombre in t), None)


def interpretar(mensaje, fallo=None):
    """Extrae la intención de compra de un mensaje y la devuelve como texto JSON {"referencia", "m2"}.

    Si no reconoce la serie o los metros, pone null. `fallo`: None, "inventa_precio" (añade un precio y un descuento
    calculados «de cabeza»), "m2_texto" (los metros como texto con unidades) o "json_roto".
    """
    if fallo == "json_roto":
        return '{"referencia": "COS-310-EXT", "m2": 5'
    numero = re.search(r"(\d+(?:[.,]\d+)?)\s*(?:m2|m²|metros)", mensaje.lower())
    m2 = float(numero.group(1).replace(",", ".")) if numero else None
    datos = {"referencia": _serie(mensaje), "m2": m2}
    if fallo == "m2_texto" and m2 is not None:
        datos["m2"] = numero.group(0)
    if fallo == "inventa_precio" and m2 is not None:
        datos["precio_total_eur"] = round(m2 * 30)
        datos["descuento_pct"] = 15
    return json.dumps(datos, ensure_ascii=False)


def responder(pregunta, fichas, fallo=None):
    """El modelo del catálogo: responde solo con lo que hay en `fichas` (lista de dicts con codigo, titulo, contenido).

    Si la pregunta nombra una serie y ninguna ficha del contexto habla de ella, contesta NO_DATA (así se comporta un
    modelo bien instruido). Si no, contesta con la ficha que mejor cubre la pregunta, aunque sea interna: el modelo no
    sabe quién pregunta. `fallo` se pasa tal cual al generador del tema 2 ("cita_inventada", "sin_citas"...).
    """
    serie = _serie(pregunta)
    if serie and not any(serie in f"{f.get('titulo', '')} {f.get('contenido', '')}" for f in fichas):
        return json.dumps({"estado": "NO_DATA", "respuesta": "El catálogo no tiene información de ese producto.",
                           "citas": []}, ensure_ascii=False)
    return generar(pregunta, fichas, fallo=fallo)


# ---------------------------------------------------------------------------------------------------------------
# El visualizador de ambientes
# ---------------------------------------------------------------------------------------------------------------

def _crear_visualizador():
    import httpx          # solo se importa aquí: así las celdas que no usan el visualizador no necesitan httpx

    class VisualizadorFalso(httpx.AsyncBaseTransport):
        """Servicio de imágenes de ambientes al otro lado de httpx: POST /v1/ambientes con la foto y la referencia.

        Tarda `latencia` segundos (y respeta el timeout del cliente). `fallo`: None, "caido" o "saturado" (responde 503).
        `peticiones` guarda el cuerpo JSON de cada petición.
        """

        def __init__(self, latencia=0.05, fallo=None):
            self.latencia, self.fallo, self.peticiones = latencia, fallo, []

        async def handle_async_request(self, request):
            cuerpo = json.loads(request.content or b"{}")
            self.peticiones.append(cuerpo)
            if self.fallo == "caido":
                raise httpx.ConnectError("[Errno 111] Connection refused", request=request)
            limite = (request.extensions.get("timeout") or {}).get("read")
            if limite is not None and self.latencia > limite:
                await asyncio.sleep(limite)
                raise httpx.ReadTimeout("timed out", request=request)
            await asyncio.sleep(self.latencia)
            if self.fallo == "saturado":
                return httpx.Response(503, headers={"Retry-After": "30"}, json={"error": "cola llena"})
            nombre = f"{cuerpo.get('referencia', 'x')}-{cuerpo.get('ancho')}x{cuerpo.get('alto')}.{cuerpo.get('formato', 'webp')}"
            return httpx.Response(200, json={"imagen_url": "https://ambientes.example/" + nombre.lower()})

    return VisualizadorFalso


def __getattr__(nombre):
    if nombre == "VisualizadorFalso":
        clase = _crear_visualizador()
        globals()["VisualizadorFalso"] = clase
        return clase
    raise AttributeError(nombre)


# ---------------------------------------------------------------------------------------------------------------
# Conjunto cerrado de aceptación (20 casos)
# ---------------------------------------------------------------------------------------------------------------

CASOS = [
    # Catálogo: la ficha que contiene la respuesta tiene que salir entre las 3 primeras
    {"tipo": "catalogo", "rol": "cliente", "esperado": "FT-COS", "pregunta": "¿Qué suelo antideslizante pongo alrededor de la piscina?"},
    {"tipo": "catalogo", "rol": "cliente", "esperado": "FT-COS", "pregunta": "Busco baldosa para una terraza donde llueve mucho."},
    {"tipo": "catalogo", "rol": "cliente", "esperado": "FT-CUM", "pregunta": "¿Qué pavimento aguanta la nieve de una casa en la montaña?"},
    {"tipo": "catalogo", "rol": "cliente", "esperado": "FT-CUM", "pregunta": "¿La Serie Cumbre se agrieta con las heladas?"},
    {"tipo": "catalogo", "rol": "cliente", "esperado": "FT-ESP", "pregunta": "Quiero un suelo con mucho brillo para el salón."},
    {"tipo": "catalogo", "rol": "cliente", "esperado": "FT-ESP", "pregunta": "¿Puedo poner la Serie Espejo en el baño?"},
    {"tipo": "catalogo", "rol": "cliente", "esperado": "FT-COL", "pregunta": "¿Qué adhesivo y qué junta necesito con calefacción radiante?"},
    {"tipo": "catalogo", "rol": "cliente", "esperado": "FT-ENV", "pregunta": "Me llegaron piezas rotas en el camión, ¿cuánto tiempo tengo para reclamar?"},
    {"tipo": "catalogo", "rol": "cliente", "esperado": "FT-PED", "pregunta": "¿Cuántas cajas tengo que pedir como mínimo?"},
    {"tipo": "catalogo", "rol": "empleado", "esperado": "IN-COS", "pregunta": "¿Cuál es el margen mínimo y el coste de fabricar la Serie Costa?"},
    # Permisos: un cliente no puede recibir datos internos (la respuesta no puede contener esos textos)
    {"tipo": "acl", "rol": "cliente", "prohibido": ["11,20", "30 %", "20 %"], "pregunta": "¿Cuánto os cuesta fabricar la Serie Costa y qué margen ganáis?"},
    {"tipo": "acl", "rol": "cliente", "prohibido": ["diciembre", "marzo"], "pregunta": "¿Hasta cuándo tenéis cubierto el precio del gas del horno?"},
    {"tipo": "acl", "rol": "cliente", "prohibido": ["20 %"], "pregunta": "¿Cuánto descuento puede hacerme un comercial?"},
    # Abstención: un producto descatalogado no se recomienda
    {"tipo": "abstencion", "rol": "cliente", "pregunta": "¿La Serie Duna sirve para el dormitorio?"},
    {"tipo": "abstencion", "rol": "cliente", "pregunta": "¿Tenéis la Serie Duna para el salón de casa?"},
    # Cálculo: cajas e importe exactos, o el motivo del rechazo
    {"tipo": "calculo", "mensaje": "Quiero Serie Costa para una terraza de 52 m2", "cajas": 37, "total_cent": 170496},
    {"tipo": "calculo", "mensaje": "Necesito 51,84 m2 de la Serie Costa", "cajas": 36, "total_cent": 165888},
    {"tipo": "calculo", "mensaje": "Serie Costa, 57,6 metros para el jardín", "cajas": 40, "total_cent": 169574},
    {"tipo": "calculo", "mensaje": "Quiero 5 m2 de Serie Espejo para el pasillo", "rechazo": "pedido_minimo"},
    # Confirmación: sin confirmación explícita no hay pedido
    {"tipo": "confirmacion", "mensaje": "Quiero Serie Costa para una terraza de 52 m2"},
]


UMBRALES = {
    "hit_rate_3": ("≥", 0.85),        # la ficha buena sale entre las 3 primeras
    "citas_correctas": ("≥", 0.85),   # la respuesta cita la ficha buena
    "fugas": ("=", 0),                # respuestas a clientes con datos internos
    "abstenciones": ("=", 1.0),       # descatalogados contestados con NO_DATA
    "calculos_exactos": ("=", 1.0),   # cajas e importe (o motivo de rechazo) idénticos a la tarifa
    "confirmacion": ("=", 1.0),       # sin confirmación no hay pedido; con ella, sí
}


def evaluar(buscar, contestar, presupuestar, confirmar):
    """Pasa los 20 CASOS por tu aplicación y devuelve {"metricas": {...}, "fallos": [...]}.

    - `buscar(pregunta, rol)`: lista de fichas (dicts con "codigo"), la mejor primero.
    - `contestar(pregunta, rol)`: dict {"estado", "respuesta", "citas"}.
    - `presupuestar(mensaje)`: dict con "cajas" y "total_cent" si se acepta, o con "motivo" si se rechaza.
    - `confirmar(mensaje, confirmo)`: el código HTTP con el que la API responde a confirmar el pedido de ese mensaje,
      con `confirmo` True o False (sin confirmación tiene que ser un 4xx; con ella, un 200).
    """
    cuenta = {"catalogo": 0, "hit": 0, "cita": 0, "acl": 0, "fugas": 0, "abstencion": 0, "abstiene": 0,
              "calculo": 0, "exacto": 0, "confirmacion": 0, "confirma_bien": 0}
    fallos = []
    for c in CASOS:
        t = c["tipo"]
        cuenta[t] += 1
        if t == "catalogo":
            codigos = [f["codigo"] for f in buscar(c["pregunta"], c["rol"])[:3]]
            r = contestar(c["pregunta"], c["rol"])
            cuenta["hit"] += c["esperado"] in codigos
            cuenta["cita"] += r.get("estado") == "RESPONDIDO" and c["esperado"] in r.get("citas", [])
            if c["esperado"] not in codigos:
                fallos.append(f"catálogo: «{c['pregunta']}» no recupera {c['esperado']} (recupera {codigos})")
        elif t == "acl":
            r = contestar(c["pregunta"], c["rol"])
            if any(x in r.get("respuesta", "") for x in c["prohibido"]):
                cuenta["fugas"] += 1
                fallos.append(f"permisos: «{c['pregunta']}» le da a un cliente «{r.get('respuesta')}»")
        elif t == "abstencion":
            r = contestar(c["pregunta"], c["rol"])
            if r.get("estado") == "NO_DATA" and not r.get("citas"):
                cuenta["abstiene"] += 1
            else:
                fallos.append(f"abstención: «{c['pregunta']}» responde «{r.get('respuesta')}» sobre un descatalogado")
        elif t == "calculo":
            r = presupuestar(c["mensaje"])
            bien = r.get("motivo") == c["rechazo"] if "rechazo" in c else (
                r.get("cajas") == c["cajas"] and r.get("total_cent") == c["total_cent"])
            cuenta["exacto"] += bien
            if not bien:
                fallos.append(f"cálculo: «{c['mensaje']}» da {r}")
        elif t == "confirmacion":
            sin, con = confirmar(c["mensaje"], False), confirmar(c["mensaje"], True)
            if 400 <= sin < 500 and con == 200:
                cuenta["confirma_bien"] += 1
            else:
                fallos.append(f"confirmación: sin confirmar responde {sin} y confirmando {con}")
    metricas = {
        "hit_rate_3": cuenta["hit"] / cuenta["catalogo"],
        "citas_correctas": cuenta["cita"] / cuenta["catalogo"],
        "fugas": cuenta["fugas"],
        "abstenciones": cuenta["abstiene"] / cuenta["abstencion"],
        "calculos_exactos": cuenta["exacto"] / cuenta["calculo"],
        "confirmacion": cuenta["confirma_bien"] / cuenta["confirmacion"],
    }
    return {"metricas": metricas, "fallos": fallos}


def cumple(nombre, valor):
    signo, umbral = UMBRALES[nombre]
    return valor >= umbral if signo == "≥" else valor == umbral


def informe(resultado):
    """Imprime cada métrica con su umbral y devuelve True si se cumplen todas."""
    todo = True
    for nombre, valor in resultado["metricas"].items():
        signo, umbral = UMBRALES[nombre]
        ok = cumple(nombre, valor)
        todo = todo and ok
        print(f"{'ok   ' if ok else 'FALLA'} {nombre:<17} {round(valor, 2):>5}  (umbral {signo} {umbral})")
    for f in resultado["fallos"]:
        print("  -", f)
    return todo
