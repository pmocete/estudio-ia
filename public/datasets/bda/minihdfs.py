"""Un clúster HDFS de juguete, para el tema 4 de Big Data Aplicado (estudio-ia).

NODOS: los DataNodes y el rack en que está cada uno.
FICHEROS: los ficheros que se suben: ruta, tamaño en bytes y DataNode desde el que se suben
(el cliente que escribe está en ese nodo).
Los tamaños están elegidos para que salgan bloques completos, un último bloque más pequeño
y ficheros más pequeños que un bloque.
"""

MB = 1024 * 1024
BLOQUE = 128 * MB

NODOS = {
    "dn1": "rack1",
    "dn2": "rack1",
    "dn3": "rack1",
    "dn4": "rack2",
    "dn5": "rack2",
    "dn6": "rack2",
}

FICHEROS = [
    ("/ventas/2026.csv", 300 * MB, "dn1"),
    ("/ventas/2025.csv", 256 * MB, "dn4"),
    ("/logs/web.log", 1000 * MB, "dn5"),
    ("/config/app.json", 2 * MB, "dn2"),
    ("/fotos/portada.jpg", 5 * MB, "dn3"),
]
