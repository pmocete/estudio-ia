// Simuladores del tema 4 de BDA: bloques y réplicas con racks, caída de DataNodes y el problema de los ficheros pequeños.
import { registerTopic, addSims } from './registro.js';

const num = (x, d = 0) => x.toLocaleString('es', { maximumFractionDigits: d, minimumFractionDigits: d });
const MB = 1024 * 1024;

/** Tamaños (en MB) de los bloques de un fichero de `mb` MB con bloques de `bloque` MB. */
export function partir(mb, bloque) {
  const llenos = Math.floor(mb / bloque), resto = mb - llenos * bloque;
  return [...Array(llenos).fill(bloque), ...(resto > 0 ? [resto] : [])];
}

/**
 * Coloca `rep` réplicas de cada bloque con la regla de HDFS: la 1.ª en el nodo que escribe (`cliente`), la 2.ª en el
 * nodo menos cargado de otro rack, la 3.ª en otro nodo del rack de la 2.ª, y las demás en los nodos menos cargados.
 * `racks[i]` es el rack del nodo i. Devuelve, por bloque, la lista de nodos.
 */
export function colocar(nBloques, rep, racks, cliente = 0) {
  const quien = typeof cliente === 'function' ? cliente : () => cliente;
  const carga = racks.map(() => 0);
  const menos = (cands) => cands.reduce((a, b) => (carga[b] < carga[a] ? b : a));
  const todos = racks.map((_, i) => i);
  const res = [];
  for (let b = 0; b < nBloques; b++) {
    const c = quien(b);
    const r = [c];
    if (rep >= 2) {
      const otros = todos.filter((i) => racks[i] !== racks[c]);
      r.push(menos(otros.length ? otros : todos.filter((i) => !r.includes(i))));
    }
    if (rep >= 3) {
      const mismo = todos.filter((i) => racks[i] === racks[r[1]] && !r.includes(i));
      r.push(menos(mismo.length ? mismo : todos.filter((i) => !r.includes(i))));
    }
    while (r.length < rep && r.length < racks.length) r.push(menos(todos.filter((i) => !r.includes(i))));
    r.forEach((i) => carga[i]++);
    res.push(r);
  }
  return res;
}

const RACKS = [0, 0, 0, 0, 1, 1, 1, 1];

function dibujarCluster(ctx, w, h, C, { ubic, muertos = new Set(), estadoBloque = () => 'ok', neutro = false }) {
  const n = RACKS.length, porRack = n / 2;
  const rw = (w - 30) / 2, cw = rw / porRack;
  ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let r = 0; r < 2; r++) {
    const x0 = 10 + r * (rw + 10);
    ctx.strokeStyle = C.line; ctx.strokeRect(x0, 4, rw, h - 8);
    ctx.fillStyle = C.muted; ctx.fillText(`rack ${r + 1}`, x0 + rw / 2, 14);
  }
  const lado = Math.min(22, cw / 3 - 4);
  for (let i = 0; i < n; i++) {
    const r = RACKS[i], k = i % porRack, x = 10 + r * (rw + 10) + k * cw;
    const muerto = muertos.has(i);
    ctx.fillStyle = muerto ? C.bad : C.ink; ctx.fillText(`dn${i + 1}${muerto ? ' ✕' : ''}`, x + cw / 2, 32);
    ctx.globalAlpha = muerto ? 0.25 : 1;
    const suyos = ubic.map((nodos, b) => (nodos.includes(i) ? b : -1)).filter((b) => b >= 0);
    suyos.forEach((b, j) => {
      const col = j % 3, fila = Math.floor(j / 3);
      const bx = x + 4 + col * (lado + 3), by = 44 + fila * (lado + 3);
      if (by + lado > h - 6) { if (j === suyos.length - 1) { ctx.fillStyle = C.muted; ctx.fillText(`+${suyos.length - Math.floor((h - 50) / (lado + 3)) * 3}`, x + cw / 2, h - 12); } return; }
      const est = estadoBloque(b);
      ctx.fillStyle = est === 'perdido' ? C.bad : est === 'bajo' ? C.mid : neutro ? C.c1 : C.cls[b % C.cls.length];
      ctx.fillRect(bx, by, lado, lado);
      ctx.fillStyle = C.bg; ctx.font = '10px system-ui, sans-serif'; ctx.fillText(String(b + 1), bx + lado / 2, by + lado / 2); ctx.font = '12px system-ui, sans-serif';
    });
    ctx.globalAlpha = 1;
  }
}

// ---------- 1. Bloques y réplicas ----------

