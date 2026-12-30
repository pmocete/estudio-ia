import { z } from 'astro/zod';

const base = {
  id: z.string().min(1),
  concepto: z.string().min(1),
  enunciado: z.string().min(1),
  explicacion: z.string().min(1),
};

export const preguntaSchema = z.discriminatedUnion('tipo', [
  z.object({ ...base, tipo: z.literal('unica'), opciones: z.array(z.string()).min(2), correcta: z.number().int() }),
  z.object({ ...base, tipo: z.literal('multiple'), opciones: z.array(z.string()).min(2), correcta: z.array(z.number().int()).min(1) }),
  z.object({ ...base, tipo: z.literal('vf'), correcta: z.boolean() }),
  z.object({ ...base, tipo: z.literal('numerica'), correcta: z.number(), tolerancia: z.number().min(0) }),
]);
export type Pregunta = z.infer<typeof preguntaSchema>;

export const quizSchema = z.object({
  tema: z.string(),
  preguntas: z.array(preguntaSchema),
});
export type Quiz = z.infer<typeof quizSchema>;

export const ejercicioSchema = z.object({
  id: z.string().min(1),
  concepto: z.string().min(1),
  titulo: z.string().min(1),
  enunciado: z.string().min(1),
  inicial: z.string(),
  solucion: z.string().min(1),
  comprobaciones: z.string().min(1),
  paquetes: z.array(z.string()).optional(),
  datasets: z.array(z.string()).optional(),
  /** Si el ejercicio es un paso de una práctica larga, el título de esa práctica. */
  practica: z.string().min(1).optional(),
});
export type Ejercicio = z.infer<typeof ejercicioSchema>;

export const ejerciciosSchema = z.object({
  tema: z.string(),
  ejercicios: z.array(ejercicioSchema),
});

export const conceptoSchema = z.object({ id: z.string().min(1), nombre: z.string().min(1) });
export type Concepto = z.infer<typeof conceptoSchema>;

/** Campos que se añaden al frontmatter de Starlight en los temas. */
export const temaFrontmatter = {
  tema: z.string().optional(),
  conceptos: z.array(conceptoSchema).optional(),
  fuentes: z.array(z.string()).optional(),
  /** Página concreta de la fuente abierta que adapta el tema (para la atribución de la licencia). */
  fuenteUrl: z.string().url().optional(),
};
