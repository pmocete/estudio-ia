// Simuladores del tema 1 de MIA: agentes, racionalidad, reglas, lógica difusa y perceptrón.
import { registerTopic, addSims } from './registro.js';

const fmt = (x, d = 1) => x.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });

// ---------- El mundo de la aspiradora ----------

const NC = 6, PASOS = 200;
const AGENTES = [
  ['reactivo', 'Reactivo simple'],
  ['azar', 'Reactivo al azar'],
  ['modelo', 'Basado en modelo'],
];

/** Simula los tres agentes con la misma suciedad (misma semilla). Devuelve, por agente, la historia de estados y la puntuación acumulada. */
function simularAspiradoras(p, coste, semilla, SIM) {
  const r = SIM.rng(semilla);
  // La suciedad que aparece en cada casilla y paso se sortea una vez, para que los tres agentes vivan lo mismo.
  const aparece = Array.from({ length: PASOS }, () => Array.from({ length: NC }, () => r() < p));
  const azar = SIM.rng(semilla + 99);
  return AGENTES.map(([tipo]) => {
    const mundo = Array(NC).fill(true); // todo sucio al principio
    let pos = 0, dir = 1, puntos = 0, movs = 0;
    const visto = Array(NC).fill(-1); // último paso en que vio la casilla limpia (modelo)
    const hist = [{ mundo: [...mundo], pos, puntos, accion: '' }];
    for (let t = 0; t < PASOS; t++) {
      let accion;
      if (mundo[pos]) accion = 'Aspirar';
      else if (tipo === 'reactivo') {
        if (pos + dir < 0 || pos + dir >= NC) dir = -dir;
        accion = dir > 0 ? 'Derecha' : 'Izquierda';
      } else if (tipo === 'azar') {
        accion = (azar() < 0.5 && pos > 0) || pos === NC - 1 ? 'Izquierda' : 'Derecha';
      } else {
        visto[pos] = t;
        // Probabilidad de que cada casilla se haya ensuciado desde que la vio limpia
        const prob = visto.map((v) => (v < 0 ? 1 : 1 - (1 - p) ** (t - v)));
        // Ir hacia la casilla que más probablemente esté sucia, si compensa el viaje
        let mejor = -1, valor = 0;
        prob.forEach((q, k) => {
          if (k === pos) return;
          const d = Math.abs(k - pos);
          // Si está sucia y la limpio, quedará limpia unos 1/p pasos (o hasta el final): eso gano.
          const H = Math.min(PASOS - t, p > 0 ? 1 / p : PASOS);
          const v = (q * H - coste * d) / (d + 1); // ganancia esperada por paso invertido en ir
          if (v > valor) { valor = v; mejor = k; }
        });
        accion = mejor < 0 ? 'Quieto' : mejor > pos ? 'Derecha' : 'Izquierda';
      }
      if (accion === 'Aspirar') mundo[pos] = false;
      else if (accion === 'Derecha') { pos++; movs++; puntos -= coste; }
      else if (accion === 'Izquierda') { pos--; movs++; puntos -= coste; }
      aparece[t].forEach((s, k) => { if (s && k !== pos) mundo[k] = true; });
      if (tipo === 'modelo' && !mundo[pos]) visto[pos] = t + 1;
      puntos += mundo.filter((s) => !s).length;
      hist.push({ mundo: [...mundo], pos, puntos, accion, movs });
    }
    return hist;
  });
}

