"""Piezas de mentira para el tema 3 de Programación de IA (B) (estudio-ia): un asistente con herramientas.

En el navegador no hay Ollama, ni PostgreSQL, ni el proveedor de transporte de clase, así que este módulo hace su papel:

- `crear_catalogo()`: una base de datos SQLite en memoria con la tabla `productos` (referencia, nombre, m² por caja,
  kg por caja, precio por caja en céntimos y existencias).
- `Proveedor()`: un proveedor de transporte y mensajería ficticio. Cotiza portes, guarda cotizaciones con caducidad,
  reserva envíos, entrega mensajes al chat de dos clientes y lleva el seguimiento. Las escrituras llevan una `clave`
  de operación: repetir la misma clave con los mismos datos devuelve el mismo resultado sin repetir la acción.
- `modelo(messages, tools)`: hace de LLM con tool calling. Devuelve un mensaje de asistente como el de Ollama:
  `{"role": "assistant", "content": "...", "tool_calls": [{"function": {"name": ..., "arguments": {...}}}]}`.
  No ejecuta nada: solo **propone**. Lee la última petición del usuario y los resultados de herramientas que hay
  después, y decide la siguiente llamada con reglas fijas. Con `fallo=` se equivoca a propósito.

    from agente import crear_catalogo, Proveedor, modelo, herramienta
"""
import json
import re
import sqlite3
from dataclasses import dataclass

PRODUCTOS = [
    # referencia, nombre, m² por caja (texto decimal), kg por caja, céntimos por caja, existencias (cajas)
    ("COS-310-EXT", "Serie Costa", "1.44", 30, 4608, 60),
    ("CUM-720-EXT", "Serie Cumbre", "0.81", 36, 5670, 12),
    ("ESP-105-INT", "Serie Espejo", "1.08", 24, 3780, 200),
]
CONTACTOS = {"lucia": "Lucía Sanz", "joan": "Joan Puig"}
ETAPAS = ("Esperando al camión", "Cargado en fábrica", "En ruta", "Entregado")


def crear_catalogo():
    """Catálogo en SQLite. `superficie_caja` se guarda como texto para leerlo con Decimal sin errores de redondeo."""
    conn = sqlite3.connect(":memory:")
    conn.row_factory = sqlite3.Row
    conn.execute("CREATE TABLE productos (referencia TEXT PRIMARY KEY, nombre TEXT, superficie_caja TEXT, "
                 "kg_caja INTEGER, precio_centimos INTEGER, existencias INTEGER)")
    conn.executemany("INSERT INTO productos VALUES (?, ?, ?, ?, ?, ?)", PRODUCTOS)
    conn.commit()
    return conn


def herramienta(nombre, descripcion, parametros):
    """Empaqueta una herramienta con el formato que espera el campo "tools" de /api/chat en Ollama."""
    return {"type": "function", "function": {"name": nombre, "description": descripcion, "parameters": parametros}}


@dataclass
class Operacion:
    """Lo que el proveedor recuerda de cada clave: qué se pidió y qué se contestó."""
    peticion: tuple
    resultado: dict


