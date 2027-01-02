export interface Asignatura {
  id: string;
  nombre: string;
  sigla: string;
  descripcion: string;
  disponible: boolean;
  fuenteAbierta?: { nombre: string; url: string; licencia?: string };
}

export const asignaturas: Asignatura[] = [
  {
    id: 'saa',
    nombre: 'Sistemas de Aprendizaje Automático',
    sigla: 'SAA',
    descripcion: 'Regresión, preparación de datos, reducción de dimensionalidad, clustering, aprendizaje supervisado y métricas.',
    disponible: true,
  },
  {
    id: 'mia',
    nombre: 'Modelos de Inteligencia Artificial',
    sigla: 'MIA',
    descripcion: 'IA responsable, búsqueda en espacios de estados, juegos, sistemas basados en reglas, NLP, visión por computador y robótica.',
    disponible: true,
    fuenteAbierta: { nombre: 'Apuntes de Carles Gonzàlez', url: 'https://lawer.github.io/mia/', licencia: 'CC BY-NC-SA 4.0' },
  },
  {
    id: 'sbd',
    nombre: 'Sistemas de Big Data',
    sigla: 'SBD',
    descripcion: 'Por qué distribuir, MapReduce y Spark, ETL y tipos de procesamiento, calidad del dato, NoSQL y MongoDB.',
    disponible: true,
  },
  {
    id: 'bda',
    nombre: 'Big Data Aplicado',
    sigla: 'BDA',
    descripcion: 'Bases de datos y SQL, el ecosistema Hadoop, HDFS por dentro y por fuera, metadatos del NameNode, Hive, Sqoop y Spark.',
    disponible: true,
  },
  {
    id: 'pia-a',
    nombre: 'Programación de IA (A)',
    sigla: 'PIA·A',
    descripcion: 'Python para IA: entornos, tipos, control de flujo, estructuras de datos, diccionarios, JSON, funciones, NumPy y grafos.',
    disponible: true,
  },
  {
    id: 'pia-b',
    nombre: 'Programación de IA (B)',
    sigla: 'PIA·B',
    descripcion: 'Aplicaciones con LLMs: inferencia local, contratos con Pydantic, RAG, tool calling y APIs seguras.',
    disponible: true,
    fuenteAbierta: { nombre: 'Repositorio del módulo', url: 'https://github.com/gerardfp/programacion_ia' },
  },
];