registerTopic({
  id: 'introia',
  simTab: 'La aspiradora',
  simTitle: 'Tres agentes en el mundo de la aspiradora',
  initSim(el, SIM) {
    const C = SIM.col();
    const S = { p: 0.05, coste: 0.5, semilla: 1, k: PASOS, sims: null, timer: null };
    const row = SIM.row(el);
    SIM.slider(row, { label: 'Probabilidad de que se ensucie una casilla en cada paso', min: 0, max: 0.3, step: 0.01, value: S.p, fmt: (v) => fmt(v, 2) }, (v) => { S.p = v; recalcular(); });
    SIM.slider(row, { label: 'Coste de cada movimiento (puntos)', min: 0, max: 2, step: 0.1, value: S.coste, fmt: (v) => fmt(v, 1) }, (v) => { S.coste = v; recalcular(); });
    const row2 = SIM.row(el);
    const bAnim = SIM.button(row2, 'Ver la animación', () => animar(), 'pri');
    SIM.button(row2, 'Otra suciedad al azar', () => { S.semilla++; recalcular(); });
    const ro = SIM.readout(el);
    const mundo = SIM.canvas(el, 0.26, (ctx, w, h) => dibujarMundo(ctx, w, h));
    mundo.cv.setAttribute('role', 'img');
    mundo.cv.setAttribute('aria-label', 'Los tres agentes en su fila de casillas');
    const graf = SIM.canvas(el, 0.4, (ctx, w, h) => dibujarPuntos(ctx, w, h));
    graf.cv.setAttribute('role', 'img');
    graf.cv.setAttribute('aria-label', 'Puntuación acumulada de cada agente');
    SIM.note(el, 'Seis casillas en fila; en cada paso, cada casilla limpia puede ensuciarse. Los tres agentes viven exactamente la misma suciedad. La medida de rendimiento suma un punto por cada casilla limpia en cada paso y resta el coste de cada movimiento. El <b>reactivo simple</b> va y viene sin parar; el <b>de azar</b> se mueve sin rumbo; el <b>basado en modelo</b> recuerda cuándo vio limpia cada casilla y solo se mueve si probablemente le compensa. Con coste 0 y poca suciedad, ir y venir sin pensar es difícil de batir; con poca suciedad, sube el coste de moverse y el que recuerda empieza a ganar, porque se queda quieto cuando no le compensa viajar. Con mucha suciedad, hasta el de azar gana alguna vez. El mejor agente depende de la medida de rendimiento.');

    function recalcular() {
      clearInterval(S.timer); S.timer = null; bAnim.textContent = 'Ver la animación';
      S.sims = simularAspiradoras(S.p, S.coste, S.semilla, SIM);
      S.k = PASOS;
      pintar();
    }
    function animar() {
      if (S.timer) { clearInterval(S.timer); S.timer = null; bAnim.textContent = 'Ver la animación'; return; }
      S.k = 0; bAnim.textContent = 'Pausa';
      S.timer = setInterval(() => { S.k++; pintar(); if (S.k >= PASOS) { clearInterval(S.timer); S.timer = null; bAnim.textContent = 'Ver la animación'; } }, 60);
    }
    function pintar() {
      const fin = S.sims.map((h) => h[S.k]);
      const mejor = fin.reduce((m, f, i) => (f.puntos > fin[m].puntos ? i : m), 0);
      ro.innerHTML = `<span>Paso <b>${S.k}</b></span>` + AGENTES.map(([, nm], i) =>
        `<span style="color:${C.cls[i]}">${nm} <b data-agente="${AGENTES[i][0]}">${fmt(fin[i].puntos, 1)}</b> (${fin[i].movs ?? 0} movimientos)</span>`).join('') +
        `<span>Gana <b data-gana>${AGENTES[mejor][1]}</b></span>`;
      mundo.redraw(); graf.redraw();
    }
    function dibujarMundo(ctx, w, h) {
      const fila = h / 3, lado = Math.min(fila - 8, (w - 150) / NC);
      ctx.font = '13px system-ui, sans-serif'; ctx.textBaseline = 'middle';
      S.sims.forEach((hist, i) => {
        const e = hist[S.k];
        const y0 = i * fila + (fila - lado) / 2;
        ctx.fillStyle = C.cls[i]; ctx.textAlign = 'left';
        ctx.fillText(AGENTES[i][1], 0, y0 + lado / 2);
        for (let k = 0; k < NC; k++) {
          const x = 140 + k * lado;
          ctx.fillStyle = e.mundo[k] ? 'rgba(150, 105, 60, 0.55)' : C.mist;
          ctx.fillRect(x, y0, lado - 3, lado);
          if (k === e.pos) {
            ctx.fillStyle = C.cls[i];
            ctx.beginPath(); ctx.arc(x + (lado - 3) / 2, y0 + lado / 2, lado * 0.3, 0, 7); ctx.fill();
          }
        }
      });
    }
    function dibujarPuntos(ctx, w, h) {
      const L = 46, R = 8, T = 10, B = 22, pw = w - L - R, ph = h - T - B;
      const todos = S.sims.flatMap((hh) => hh.map((e) => e.puntos));
      const mn = Math.min(0, ...todos), mx = Math.max(1, ...todos);
      const X = (t) => L + (t / PASOS) * pw, Y = (v) => T + ph - ((v - mn) / (mx - mn)) * ph;
      ctx.strokeStyle = C.line; ctx.strokeRect(L, T, pw, ph);
      ctx.fillStyle = C.muted; ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'right';
      ctx.fillText(fmt(mx, 0), L - 4, T + 6); ctx.fillText(fmt(mn, 0), L - 4, T + ph);
      ctx.textAlign = 'center'; ctx.fillText('paso', L + pw / 2, h - 4);
      S.sims.forEach((hist, i) => {
        ctx.strokeStyle = C.cls[i]; ctx.lineWidth = 2; ctx.beginPath();
        for (let t = 0; t <= S.k; t++) { const y = Y(hist[t].puntos); t ? ctx.lineTo(X(t), y) : ctx.moveTo(X(t), y); }
        ctx.stroke();
      });
    }
    recalcular();
  },
});

