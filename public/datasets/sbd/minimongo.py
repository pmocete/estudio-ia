"""
minimongo: una imitación pequeña de MongoDB en Python puro, para practicar en el navegador.

Usa los mismos nombres de métodos que pymongo, el driver oficial de MongoDB para Python
(con pymongo, ObjectId se importa de bson y las excepciones de pymongo.errors):
    from minimongo import MongoClient
    db = MongoClient()["fl"]
    db.pedidos.insert_one({...}); db.pedidos.find({...}, {...}).sort("total", -1).limit(5)
Los filtros y las proyecciones se escriben igual que en mongosh, como diccionarios de Python.
No es MongoDB: todo vive en memoria y solo cubre lo que se ve en el tema 8 de Sistemas de Big Data.
"""
import datetime as _dt
import itertools as _it
import os as _os
import re as _re
import time as _time
import copy as _copy

__all__ = ["MongoClient", "ObjectId", "DuplicateKeyError", "BulkWriteError", "OperationFailure", "base_de_ejemplo"]


class OperationFailure(Exception):
    """Error que devolvería el servidor (por ejemplo, una proyección que mezcla 1 y 0)."""


class DuplicateKeyError(OperationFailure):
    """Se ha intentado insertar un _id que ya existe en la colección."""


class BulkWriteError(OperationFailure):
    def __init__(self, mensaje, detalles):
        super().__init__(mensaje)
        self.details = detalles


# ---------- ObjectId ----------

_ALEATORIO = _os.urandom(5)          # 5 bytes fijos para esta máquina y este proceso
_CONTADOR = _it.count(int.from_bytes(_os.urandom(3), "big"))


class ObjectId:
    """12 bytes: 4 de la fecha (segundos desde 1970), 5 aleatorios del proceso y 3 de un contador."""

    def __init__(self, valor=None):
        if valor is None:
            segundos = int(_time.time()).to_bytes(4, "big")
            contador = (next(_CONTADOR) % (1 << 24)).to_bytes(3, "big")
            self.binary = segundos + _ALEATORIO + contador
        elif isinstance(valor, ObjectId):
            self.binary = valor.binary
        elif isinstance(valor, str) and _re.fullmatch(r"[0-9a-fA-F]{24}", valor):
            self.binary = bytes.fromhex(valor)
        else:
            raise ValueError(f"{valor!r} no es un ObjectId válido: hacen falta 24 caracteres hexadecimales")

    @property
    def generation_time(self):
        """La fecha de creación, que va guardada en los 4 primeros bytes (en UTC)."""
        return _dt.datetime.fromtimestamp(int.from_bytes(self.binary[:4], "big"), _dt.timezone.utc)

    def __str__(self):
        return self.binary.hex()

    def __repr__(self):
        return f"ObjectId('{self}')"

    def __eq__(self, otro):
        return isinstance(otro, ObjectId) and otro.binary == self.binary

    def __lt__(self, otro):
        return self.binary < otro.binary

    def __le__(self, otro):
        return self.binary <= otro.binary

    def __gt__(self, otro):
        return self.binary > otro.binary

    def __ge__(self, otro):
        return self.binary >= otro.binary

    def __hash__(self):
        return hash(self.binary)


# ---------- Tipos y orden de BSON ----------

def _tipo(v):
    """Nombre del tipo BSON, como lo usa $type."""
    if v is None:
        return "null"
    if isinstance(v, bool):
        return "bool"
    if isinstance(v, int):
        return "int" if -2**31 <= v < 2**31 else "long"
    if isinstance(v, float):
        return "double"
    if isinstance(v, str):
        return "string"
    if isinstance(v, dict):
        return "object"
    if isinstance(v, (list, tuple)):
        return "array"
    if isinstance(v, ObjectId):
        return "objectId"
    if isinstance(v, _dt.datetime):
        return "date"
    raise TypeError(f"MongoDB no sabe guardar un {type(v).__name__}")


