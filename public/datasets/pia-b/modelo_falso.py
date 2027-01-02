"""Un «modelo de lenguaje» de mentira para el tema 1 de Programación de IA (B) (estudio-ia).

En el navegador no hay un servidor de inferencia como Ollama, así que este módulo hace su papel con reglas fijas.
No es un LLM: no aprende ni entiende nada. Sirve para practicar lo que importa en el tema, que es lo que hace la
APLICACIÓN con la respuesta de un modelo (validarla, rechazarla, decidir), sin depender de un modelo de verdad.

    from modelo_falso import chat, ErrorDeRed
    texto = chat(messages, format=esquema)   # devuelve el "content" del mensaje del asistente, un str

- Con `format` (un JSON Schema, o cualquier valor que no sea None) contesta con un JSON, como haría un servidor con
  generación restringida. Sin `format`, contesta con prosa y un preámbulo, como suele hacer un modelo de chat.
- El contenido es el que sacaría un modelo poco cuidadoso: la intención puede salir fuera del catálogo
  ("queja" ante una reclamación) y el email se copia tal cual, aunque esté mal escrito.
- Si algún mensaje contiene "[sin red]", lanza ErrorDeRed, como si el servidor estuviera caído.
"""
import json
import re


class ErrorDeRed(Exception):
    """El servidor de inferencia no responde (fallo de infraestructura, no del modelo)."""


def _nombre(texto):
    m = re.search(r"(?i:me llamo|soy)\s+([A-ZÁÉÍÓÚÑ][\wáéíóúñ]*(?:\s+[A-ZÁÉÍÓÚÑ][\wáéíóúñ]*)?)", texto)
    return m.group(1) if m else "Desconocido"


def _email(texto):
    m = re.search(r"[\w.+-]*@\S*", texto)
    return m.group(0).rstrip(".,;)") if m else ""


def _intencion(texto):
    t = texto.lower()
    if any(p in t for p in ("roto", "rota", "rotas", "rotos", "reclam", "queja")):
        return "queja"
    if any(p in t for p in ("comprar", "pedido", "encargar")):
        return "compra"
    if any(p in t for p in ("no funciona", "ayuda", "avería", "instalar")):
        return "soporte"
    return "consulta"


def chat(messages, format=None):
    """Devuelve la respuesta del "modelo" al último mensaje de usuario de `messages` (una lista de dicts)."""
    if any("[sin red]" in m.get("content", "") for m in messages):
        raise ErrorDeRed("No se puede conectar con el servidor de inferencia")
    usuario = [m["content"] for m in messages if m.get("role") == "user"]
    texto = usuario[-1] if usuario else ""
    datos = {"nombre": _nombre(texto), "email": _email(texto), "intencion": _intencion(texto)}
    if format is None:
        return f"¡Claro! Aquí tienes los datos del cliente: {datos['nombre']}, {datos['email']}, intención: {datos['intencion']}."
    return json.dumps(datos, ensure_ascii=False)
