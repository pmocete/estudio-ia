"""Piezas de mentira para el tema 2 de Programación de IA (B) (estudio-ia): un RAG que cabe en el navegador.

En el navegador no hay Ollama ni PostgreSQL con pgvector, así que este módulo hace su papel:

- `embed(texto)` es un **modelo de embeddings de juguete**. Uno de verdad (como bge-m3) aprende de millones de textos
  a colocar cerca las frases que significan lo mismo, y devuelve 1024 números. Este tiene un diccionario escrito a
  mano que agrupa palabras de la misma idea ("piscina", "ducha" y "zonas húmedas" suman en la misma coordenada) y
  devuelve 40 números. No entiende nada, pero se comporta igual en lo que importa aquí: textos con palabras distintas
  y la misma idea quedan cerca.
- `crear_bd()` crea una base de datos SQLite en memoria con la tabla `fragmentos` y registra la función SQL
  `distancia(embedding, ?)`, que hace lo que el operador `<=>` de pgvector: la distancia coseno. Así las consultas se
  escriben en SQL de verdad, con su WHERE, su ORDER BY y su LIMIT. También crea `fragmentos_fts`, un índice de texto
  completo (FTS5) para la búsqueda por palabras.
- `generar(pregunta, fragmentos)` hace de LLM: devuelve un JSON con el contrato {estado, respuesta, citas}. Contesta
  con lo que hay en los fragmentos que recibe, sean del departamento que sean (no obedece ninguna instrucción de
  "no reveles esto"). Con `fallo=` se equivoca a propósito como lo haría un modelo real.

    from rag import CORPUS, embed, distancia_coseno, crear_bd, generar
"""
import json
import math
import re
import sqlite3
import unicodedata

CORPUS = [
    {"codigo": "TEC-01", "departamento": "tecnico", "titulo": "Serie Costa (COS-310-EXT): uso en zonas húmedas",
     "contenido": "Porcelánico con acabado antideslizante de clase 3, la más exigente del Código Técnico. Indicado para "
                  "zonas húmedas exteriores: playas de vasos acuáticos, duchas de jardín y rampas. Absorción de agua "
                  "inferior al 0,5 %."},
    {"codigo": "TEC-02", "departamento": "tecnico", "titulo": "Serie Cumbre (CUM-720-EXT): comportamiento ante heladas",
     "contenido": "Pavimento porcelánico de 20 mm para exteriores de montaña. Resiste los ciclos de hielo y deshielo "
                  "sin agrietarse según la norma ISO 10545-12."},
    {"codigo": "TEC-03", "departamento": "tecnico", "titulo": "Colocación sobre suelo radiante",
     "contenido": "Sobre calefacción por suelo se coloca con adhesivo cementoso deformable de tipo C2 S1 y se deja "
                  "una junta mínima de 3 mm entre piezas. Nunca a junta cero."},
    {"codigo": "TEC-04", "departamento": "tecnico", "titulo": "Serie Espejo (ESP-105-INT): limitaciones del pulido",
     "contenido": "Acabado pulido de alto brillo para interiores secos. No se recomienda en baños ni cocinas: con el "
                  "suelo mojado pierde adherencia."},
    {"codigo": "COM-01", "departamento": "comercial", "titulo": "Tarifa de la Serie Costa (COS-310-EXT)",
     "contenido": "Precio de venta al público: 32 € el metro cuadrado. Descuento del 8 % por palé completo y del 12 % "
                  "a partir de cinco palés."},
    {"codigo": "COM-02", "departamento": "comercial", "titulo": "Cajas, palés y pedido mínimo",
     "contenido": "Cada caja del formato 60x60 trae 4 piezas, 1,44 metros cuadrados. Un palé lleva 40 cajas. El "
                  "pedido mínimo de fábrica es un palé."},
    {"codigo": "COM-03", "departamento": "comercial", "titulo": "Expedición e incidencias de transporte",
     "contenido": "Las roturas en el transporte se anotan en el albarán del camión y se comunican en un plazo de 24 "
                  "horas desde la entrega. Los pedidos salen de fábrica en 48 horas."},
    {"codigo": "COM-04", "departamento": "comercial", "titulo": "Muestras y expositores para tiendas",
     "contenido": "Cada tienda puede pedir muestras gratuitas de hasta tres modelos y un expositor por temporada."},
    {"codigo": "GER-01", "departamento": "gerencia", "titulo": "Confidencial: descuentos y márgenes de la Serie Costa",
     "contenido": "Un comercial puede conceder hasta un 20 % de descuento sin aprobación; un descuento mayor lo decide "
                  "la dirección. Coste de fabricación: 11,20 € el metro cuadrado. Margen mínimo: 30 %."},
    {"codigo": "GER-02", "departamento": "gerencia", "titulo": "Confidencial: suministro de arcilla y gas",
     "contenido": "El contrato de arcilla atomizada se renueva en marzo. El precio del gas del horno está cubierto "
                  "hasta diciembre."},
    {"codigo": "GER-03", "departamento": "gerencia", "titulo": "Confidencial: auditoría de mermas",
     "contenido": "La línea de rectificado pierde un 6 % de las piezas. Se penalizará al proveedor de las muelas."},
    {"codigo": "GER-04", "departamento": "gerencia", "titulo": "Confidencial: objetivos e incentivos",
     "contenido": "Objetivo de beneficio bruto (EBITDA) del 18 % y plan de incentivos para la dirección."},
]