# Orden de BSON entre tipos distintos, de menor a mayor (los números, todos juntos).
_ORDEN = {"null": 1, "int": 2, "long": 2, "double": 2, "string": 3, "object": 4, "array": 5,
          "objectId": 7, "bool": 8, "date": 9}


def _familia(v):
    return _ORDEN[_tipo(v)]


def _clave_orden(v):
    """Clave para ordenar valores de tipos mezclados como MongoDB."""
    f = _familia(v)
    if f == 1:
        return (f, 0)
    if f == 4:
        return (f, tuple((k, _clave_orden(x)) for k, x in v.items()))
    if f == 5:
        return (f, tuple(_clave_orden(x) for x in v))
    return (f, v)


def _comparables(a, b):
    """Los operadores de comparación solo comparan valores del mismo tipo (los números entre sí)."""
    return a is not None and b is not None and _familia(a) == _familia(b) and _familia(a) not in (4, 5)


# ---------- Rutas con punto ----------

_FALTA = object()


def _valores(doc, ruta):
    """Valores que hay en la ruta «a.b.c». Si por el camino hay arrays, se mira dentro de cada elemento.
    Devuelve una lista: vacía si el campo no existe."""
    actuales = [doc]
    for parte in ruta.split("."):
        siguientes = []
        for x in actuales:
            if isinstance(x, dict):
                if parte in x:
                    siguientes.append(x[parte])
            elif isinstance(x, list):
                if parte.isdigit() and int(parte) < len(x):
                    siguientes.append(x[int(parte)])
                for e in x:
                    if isinstance(e, dict) and parte in e:
                        siguientes.append(e[parte])
        actuales = siguientes
    return actuales


def _candidatos(valores):
    """Para comparar, un array cuenta como él mismo y como cada uno de sus elementos."""
    salida = []
    for v in valores:
        salida.append(v)
        if isinstance(v, list):
            salida.extend(v)
    return salida


# ---------- Filtros ----------

_OPS_CAMPO = {"$eq", "$ne", "$gt", "$gte", "$lt", "$lte", "$in", "$nin", "$exists", "$type", "$not",
              "$all", "$size", "$elemMatch", "$regex"}


def _es_expresion(cond):
    return isinstance(cond, dict) and cond and all(isinstance(k, str) and k.startswith("$") for k in cond)


def _n(v):
    """Las fechas sin zona horaria se tratan como UTC, igual que hace pymongo."""
    if isinstance(v, _dt.datetime) and v.tzinfo is None:
        return v.replace(tzinfo=_dt.timezone.utc)
    return v


def _mismo(a, b):
    """Igualdad como en BSON: mismo tipo (los números, entre sí) y, en los subdocumentos, mismo orden de campos."""
    if a is None or b is None:
        return a is None and b is None
    if _familia(a) != _familia(b):
        return False
    if isinstance(a, dict):
        return list(a) == list(b) and all(_mismo(a[k], b[k]) for k in a)
    if isinstance(a, list):
        return len(a) == len(b) and all(_mismo(x, y) for x, y in zip(a, b))
    return _n(a) == _n(b)


def _igual(cands, valor):
    if valor is None:
        return not cands or any(c is None for c in cands)
    return any(c is not None and _mismo(c, valor) for c in cands)


