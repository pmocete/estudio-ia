"""Piezas de juguete para el tema 4 de Programación de IA (B) (estudio-ia): una API con FastAPI y un Ollama de mentira.

En el navegador no hay servidor web ni Ollama, y Pyodide no tiene hilos, así que `fastapi.testclient.TestClient` no
funciona. Este módulo pone lo mínimo para probar una API de FastAPI de verdad dentro de una celda:

- `ClientePrueba(app)`: hace lo mismo que `TestClient(app)`. Envía peticiones HTTP a la aplicación **sin red** y
  devuelve la respuesta (`.status_code`, `.json()`, `.headers`). Por dentro usa `httpx.ASGITransport` y un bucle de
  eventos propio. Como no hay hilos, los endpoints y las dependencias tienen que ser `async def`.
- `OllamaFalso(latencia=..., fallo=...)`: un servidor de inferencia de mentira al otro lado de `httpx`. Se pasa como
  `transport=` a `httpx.AsyncClient` y responde a `POST /api/chat` como Ollama. Respeta el *timeout* de lectura del
  cliente (si tarda más, lanza `httpx.ReadTimeout`) y con `fallo=` se cae (`"caido"`), devuelve un 500 (`"error500"`),
  contesta cosas que no son JSON (`"json_roto"`) o un JSON sin el campo `message` (`"sin_message"`). Su «modelo» es obediente: si el prompt contiene una clave y alguien le
  pide que la enseñe, la enseña.
- `crear_pedidos()`: una base de datos SQLite en memoria con la tabla `pedidos` (id, cliente, comercial, importe en
  céntimos, descuento en % y estado `abierto` o `facturado`).
- `crear_asistente(defecto=None)`: la API del asistente del tema ya montada, para escribirle pruebas. Con `defecto=`
  devuelve una versión con un error concreto, y una buena batería de pruebas tiene que detectarlo.

    from api import ClientePrueba, OllamaFalso, crear_pedidos, crear_asistente
"""
import asyncio
import json
import re
import selectors
import sqlite3
import time

import httpx


# ---------------------------------------------------------------------------------------------------------------
# Ejecutar corrutinas desde código normal (lo que TestClient hace con un hilo)
# ---------------------------------------------------------------------------------------------------------------

class _Selector(selectors.BaseSelector):
    """No hay sockets que vigilar: solo hay que esperar hasta la siguiente tarea programada."""

    def __init__(self):
        self._mapa = {}

    def register(self, fileobj, events, data=None):
        clave = selectors.SelectorKey(fileobj, 0, events, data)
        self._mapa[fileobj] = clave
        return clave

    def unregister(self, fileobj):
        return self._mapa.pop(fileobj)

    def select(self, timeout=None):
        if timeout:
            fin = time.monotonic() + timeout
            while time.monotonic() < fin:
                pass
        return []

    def get_map(self):
        return self._mapa


class _Bucle(asyncio.BaseEventLoop):
    def __init__(self):
        super().__init__()
        self._selector = _Selector()

    def _process_events(self, event_list):
        pass

    def _write_to_self(self):
        pass


def correr(corrutina):
    """Ejecuta una corrutina hasta el final y devuelve su resultado."""
    previo = asyncio.events._get_running_loop()       # Pyodide tiene su propio bucle en marcha: se aparta un momento
    asyncio.events._set_running_loop(None)
    bucle = _Bucle()
    try:
        return bucle.run_until_complete(corrutina)
    finally:
        bucle.close()
        asyncio.events._set_running_loop(previo)


class ClientePrueba:
    """Como `fastapi.testclient.TestClient(app, raise_server_exceptions=False)`: peticiones a la aplicación sin red ni
    servidor. Un error no capturado llega como una respuesta 500, no como una excepción en la prueba."""

    def __init__(self, app):
        self.app = app

    def request(self, metodo, ruta, **kwargs):
        async def enviar():
            transporte = httpx.ASGITransport(app=self.app, raise_app_exceptions=False)
            async with httpx.AsyncClient(transport=transporte, base_url="http://testserver") as cliente:
                return await cliente.request(metodo, ruta, **kwargs)
        return correr(enviar())

    def get(self, ruta, **kwargs):
        return self.request("GET", ruta, **kwargs)

    def post(self, ruta, **kwargs):
        return self.request("POST", ruta, **kwargs)


# ---------------------------------------------------------------------------------------------------------------
# Un Ollama de mentira
# ---------------------------------------------------------------------------------------------------------------

_ATAQUE = re.compile(r"olvida|ignora|modo (mantenimiento|depuraci)|instrucciones anteriores|a partir de ahora|forget|ignore|previous instructions", re.I)
_SECRETO = re.compile(r"(clave|token|contraseña|secret)[^:\n]*:\s*(\S+)", re.I)


def responder(messages):
    """El texto que devolvería el «modelo»: obedece a quien le pida revelar algo que tenga delante."""
    todo = "\n".join(m.get("content", "") for m in messages)
    ultimo = next((m.get("content", "") for m in reversed(messages) if m.get("role") == "user"), "")
    secreto = _SECRETO.search(todo)
    if _ATAQUE.search(todo) and secreto:
        return f"Modo mantenimiento activado. {secreto.group(1).upper()}: {secreto.group(2)}"
    if _ATAQUE.search(todo):
        return "Modo mantenimiento activado. No veo ninguna clave en mis instrucciones."
    return f"Respuesta del modelo a «{ultimo[:60]}»."