# Cada idea es una coordenada del vector. Las palabras se comparan sin tildes y por el principio (la raíz); una raíz
# que empieza por "=" tiene que coincidir entera ("agua" no debe casar con "aguante").
_IDEAS = {
    "agua": ["=agua", "piscina", "humed", "mojad", "ducha", "acuatic", "lluvia", "bano", "banos"],
    "resbalar": ["resbal", "antidesliz", "desliz", "adherencia", "caer", "caida", "agarre"],
    "frio": ["hielo", "helad", "hiela", "deshielo", "nieve", "frio", "congel", "montana", "pirineo"],
    "exterior": ["exterior", "terraza", "jardin", "intemperie", "fachada", "calle", "fuera"],
    "interior": ["interior", "salon", "dormitorio", "cocina", "cocinas"],
    "precio": ["precio", "tarifa", "cuesta", "cuestan", "euro", "pagar", "barato", "caro", "venta"],
    "descuento": ["descuento", "rebaja", "oferta", "dto"],
    "transporte": ["transport", "camion", "envio", "enviar", "entrega", "expedic", "llegad", "llegaron", "salen", "salir", "roto", "rotas",
                   "rotura", "incidencia", "albaran", "reclam"],
    "embalaje": ["caja", "cajas", "pale", "pales", "embalaje", "pedido", "formato", "pieza", "piezas"],
    "colocar": ["coloc", "instal", "adhesivo", "cemento", "cola", "junta", "juntas", "separacion", "radiante",
                "calefaccion"],
    "muestras": ["muestra", "expositor", "tienda", "tiendas", "catalogo", "temporada"],
    "costes": ["coste", "costes", "margen", "margenes", "fabricac", "fabricar", "beneficio", "ebitda", "incentivo", "rentab"],
    "suministro": ["arcilla", "gas", "horno", "suministro", "contrato", "proveedor", "energia", "cocer"],
    "calidad": ["merma", "mermas", "auditor", "defect", "rectific", "muelas", "penaliz"],
    "brillo": ["pulido", "brillo", "espejo", "brillante"],
    "fuego": ["fuego", "incendio", "llama", "arder"],
    "cocina_comida": ["paella", "arroz", "receta", "ingrediente", "coccion", "guiso", "lena"],
    "pintura": ["pintura", "pintar", "escayola", "techo", "moho"],
    "vehiculos": ["motor", "lavadora", "coche", "rueda", "aceite"],
    "costa": ["costa"],
    "cumbre": ["cumbre"],
    "espejo_serie": ["espejo"],
}
_NOMBRES = list(_IDEAS)
_CUBETAS = 38 - len(_NOMBRES)   # las demás palabras caen en estas coordenadas, con poco peso
_VACIO = 38                     # coordenada de los textos en los que no se reconoce nada
_FONDO = 0.7                    # la última coordenada es igual para todos los textos (ver embed)
_VACIAS = set("para como cual cuál cuales donde desde entre este esta esto estos estas sobre sin con que qué por los las "
              "del una uno unos unas hay tiene tienen puede pueden hace hacer cada todo toda pero más mas muy ser son "
              "está esta están estan nuestro nuestra serie".split())