def _cumple_campo(doc, ruta, cond):
    valores = _valores(doc, ruta)
    cands = _candidatos(valores)
    if not _es_expresion(cond):
        if isinstance(cond, dict) and any(isinstance(k, str) and k.startswith("$") for k in cond):
            raise OperationFailure(f"No se pueden mezclar operadores y campos en la condición de {ruta!r}")
        return _igual(cands, cond)
    for op, arg in cond.items():
        if op not in _OPS_CAMPO:
            raise OperationFailure(f"Operador desconocido: {op}")
        if op == "$eq":
            ok = _igual(cands, arg)
        elif op == "$ne":
            ok = not _igual(cands, arg)
        elif op in ("$gt", "$gte", "$lt", "$lte"):
            cmp = {"$gt": lambda a, b: a > b, "$gte": lambda a, b: a >= b,
                   "$lt": lambda a, b: a < b, "$lte": lambda a, b: a <= b}[op]
            ok = any(_comparables(c, arg) and cmp(_n(c), _n(arg)) for c in cands)
        elif op == "$in":
            if not isinstance(arg, list):
                raise OperationFailure("$in necesita una lista")
            ok = any(_igual(cands, a) for a in arg)
        elif op == "$nin":
            if not isinstance(arg, list):
                raise OperationFailure("$nin necesita una lista")
            ok = not any(_igual(cands, a) for a in arg)
        elif op == "$exists":
            ok = bool(valores) == bool(arg)
        elif op == "$type":
            tipos = arg if isinstance(arg, list) else [arg]
            nombres = {_tipo(c) for c in cands}
            ok = any(t in nombres or (t == "number" and nombres & {"int", "long", "double"}) for t in tipos)
        elif op == "$not":
            if not _es_expresion(arg):
                raise OperationFailure("$not necesita un operador dentro, por ejemplo {'$not': {'$gt': 5}}")
            ok = not _cumple_campo(doc, ruta, arg)
        elif op == "$all":
            ok = bool(arg) and all(_igual(cands, a) for a in arg)
        elif op == "$size":
            ok = any(isinstance(v, list) and len(v) == arg for v in valores)
        elif op == "$elemMatch":
            ok = any(isinstance(v, list) and any(
                _cumple_campo({"v": e}, "v", arg) if _es_expresion(arg) else (isinstance(e, dict) and _cumple(e, arg))
                for e in v) for v in valores)
        elif op == "$regex":
            ok = any(isinstance(c, str) and _re.search(arg, c) for c in cands)
        if not ok:
            return False
    return True


def _cumple(doc, filtro):
    if not isinstance(filtro, dict):
        raise OperationFailure("El filtro tiene que ser un diccionario")
    for clave, cond in filtro.items():
        if clave in ("$and", "$or", "$nor"):
            if not isinstance(cond, list) or not cond:
                raise OperationFailure(f"{clave} necesita una lista de condiciones, no vacía")
            partes = [_cumple(doc, c) for c in cond]
            ok = all(partes) if clave == "$and" else any(partes) if clave == "$or" else not any(partes)
        elif clave.startswith("$"):
            raise OperationFailure(f"Operador desconocido en el nivel superior: {clave}")
        else:
            ok = _cumple_campo(doc, clave, cond)
        if not ok:
            return False
    return True


# ---------- Proyección ----------

def _proyectar(doc, proy):
    if not proy:
        return _copy.deepcopy(doc)
    if isinstance(proy, (list, tuple)):
        proy = {k: 1 for k in proy}
    valores = {k: bool(v) for k, v in proy.items() if k != "_id"}
    if len(set(valores.values())) > 1:
        raise OperationFailure("Una proyección no puede mezclar 1 y 0, salvo _id: 0")
    con_id = bool(proy.get("_id", 1))
    # {"_id": 1} a solas también es una proyección de inclusión: solo sale el _id
    incluir = next(iter(valores.values())) if valores else ("_id" in proy and con_id)
    if incluir:
        salida = {}
        if con_id and "_id" in doc:
            salida["_id"] = doc["_id"]
        for ruta in valores:
            _copiar_ruta(doc, salida, ruta.split("."))
        return _copy.deepcopy(salida)
    salida = _copy.deepcopy(doc)
    for ruta in valores:
        _quitar_ruta(salida, ruta.split("."))
    if not con_id:
        salida.pop("_id", None)
    return salida


def _copiar_ruta(origen, destino, partes):
    if not isinstance(origen, dict) or partes[0] not in origen:
        return
    v = origen[partes[0]]
    if len(partes) == 1:
        destino[partes[0]] = v
    elif isinstance(v, dict):
        _copiar_ruta(v, destino.setdefault(partes[0], {}), partes[1:])
    elif isinstance(v, list):
        sub = destino.setdefault(partes[0], [{} for _ in v])
        for e, d in zip(v, sub):
            _copiar_ruta(e, d, partes[1:])


