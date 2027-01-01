"""Clientes de una ferretería inventada, en tres fuentes que escriben los datos a su manera.

Datos ficticios escritos para el tema 1 de Big Data Aplicado (estudio-ia).
"""

# Caja de la tienda: un CSV separado por punto y coma
CAJA_CSV = """nombre;telefono;email
Ana Torres;612 345 678;ana.torres@correo.es
Luis Gil;; LUIS.GIL@Correo.es
Marta Ruiz;+34 699112233;MARTA.RUIZ@gmail.com
Pedro Sanz;655-44-33-22;pedro@mail.com
"""

# Tienda online: una lista de objetos JSON (un texto por pedido de alta)
WEB_JSON = [
    '{"nombre": "ana torres", "email": "Ana.Torres@correo.es"}',
    '{"nombre": "Luis Gil", "email": "luis.gil@correo.es", "telefono": "600 111 222"}',
    '{"nombre": "Elena Mora", "email": "elena.mora@web.es"}',
]

# Libreta de correos: una línea por remitente, «Nombre <correo>»
CORREOS = """Marta Ruiz <marta.ruiz@gmail.com>
Pedro Sanz <Pedro@Mail.com>
Nuria Vidal <nuria@vidal.net>
"""
