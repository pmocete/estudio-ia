import { useEffect, useState } from 'preact/hooks';
import {
  EVENTO_CAMBIO, STORAGE_KEY, vacio, cargarProgreso, puntuacionConcepto, resumenTema, colorDe,
  type Color, type Progreso,
} from '../lib/progress';
import type { TemaInfo } from '../lib/temas';
import './progress-map.css';

interface AsignaturaDatos { id: string; nombre: string; sigla: string; inicio: string; detalle: string; temas: TemaInfo[] }
interface Props { asignaturas: AsignaturaDatos[] }

const COLORES = ['verde', 'amarillo', 'rojo', 'gris'] as const;
const ETIQUETA = { verde: 'Dominado', amarillo: 'A medias', rojo: 'Flojo', gris: 'Sin evaluar' } as const;
const pct = (s: number | null) => (s === null ? '—' : `${Math.round(s * 100)} %`);

function contar(p: Progreso, temas: TemaInfo[]) {
  const cuenta: Record<Color, number> = { verde: 0, amarillo: 0, rojo: 0, gris: 0 };
  for (const t of temas) for (const c of t.conceptos) cuenta[colorDe(puntuacionConcepto(p, t.tema, c.id))]++;
  return cuenta;
}

function Barra({ cuenta }: { cuenta: Record<Color, number> }) {
  return (
    <div class="ei-pm__barra" role="img" aria-label={`${cuenta.verde} dominados, ${cuenta.amarillo} a medias, ${cuenta.rojo} flojos, ${cuenta.gris} sin evaluar`}>
      {COLORES.map((c) => (cuenta[c] > 0 ? <span key={c} data-color={c} style={{ flexGrow: cuenta[c] }} /> : null))}
    </div>
  );
}

export default function ProgressResumen({ asignaturas }: Props) {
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

  const progreso = p ?? vacio();
  const filas = asignaturas.map((a) => ({ a, cuenta: contar(progreso, a.temas) }));
  const global: Record<Color, number> = { verde: 0, amarillo: 0, rojo: 0, gris: 0 };
  for (const { cuenta } of filas) for (const c of COLORES) global[c] += cuenta[c];
  const total = COLORES.reduce((n, c) => n + global[c], 0);

  return (
    <div class="ei-pr not-content">
      <div class="ei-pm__resumen ei-card">
        <div>
          <p class="ei-eyebrow">Conceptos evaluados en total</p>
          <p class="ei-pm__big">{total - global.gris}<span>/{total}</span></p>
        </div>
        <Barra cuenta={global} />
        <ul class="ei-pm__leyenda">
          {COLORES.map((c) => (
            <li key={c}><span class="ei-dot" data-color={c} /> {ETIQUETA[c]} <b>{global[c]}</b></li>
          ))}
        </ul>
      </div>

      <ul class="ei-pr__asignaturas">
        {filas.map(({ a, cuenta }) => {
          const conceptos = COLORES.reduce((n, c) => n + cuenta[c], 0);
          return (
            <li class="ei-pr__asig ei-card" data-asignatura={a.id} key={a.id}>
              <header class="ei-pr__cab">
                <span class="ei-pr__sigla">{a.sigla}</span>
                <a class="ei-pr__nombre" href={a.inicio}>{a.nombre}</a>
                <span class="ei-pm__meta">{conceptos - cuenta.gris}/{conceptos} conceptos</span>
              </header>
              <Barra cuenta={cuenta} />
              <ol class="ei-pr__temas">
                {a.temas.map((t) => {
                  const r = resumenTema(progreso, t.tema, t.conceptos.map((c) => c.id));
                  return (
                    <li data-tema={t.tema} data-color={r.color} key={t.tema}>
                      <span class="ei-dot" data-color={r.color} title={ETIQUETA[r.color]} />
                      <a href={t.href}><span class="ei-pr__num">{t.numero}</span> {t.titulo}</a>
                      <span class="ei-pm__pct">{pct(r.score)}</span>
                    </li>
                  );
                })}
              </ol>
              <a class="ei-pr__detalle" href={a.detalle}>Ver concepto a concepto →</a>
            </li>
          );
        })}
      </ul>

      <p class="ei-pr__pie">Tu progreso se guarda solo en este navegador. Para borrarlo, entra en el detalle de cada asignatura.</p>
    </div>
  );
}