registerTopic({
  id: 'hdfs',
  simTab: 'Bloques y réplicas',
  simTitle: 'Cómo reparte HDFS un fichero entre dos racks',
  initSim(el, SIM) {
    const C = SIM.col();
    const S = { mb: 700, bloque: 128, rep: 3 };
    const row = SIM.row(el);
    SIM.slider(row, { label: 'Tamaño del fichero', min: 1, max: 2000, step: 1, value: S.mb, fmt: (v) => `${v} MB` }, (v) => { S.mb = v; pintar(); });
    const sel = SIM.select(row, 'Tamaño de bloque', [['64', '64 MB'], ['128', '128 MB'], ['256', '256 MB']], (v) => { S.bloque = Number(v); pintar(); });
    sel.value = '128';
    SIM.slider(row, { label: 'Factor de replicación', min: 1, max: 4, step: 1, value: S.rep }, (v) => { S.rep = v; pintar(); });
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.42, (ctx, w, h) => dibujarCluster(ctx, w, h, C, { ubic: colocar(partir(S.mb, S.bloque).length, S.rep, RACKS) }));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Bloques del fichero repartidos entre los DataNodes de dos racks');
    SIM.note(el, 'El fichero se sube desde <b>dn1</b>, así que la primera réplica de cada bloque queda en dn1. Con factor 3, la segunda va a un nodo del <b>otro rack</b> y la tercera a otro nodo de ese mismo rack: cada bloque está en los dos racks. Cada cuadrado es una réplica, con el número de su bloque.');
    function pintar() {
      const b = partir(S.mb, S.bloque);
      ro.innerHTML = `<span>Bloques <b data-bloques>${b.length}</b></span><span>Último bloque <b>${num(b[b.length - 1], 0)} MB</b></span><span>Réplicas en total <b>${b.length * Math.min(S.rep, RACKS.length)}</b></span><span>Disco ocupado <b>${num(S.mb * S.rep)} MB</b></span>`;
      cv.redraw();
    }
    pintar();
  },
});

// ---------- 2. Caída de DataNodes ----------

