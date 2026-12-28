"""Genera public/datasets/saa/clientes.csv: 500 clientes inventados de una tienda.

Uso: python3 -I scripts/generar-clientes.py [salida.csv]

Solo usa la biblioteca estándar y una semilla fija, así que el resultado es
siempre el mismo (lo comprueba tests/content/datasets.test.ts).

Cómo se construye cada fila:
- edad: entre 18 y 80, alrededor de 42 años.
- estudios: más grado y máster entre los jóvenes, más primaria entre los mayores.
- ingresos (€/año): dependen de los estudios y de la edad, con ruido. A 6 clientes
  se les multiplica por 5–8 (atípicos muy altos), para que la media y la mediana
  no coincidan y se vea el efecto de los atípicos al escalar.
- horas_semana: jornada laboral; 0 para casi todos los mayores de 66.
- compra (0/1): más probable con ingresos altos y en los más jóvenes.
  Se calcula con los ingresos de antes de crear los atípicos, así que esos 6
  clientes conservan la compra que les tocaba con su sueldo normal.
- Valores ausentes (celda vacía), elegidos al azar y al final: 40 en edad (8 %),
  25 en ingresos (5 %) y 15 en horas_semana (3 %). compra nunca falta.
"""

import csv
import math
import random
import sys
from pathlib import Path

N = 500
rng = random.Random(2026)

ESTUDIOS = ["primaria", "secundaria", "fp", "grado", "máster"]
BASE_INGRESOS = {"primaria": 15000, "secundaria": 18000, "fp": 21000, "grado": 26000, "máster": 31000}
PROVINCIAS = ["Valencia", "Alicante", "Castellón", "Madrid", "Barcelona"]
PESOS_PROVINCIA = [35, 25, 12, 16, 12]
JORNADAS = [15, 20, 25, 30, 35, 37, 40, 45, 50, 60]
PESOS_JORNADA = [4, 8, 4, 8, 6, 6, 40, 10, 10, 4]


def estudios_para(edad: int) -> str:
    if edad < 35:
        pesos = [4, 20, 28, 33, 15]
    elif edad < 55:
        pesos = [10, 26, 26, 26, 12]
    else:
        pesos = [28, 32, 18, 16, 6]
    return rng.choices(ESTUDIOS, weights=pesos)[0]


filas = []
for i in range(1, N + 1):
    edad = max(18, min(80, round(rng.gauss(42, 14))))
    sexo = rng.choice(["H", "M"])
    estudios = estudios_para(edad)
    provincia = rng.choices(PROVINCIAS, weights=PESOS_PROVINCIA)[0]
    # La experiencia sube el sueldo hasta los 55 años y después se estanca
    ingresos = BASE_INGRESOS[estudios] + 320 * (min(edad, 55) - 18) + rng.gauss(0, 3500)
    ingresos = max(9000, int(round(ingresos, -1)))
    if edad >= 67 and rng.random() < 0.9:
        horas = 0
    else:
        horas = rng.choices(JORNADAS, weights=PESOS_JORNADA)[0]
    z = -0.4 + (ingresos - 25000) / 7000 - 0.035 * (edad - 42)
    compra = 1 if rng.random() < 1 / (1 + math.exp(-z)) else 0
    filas.append({"id": i, "edad": edad, "sexo": sexo, "estudios": estudios, "provincia": provincia,
                  "ingresos": ingresos, "horas_semana": horas, "compra": compra})

# Atípicos: unos pocos clientes con ingresos muy altos
for f in rng.sample(filas, 6):
    f["ingresos"] = int(round(f["ingresos"] * rng.uniform(5, 8), -1))

# Valores ausentes (se eligen después de calcular compra, que sí usa los valores reales)
for columna, cuantos in [("edad", 40), ("ingresos", 25), ("horas_semana", 15)]:
    for f in rng.sample(filas, cuantos):
        f[columna] = ""

salida = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "public/datasets/saa/clientes.csv"
salida.parent.mkdir(parents=True, exist_ok=True)
with salida.open("w", encoding="utf-8", newline="") as fh:
    w = csv.DictWriter(fh, fieldnames=list(filas[0]), lineterminator="\n")
    w.writeheader()
    w.writerows(filas)
