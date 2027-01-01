"""Los ficheros de una tabla Hive particionada, para el tema 8 de Big Data Aplicado (estudio-ia).

La tabla se creó así:

    CREATE EXTERNAL TABLE pedidos (
        id INT,
        cliente STRING,
        importe DOUBLE,
        productos ARRAY<STRING>,
        extras MAP<STRING, STRING>
    )
    PARTITIONED BY (anio INT, mes INT)
    ROW FORMAT DELIMITED
        FIELDS TERMINATED BY ','
        COLLECTION ITEMS TERMINATED BY '|'
        MAP KEYS TERMINATED BY ':'
    LOCATION '/datos/pedidos';

FICHEROS: ruta en HDFS -> contenido. Algunas líneas están mal a propósito, como pasa con los datos reales.
"""

FICHEROS = {
    "/datos/pedidos/anio=2026/mes=11/000000_0": (
        "1,Ana Torres,35.50,taladro|brocas,envio:urgente\n"
        "2,Luis Gil,12.00,tornillos,\n"
        "3,Marta Ruiz,89.90,sierra|guantes|gafas,envio:normal|regalo:si\n"
    ),
    "/datos/pedidos/anio=2026/mes=12/000000_0": (
        "4,Pedro Sanz,8.75,tornillos|tacos,\n"
        "5,Ana Torres,abc,martillo,envio:normal\n"
        "6,Elena Vidal,150.00,escalera,envio:urgente|montaje:si\n"
    ),
    "/datos/pedidos/anio=2027/mes=1/000000_0": (
        "7,Luis Gil,22.40,brocas|tacos,envio:normal\n"
        "8,Marta Ruiz,47.00,guantes|gafas,\n"
    ),
    "/datos/pedidos/anio=2027/mes=1/000001_0": (
        "9,Ana Torres,5.20,tornillos,envio:normal\n"
        "diez,Pedro Sanz,19.99,martillo|tornillos,regalo:si\n"
    ),
}