addSims('introia', [
  // ---------- Racionalidad: tiempo esperado ----------
  {
    tab: 'Elegir ruta',
    title: 'Lo más probable no es lo mejor en promedio',
    init(el, SIM) {
      const C = SIM.col();
      const S = { pa: 0.3, pb: 0.05, dias: 1000, semilla: 3, sim: null };
      const row = SIM.row(el);
      SIM.slider(row, { label: 'Probabilidad de atasco en la ruta A (10 min)', min: 0, max: 0.6, step: 0.01, value: S.pa, fmt: (v) => `${Math.round(v * 100)} %` }, (v) => { S.pa = v; simular(); });
      SIM.slider(row, { label: 'Probabilidad de atasco en la ruta B (13 min)', min: 0, max: 0.6, step: 0.01, value: S.pb, fmt: (v) => `${Math.round(v * 100)} %` }, (v) => { S.pb = v; simular(); });
      const row2 = SIM.row(el);
      SIM.button(row2, 'Otros 1000 días', () => { S.semilla++; simular(); }, 'pri');
      const ro = SIM.readout(el);
      const cv = SIM.canvas(el, 0.45, (ctx, w, h) => dibujar(ctx, w, h));
      cv.cv.setAttribute('role', 'img');
      cv.cv.setAttribute('aria-label', 'Media acumulada del tiempo de cada ruta a lo largo de los días');
      SIM.note(el, 'Cada día, cada ruta puede atascarse (15 minutos más) con su probabilidad. Las líneas son la media del tiempo de cada ruta hasta ese día; las discontinuas, el tiempo esperado, t<sub>normal</sub> + P(atasco) · 15. Con los valores del tema, la ruta A gana la mayoría de los días, pero la B gana en promedio. Busca con los sliders el punto en que las dos rutas empatan en promedio.');
      function simular() {
        const r = SIM.rng(S.semilla);
        const a = [], b = [];
        let sa = 0, sb = 0, ganaA = 0;
        for (let d = 0; d < S.dias; d++) {
          const ta = 10 + (r() < S.pa ? 15 : 0), tb = 13 + (r() < S.pb ? 15 : 0);
          sa += ta; sb += tb; if (ta < tb) ganaA++;
          a.push(sa / (d + 1)); b.push(sb / (d + 1));
        }
        S.sim = { a, b, ganaA };
        const ea = 10 + S.pa * 15, eb = 13 + S.pb * 15;
        ro.innerHTML = `<span>Esperado A <b data-esperado-a>${fmt(ea, 2)} min</b></span><span>Esperado B <b data-esperado-b>${fmt(eb, 2)} min</b></span>` +
          `<span>Media simulada A <b>${fmt(a[a.length - 1], 2)}</b> · B <b>${fmt(b[b.length - 1], 2)}</b></span>` +
          `<span>Días en que A fue más rápida <b>${Math.round((ganaA / S.dias) * 100)} %</b></span>` +
          `<span>Decisión racional <b data-decision>${Math.abs(ea - eb) < 1e-9 ? 'da igual' : ea < eb ? 'ruta A' : 'ruta B'}</b></span>`;
        cv.redraw();
      }
      function dibujar(ctx, w, h) {
        const L = 40, R = 10, T = 10, B = 22, pw = w - L - R, ph = h - T - B;
        const mn = 9, mx = 28;
        const X = (d) => L + (d / (S.dias - 1)) * pw, Y = (v) => T + ph - ((v - mn) / (mx - mn)) * ph;
        ctx.strokeStyle = C.line; ctx.strokeRect(L, T, pw, ph);
        ctx.fillStyle = C.muted; ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'right';
        for (const v of [10, 15, 20, 25]) ctx.fillText(v, L - 4, Y(v) + 4);
        ctx.textAlign = 'center'; ctx.fillText('día', L + pw / 2, h - 4);
        [[S.sim.a, 10 + S.pa * 15, C.c1, 'A'], [S.sim.b, 13 + S.pb * 15, C.c2, 'B']].forEach(([serie, e, col, nm]) => {
          ctx.strokeStyle = col; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(L, Y(e)); ctx.lineTo(L + pw, Y(e)); ctx.stroke(); ctx.setLineDash([]);
          ctx.lineWidth = 2.2; ctx.beginPath();
          serie.forEach((v, d) => (d ? ctx.lineTo(X(d), Y(v)) : ctx.moveTo(X(d), Y(v))));
          ctx.stroke();
          ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.fillText(`Ruta ${nm}`, L + pw - 60, Y(e) - 8);
        });
      }
      simular();
    },
  },
  // ---------- Encadenamiento hacia delante ----------
  {
    tab: 'Reglas',
    title: 'Un sistema experto con encadenamiento hacia delante',
    init(el, SIM) {
      const INICIALES = ['tierra seca', 'es de día', 'es de noche', 'va a llover'];
      const REGLAS = [
        [['tierra seca'], 'hay que regar'],
        [['hay que regar', 'va a llover'], 'esperar a la lluvia'],
        [['hay que regar', 'es de día'], 'regar por goteo'],
        [['hay que regar', 'es de noche'], 'regar por aspersión'],
        [['regar por goteo'], 'abrir la válvula del goteo'],
      ];
      const S = { ini: new Set(['tierra seca', 'es de día']), hechos: null, disparadas: [], nuevo: null, fin: false };
      const row = SIM.row(el);
      const checks = INICIALES.map((h) => {
        const l = document.createElement('label');
        l.className = 'ctrl ei-sim__check';
        l.innerHTML = `<input type="checkbox"${S.ini.has(h) ? ' checked' : ''}><span>${h}</span>`;
        row.appendChild(l);
        l.querySelector('input').addEventListener('change', (e) => { e.target.checked ? S.ini.add(h) : S.ini.delete(h); reiniciar(); });
        return l;
      });
      void checks;
      const row2 = SIM.row(el);
      SIM.button(row2, 'Disparar una regla', () => paso(), 'pri');
      SIM.button(row2, 'Hasta el final', () => { while (!S.fin) paso(true); pintar(); });
      SIM.button(row2, 'Reiniciar', () => reiniciar());
      const hechosEl = document.createElement('div');
      el.appendChild(hechosEl);
      const reglasEl = document.createElement('ol');
      reglasEl.className = 'ei-reglas';
      el.appendChild(reglasEl);
      const ro = SIM.readout(el);
      ro.setAttribute('aria-live', 'polite');
      SIM.note(el, 'Marca los hechos de partida. En cada paso, el motor busca la primera regla cuyas condiciones están todas entre los hechos y cuya conclusión aún no lo está, y añade la conclusión como hecho nuevo (en verde). Así, una conclusión puede activar otra regla. Cuando no queda ninguna regla que añada algo, se para. Prueba a marcar «es de día» y «es de noche» a la vez: el motor no sabe que se contradicen, y deduce las dos formas de regar.');
      function reiniciar() { S.hechos = new Set(S.ini); S.disparadas = []; S.nuevo = null; S.fin = false; pintar(); }
      function paso(silencio) {
        if (S.fin) return;
        const i = REGLAS.findIndex(([c, r]) => c.every((x) => S.hechos.has(x)) && !S.hechos.has(r));
        if (i < 0) { S.fin = true; S.nuevo = null; }
        else { S.hechos.add(REGLAS[i][1]); S.disparadas.push(i); S.nuevo = REGLAS[i][1]; }
        if (!silencio) pintar();
      }
      function pintar() {
        hechosEl.innerHTML = `<b>Hechos</b><div class="ei-hechos" data-hechos>${[...S.hechos].map((h) => `<span${h === S.nuevo ? ' data-nuevo' : ''}>${h}</span>`).join('')}</div>`;
        reglasEl.innerHTML = REGLAS.map(([c, r], i) => {
          const est = S.disparadas.includes(i) ? 'disparada' : c.every((x) => S.hechos.has(x)) ? 'lista' : 'no';
          return `<li data-estado="${est}">SI ${c.join(' Y ')} ENTONCES <b>${r}</b>${est === 'disparada' ? ' ✓' : est === 'lista' ? ' (se puede disparar)' : ''}</li>`;
        }).join('');
        ro.innerHTML = `<span>Reglas disparadas <b data-disparadas>${S.disparadas.length}</b></span><span>Estado <b>${S.fin ? 'no se puede deducir nada más' : 'en marcha'}</b></span>`;
      }
      reiniciar();
    },
  },
  // ---------- Lógica difusa ----------
  {
    tab: 'Lógica difusa',
    title: 'Grados de pertenencia: frío, templado y calor',
    init(el, SIM) {
      const C = SIM.col();
      const S = { a: 20, b: 30, t: 28 };
      const row = SIM.row(el);
      SIM.slider(row, { label: 'Temperatura', min: 0, max: 40, step: 0.5, value: S.t, fmt: (v) => `${fmt(v, 1)} °C` }, (v) => { S.t = v; pintar(); });
      SIM.slider(row, { label: '«Calor» empieza en', min: 10, max: 28, step: 1, value: S.a, fmt: (v) => `${v} °C` }, (v) => { S.a = Math.min(v, S.b - 1); pintar(); });
      SIM.slider(row, { label: '«Calor» es total desde', min: 15, max: 40, step: 1, value: S.b, fmt: (v) => `${v} °C` }, (v) => { S.b = Math.max(v, S.a + 1); pintar(); });
      const ro = SIM.readout(el);
      const cv = SIM.canvas(el, 0.42, (ctx, w, h) => dibujar(ctx, w, h));
      cv.cv.setAttribute('role', 'img');
      cv.cv.setAttribute('aria-label', 'Funciones de pertenencia de frío, templado y calor');
      SIM.note(el, '«Calor» vale 0 por debajo de donde empieza, 1 desde donde es total, y sube en línea recta entre medias, como en el tema. «Frío» es su reflejo y «templado» es un triángulo en medio. Una misma temperatura pertenece <b>a la vez</b> a dos conjuntos con distinto grado: eso no es incertidumbre, sabemos la temperatura exacta; es que las palabras no tienen fronteras nítidas.');
      const calor = (t) => (t <= S.a ? 0 : t >= S.b ? 1 : (t - S.a) / (S.b - S.a));
      const frio = (t) => { const a = S.a - (S.b - S.a), b = S.a; return t <= a ? 1 : t >= b ? 0 : (b - t) / (b - a); };
      const templado = (t) => Math.max(0, 1 - Math.abs(t - S.a) / (S.b - S.a));
      const CONJ = [['frío', frio], ['templado', templado], ['calor', calor]];
      function pintar() {
        ro.innerHTML = CONJ.map(([nm, f], i) => `<span style="color:${C.cls[i]}">${nm} <b data-grado="${nm}">${fmt(f(S.t), 2)}</b></span>`).join('');
        cv.redraw();
      }
      function dibujar(ctx, w, h) {
        const L = 34, R = 10, T = 14, B = 24, pw = w - L - R, ph = h - T - B;
        const X = (t) => L + (t / 40) * pw, Y = (v) => T + ph - v * ph;
        ctx.strokeStyle = C.line; ctx.strokeRect(L, T, pw, ph);
        ctx.fillStyle = C.muted; ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'right';
        ctx.fillText('1', L - 4, Y(1) + 4); ctx.fillText('0', L - 4, Y(0));
        ctx.textAlign = 'center';
        for (let t = 0; t <= 40; t += 10) ctx.fillText(`${t} °C`, X(t), h - 6);
        CONJ.forEach(([nm, f], i) => {
          ctx.strokeStyle = C.cls[i]; ctx.lineWidth = 2.5; ctx.beginPath();
          for (let t = 0; t <= 40; t += 0.25) (t ? ctx.lineTo(X(t), Y(f(t))) : ctx.moveTo(X(t), Y(f(t))));
          ctx.stroke();
          const v = f(S.t);
          if (v > 0) { ctx.fillStyle = C.cls[i]; ctx.beginPath(); ctx.arc(X(S.t), Y(v), 5, 0, 7); ctx.fill(); }
        });
        ctx.strokeStyle = C.ink; ctx.setLineDash([4, 4]); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(X(S.t), T); ctx.lineTo(X(S.t), T + ph); ctx.stroke(); ctx.setLineDash([]);
      }
      pintar();
    },
  },
  // ---------- Perceptrón ----------
  {
    tab: 'Perceptrón',
    title: 'Una neurona: el perceptrón y su frontera lineal',
    init(el, SIM) {
      const C = SIM.col();
      const DATOS = {
        and: { nm: 'Y lógico (AND)', p: [[0, 0, 0], [0, 1, 0], [1, 0, 0], [1, 1, 1]] },
        or: { nm: 'O lógico (OR)', p: [[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 1]] },
        xor: { nm: 'O exclusivo (XOR)', p: [[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 0]] },
      };
      const S = { d: 'and', w: [0, 0], b: 0, epocas: 0, eta: 0.5 };
      const row = SIM.row(el);
      SIM.select(row, 'Datos', Object.entries(DATOS).map(([k, v]) => [k, v.nm]), (v) => { S.d = v; reiniciar(); });
      SIM.slider(row, { label: 'Tasa de aprendizaje', min: 0.1, max: 1, step: 0.1, value: S.eta, fmt: (v) => fmt(v, 1) }, (v) => { S.eta = v; });
      const row2 = SIM.row(el);
      SIM.button(row2, '1 época', () => { epoca(); pintar(); }, 'pri');
      SIM.button(row2, 'Entrenar (hasta 50 épocas)', () => { for (let k = 0; k < 50 && errores() > 0; k++) epoca(); pintar(); });
      SIM.button(row2, 'Pesos a cero', () => reiniciar());
      const ro = SIM.readout(el);
      ro.setAttribute('aria-live', 'polite');
      const cv = SIM.canvas(el, 0.7, (ctx, w, h) => dibujar(ctx, w, h));
      cv.cv.style.maxWidth = '460px';
      cv.cv.setAttribute('role', 'img');
      cv.cv.setAttribute('aria-label', 'Los cuatro puntos y la frontera del perceptrón');
      SIM.note(el, 'La neurona calcula w₁·x₁ + w₂·x₂ + b y responde 1 si sale mayor que 0. Esa frontera es siempre una <b>recta</b>. En cada época, por cada punto mal clasificado, la regla del perceptrón mueve los pesos hacia la respuesta correcta: w ← w + η·(objetivo − salida)·x. Con AND y OR encuentra una recta que los separa en pocas épocas. Con XOR no puede: ninguna recta deja los dos puntos naranjas a un lado y los dos azules al otro. Para eso hacen falta varias capas.');
      const sal = (x1, x2) => (S.w[0] * x1 + S.w[1] * x2 + S.b > 0 ? 1 : 0);
      const errores = () => DATOS[S.d].p.filter(([a, b, y]) => sal(a, b) !== y).length;
      function epoca() {
        for (const [a, b, y] of DATOS[S.d].p) {
          const e = y - sal(a, b);
          S.w[0] += S.eta * e * a; S.w[1] += S.eta * e * b; S.b += S.eta * e;
        }
        S.epocas++;
      }
      function reiniciar() { S.w = [0, 0]; S.b = 0; S.epocas = 0; pintar(); }
      function pintar() {
        const e = errores();
        ro.innerHTML = `<span>Épocas <b data-epocas>${S.epocas}</b></span><span>w₁ <b>${fmt(S.w[0], 2)}</b> w₂ <b>${fmt(S.w[1], 2)}</b> b <b>${fmt(S.b, 2)}</b></span>` +
          `<span>Puntos mal clasificados <b data-errores style="color:var(${e ? '--bad' : '--good'})">${e} de 4</b></span>`;
        cv.redraw();
      }
      function dibujar(ctx, w, h) {
        const pad = 40, X = (x) => pad + x * (w - 2 * pad), Y = (y) => h - pad - y * (h - 2 * pad);
        // regiones
        const paso = 8;
        for (let px = 0; px < w; px += paso) for (let py = 0; py < h; py += paso) {
          const x1 = (px + paso / 2 - pad) / (w - 2 * pad), x2 = (h - pad - py - paso / 2) / (h - 2 * pad);
          ctx.fillStyle = sal(x1, x2) ? C.c2 : C.c1; ctx.globalAlpha = 0.12; ctx.fillRect(px, py, paso, paso);
        }
        ctx.globalAlpha = 1;
        // frontera w1 x1 + w2 x2 + b = 0
        if (Math.abs(S.w[1]) > 1e-9 || Math.abs(S.w[0]) > 1e-9) {
          ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.beginPath();
          if (Math.abs(S.w[1]) > 1e-9) { const f = (x) => -(S.w[0] * x + S.b) / S.w[1]; ctx.moveTo(X(-1), Y(f(-1))); ctx.lineTo(X(2), Y(f(2))); }
          else { const x = -S.b / S.w[0]; ctx.moveTo(X(x), Y(-1)); ctx.lineTo(X(x), Y(2)); }
          ctx.stroke();
        }
        ctx.font = '13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = C.muted;
        ctx.fillText('x₁', w / 2, h - 10); ctx.fillText('x₂', 14, h / 2);
        for (const [a, b, y] of DATOS[S.d].p) {
          const ok = sal(a, b) === y;
          ctx.fillStyle = y ? C.c2 : C.c1; ctx.strokeStyle = ok ? C.ink : C.bad; ctx.lineWidth = ok ? 1.5 : 4;
          ctx.beginPath(); ctx.arc(X(a), Y(b), 13, 0, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(y, X(a), Y(b) + 1);
        }
      }
      pintar();
    },
  },
]);
