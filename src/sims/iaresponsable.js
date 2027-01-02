// Simuladores del tema 0 de MIA (IA responsable): el umbral y los errores por grupo, y la reidentificación.
// Los datos son los mismos que public/datasets/mia/soporte.py (un test comprueba que coinciden).
import { addSims } from './registro.js';

const pct = (x) => (x === null ? 'no definida' : `${Math.round(x * 100)} %`);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

// [id, idioma, urgente, puntuacion]
export const PETICIONES = [
  ['C01', 'castellano', true, 0.97], ['C02', 'castellano', true, 0.91], ['C03', 'castellano', true, 0.88], ['C04', 'castellano', true, 0.84],
  ['C05', 'castellano', true, 0.79], ['C06', 'castellano', true, 0.73], ['C07', 'castellano', true, 0.66], ['C08', 'castellano', true, 0.61],
  ['C09', 'castellano', true, 0.55], ['C10', 'castellano', true, 0.42], ['C11', 'castellano', false, 0.68], ['C12', 'castellano', false, 0.52],
  ['C13', 'castellano', false, 0.38], ['C14', 'castellano', false, 0.31], ['C15', 'castellano', false, 0.27], ['C16', 'castellano', false, 0.22],
  ['C17', 'castellano', false, 0.18], ['C18', 'castellano', false, 0.14], ['C19', 'castellano', false, 0.09], ['C20', 'castellano', false, 0.05],
  ['V01', 'valenciano', true, 0.86], ['V02', 'valenciano', true, 0.74], ['V03', 'valenciano', true, 0.69], ['V04', 'valenciano', true, 0.63],
  ['V05', 'valenciano', true, 0.58], ['V06', 'valenciano', true, 0.51], ['V07', 'valenciano', true, 0.47], ['V08', 'valenciano', true, 0.41],
  ['V09', 'valenciano', true, 0.36], ['V10', 'valenciano', true, 0.29], ['V11', 'valenciano', false, 0.54], ['V12', 'valenciano', false, 0.33],
  ['V13', 'valenciano', false, 0.28], ['V14', 'valenciano', false, 0.24], ['V15', 'valenciano', false, 0.2], ['V16', 'valenciano', false, 0.17],
  ['V17', 'valenciano', false, 0.13], ['V18', 'valenciano', false, 0.1], ['V19', 'valenciano', false, 0.07], ['V20', 'valenciano', false, 0.04],
];

/** Matriz de confusión y métricas de un grupo con un umbral (positivo = urgente). */
export function evaluar(filas, umbral) {
  let vp = 0, fn = 0, fp = 0, vn = 0;
  for (const [, , urg, p] of filas) {
    const marca = p >= umbral;
    if (urg && marca) vp++; else if (urg) fn++; else if (marca) fp++; else vn++;
  }
  const q = (a, b) => (b ? a / b : null);
  return { vp, fn, fp, vn, acierto: q(vp + vn, filas.length), deteccion: q(vp, vp + fn), precision: q(vp, vp + fp) };
}

export const INCIDENCIAS = [
  [17, 'Elda', 'alumnado', 'cuenta bloqueada'], [17, 'Elda', 'alumnado', 'portátil roto'], [18, 'Elda', 'alumnado', 'cuenta bloqueada'],
  [16, 'Petrer', 'alumnado', 'sin acceso al aula virtual'], [16, 'Petrer', 'alumnado', 'cuenta bloqueada'], [19, 'Petrer', 'alumnado', 'portátil roto'],
  [45, 'Elda', 'profesorado', 'proyector'], [47, 'Elda', 'profesorado', 'cuenta bloqueada'], [52, 'Petrer', 'profesorado', 'proyector'],
  [38, 'Monóvar', 'profesorado', 'baja médica registrada por error'],
];