def _quitar_ruta(doc, partes):
    if isinstance(doc, list):
        for e in doc:
            _quitar_ruta(e, partes)
    elif isinstance(doc, dict) and partes[0] in doc:
        if len(partes) == 1:
            del doc[partes[0]]
        else:
            _quitar_ruta(doc[partes[0]], partes[1:])


# ---------- Cursor, colección, base y cliente ----------

class Cursor:
    """Lo que devuelve find: no se ejecuta hasta que se recorre, así que sort, skip y limit se aplican
    siempre en ese orden (primero ordenar, luego saltar y luego limitar), da igual cómo se encadenen."""

    def __init__(self, coleccion, filtro, proyeccion):
        self._col, self._filtro, self._proy = coleccion, filtro or {}, proyeccion
        self._orden, self._skip, self._limit = [], 0, 0

    def sort(self, clave, direccion=1):
        if isinstance(clave, dict):
            self._orden = list(clave.items())
        elif isinstance(clave, list):
            self._orden = list(clave)
        else:
            self._orden = [(clave, direccion)]
        for _, d in self._orden:
            if d not in (1, -1):
                raise OperationFailure("La dirección del orden tiene que ser 1 (de menor a mayor) o -1")
        return self

    def skip(self, n):
        self._skip = int(n)
        return self

    def limit(self, n):
        self._limit = int(n)
        return self

    def _resultados(self):
        docs = [d for d in self._col._docs if _cumple(d, self._filtro)]
        for campo, direccion in reversed(self._orden):
            def clave(d, campo=campo, direccion=direccion):
                vs = _valores(d, campo)
                if not vs:
                    return (1, 0)
                cands = [x for v in vs for x in (v if isinstance(v, list) and v else [v])]
                ks = [_clave_orden(c) for c in cands]
                return min(ks) if direccion == 1 else max(ks)
            docs.sort(key=clave, reverse=direccion == -1)
        docs = docs[self._skip:]
        if self._limit:
            docs = docs[:self._limit]
        return [_proyectar(d, self._proy) for d in docs]

    def __iter__(self):
        # Como en pymongo, un cursor se recorre una sola vez: la segunda vez ya está agotado
        if getattr(self, "_agotado", False):
            return iter([])
        self._agotado = True
        return iter(self._resultados())

    def to_list(self):
        return list(self)

    def __repr__(self):
        return f"<Cursor sobre {self._col.name}: recórrelo con list(...) o un for>"


class _Resultado:
    def __init__(self, **kw):
        self.__dict__.update(kw, acknowledged=True)

    def __repr__(self):
        return f"{type(self).__name__}({', '.join(f'{k}={v!r}' for k, v in self.__dict__.items())})"


class InsertOneResult(_Resultado):
    pass


class InsertManyResult(_Resultado):
    pass


