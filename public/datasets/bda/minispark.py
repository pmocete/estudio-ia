"""Un Spark de juguete, en Python puro, para el tema 10 de Big Data Aplicado (estudio-ia).

Spark necesita Java y no funciona en el navegador. Este módulo imita la API de los RDD de PySpark (los nombres y el
comportamiento básico: particiones, pereza, acciones, reduceByKey con shuffle, cache), para poder practicar con el mismo
código que usarías en `pyspark`. No es Spark: todo se ejecuta en un solo proceso, y el reparto en particiones está
simplificado.

    from minispark import SparkContext
    sc = SparkContext()
    rdd = sc.parallelize(range(10), 2)

Contadores para ver lo que pasa por dentro:
    sc.trabajos  -> cuántas acciones se han ejecutado
    sc.leidos    -> cuántos elementos se han leído de la fuente (parallelize o textFile), contando repeticiones

Como en Spark, el resultado de un shuffle se guarda y lo reutilizan las acciones siguientes sobre el mismo RDD (Spark
se salta esas etapas); lo que hay antes de un shuffle, en cambio, se vuelve a calcular en cada acción salvo con cache().
"""
import zlib
from functools import reduce as _reduce

__all__ = ["SparkContext", "RDD"]


def _hash(clave):
    """Hash estable (el hash de Python cambia en cada ejecución para los textos)."""
    if isinstance(clave, int):
        return clave
    return zlib.crc32(repr(clave).encode("utf-8"))