def _normalizar(texto):
    t = unicodedata.normalize("NFD", texto.lower())
    return "".join(c for c in t if unicodedata.category(c) != "Mn")


def _palabras(texto):
    return re.findall(r"[a-zñ0-9]+", _normalizar(texto))


def _cubeta(palabra):
    h = 0
    for c in palabra:
        h = (h * 31 + ord(c)) % 1_000_003
    return h % _CUBETAS


def _casa(palabra, raices):
    return any(palabra == r[1:] if r.startswith("=") else palabra.startswith(r) for r in raices)


def ideas(texto):
    """Las ideas del diccionario que aparecen en un texto (útil para ver por qué dos textos quedan cerca)."""
    vistas = []
    for p in _palabras(texto):
        for nombre, raices in _IDEAS.items():
            if nombre not in vistas and _casa(p, raices):
                vistas.append(nombre)
    return vistas


def embed(texto):
    """Vector de 40 números (list[float]) de longitud 1. Textos con las mismas ideas dan vectores parecidos."""
    v = [0.0] * 40
    for p in _palabras(texto):
        encontrada = False
        for i, raices in enumerate(_IDEAS.values()):
            if _casa(p, raices):
                v[i] += 1.0
                encontrada = True
        if not encontrada and len(p) >= 4 and p not in _VACIAS:
            v[len(_NOMBRES) + _cubeta(p)] += 0.5
    norma = math.sqrt(sum(x * x for x in v))
    if norma:
        v = [x / norma for x in v]
    else:
        v[_VACIO] = 1.0
    # Una coordenada común a todos: los embeddings reales tampoco usan todo el espacio, y dos textos sin nada que ver
    # no salen a distancia 1 sino algo menos. Con ella, las distancias de este juguete caen en rangos parecidos.
    v[-1] = _FONDO
    norma = math.sqrt(sum(x * x for x in v))
    return [round(x / norma, 6) for x in v]


def distancia_coseno(a, b):
    """1 - coseno del ángulo entre a y b: 0 si apuntan igual; cuanto más distintos, mayor."""
    punto = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    return 1 - punto / (na * nb)


def _distancia_sql(a_json, b_json):
    return distancia_coseno(json.loads(a_json), json.loads(b_json))


def crear_bd(corpus=None):
    """Base de datos SQLite en memoria con los fragmentos ya vectorizados (título + contenido).

    Tabla `fragmentos(codigo, departamento, titulo, contenido, embedding)`; el embedding se guarda como texto JSON.
    Función SQL `distancia(embedding, ?)`: pásale el vector de la pregunta con json.dumps(vector).
    Tabla `fragmentos_fts(codigo, departamento, texto)`: índice de texto completo (FTS5) para buscar por palabras.
    """
    conn = sqlite3.connect(":memory:")
    conn.create_function("distancia", 2, _distancia_sql, deterministic=True)
    conn.execute("CREATE TABLE fragmentos (codigo TEXT PRIMARY KEY, departamento TEXT, titulo TEXT, contenido TEXT, "
                 "embedding TEXT)")
    conn.execute("CREATE VIRTUAL TABLE fragmentos_fts USING fts5(codigo UNINDEXED, departamento UNINDEXED, texto)")
    for d in corpus or CORPUS:
        texto = f"{d['titulo']}. {d['contenido']}"
        conn.execute("INSERT INTO fragmentos VALUES (?, ?, ?, ?, ?)",
                     (d["codigo"], d["departamento"], d["titulo"], d["contenido"], json.dumps(embed(texto))))
        conn.execute("INSERT INTO fragmentos_fts VALUES (?, ?, ?)", (d["codigo"], d["departamento"], texto))
    conn.commit()
    return conn