/** Aplica las generalizaciones y devuelve las filas visibles y el tamaño del grupo de cada una. */
export function generalizar(modo) {
  const edad = (e) => (modo.edad === 'exacta' ? String(e) : modo.edad === 'rango' ? (e < 20 ? 'menos de 20' : '20 o más') : null);
  const muni = (m) => (modo.municipio === 'exacto' ? m : modo.municipio === 'comarca' ? 'Vinalopó' : null);
  const filas = INCIDENCIAS.map(([e, m, r, inc]) => ({ cuasi: [edad(e), muni(m), modo.rol ? r : null], inc }));
  const clave = (f) => JSON.stringify(f.cuasi);
  const n = new Map();
  for (const f of filas) n.set(clave(f), (n.get(clave(f)) ?? 0) + 1);
  for (const f of filas) f.grupo = n.get(clave(f));
  return { filas, k: Math.min(...filas.map((f) => f.grupo)) };
}

addSims('iaresponsable', [{
  tab: 'Reidentificación',
  title: 'Sin nombres, ¿se sabe quién es?',
  init(el, SIM) {
    const C = SIM.col();
    const S = { edad: 'exacta', municipio: 'exacto', rol: true };
    const row = SIM.row(el);
    SIM.select(row, 'Edad', [['exacta', 'Exacta'], ['rango', 'En dos rangos'], ['quitar', 'Quitar']], (v) => { S.edad = v; pintar(); });
    SIM.select(row, 'Municipio', [['exacto', 'Exacto'], ['comarca', 'Solo la comarca'], ['quitar', 'Quitar']], (v) => { S.municipio = v; pintar(); });
    SIM.select(row, 'Rol', [['1', 'Mostrar'], ['0', 'Quitar']], (v) => { S.rol = v === '1'; pintar(); });
    const ro = SIM.readout(el);
    ro.setAttribute('aria-live', 'polite');
    const tabla = document.createElement('div');
    el.appendChild(tabla);
    SIM.note(el, 'La tabla no tiene nombres, pero cada fila es una persona distinta. Una fila en rojo (con el grupo 1) es la única con su combinación de valores en las columnas que siguen visibles: quien conozca a esa persona sabe cuál es su incidencia. <b>k</b> es el tamaño del grupo más pequeño (la tabla es <i>k</i>-anónima). Generaliza o quita columnas hasta que nadie quede solo, y fíjate en cuánta información se pierde por el camino.');
    function pintar() {
      const { filas, k } = generalizar(S);
      const solos = filas.filter((f) => f.grupo === 1).length;
      ro.innerHTML = `<span>k <b data-k style="color:${k === 1 ? C.bad : C.good}">${k}</b></span><span>Personas identificables <b data-solos>${solos} de ${filas.length}</b></span>`;
      const cab = ['Edad', 'Municipio', 'Rol'].filter((_, i) => filas[0].cuasi[i] !== null);
      tabla.innerHTML = `<table class="ei-tabla"><thead><tr>${cab.map((c) => `<th>${c}</th>`).join('')}<th>Incidencia</th><th>Grupo</th></tr></thead><tbody>${
        filas.map((f) => `<tr style="color:${f.grupo === 1 ? C.bad : 'inherit'}">${f.cuasi.filter((x) => x !== null).map((x) => `<td>${esc(x)}</td>`).join('')}<td>${esc(f.inc)}</td><td>${f.grupo}</td></tr>`).join('')}</tbody></table>`;
    }
    pintar();
  },
}, {
  tab: 'Umbral y grupos',
  title: '¿A quién se le escapan las urgencias?',
  init(el, SIM) {
    const C = SIM.col();
    const S = { u: 0.5 };
    const row = SIM.row(el);
    SIM.slider(row, { label: 'Umbral: urgente si la puntuación es ≥', min: 0.05, max: 0.95, step: 0.01, value: S.u, fmt: (v) => v.toFixed(2).replace('.', ',') }, (v) => { S.u = v; pintar(); });
    const ro = SIM.readout(el);
    ro.setAttribute('aria-live', 'polite');
    const cv = SIM.canvas(el, 0.42, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img');
    cv.cv.setAttribute('aria-label', 'Puntuaciones de las 40 peticiones por idioma, con la línea del umbral');
    const tabla = document.createElement('div');
    el.appendChild(tabla);
    SIM.note(el, 'Cada punto es una petición, colocada según su puntuación: los rellenos son urgentes según el equipo; los huecos, no. A la derecha de la línea, el modelo los marca como urgentes. Un punto relleno a la izquierda es una urgencia que se escapa (falso negativo); uno hueco a la derecha, un falso positivo. Los errores salen en rojo y con una cruz. Mira la fila del valenciano: sus urgencias tienen puntuaciones más bajas, y con el mismo umbral se escapan más. Baja el umbral y verás el precio: más falsos positivos.');
    const grupos = () => ({
      castellano: evaluar(PETICIONES.filter((p) => p[1] === 'castellano'), S.u),
      valenciano: evaluar(PETICIONES.filter((p) => p[1] === 'valenciano'), S.u),
      total: evaluar(PETICIONES, S.u),
    });
    function pintar() {
      const g = grupos();
      ro.innerHTML =
        `<span>Detección en castellano <b data-det-cas>${pct(g.castellano.deteccion)}</b></span>` +
        `<span>en valenciano <b data-det-val style="color:${g.valenciano.deteccion < g.castellano.deteccion ? C.bad : 'inherit'}">${pct(g.valenciano.deteccion)}</b></span>` +
        `<span>Acierto total <b data-acierto>${pct(g.total.acierto)}</b></span>`;
      tabla.innerHTML = `<table class="ei-tabla"><thead><tr><th>Grupo</th><th>VP</th><th>FN</th><th>FP</th><th>VN</th><th>Acierto</th><th>Detección</th><th>Precisión</th></tr></thead><tbody>${
        Object.entries(g).map(([k, m]) => `<tr><td>${k}</td><td>${m.vp}</td><td style="color:${m.fn ? C.bad : 'inherit'}">${m.fn}</td><td>${m.fp}</td><td>${m.vn}</td><td>${pct(m.acierto)}</td><td>${pct(m.deteccion)}</td><td>${pct(m.precision)}</td></tr>`).join('')}</tbody></table>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const x0 = w * 0.16, x1 = w * 0.97;
      const X = (p) => x0 + p * (x1 - x0);
      const filas = [['castellano', h * 0.3], ['valenciano', h * 0.66]];
      ctx.font = `${Math.max(11, Math.round(w / 60))}px system-ui, sans-serif`;
      ctx.textBaseline = 'middle';
      for (const [idioma, y] of filas) {
        ctx.fillStyle = C.ink; ctx.textAlign = 'left';
        ctx.fillText(idioma, 4, y);
        ctx.strokeStyle = C.line; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
        const pts = PETICIONES.filter((p) => p[1] === idioma);
        for (const [, , urg, p] of pts) {
          const dy = urg ? -9 : 9;
          const malo = urg ? p < S.u : p >= S.u;
          ctx.beginPath(); ctx.arc(X(p), y + dy, 6, 0, Math.PI * 2);
          if (urg) { ctx.fillStyle = malo ? C.bad : C.c1; ctx.fill(); }
          else { ctx.strokeStyle = malo ? C.bad : C.muted; ctx.lineWidth = 2; ctx.stroke(); }
          if (malo) {
            // el error se marca también con una cruz, para no depender solo del color
            const cx = X(p), cy = y + dy + (urg ? -12 : 12);
            ctx.strokeStyle = C.bad; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(cx - 4, cy - 4); ctx.lineTo(cx + 4, cy + 4); ctx.moveTo(cx + 4, cy - 4); ctx.lineTo(cx - 4, cy + 4); ctx.stroke();
          }
        }
      }
      ctx.fillStyle = C.muted; ctx.textAlign = 'center';
      for (const t of [0, 0.25, 0.5, 0.75, 1]) ctx.fillText(String(t).replace('.', ','), X(t), h * 0.92);
      ctx.strokeStyle = C.acc; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(X(S.u), h * 0.08); ctx.lineTo(X(S.u), h * 0.84); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = C.acc; ctx.textAlign = X(S.u) > w * 0.8 ? 'right' : 'left';
      ctx.fillText('umbral', X(S.u) + (X(S.u) > w * 0.8 ? -6 : 6), h * 0.1);
    }
    pintar();
  },
}]);
