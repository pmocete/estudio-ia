"""Una base de datos relacional pequeña para el tema 9 de Big Data Aplicado (estudio-ia): la tabla que vamos a
"importar" con Sqoop. Se crea en SQLite, en memoria.

    from sqoop_clientes import crear_bd
    con = crear_bd()

Tabla clientes(id INTEGER PRIMARY KEY, nombre TEXT, ciudad TEXT, gasto REAL, modificado TEXT).
Los ids no son seguidos: hay un hueco grande, como pasa cuando se borran filas o se importan datos de otro sistema.
"""
import sqlite3

CLIENTES = [
    (1, "Ana Torres", "Valencia", 120.5, "2026-11-02 10:15:00"),
    (2, "Luis Gil", "Madrid", 80.0, "2026-11-03 09:00:00"),
    (3, "Marta Ruiz", None, 310.25, "2026-11-05 17:40:00"),
    (4, "Pedro Sanz", "Sevilla", 45.0, "2026-11-10 12:00:00"),
    (5, "Elena Vidal", "Valencia", 199.9, "2026-11-12 08:30:00"),
    (6, "Jorge Peña", "Bilbao", 0.0, "2026-11-15 19:05:00"),
    (7, "Sara Molina", "Madrid", 150.0, "2026-11-20 11:11:00"),
    (8, "Iván Ortega", None, 75.5, "2026-11-22 16:45:00"),
    (9, "Lucía Romero", "Zaragoza", 220.0, "2026-11-28 10:00:00"),
    (10, "Diego Navarro", "Valencia", 60.0, "2026-12-01 13:20:00"),
    (11, "Carmen Vega", "Madrid", 95.75, "2026-12-03 09:50:00"),
    (12, "Raúl Castro", "Sevilla", 130.0, "2026-12-07 18:00:00"),
    (500, "Nuria Prieto", "Barcelona", 410.0, "2026-12-10 10:10:00"),
    (501, "Óscar Méndez", "Barcelona", 55.0, "2026-12-12 12:30:00"),
    (502, "Irene Cano", None, 88.8, "2026-12-15 15:00:00"),
    (1000, "Hugo Lozano", "Madrid", 300.0, "2026-12-20 09:15:00"),
]


def crear_bd():
    con = sqlite3.connect(":memory:")
    con.execute("CREATE TABLE clientes (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, ciudad TEXT, gasto REAL, modificado TEXT)")
    con.executemany("INSERT INTO clientes VALUES (?, ?, ?, ?, ?)", CLIENTES)
    con.commit()
    return con