class Collection:
    def __init__(self, db, nombre):
        self.database, self.name, self._docs, self._ids = db, nombre, [], set()

    def _clave_id(self, i):
        return (_familia(i), str(i) if isinstance(i, (dict, list)) else i)

    def _insertar(self, doc):
        if not isinstance(doc, dict):
            raise TypeError("Un documento tiene que ser un diccionario")
        for k in doc:
            if not isinstance(k, str):
                raise OperationFailure("Las claves de un documento siempre son texto")
            if k.startswith("$") or "." in k:
                raise OperationFailure(f"El nombre de campo {k!r} empieza por $ o lleva un punto")
        _comprobar_tipos(doc)
        if "_id" not in doc:
            doc["_id"] = ObjectId()          # como pymongo: el driver añade el _id al propio diccionario
        clave = self._clave_id(doc["_id"])
        if clave in self._ids:
            raise DuplicateKeyError(f"E11000 duplicate key error: ya existe un documento con _id {doc['_id']!r}")
        self._ids.add(clave)
        guardado = {"_id": doc["_id"]}                     # el servidor pone el _id el primero
        guardado.update((k, v) for k, v in doc.items() if k != "_id")
        self._docs.append(_copy.deepcopy(guardado))
        self.database._client._bases.setdefault(self.database.name, self.database)
        return doc["_id"]

    def insert_one(self, documento):
        return InsertOneResult(inserted_id=self._insertar(documento))

    def insert_many(self, documentos, ordered=True):
        ids, errores = [], []
        for i, d in enumerate(documentos):
            try:
                ids.append(self._insertar(d))
            except DuplicateKeyError as e:
                errores.append({"index": i, "errmsg": str(e)})
                if ordered:
                    break
        if errores:
            raise BulkWriteError("Error en la escritura por lotes", {"nInserted": len(ids), "writeErrors": errores})
        return InsertManyResult(inserted_ids=ids)

    def find(self, filtro=None, proyeccion=None):
        return Cursor(self, filtro, proyeccion)

    def find_one(self, filtro=None, proyeccion=None):
        r = Cursor(self, filtro, proyeccion).limit(1).to_list()
        return r[0] if r else None

    def count_documents(self, filtro):
        return sum(1 for d in self._docs if _cumple(d, filtro))

    def estimated_document_count(self):
        return len(self._docs)

    def distinct(self, campo, filtro=None):
        salida = []
        for d in self._docs:
            if filtro and not _cumple(d, filtro):
                continue
            for v in _valores(d, campo):
                for x in (v if isinstance(v, list) else [v]):
                    if not any(_tipo(x) == _tipo(y) and x == y for y in salida):
                        salida.append(x)
        return sorted(salida, key=_clave_orden)

    def __repr__(self):
        return f"Collection({self.database.name}.{self.name})"


def _comprobar_tipos(v):
    _tipo(v)
    if isinstance(v, dict):
        for x in v.values():
            _comprobar_tipos(x)
    elif isinstance(v, (list, tuple)):
        for x in v:
            _comprobar_tipos(x)


class Database:
    def __init__(self, client, nombre):
        self._client, self.name, self._cols = client, nombre, {}

    def __getitem__(self, nombre):
        return self._cols.setdefault(nombre, Collection(self, nombre))

    def __getattr__(self, nombre):
        if nombre.startswith("_"):
            raise AttributeError(nombre)
        return self[nombre]

    def list_collection_names(self):
        """Solo las colecciones que tienen algún documento: se crean al insertar."""
        return sorted(n for n, c in self._cols.items() if c._docs)

    def __repr__(self):
        return f"Database({self.name})"


class MongoClient:
    """Un cliente en memoria. MongoClient()["fl"] es la base «fl» (como `use fl` en mongosh)."""

    def __init__(self, *args, **kwargs):
        self._bases, self._pendientes = {}, {}

    def __getitem__(self, nombre):
        if nombre not in self._bases:
            self._pendientes.setdefault(nombre, Database(self, nombre))
            return self._pendientes[nombre]
        return self._bases[nombre]

    def list_database_names(self):
        """Solo las bases con contenido (como `show dbs`)."""
        return sorted(n for n, b in self._bases.items() if b.list_collection_names())


# ---------- Datos de ejemplo: los pedidos de FL Logistics ----------

