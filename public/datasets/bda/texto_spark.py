"""Un texto corto, escrito para el tema 10 de Big Data Aplicado (estudio-ia), para contar palabras con Spark."""

TEXTO = """El dato llega al clúster y el clúster lo reparte
cada nodo guarda un trozo y cada trozo tiene copias
el NameNode sabe dónde está cada bloque
y el DataNode guarda el bloque en su disco
Spark lee los bloques y los convierte en particiones
cada partición la procesa una tarea
las tareas de una etapa trabajan a la vez
un shuffle mueve los datos entre los nodos
y después del shuffle empieza una etapa nueva
si un nodo falla Spark recalcula su trozo
porque recuerda el linaje de cada partición
el dato no se pierde y el trabajo sigue"""