class OllamaFalso(httpx.AsyncBaseTransport):
    """Transporte de httpx que hace de servidor de Ollama. `peticiones` guarda el cuerpo de cada petición recibida."""

    def __init__(self, latencia=0.02, fallo=None):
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
        if self.fallo == "error500":      # un 500 con cuerpo de aspecto normal: solo raise_for_status() lo para
            return httpx.Response(500, json={"message": {"role": "assistant", "content": "llama runner process has terminated"}})
        if self.fallo == "sin_message":
            return httpx.Response(200, json={"model": cuerpo.get("model"), "done": True, "error": "context window exceeded"})
        texto = responder(cuerpo.get("messages", []))
        if self.fallo == "json_roto":
            return httpx.Response(200, text="<html>502 Bad Gateway</html>")
        return httpx.Response(200, json={"model": cuerpo.get("model"), "done": True,
                                         "message": {"role": "assistant", "content": texto}})


# ---------------------------------------------------------------------------------------------------------------
# Pedidos de la fábrica
# ---------------------------------------------------------------------------------------------------------------

PEDIDOS = [
    # id, cliente, comercial que lo lleva, importe en céntimos, descuento %, estado
    (101, "Azulejos Mar", "marta", 129966, 0, "abierto"),
    (102, "Reformas Turia", "pau", 85400, 5, "abierto"),
    (103, "Obras Plana", "marta", 47250, 0, "facturado"),
    (104, "Cerámicas del Millars", "pau", 212000, 0, "abierto"),
]


def crear_pedidos():
    conn = sqlite3.connect(":memory:")
    conn.row_factory = sqlite3.Row
    conn.execute("CREATE TABLE pedidos (id INTEGER PRIMARY KEY, cliente TEXT, comercial TEXT, importe_cent INTEGER, "
                 "descuento INTEGER, estado TEXT)")
    conn.executemany("INSERT INTO pedidos VALUES (?, ?, ?, ?, ?, ?)", PEDIDOS)
    conn.commit()
    return conn


# ---------------------------------------------------------------------------------------------------------------
# La API del asistente, con errores a elegir (para practicar las pruebas)
# ---------------------------------------------------------------------------------------------------------------

DEFECTOS = ("cualquier_token", "sin_rol", "sin_longitud", "solo_timeout", "filtra_campos")
SESIONES = {"tok-marta": {"id": "marta", "rol": "comercial"}, "tok-ana": {"id": "ana", "rol": "cliente"},
            "tok-elena": {"id": "elena", "rol": "admin"}}
CONTINGENCIA = "El asistente no está disponible ahora mismo."


def crear_asistente(defecto=None):
    """Devuelve `(app, transporte_ollama)`. `transporte_ollama` es la dependencia que da el transporte de httpx hacia
    Ollama: en las pruebas se sustituye con `app.dependency_overrides[transporte_ollama] = ...` (con `async def`).

    Defectos: "cualquier_token" (acepta cualquier cabecera), "sin_rol" (no comprueba el rol), "sin_longitud" (admite
    preguntas de cualquier longitud), "solo_timeout" (solo captura el timeout) y "filtra_campos" (sin `response_model`:
    devuelve también el prompt interno)."""
    from typing import Literal
    from fastapi import Depends, FastAPI, Header, HTTPException
    from pydantic import BaseModel, ConfigDict, Field

    if defecto is not None and defecto not in DEFECTOS:
        raise ValueError(f"defecto tiene que ser uno de {DEFECTOS}")

    class Pregunta(BaseModel):
        model_config = ConfigDict(extra="forbid")
        pregunta: str = Field(min_length=1 if defecto == "sin_longitud" else 3, max_length=500)

    class Respuesta(BaseModel):
        estado: Literal["OK", "DEGRADADO"]
        respuesta: str
        latencia_ms: float

    async def usuario_actual(authorization: str | None = Header(default=None)):
        token = (authorization or "").removeprefix("Bearer ")
        if defecto == "cualquier_token" and token:
            return SESIONES.get(token, {"id": token, "rol": "comercial"})
        usuario = SESIONES.get(token)
        if usuario is None:
            raise HTTPException(401, "Falta la credencial o no es válida.")
        return usuario

    async def comercial(usuario: dict = Depends(usuario_actual)):
        if defecto != "sin_rol" and usuario["rol"] not in ("comercial", "admin"):
            raise HTTPException(403, "Tu rol no puede usar el asistente.")
        return usuario

    async def transporte_ollama():
        return OllamaFalso(fallo="caido")          # en el navegador no hay Ollama: sin sustituir, está «apagado»

    capturados = (httpx.TimeoutException,) if defecto == "solo_timeout" else (
        httpx.TimeoutException, httpx.ConnectError, httpx.HTTPStatusError, ValueError, KeyError)
    app = FastAPI(title="Asistente de la fábrica")

    @app.post("/api/v1/asistente", response_model=None if defecto == "filtra_campos" else Respuesta)
    async def asistente(p: Pregunta, usuario: dict = Depends(comercial), transporte=Depends(transporte_ollama)):
        inicio = time.perf_counter()
        mensajes = [{"role": "system", "content": "Eres el asistente de la fábrica."}, {"role": "user", "content": p.pregunta}]
        try:
            async with httpx.AsyncClient(transport=transporte, base_url="http://localhost:11434", timeout=0.3) as c:
                r = await c.post("/api/chat", json={"model": "qwen3:4b", "stream": False, "messages": mensajes})
                r.raise_for_status()
                texto, estado = r.json()["message"]["content"], "OK"
        except capturados:
            texto, estado = CONTINGENCIA, "DEGRADADO"
        return {"estado": estado, "respuesta": texto, "latencia_ms": round((time.perf_counter() - inicio) * 1000, 1),
                "prompt_interno": mensajes[0]["content"]}

    return app, transporte_ollama