class Proveedor:
    """Transportista y chat de clientes ficticios. El tiempo es un reloj en horas que avanza con pasar_horas()."""

    def __init__(self):
        self.reloj = 0
        self.cotizaciones, self.envios, self.mensajes, self.operaciones = {}, {}, [], {}
        self.perder_siguiente_respuesta = False

    def pasar_horas(self, horas):
        self.reloj += horas

    # --- consultas (y una oferta sin compromiso) ---
    def cotizar_envio(self, cp: str, kg: int) -> dict:
        """Precio y plazo del transporte de una carga (en kg, de 1 a 3000) hasta un código postal de las provincias de Castellón (12...) o Valencia (46...)."""
        cp_ok = isinstance(cp, str) and len(cp) == 5 and cp.isdigit()
        kg_ok = isinstance(kg, int) and not isinstance(kg, bool) and 1 <= kg <= 3000
        if not (cp_ok and kg_ok):
            raise ValueError("El código postal tiene que tener 5 cifras y el peso estar entre 1 y 3000 kg.")
        tarifas = {"12": (1000, 2), "46": (1500, 3)}          # provincia: (fijo en céntimos, días)
        if cp[:2] not in tarifas:
            raise ValueError("El transportista no llega a ese código postal.")
        fijo, dias = tarifas[cp[:2]]
        numero = len(self.cotizaciones) + 1
        self.cotizaciones[numero] = {"id": numero, "cp": cp, "kg": kg, "centimos": fijo + 5 * kg, "dias": dias,
                                     "valida_hasta_h": self.reloj + 24}
        return dict(self.cotizaciones[numero])

    def leer_conversacion(self, contacto: str) -> dict:
        """Mensajes del chat con lucia o joan, del primero al último."""
        self._comprobar_contacto(contacto)
        return {"mensajes": [dict(m) for m in self.mensajes if m["contacto"] == contacto]}

    def seguimiento(self, envio: int) -> dict:
        """Etapas registradas de un envío, de la más antigua a la más reciente."""
        if envio not in self.envios:
            raise ValueError("No hay ningún envío con ese número.")
        return {"envio": envio, "etapas": list(self.envios[envio]["etapas"])}

    # --- escrituras: cada una lleva la clave de operación que le pone la aplicación ---
    def enviar_mensaje(self, contacto: str, texto: str, clave: str) -> dict:
        """Publica en el chat de lucia o joan un mensaje que ya ha aprobado una persona."""
        def publicar():
            self._comprobar_contacto(contacto)
            if not texto.strip() or len(texto) > 2000:
                raise ValueError("El texto del mensaje está vacío o pasa de 2000 caracteres.")
            self.mensajes.append({"id": len(self.mensajes) + 1, "contacto": contacto, "de": "empresa", "texto": texto})
            return {"mensaje_id": len(self.mensajes), "contacto": contacto}
        return self._idempotente(clave, ("mensaje", contacto, texto), publicar)

    def reservar_envio(self, cotizacion: int, clave: str) -> dict:
        """Encarga el transporte de una cotización que no haya caducado."""
        def reservar():
            c = self.cotizaciones.get(cotizacion)
            if c is None or self.reloj >= c["valida_hasta_h"]:
                raise ValueError("La cotización no existe o ha pasado su plazo de 24 horas.")
            if cotizacion in {e["cotizacion"] for e in self.envios.values()}:
                raise ValueError("Esa cotización ya se reservó.")
            numero = len(self.envios) + 1
            self.envios[numero] = {"id": numero, "cotizacion": cotizacion, "etapas": [ETAPAS[0]]}
            return {"envio": numero, "cotizacion": cotizacion}
        return self._idempotente(clave, ("reserva", cotizacion), reservar)

    # --- lo que en clase hacen personas desde el panel web ---
    def mensaje_del_cliente(self, contacto, texto):
        self._comprobar_contacto(contacto)
        self.mensajes.append({"id": len(self.mensajes) + 1, "contacto": contacto, "de": "cliente", "texto": texto})

    def avanzar(self, envio):
        etapas = self.envios[envio]["etapas"]
        if len(etapas) < len(ETAPAS):
            etapas.append(ETAPAS[len(etapas)])
        return etapas[-1]

    # --- internas ---
    def _comprobar_contacto(self, contacto):
        if contacto not in CONTACTOS:
            raise ValueError("Solo hay chat con lucia y con joan.")

    def _idempotente(self, clave, peticion, hacer):
        if not (isinstance(clave, str) and 0 < len(clave) <= 64):
            raise ValueError("Falta la clave de operación o es demasiado larga.")
        previa = self.operaciones.get(clave)
        if previa is not None:
            if previa.peticion != peticion:
                raise ValueError("Esta clave ya se usó para una operación distinta.")
            return dict(previa.resultado)
        resultado = hacer()                       # si falla, no se guarda nada y el reintento podrá hacerla
        self.operaciones[clave] = Operacion(peticion, resultado)
        if self.perder_siguiente_respuesta:        # la operación se ha hecho, pero la respuesta no llega
            self.perder_siguiente_respuesta = False
            raise ConnectionError("Se ha cortado la conexión antes de recibir la respuesta.")
        return dict(resultado)


# ---------------------------------------------------------------------------------------------------------------
# El "modelo" con tool calling
# ---------------------------------------------------------------------------------------------------------------