def _pedidos():
    D = _dt.datetime
    t = lambda *a: D(*a, tzinfo=_dt.timezone.utc)
    return [
        {"_id": 1001, "cliente": "Lucía Ferrer", "ciudad": "Valencia", "estado": "entregado", "total": 184.5,
         "lineas": [{"producto": "Portátil", "uds": 1}, {"producto": "Ratón", "uds": 2}],
         "etiquetas": ["urgente"], "entrega": {"fecha": t(2026, 10, 2), "intentos": 1}, "creado": t(2026, 9, 30)},
        {"_id": 1002, "cliente": "Joan Ribes", "ciudad": "Alicante", "estado": "en ruta", "total": 62,
         "lineas": [{"producto": "Vacunas", "uds": 40}], "etiquetas": ["frio", "urgente"],
         "temperatura_max_c": 8, "creado": t(2026, 10, 1)},
        {"_id": 1003, "cliente": "Marta Gil", "ciudad": "Valencia", "estado": "entregado", "total": 35.9,
         "lineas": [{"producto": "Lámpara", "uds": 1}], "etiquetas": [],
         "entrega": {"fecha": t(2026, 10, 3), "intentos": 2}, "creado": t(2026, 10, 1)},
        {"_id": 1004, "cliente": "Iván Soler", "ciudad": "Murcia", "estado": "pendiente", "total": 410,
         "lineas": [{"producto": "Monitor", "uds": 2}, {"producto": "Cable HDMI", "uds": 2}],
         "etiquetas": ["fragil"], "creado": t(2026, 10, 2)},
        {"_id": 1005, "cliente": "Nuria Vidal", "ciudad": "Madrid", "estado": "entregado", "total": "54.90",
         "lineas": [{"producto": "Libro", "uds": 3}], "etiquetas": [],
         "entrega": {"fecha": t(2026, 10, 5), "intentos": 1}, "creado": t(2026, 10, 2)},
        {"_id": 1006, "cliente": "Pau Climent", "ciudad": "Castellón", "estado": "cancelado", "total": 0,
         "lineas": [], "etiquetas": [], "creado": t(2026, 10, 3)},
        {"_id": 1007, "cliente": "Elena Ruiz", "ciudad": "Sevilla", "estado": "entregado", "total": 129,
         "lineas": [{"producto": "Silla", "uds": 2}], "etiquetas": ["fragil", "urgente"],
         "entrega": {"fecha": t(2026, 10, 7), "intentos": 3}, "creado": t(2026, 10, 3)},
        {"_id": 1008, "cliente": "Joan Ribes", "ciudad": "Alicante", "estado": "entregado", "total": 88.4,
         "lineas": [{"producto": "Insulina", "uds": 12}], "etiquetas": ["frio"], "temperatura_max_c": 6,
         "entrega": {"fecha": t(2026, 10, 6), "intentos": 1}, "creado": t(2026, 10, 4)},
        {"_id": 1009, "cliente": "Andrea Mas", "ciudad": "Valencia", "estado": "en ruta", "total": 23.5,
         "lineas": [{"producto": "Ratón", "uds": 1}], "etiquetas": [], "creado": t(2026, 10, 5)},
        {"_id": 1010, "cliente": "Sergio Polo", "ciudad": "Madrid", "estado": "Entregado", "total": 310,
         "lineas": [{"producto": "Impresora", "uds": 1}, {"producto": "Tóner", "uds": 4}],
         "etiquetas": ["urgente"], "entrega": {"fecha": t(2026, 10, 8), "intentos": 1}, "creado": t(2026, 10, 5)},
        {"_id": 1011, "cliente": "Lucía Ferrer", "ciudad": "Valencia", "estado": "pendiente", "total": "17",
         "lineas": [{"producto": "Cable HDMI", "uds": 1}], "etiquetas": [], "creado": t(2026, 10, 6)},
        {"_id": 1012, "cliente": "Carmen Ortiz", "ciudad": "Murcia", "estado": "entregado", "total": 76,
         "lineas": [{"producto": "Vacunas", "uds": 10}, {"producto": "Nevera portátil", "uds": 1}],
         "etiquetas": ["frio"], "temperatura_max_c": 8,
         "entrega": {"fecha": t(2026, 10, 9), "intentos": 2}, "creado": t(2026, 10, 7)},
    ]


def base_de_ejemplo():
    """Un cliente nuevo con la base «fl» y la colección «pedidos» ya cargada (12 documentos)."""
    cliente = MongoClient()
    cliente["fl"].pedidos.insert_many(_pedidos())
    return cliente