def _trocear(datos, n):
    datos = list(datos)
    return [datos[i * len(datos) // n:(i + 1) * len(datos) // n] for i in range(n)]


class SparkContext:
    def __init__(self, master="local[2]", appName="minispark"):
        self.master = master
        self.appName = appName
        self.defaultParallelism = 2
        self.trabajos = 0
        self.leidos = 0

    def parallelize(self, datos, numSlices=None):
        trozos = _trocear(datos, numSlices or self.defaultParallelism)
        return RDD(self, len(trozos), lambda i: self._leer(trozos[i]), [], "parallelize")

    def textFile(self, texto, minPartitions=None):
        """Aquí `texto` es el contenido (no una ruta): se parte en líneas y las líneas, en particiones seguidas."""
        trozos = _trocear(texto.splitlines(), minPartitions or self.defaultParallelism)
        return RDD(self, len(trozos), lambda i: self._leer(trozos[i]), [], "textFile")

    def _leer(self, trozo):
        self.leidos += len(trozo)
        return list(trozo)


class RDD:
    def __init__(self, sc, n, calcular, padres, nombre, shuffle=False):
        self.sc = sc
        self._n = n
        self._calcular = calcular
        self._padres = padres
        self._nombre = nombre
        self._shuffle = shuffle
        self._cache = None
        self._persistir = False

    # ---------- utilidades ----------
    def getNumPartitions(self):
        return self._n

    def cache(self):
        self._persistir = True
        return self

    def persist(self, storageLevel=None):
        """Aquí todos los niveles se comportan como MEMORY_ONLY."""
        return self.cache()

    def unpersist(self):
        self._persistir = False
        self._cache = None
        return self

    def _particion(self, i):
        if self._persistir:
            if self._cache is None:
                self._cache = {}
            if i not in self._cache:
                self._cache[i] = self._calcular(i)
            return list(self._cache[i])
        return self._calcular(i)

    def _todas(self):
        return [self._particion(i) for i in range(self._n)]

    def _estrecha(self, f, nombre):
        return RDD(self.sc, self._n, lambda i: f(self._particion(i)), [self], nombre)

    def _ancha(self, f, n, nombre):
        """Transformación con shuffle: f recibe todas las particiones del padre y devuelve las n nuevas."""
        resultado = {}

        def calcular(i):
            if "p" not in resultado:
                resultado["p"] = f(self._todas())
            return list(resultado["p"][i])

        return RDD(self.sc, n, calcular, [self], nombre, shuffle=True)

    def toDebugString(self):
        """Linaje del RDD: cada shuffle abre una etapa nueva (más sangría). PySpark devuelve bytes; aquí, texto."""
        lineas, rdd, nivel = [], self, 0
        while True:
            lineas.append(("    " * nivel) + f"({rdd._n}) {rdd._nombre}" + (" [cache]" if rdd._persistir else ""))
            if not rdd._padres:
                break
            if rdd._shuffle:
                nivel += 1
            rdd = rdd._padres[0]
        return "\n".join(lineas)

    # ---------- transformaciones estrechas ----------
    def map(self, f):
        return self._estrecha(lambda p: [f(x) for x in p], "map")

    def flatMap(self, f):
        return self._estrecha(lambda p: [y for x in p for y in f(x)], "flatMap")

    def filter(self, f):
        return self._estrecha(lambda p: [x for x in p if f(x)], "filter")

    def mapValues(self, f):
        return self._estrecha(lambda p: [(k, f(v)) for k, v in p], "mapValues")

    def coalesce(self, numPartitions):
        """Junta particiones vecinas sin shuffle (dependencia estrecha)."""
        n = min(numPartitions, self._n)
        grupos = _trocear(range(self._n), n)
        return RDD(self.sc, n, lambda i: [x for j in grupos[i] for x in self._particion(j)], [self], "coalesce")

    def glom(self):
        return self._estrecha(lambda p: [p], "glom")

    # ---------- transformaciones anchas (con shuffle) ----------
    def reduceByKey(self, f, numPartitions=None):
        n = numPartitions or self._n

        def repartir(particiones):
            nuevas = [dict() for _ in range(n)]
            for p in particiones:
                local = {}
                for k, v in p:                      # combinación en cada partición, antes del shuffle
                    local[k] = f(local[k], v) if k in local else v
                for k, v in local.items():
                    destino = nuevas[_hash(k) % n]
                    destino[k] = f(destino[k], v) if k in destino else v
            return [list(d.items()) for d in nuevas]

        return self._ancha(repartir, n, "reduceByKey")

    def groupByKey(self, numPartitions=None):
        n = numPartitions or self._n

        def repartir(particiones):
            nuevas = [dict() for _ in range(n)]
            for p in particiones:
                for k, v in p:
                    nuevas[_hash(k) % n].setdefault(k, []).append(v)
            return [list(d.items()) for d in nuevas]

        return self._ancha(repartir, n, "groupByKey")

    def distinct(self, numPartitions=None):
        return self.map(lambda x: (x, None)).reduceByKey(lambda a, b: a, numPartitions).map(lambda kv: kv[0])

    def sortBy(self, keyfunc, ascending=True, numPartitions=None):
        n = numPartitions or self._n

        def repartir(particiones):
            todo = sorted((x for p in particiones for x in p), key=keyfunc, reverse=not ascending)
            return _trocear(todo, n)

        return self._ancha(repartir, n, "sortBy")

    def repartition(self, numPartitions):
        def repartir(particiones):
            todo = [x for p in particiones for x in p]
            nuevas = [[] for _ in range(numPartitions)]
            for j, x in enumerate(todo):
                nuevas[j % numPartitions].append(x)
            return nuevas

        return self._ancha(repartir, numPartitions, "repartition")

    # ---------- acciones ----------
    def collect(self):
        self.sc.trabajos += 1
        return [x for p in self._todas() for x in p]

    def count(self):
        self.sc.trabajos += 1
        return sum(len(p) for p in self._todas())

    def take(self, n):
        self.sc.trabajos += 1
        res = []
        for i in range(self._n):
            if len(res) >= n:
                break
            res.extend(self._particion(i))
        return res[:n]

    def first(self):
        return self.take(1)[0]

    def reduce(self, f):
        self.sc.trabajos += 1
        return _reduce(f, [x for p in self._todas() for x in p])

    def sum(self):
        self.sc.trabajos += 1
        return sum(x for p in self._todas() for x in p)

    def countByKey(self):
        self.sc.trabajos += 1
        res = {}
        for p in self._todas():
            for k, _ in p:
                res[k] = res.get(k, 0) + 1
        return res