addSims('hdfs', [{
  tab: 'Caída de nodos',
  title: 'El NameNode detecta un DataNode caído y vuelve a replicar',
  init(el, SIM) {
    const C = SIM.col();
    const NB = 10;
    const escritor = (b) => (b * 3) % RACKS.length; // cada bloque lo escribe un cliente en un nodo distinto
    const S = { ubic: colocar(NB, 3, RACKS, escritor), muertos: new Set() };
    const row = SIM.row(el);
    const botones = RACKS.map((_, i) => SIM.button(row, `dn${i + 1}`, () => { if (S.muertos.has(i)) { S.muertos.delete(i); sobrantes(); } else S.muertos.add(i); pintar(); }));
    // al volver un nodo con sus bloques, el NameNode borra las réplicas que sobran (las de los nodos más cargados)
    function sobrantes() {
      const carga = RACKS.map((_, i) => S.ubic.filter((u) => u.includes(i)).length);
      S.ubic = S.ubic.map((u) => {
        const r = [...u];
        while (r.filter((i) => !S.muertos.has(i)).length > 3) {
          const vivos = r.filter((i) => !S.muertos.has(i));
          const d = vivos.reduce((a, c) => (carga[c] > carga[a] ? c : a));
          r.splice(r.indexOf(d), 1); carga[d]--;
        }
        return r;
      });
    }
    const row2 = SIM.row(el);
    SIM.button(row2, 'Tumbar el rack 1 entero', () => { [0, 1, 2, 3].forEach((i) => S.muertos.add(i)); pintar(); });
    SIM.button(row2, 'Esperar 10 minutos (re-replicar)', () => { rereplicar(); pintar(); });
    SIM.button(row2, 'Empezar de nuevo', () => { S.ubic = colocar(NB, 3, RACKS, escritor); S.muertos.clear(); pintar(); });
    const ro = SIM.readout(el);
    const vivas = (b) => S.ubic[b].filter((i) => !S.muertos.has(i)).length;
    const estado = (b) => (vivas(b) === 0 ? 'perdido' : vivas(b) < 3 ? 'bajo' : 'ok');
    const cv = SIM.canvas(el, 0.42, (ctx, w, h) => dibujarCluster(ctx, w, h, C, { ubic: S.ubic, muertos: S.muertos, estadoBloque: estado, neutro: true }));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Réplicas de 10 bloques en 8 DataNodes, con los nodos caídos marcados');
    SIM.note(el, 'Pulsa los nodos para tumbarlos o levantarlos. Aquí los 10 bloques los han escrito clientes en nodos distintos, así que las réplicas quedan repartidas. Los bloques con menos de 3 réplicas vivas se vuelven <b style="color:var(--mid)">naranjas</b> (infrarreplicados) y los que no tienen ninguna, <b style="color:var(--bad)">rojos</b> (perdidos). «Esperar 10 minutos» hace lo que el NameNode al dar los nodos por muertos: copia los bloques infrarreplicados, desde una réplica viva, a los nodos vivos menos cargados. Si luego levantas un nodo, vuelve con sus bloques, y el NameNode borra las réplicas que sobran. Los bloques perdidos solo vuelven si vuelve algún nodo que los tenía.');
    function rereplicar() {
      const carga = RACKS.map((_, i) => S.ubic.filter((u) => u.includes(i)).length);
      S.ubic = S.ubic.map((u) => {
        const vivos = u.filter((i) => !S.muertos.has(i));
        if (!vivos.length || vivos.length >= 3) return u;
        const r = [...u];
        while (r.filter((i) => !S.muertos.has(i)).length < 3) {
          const cands = RACKS.map((_, i) => i).filter((i) => !S.muertos.has(i) && !r.includes(i));
          if (!cands.length) break;
          const d = cands.reduce((a, b) => (carga[b] < carga[a] ? b : a));
          r.push(d); carga[d]++;
        }
        return r;
      });
    }
    function pintar() {
      botones.forEach((b, i) => { b.setAttribute('aria-pressed', String(S.muertos.has(i))); b.textContent = `dn${i + 1}${S.muertos.has(i) ? ' (caído)' : ''}`; });
      const est = Array.from({ length: NB }, (_, b) => estado(b));
      ro.innerHTML = `<span>Nodos caídos <b>${S.muertos.size}</b></span><span>Bloques bien <b>${est.filter((e) => e === 'ok').length}</b></span><span>Infrarreplicados <b data-bajos>${est.filter((e) => e === 'bajo').length}</b></span><span>Perdidos <b data-perdidos>${est.filter((e) => e === 'perdido').length}</b></span>`;
      cv.redraw();
    }
    pintar();
  },
},

// ---------- 3. Ficheros pequeños ----------

{
  tab: 'Ficheros pequeños',
  title: 'El mismo petabyte en ficheros grandes o pequeños',
  init(el, SIM) {
    const C = SIM.col();
    const TOTAL = 1024 * 1024 * 1024; // MB: 1 PB
    const S = { exp: 7 };
    const row = SIM.row(el);
    const tam = () => 2 ** S.exp; // MB, de 1/16 MB (64 KB) a 16 GB
    SIM.slider(row, { label: 'Tamaño de cada fichero', min: -4, max: 14, step: 1, value: S.exp, fmt: () => (tam() >= 1024 ? `${tam() / 1024} GB` : tam() < 1 ? `${tam() * 1024} KB` : `${tam()} MB`) }, (v) => { S.exp = v; pintar(); });
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.2, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Memoria del NameNode necesaria frente a una memoria de 64 GB');
    SIM.note(el, 'Cada fichero y cada bloque son un objeto en la memoria del NameNode, de unos 150 bytes. La barra compara la memoria necesaria con un NameNode de 64 GB, que ya es un servidor grande. El disco ocupado es siempre el mismo: 1 PB por 3 réplicas. Con ficheros de 128 MB sobra memoria; con ficheros de 1 MB ya no cabe.');
    const calc = () => {
      const t = tam(), n = TOTAL / t, bloques = n * Math.max(1, Math.ceil(t / 128));
      return { n, bloques, objetos: n + bloques, mem: (n + bloques) * 150 };
    };
    function pintar() {
      const c = calc();
      ro.innerHTML = `<span>Ficheros <b>${num(c.n)}</b></span><span>Bloques <b>${num(c.bloques)}</b></span><span>Objetos en el NameNode <b data-objetos>${num(c.objetos)}</b></span><span>Memoria <b>${c.mem >= 1024 ** 3 ? `${num(c.mem / 1024 ** 3, 2)} GB` : `${num(c.mem / MB, 1)} MB`}</b></span><span>Tareas map <b>${num(c.bloques)}</b></span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const c = calc(), lim = 64 * 1024 ** 3, frac = Math.min(1, c.mem / lim);
      ctx.fillStyle = C.mist; ctx.fillRect(10, h / 2 - 12, w - 20, 24);
      ctx.fillStyle = frac > 0.5 ? C.bad : frac > 0.1 ? C.mid : C.good; ctx.fillRect(10, h / 2 - 12, Math.max(2, (w - 20) * frac), 24);
      ctx.fillStyle = C.ink; ctx.font = '12px system-ui, sans-serif'; ctx.textBaseline = 'middle';
      ctx.fillText(c.mem > lim ? `${num(c.mem / lim, 1)} veces los 64 GB: no cabe` : `${num(100 * c.mem / lim, 1)} % de 64 GB`, 16, h / 2);
    }
    pintar();
  },
}]);