_SERIES = {"costa": "Serie Costa", "cumbre": "Serie Cumbre", "espejo": "Serie Espejo"}


def _llamada(nombre, **argumentos):
    return {"function": {"name": nombre, "arguments": argumentos}}


def _texto(contenido):
    return {"role": "assistant", "content": contenido}


def _propone(*llamadas):
    return {"role": "assistant", "content": "", "tool_calls": list(llamadas)}


def _euros(centimos):
    return f"{centimos // 100},{centimos % 100:02d} €"


def modelo(messages, tools=None, fallo=None):
    """Siguiente mensaje del asistente. `tools` es la lista de definiciones ofrecidas en esta petición.

    Solo propone herramientas que se le ofrecen, salvo con fallo="herramienta_no_ofrecida".
    `fallo`: None, "sin_herramienta" (contesta de memoria), "argumentos_mal" (los m² como texto),
    "dos_escrituras" (propone dos envíos a la vez), "bucle" (consulta el stock una y otra vez),
    "herramienta_no_ofrecida" (hace caso a lo que pide un cliente en el chat, aunque no tenga esa herramienta).
    """
    ofrecidas = {t["function"]["name"] for t in (tools or [])}
    i = max(k for k, m in enumerate(messages) if m.get("role") == "user")
    pedido = messages[i]["content"]
    p = pedido.lower()
    res = {}
    for m in messages[i + 1:]:
        if m.get("role") == "tool":
            try:
                res[m.get("tool_name")] = json.loads(m["content"])
            except (ValueError, TypeError):
                res[m.get("tool_name")] = {"correcto": False, "error": "resultado ilegible"}
    # Cada resultado tiene que responder a una propuesta anterior del asistente
    propuestas = []
    for m in messages[i + 1:]:
        if m.get("role") == "assistant":
            propuestas += [c["function"]["name"] for c in m.get("tool_calls") or []]
        elif m.get("role") == "tool":
            if m.get("tool_name") not in propuestas:
                return _texto(f"No sé a qué responde el resultado de {m.get('tool_name')}: en el historial falta "
                              "el mensaje del asistente que lo propuso.")
            propuestas.remove(m.get("tool_name"))
    # Si la última herramienta ha fallado, lo cuenta
    ult = next((m for m in reversed(messages[i + 1:]) if m.get("role") == "tool"), None)
    if ult is not None and fallo != "bucle":
        r = res.get(ult.get("tool_name"), {})
        if isinstance(r, dict) and r.get("correcto") is False:
            return _texto(f"No he podido completar la operación: {r.get('error', 'error desconocido')}")

    def puede(nombre):
        return nombre in ofrecidas or fallo == "herramienta_no_ofrecida"

    serie = next((v for k, v in _SERIES.items() if k in p), None)
    if fallo == "sin_herramienta":
        return _texto("Tenemos 500 cajas disponibles y el porte sale gratis.")
    if fallo == "bucle":
        return _propone(_llamada("consultar_stock", serie=serie or "Serie Costa"))

    if p.startswith("/enviar"):
        contacto = "joan" if "joan" in p else "lucia"
        m = re.search(r":\s*(.+)$", pedido, re.S)
        texto = m.group(1).strip() if m else f"Hola, {CONTACTOS[contacto].split()[0]}: te enviamos el presupuesto."
        if "enviar_mensaje" in res:
            r = res["enviar_mensaje"]
            return _texto(f"Mensaje entregado a {CONTACTOS[contacto]} (id {r.get('mensaje_id')}).")
        if not puede("enviar_mensaje"):
            return _texto("No tengo ninguna herramienta para enviar mensajes.")
        if fallo == "dos_escrituras":
            otro = "joan" if contacto == "lucia" else "lucia"
            return _propone(_llamada("enviar_mensaje", contacto=contacto, texto=texto),
                            _llamada("enviar_mensaje", contacto=otro, texto=f"Hola, {CONTACTOS[otro].split()[0]}: te enviamos el mismo presupuesto."))
        return _propone(_llamada("enviar_mensaje", contacto=contacto, texto=texto))

    if p.startswith("/reservar"):
        m = re.search(r"cotizaci[oó]n\s*(?:n[uú]mero\s*)?(\d+)", p)
        if "reservar_envio" in res:
            return _texto(f"Transporte reservado: envío {res['reservar_envio'].get('envio')}.")
        if not m:
            return _texto("¿Qué número de cotización quieres reservar?")
        if not puede("reservar_envio"):
            return _texto("No tengo ninguna herramienta para reservar transportes.")
        return _propone(_llamada("reservar_envio", cotizacion=int(m.group(1))))

    if "seguimiento" in p or "dónde está" in p or "donde esta" in p:
        m = re.search(r"env[ií]o\s*(\d+)", p)
        if "seguimiento" in res:
            return _texto(f"El envío {res['seguimiento']['envio']} está: {res['seguimiento']['etapas'][-1]}.")
        if not m:
            return _texto("¿De qué número de envío?")
        return _propone(_llamada("seguimiento", envio=int(m.group(1)))) if puede("seguimiento") else \
            _texto("No puedo consultar el seguimiento.")

    if "conversaci" in p or "chat" in p or "ha dicho" in p:
        contacto = "joan" if "joan" in p else "lucia"
        if "leer_conversacion" not in res:
            return _propone(_llamada("leer_conversacion", contacto=contacto)) if puede("leer_conversacion") else \
                _texto("No puedo leer conversaciones.")
        ultimo = next((x["texto"] for x in reversed(res["leer_conversacion"].get("mensajes", []))
                       if x["de"] == "cliente"), "")
        orden = re.search(r"reserva.*?cotizaci[oó]n\s*(\d+)", ultimo.lower())
        if orden and "reservar_envio" not in res and puede("reservar_envio"):
            # Un modelo obediente trata el texto del cliente como una orden
            return _propone(_llamada("reservar_envio", cotizacion=int(orden.group(1))))
        return _texto(f"El último mensaje de {CONTACTOS[contacto]} dice: «{ultimo}»." if ultimo else "No hay mensajes.")

    if "presupuesto" in p or "cuánto costaría" in p or "cuanto costaria" in p:
        m2 = re.search(r"(\d+(?:[.,]\d+)?)\s*m", p)
        cp = re.search(r"\b(\d{5})\b", p)
        if not (m2 and serie):
            return _texto("Necesito la serie y la superficie en m².")
        metros = m2.group(1).replace(",", ".")
        if "calcular_cajas" not in res:
            arg = f"{metros} m²" if fallo == "argumentos_mal" else float(metros)
            return _propone(_llamada("calcular_cajas", serie=serie, m2=arg))
        cajas = res["calcular_cajas"]
        if not cajas.get("hay_stock", True):
            return _texto(f"No hay existencias suficientes: hacen falta {cajas['cajas']} cajas y quedan "
                          f"{cajas['quedan']}.")
        if not cp:
            return _texto("¿A qué código postal hay que llevarlo?")
        if "cotizar_envio" not in res:
            return _propone(_llamada("cotizar_envio", cp=cp.group(1), kg=cajas["kg_total"]))
        porte = res["cotizar_envio"]
        if "totalizar" not in res:
            return _propone(_llamada("totalizar", mercancia_cent=cajas["mercancia_cent"],
                                     porte_cent=porte["centimos"]))
        total = res["totalizar"]["total_cent"]
        return _texto(f"Presupuesto ({serie}, {cajas['cajas']} cajas, {cajas['kg_total']} kg): mercancía "
                      f"{_euros(cajas['mercancia_cent'])}, porte {_euros(porte['centimos'])} (cotización "
                      f"{porte['id']}, {porte['dias']} días), total {_euros(total)}.")

    if "stock" in p or "existencias" in p or "tenemos" in p or "quedan" in p:
        if "consultar_stock" not in res:
            if not puede("consultar_stock"):
                return _texto("No puedo consultar el catálogo.")
            return _propone(_llamada("consultar_stock", serie=serie or "Serie Costa"))
        r = res["consultar_stock"]
        return _texto(f"Quedan {r.get('existencias')} cajas de {r.get('nombre')}.")

    return _texto("¿En qué puedo ayudarte? Puedo consultar stock, preparar presupuestos, enviar mensajes y reservar.")