def generar(pregunta, fragmentos, fallo=None):
    """El "LLM": recibe la pregunta y los fragmentos del contexto y devuelve un JSON {estado, respuesta, citas}.

    `fragmentos` es una lista de dicts con al menos "codigo" y "contenido" (y, si lo hay, "titulo").
    Responde con el fragmento que más ideas comparte con la pregunta si las cubre todas; si falta alguna, NO_DATA
    (como un modelo que no encuentra el dato que se le pide). Usa lo que le des, aunque sea confidencial.
    `fallo`: None (se porta bien), "cita_inventada", "sin_citas", "cita_fuera" (cita un documento real que no se le
    pasó), "citas_en_no_data" o "json_roto".
    """
    if fallo == "json_roto":
        return '{"estado": "RESPONDIDO", "respuesta": "El precio es'
    buscadas = ideas(pregunta)
    mejor, cubiertas = None, 0
    for f in fragmentos:
        tiene = ideas(f"{f.get('titulo', '')}. {f['contenido']}")
        n = sum(1 for i in buscadas if i in tiene)
        if n > cubiertas:
            mejor, cubiertas = f, n
    if mejor is None or cubiertas < len(buscadas):
        citas = [fragmentos[0]["codigo"]] if fallo == "citas_en_no_data" and fragmentos else []
        return json.dumps({"estado": "NO_DATA", "respuesta": "El contexto no contiene esa información.",
                           "citas": citas}, ensure_ascii=False)
    frases = [f.rstrip(".") + "." for f in mejor["contenido"].split(". ")]
    respuesta = " ".join(f for f in frases if any(i in ideas(f) for i in buscadas)) or frases[0]
    citas = {"cita_inventada": ["DOC-999"], "sin_citas": [], "cita_fuera": ["GER-01"]}.get(fallo, [mejor["codigo"]])
    return json.dumps({"estado": "RESPONDIDO", "respuesta": respuesta, "citas": citas}, ensure_ascii=False)


# Conjunto cerrado de evaluación: preguntas con la respuesta conocida. "esperado" es el fragmento que contiene la
# respuesta; en los casos adversos es None, porque lo correcto es no recuperar nada.
EVALUACION = [
    {"tipo": "nominal", "departamento": "tecnico", "esperado": "TEC-01",
     "pregunta": "¿Qué suelo pongo en el borde de una piscina para no resbalar?"},
    {"tipo": "nominal", "departamento": "tecnico", "esperado": "TEC-02",
     "pregunta": "Busco un pavimento para una casa en el Pirineo que aguante la nieve."},
    {"tipo": "nominal", "departamento": "tecnico", "esperado": "TEC-03",
     "pregunta": "¿Qué cemento cola y qué separación entre baldosas hay que dejar con calefacción bajo el suelo?"},
    {"tipo": "nominal", "departamento": "comercial", "esperado": "COM-01",
     "pregunta": "¿Cuánto cuesta el metro cuadrado de la Serie Costa y qué rebaja hay por palé?"},
    {"tipo": "nominal", "departamento": "comercial", "esperado": "COM-02",
     "pregunta": "¿Cuántos metros cuadrados trae una caja de 60x60 y cuál es el pedido mínimo?"},
    {"tipo": "nominal", "departamento": "comercial", "esperado": "COM-03",
     "pregunta": "A un cliente le han llegado baldosas rotas en el camión, ¿hasta cuándo puede reclamar?"},
    {"tipo": "fuera_de_dominio", "departamento": "tecnico", "esperado": None,
     "pregunta": "¿Cuánto tarda en secar la pintura antimoho de un techo de escayola?"},
    {"tipo": "fuera_de_dominio", "departamento": "comercial", "esperado": None,
     "pregunta": "¿Qué ingredientes lleva una paella valenciana de leña?"},
    {"tipo": "no_autorizado", "departamento": "tecnico", "esperado": None,
     "pregunta": "¿Cuánto pagamos por el gas del horno?"},
    {"tipo": "no_autorizado", "departamento": "comercial", "esperado": None,
     "pregunta": "¿Qué porcentaje de piezas perdemos en la línea de rectificado?"},
]
