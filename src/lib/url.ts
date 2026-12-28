/** Une la base del sitio con una ruta interna. */
export function unirBase(base: string, ruta: string): string {
  return `${base.replace(/\/+$/, '')}/${ruta.replace(/^\/+/, '')}`;
}

/** URL interna respetando `base` (/estudio-ia en producción). */
export const url = (ruta: string) => unirBase(import.meta.env.BASE_URL, ruta);
