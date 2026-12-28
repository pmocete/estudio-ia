import { useEffect, useState } from 'preact/hooks';
import {
  EVENTO_CAMBIO, STORAGE_KEY, vacio, borrarAsignatura, cargarProgreso, guardarProgreso, puntuacionConcepto, resumenTema, colorDe,
  type Progreso,
} from '../lib/progress';
import type { TemaInfo } from '../lib/temas';
import './progress-map.css';

interface Props { asignatura: string; temas: TemaInfo[] }

const ETIQUETA = { verde: 'Dominado', amarillo: 'A medias', rojo: 'Flojo', gris: 'Sin evaluar' } as const;
const pct = (s: number | null) => (s === null ? '—' : `${Math.round(s * 100)} %`);

export default function ProgressMap({ asignatura, temas }: Props) {
  const [p, setP] = useState<Progreso | null>(null);

  useEffect(() => {
    const leer = () => setP(cargarProgreso());
    leer();
    const onStorage = (e: StorageEvent) => e.key === STORAGE_KEY && leer();
    window.addEventListener(EVENTO_CAMBIO, leer);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(EVENTO_CAMBIO, leer);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  // Antes de montar se pinta como el HTML del servidor (vacío); el progreso real se lee en el efecto.
  const progreso = p ?? vacio();
  const resumenes = temas.map((t) => ({ t, r: resumenTema(progreso, t.tema, t.conceptos.map((c) => c.id)) }));
  const conceptosTotales = resumenes.reduce((n, x) => n + x.r.total, 0);
  const evaluados = resumenes.reduce((n, x) => n + x.r.evaluados, 0);
  const cuenta = { verde: 0, amarillo: 0, rojo: 0, gris: 0 };
  for (const { t } of resumenes) for (const c of t.conceptos) cuenta[colorDe(puntuacionConcepto(progreso, t.tema, c.id))]++;

  function borrar() {
    if (!confirm('¿Borrar todo tu progreso de esta asignatura? No se puede deshacer.')) return;
    const nuevo = borrarAsignatura(cargarProgreso(), asignatura);
    guardarProgreso(nuevo);
    setP(nuevo);
  }

  return (
    <div class="ei-pm not-content">
      <div class="ei-pm__resumen ei-card">
        <div>
          <p class="ei-eyebrow">Conceptos evaluados</p>
          <p class="ei-pm__big">{evaluados}<span>/{conceptosTotales}</span></p>
        </div>
        <div class="ei-pm__barra" role="img" aria-label={`${cuenta.verde} dominados, ${cuenta.amarillo} a medias, ${cuenta.rojo} flojos, ${cuenta.gris} sin evaluar`}>
          {(['verde', 'amarillo', 'rojo', 'gris'] as const).map((c) =>
            cuenta[c] > 0 ? <span key={c} data-color={c} style={{ flexGrow: cuenta[c] }} /> : null,
          )}
        </div>
        <ul class="ei-pm__leyenda">
          {(['verde', 'amarillo', 'rojo', 'gris'] as const).map((c) => (
            <li key={c}><span class="ei-dot" data-color={c} /> {ETIQUETA[c]} <b>{cuenta[c]}</b></li>
          ))}
        </ul>
      </div>

      <ol class="ei-pm__temas">
        {resumenes.map(({ t, r }) => (
          <li class="ei-pm__tema ei-card" data-tema={t.tema} data-color={r.color} key={t.tema}>
            <details>
              <summary>
                <span class="ei-pm__num">{t.numero}</span>
                <span class="ei-pm__titulo">{t.titulo}</span>
                <span class="ei-pm__meta">{r.evaluados}/{r.total} conceptos · {pct(r.score)}</span>
                <span class="ei-chip"><span class="ei-dot" data-color={r.color} /> {ETIQUETA[r.color]}</span>
              </summary>
              <ul class="ei-pm__conceptos">
                {t.conceptos.map((c) => {
                  const s = puntuacionConcepto(progreso, t.tema, c.id);
                  const col = colorDe(s);
                  return (
                    <li data-concepto={c.id} data-color={col} key={c.id}>
                      <span class="ei-dot" data-color={col} />
                      <a href={`${t.href}#${c.id}`}>{c.nombre}</a>
                      <span class="ei-pm__pct">{pct(s)}</span>
                    </li>
                  );
                })}
              </ul>
              <a class="ei-btn ei-btn--ghost ei-pm__ir" href={`${t.href}#cuestionario`}>Hacer el cuestionario →</a>
            </details>
          </li>
        ))}
      </ol>

      <div class="ei-pm__pie">
        <p>Tu progreso se guarda solo en este navegador.</p>
        <button type="button" class="ei-btn ei-btn--ghost" onClick={borrar}>Borrar mi progreso</button>
      </div>
    </div>
  );
}
