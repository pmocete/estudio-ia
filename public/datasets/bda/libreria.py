"""Base de datos de una librería inventada, para practicar SQL con SQLite.

Datos ficticios escritos para Big Data Aplicado (estudio-ia). Tres tablas:

- autores(id, nombre, pais)
- libros(id, titulo, autor_id, genero, precio, paginas)   autor_id → autores.id (puede ser NULL)
- ventas(libro_id, trimestre, unidades)                   libro_id → libros.id

Uso:
    from libreria import conectar, ver
    con = conectar()
    ver(con, "SELECT * FROM libros")
"""
import sqlite3

AUTORES = [
    (1, "Clara Vidal", "España"),
    (2, "Tomás Ferrer", "España"),
    (3, "Inés Duarte", "Portugal"),
    (4, "Marco Bellini", "Italia"),
    (5, "Lucía Ortega", "México"),
]

LIBROS = [
    (1, "El faro dormido", 1, "novela", 18.5, 320),
    (2, "Cuentos de marea", 1, "relatos", 14.0, 180),
    (3, "La ciudad de sal", 2, "novela", 21.0, 410),
    (4, "Manual del huerto", 2, "divulgación", 24.9, 260),
    (5, "Noches en Lisboa", 3, "novela", 19.9, 290),
    (6, "Breve historia del pan", 3, "divulgación", 16.5, 150),
    (7, "El último tranvía", 4, "novela", 17.0, 240),
    (8, "Aprender a mirar", None, "divulgación", 12.0, 120),
]

VENTAS = [
    (1, 1, 40), (1, 2, 35), (1, 3, 52), (1, 4, 61),
    (2, 1, 12), (2, 3, 9),
    (3, 1, 25), (3, 2, 30), (3, 3, 28), (3, 4, 44),
    (4, 2, 18), (4, 4, 22),
    (5, 1, 33), (5, 2, 41), (5, 3, 38),
    (6, 3, 15),
    (7, 1, 8), (7, 4, 11),
    (8, 2, 20), (8, 3, 17),
]


def conectar():
    """Devuelve una conexión SQLite en memoria con las tres tablas ya creadas y llenas."""
    con = sqlite3.connect(":memory:")
    con.executescript(
        """
        CREATE TABLE autores (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, pais TEXT);
        CREATE TABLE libros (
            id INTEGER PRIMARY KEY, titulo TEXT NOT NULL,
            autor_id INTEGER REFERENCES autores(id),
            genero TEXT, precio REAL, paginas INTEGER
        );
        CREATE TABLE ventas (
            libro_id INTEGER REFERENCES libros(id), trimestre INTEGER, unidades INTEGER,
            PRIMARY KEY (libro_id, trimestre)
        );
        """
    )
    con.executemany("INSERT INTO autores VALUES (?, ?, ?)", AUTORES)
    con.executemany("INSERT INTO libros VALUES (?, ?, ?, ?, ?, ?)", LIBROS)
    con.executemany("INSERT INTO ventas VALUES (?, ?, ?)", VENTAS)
    return con


def ver(con, sql, parametros=()):
    """Ejecuta una consulta y la imprime como una tabla con cabecera."""
    cur = con.execute(sql, parametros)
    cabecera = [d[0] for d in cur.description]
    filas = [["NULL" if v is None else (f"{v:.2f}" if isinstance(v, float) else str(v)) for v in f] for f in cur.fetchall()]
    anchos = [max([len(c)] + [len(f[i]) for f in filas]) for i, c in enumerate(cabecera)]
    linea = lambda vals: " | ".join(v.ljust(a) for v, a in zip(vals, anchos))
    print(linea(cabecera))
    print("-+-".join("-" * a for a in anchos))
    for f in filas:
        print(linea(f))
    print(f"({len(filas)} fila{'s' if len(filas) != 1 else ''})")
