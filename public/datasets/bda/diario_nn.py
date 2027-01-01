"""Los metadatos de un NameNode de juguete, para el tema 7 de Big Data Aplicado (estudio-ia).

FSIMAGE_TXID: la última transacción incluida en la imagen guardada.
FSIMAGE: el estado del espacio de nombres en esa transacción: ruta -> {"tipo": "dir"} o
  {"tipo": "fichero", "tam": bytes, "rep": factor}.
EDITS: el registro de operaciones, como tuplas (txid, operación, argumentos). Empieza antes de la imagen:
  las transacciones con txid <= FSIMAGE_TXID ya están dentro de ella.
  Operaciones: MKDIR(ruta), ADD(ruta, tam, rep), DELETE(ruta, que borra también lo que cuelga de ella),
  RENAME(origen, destino, que mueve también lo que cuelga de ella) y SET_REPLICATION(ruta, rep).
"""

FSIMAGE_TXID = 22

FSIMAGE = {
    "/": {"tipo": "dir"},
    "/ventas": {"tipo": "dir"},
    "/ventas/2025.csv": {"tipo": "fichero", "tam": 268435456, "rep": 3},
    "/logs": {"tipo": "dir"},
    "/logs/enero.log": {"tipo": "fichero", "tam": 52428800, "rep": 3},
    "/tmp": {"tipo": "dir"},
}

EDITS = [
    (20, "MKDIR", ("/logs",)),
    (21, "ADD", ("/logs/enero.log", 52428800, 3)),
    (22, "MKDIR", ("/tmp",)),
    (23, "ADD", ("/ventas/2026.csv", 314572800, 3)),
    (24, "MKDIR", ("/informes",)),
    (25, "ADD", ("/tmp/borrador.txt", 4096, 3)),
    (26, "ADD", ("/logs/febrero.log", 61865984, 3)),
    (27, "SET_REPLICATION", ("/logs/enero.log", 2)),
    (28, "RENAME", ("/tmp/borrador.txt", "/informes/resumen.txt")),
    (29, "MKDIR", ("/informes/2026",)),
    (30, "ADD", ("/informes/2026/q1.pdf", 1048576, 3)),
    (31, "DELETE", ("/ventas/2025.csv",)),
    (32, "RENAME", ("/logs", "/archivo")),
    (33, "ADD", ("/ventas/2027.csv", 10485760, 3)),
    (34, "DELETE", ("/informes/2026",)),
]
