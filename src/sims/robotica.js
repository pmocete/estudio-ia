// Simuladores del tema 9 de MIA (robótica).
import { registerTopic, addSims } from './registro.js';

const fmt = (x, d = 2) => x.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// ---------- Utilidades exportadas (las usan los tests) ----------

/** Un paso de un robot diferencial. Devuelve [x, y, th]. */
export function pasoDiferencial(x, y, th, vi, vd, L = 0.3, dt = 0.1) {
  const v = (vi + vd) / 2, w = (vd - vi) / L;
  return [x + v * Math.cos(th) * dt, y + v * Math.sin(th) * dt, th + w * dt];
}

/** Radio de giro de un robot diferencial (Infinity si va recto). */
export function radioGiro(vi, vd, L = 0.3) {
  return vi === vd ? Infinity : Math.abs((L / 2) * (vd + vi) / (vd - vi));
}

/** Intensidad de una luz en (lx, ly), saturada en 1. */
export const luzEn = (x, y, lx = 0, ly = 0) => Math.min(1, 0.5 / ((x - lx) ** 2 + (y - ly) ** 2 + 1e-9));

/** Velocidades de las ruedas de un vehículo de Braitenberg. */
export function braitenberg(tipo, si, sd) {
  if (tipo === '2a') return [si, sd];
  if (tipo === '2b') return [sd, si];
  if (tipo === '3a') return [1 - si, 1 - sd];
  return [1 - sd, 1 - si];
}

/** Un paso del filtro de Kalman 1D: corrige (x, P) con la medida z de varianza R. */
export function kalmanCorregir(x, P, z, R) {
  const K = P / (P + R);
  return { x: x + K * (z - x), P: (1 - K) * P, K };
}

// Lógica difusa: tres o cinco conjuntos sobre el error (cm) y sobre el giro (°/s)
const tri = (x, a, b, c) => Math.max(0, Math.min((x - a) / (b - a + 1e-9), (c - x) / (c - b + 1e-9)));
const hIzq = (x, b, c) => clamp((c - x) / (c - b), 0, 1);
const hDer = (x, a, b) => clamp((x - a) / (b - a), 0, 1);
export const DIFUSO = {
  3: {
    entrada: [['izquierda', (e) => hIzq(e, -4, 0)], ['centro', (e) => tri(e, -4, 0, 4)], ['derecha', (e) => hDer(e, 0, 4)]],
    salida: [['izquierda', (g) => tri(g, -90, -60, 0)], ['recto', (g) => tri(g, -30, 0, 30)], ['derecha', (g) => tri(g, 0, 60, 90)]],
  },
  5: {
    entrada: [['muy izq.', (e) => hIzq(e, -6, -3)], ['izquierda', (e) => tri(e, -6, -3, 0)], ['centro', (e) => tri(e, -3, 0, 3)], ['derecha', (e) => tri(e, 0, 3, 6)], ['muy der.', (e) => hDer(e, 3, 6)]],
    salida: [['fuerte izq.', (g) => tri(g, -90, -75, -45)], ['izquierda', (g) => tri(g, -60, -30, 0)], ['recto', (g) => tri(g, -20, 0, 20)], ['derecha', (g) => tri(g, 0, 30, 60)], ['fuerte der.', (g) => tri(g, 45, 75, 90)]],
  },
};
/** Controlador difuso: devuelve {giro, mu, agregado (361 valores de -90 a 90)}. */
export function difuso(e, n = 3) {
  const D = DIFUSO[n];
  const mu = D.entrada.map(([, f]) => f(e));
  const agregado = new Float64Array(361);
  let num = 0, den = 0;
  for (let i = 0; i <= 360; i++) {
    const g = -90 + i * 0.5;
    let v = 0;
    D.salida.forEach(([, f], k) => { v = Math.max(v, Math.min(mu[k], f(g))); });
    agregado[i] = v; num += g * v; den += v;
  }
  const giro = den ? num / den : 0;
  return { giro: Math.abs(giro) < 1e-9 ? 0 : giro, mu, agregado };
}

// ---------- Dibujo ----------

function robotDibujo(ctx, C, x, y, th, r, color) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(th);
  ctx.fillStyle = color; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
  ctx.fillStyle = C.ink; ctx.fillRect(-r * 0.5, -r - 2, r, 4); ctx.fillRect(-r * 0.5, r - 2, r, 4);
  ctx.beginPath(); ctx.moveTo(r, 0); ctx.lineTo(r * 0.3, -r * 0.4); ctx.lineTo(r * 0.3, r * 0.4); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function rotulo(ctx, C, t, x, y, al = 'left') {
  ctx.fillStyle = C.muted; ctx.font = '600 12px system-ui, sans-serif'; ctx.textAlign = al; ctx.textBaseline = 'alphabetic'; ctx.fillText(t, x, y);
}

// ---------- 0. Sensores de distancia ----------

const PAREDES = [
  [0, 0, 10, 0], [10, 0, 10, 7], [10, 7, 0, 7], [0, 7, 0, 0],
  [3, 0, 3, 2.5], [6, 4.5, 10, 4.5], [1.5, 5, 3.5, 5], [7, 1.5, 8, 2.5],
];
function rayo(x, y, a, max = 8) {
  const dx = Math.cos(a), dy = Math.sin(a);
  let mejor = max;
  for (const [x1, y1, x2, y2] of PAREDES) {
    const ex = x2 - x1, ey = y2 - y1, den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((x1 - x) * ey - (y1 - y) * ex) / den, u = ((x1 - x) * dy - (y1 - y) * dx) / den;
    if (t > 0 && u >= 0 && u <= 1) mejor = Math.min(mejor, t);
  }
  return mejor;
}

registerTopic({
  id: 'robotica',
  simTab: 'Sensores de distancia',
  simTitle: 'Lo que «ve» un robot con sensores de distancia',
  initSim(el, SIM) {
    const C = SIM.col();
    const S = { x: 1.5, y: 1.2, th: 0.6, modo: 'lidar', ruido: 0.05, n: 90 };
    const row = SIM.row(el);
    SIM.select(row, 'Sensor', [['lidar', 'LIDAR: muchos rayos finos'], ['us', 'Ultrasonidos: 5 conos anchos']], (v) => { S.modo = v; pintar(); });
    SIM.slider(row, { label: 'Ruido de cada medida', min: 0, max: 0.3, step: 0.01, value: S.ruido, fmt: (v) => `±${Math.round(v * 100)} cm` }, (v) => { S.ruido = v; pintar(); });
    SIM.slider(row, { label: 'Orientación', min: -180, max: 180, value: 34, fmt: (v) => `${v}°` }, (v) => { S.th = (v * Math.PI) / 180; pintar(); });
    const ro = SIM.readout(el);
    let medidas = [];
    const cv = SIM.canvas(el, 0.62, (ctx, w, h) => {
      const e = Math.min(w / 10.4, h / 7.4), ox = (w - 10 * e) / 2, oy = (h - 7 * e) / 2;
      const P = (x, y) => [ox + x * e, oy + y * e];
      // lo que mide: puntos y conos
      medidas.forEach((m) => {
        const [x0, y0] = P(S.x, S.y);
        if (S.modo === 'us') {
          ctx.fillStyle = C.c1; ctx.globalAlpha = 0.16;
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.arc(x0, y0, m.d * e, m.a - 0.26, m.a + 0.26); ctx.closePath(); ctx.fill();
          ctx.globalAlpha = 1; ctx.strokeStyle = C.c1; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(x0, y0, m.d * e, m.a - 0.26, m.a + 0.26); ctx.stroke();
        } else {
          ctx.strokeStyle = C.c1; ctx.globalAlpha = 0.18; ctx.lineWidth = 1;
          const [x1, y1] = P(S.x + m.d * Math.cos(m.a), S.y + m.d * Math.sin(m.a));
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.globalAlpha = 1;
          ctx.fillStyle = C.c2; ctx.beginPath(); ctx.arc(x1, y1, 2.4, 0, 2 * Math.PI); ctx.fill();
        }
      });
      ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.lineCap = 'round';
      PAREDES.forEach(([a, b, c, d]) => { const p = P(a, b), q = P(c, d); ctx.beginPath(); ctx.moveTo(...p); ctx.lineTo(...q); ctx.stroke(); });
      robotDibujo(ctx, C, ...P(S.x, S.y), S.th, 0.28 * e, C.acc);
    });
    cv.cv.setAttribute('role', 'img');
    cv.cv.setAttribute('aria-label', 'Plano de una habitación con paredes, el robot y los puntos que detecta su sensor');
    cv.cv.style.cursor = 'crosshair';
    const mover = (e) => {
      const [px, py] = cv.pos(e), k = Math.min(cv.w / 10.4, cv.h / 7.4);
      const x = (px - (cv.w - 10 * k) / 2) / k, y = (py - (cv.h - 7 * k) / 2) / k;
      if (x > 0.2 && x < 9.8 && y > 0.2 && y < 6.8) { S.x = x; S.y = y; pintar(); }
    };
    cv.cv.addEventListener('click', mover);
    cv.cv.addEventListener('pointermove', (e) => { if (e.buttons) mover(e); });
    SIM.note(el, 'Haz clic o arrastra para mover el robot. Un <b>LIDAR</b> lanza muchos rayos láser finos y mide cuánto tarda cada uno en volver: dibuja el contorno de la habitación con detalle. Un sensor de <b>ultrasonidos</b> emite un cono ancho (aquí, de 30°) y solo dice la distancia al objeto <b>más cercano</b> dentro del cono, sin decir dónde está: por eso ve las paredes más cerca de lo que están en el centro del cono y se le escapan los huecos estrechos. Sube el ruido: cada medida sale distinta, y un solo valor no es fiable.');
    function pintar() {
      const r = SIM.rng(Math.round(S.x * 100 + S.y * 7 + S.th * 13 + 1000));
      medidas = [];
      if (S.modo === 'lidar') {
        for (let i = 0; i < S.n; i++) { const a = S.th + (i / S.n) * 2 * Math.PI; medidas.push({ a, d: Math.max(0.05, rayo(S.x, S.y, a) + S.ruido * SIM.gauss(r)) }); }
      } else {
        for (let i = -2; i <= 2; i++) {
          const a = S.th + i * 0.7;
          let d = 8; for (let j = -6; j <= 6; j++) d = Math.min(d, rayo(S.x, S.y, a + (j / 6) * 0.26));
          medidas.push({ a, d: Math.max(0.05, d + S.ruido * SIM.gauss(r)) });
        }
      }
      const frontal = S.modo === 'lidar' ? medidas[0].d : medidas[2].d;
      ro.innerHTML = `<span>Medidas <b data-medidas>${medidas.length}</b></span><span>Distancia al frente <b data-frontal>${fmt(frontal)} m</b></span><span>Distancia real al frente <b>${fmt(rayo(S.x, S.y, S.th))} m</b></span>`;
      cv.redraw();
    }
    pintar();
  },
});

addSims('robotica', [
  // ---------- 1. Cinemática diferencial y odometría ----------
  {
    tab: 'Ruedas y odometría',
    title: 'Robot diferencial: dos ruedas y un error que se acumula',
    init(el, SIM) {
      const C = SIM.col();
      const S = { vi: 0.4, vd: 0.6, des: 0.02, ruido: 0.03, t: 0 };
      let real, est;
      const row = SIM.row(el);
      const sI = SIM.slider(row, { label: 'Rueda izquierda', min: -1, max: 1, step: 0.05, value: S.vi, fmt: (v) => `${fmt(v)} m/s` }, (v) => { S.vi = v; reiniciar(); });
      const sD = SIM.slider(row, { label: 'Rueda derecha', min: -1, max: 1, step: 0.05, value: S.vd, fmt: (v) => `${fmt(v)} m/s` }, (v) => { S.vd = v; reiniciar(); });
      const row2 = SIM.row(el);
      SIM.slider(row2, { label: 'Rueda derecha más pequeña', min: 0, max: 0.06, step: 0.005, value: S.des, fmt: (v) => `${fmt(v * 100, 1)} %` }, (v) => { S.des = v; reiniciar(); });
      SIM.slider(row2, { label: 'Patinazos', min: 0, max: 0.1, step: 0.01, value: S.ruido, fmt: (v) => `±${Math.round(v * 100)} %` }, (v) => { S.ruido = v; reiniciar(); });
      const row3 = SIM.row(el);
      SIM.button(row3, 'Recto', () => { sI.set(0.5); sD.set(0.5); S.vi = S.vd = 0.5; reiniciar(); });
      SIM.button(row3, 'Girar sobre sí mismo', () => { sI.set(-0.3); sD.set(0.3); S.vi = -0.3; S.vd = 0.3; reiniciar(); });
      SIM.button(row3, 'Avanzar 10 s', () => { avanzar(100); }, 'pri');
      SIM.button(row3, 'Reiniciar', () => reiniciar());
      const ro = SIM.readout(el);
      const cv = SIM.canvas(el, 0.55, (ctx, w, h) => {
        const e = Math.min(w, h) / 6, ox = w / 2, oy = h / 2;
        const P = ([x, y]) => [ox + x * e, oy - y * e];
        ctx.strokeStyle = C.line; ctx.lineWidth = 1;
        for (let i = -6; i <= 6; i++) { ctx.beginPath(); ctx.moveTo(...P([i, -4])); ctx.lineTo(...P([i, 4])); ctx.moveTo(...P([-6, i])); ctx.lineTo(...P([6, i])); ctx.stroke(); }
        for (const [tray, col, dash] of [[est, C.c1, [6, 4]], [real, C.c2, []]]) {
          ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.setLineDash(dash); ctx.beginPath();
          tray.forEach((p, i) => (i ? ctx.lineTo(...P(p)) : ctx.moveTo(...P(p)))); ctx.stroke();
        }
        ctx.setLineDash([]);
        const a = est[est.length - 1], b = real[real.length - 1];
        robotDibujo(ctx, C, ...P(a), -a[2], 0.15 * e, C.c1);
        robotDibujo(ctx, C, ...P(b), -b[2], 0.15 * e, C.c2);
        ctx.font = '600 12px system-ui'; ctx.textAlign = 'left';
        ctx.fillStyle = C.c1; ctx.fillText('- - lo que cree (odometría)', 8, 16);
        ctx.fillStyle = C.c2; ctx.fillText('—— por donde va de verdad', 8, 32);
      });
      cv.cv.setAttribute('role', 'img');
      cv.cv.setAttribute('aria-label', 'Trayectoria real del robot y trayectoria que estima con la odometría');
      SIM.note(el, 'Un robot <b>diferencial</b> no tiene volante: gira haciendo que una rueda vaya más rápida que la otra. Si van igual, va recto; si van opuestas, gira sobre sí mismo. La <b>odometría</b> calcula dónde está sumando lo que han girado las ruedas. Pero si una rueda es un poco más pequeña o patina, el error de cada paso se <b>suma</b> a los anteriores, y lo que cree (discontinua) se separa cada vez más de la realidad. Por eso un robot necesita también sensores externos para corregirse.');
      function reiniciar() {
        S.t = 0; real = [[0, 0, 0]]; est = [[0, 0, 0]]; S.r = SIM.rng(4); pintar();
      }
      function avanzar(n) {
        for (let i = 0; i < n && S.t < 600; i++) {
          est.push(pasoDiferencial(...est[est.length - 1], S.vi, S.vd));
          const ri = S.vi * (1 + S.ruido * SIM.gauss(S.r)), rd = S.vd * (1 - S.des) * (1 + S.ruido * SIM.gauss(S.r));
          real.push(pasoDiferencial(...real[real.length - 1], ri, rd));
          S.t++;
        }
        pintar();
      }
      function pintar() {
        const a = est[est.length - 1], b = real[real.length - 1];
        const R = radioGiro(S.vi, S.vd);
        ro.innerHTML = `<span>Tiempo <b>${fmt(S.t / 10, 0)} s</b></span><span>Radio de giro <b data-radio>${R === Infinity ? 'recto' : fmt(R) + ' m'}</b></span><span>Error de posición <b data-error>${fmt(Math.hypot(a[0] - b[0], a[1] - b[1]))} m</b></span>`;
        cv.redraw();
      }
      reiniciar();
    },
  },

  // ---------- 2. Vehículos de Braitenberg ----------
  {
    tab: 'Braitenberg',
    title: 'Vehículos de Braitenberg: dos sensores, dos ruedas y nada más',
    init(el, SIM) {
      const C = SIM.col();
      const S = { tipo: '3a', luz: [5, 3.5], play: false, rob: null, rastro: [] };
      const row = SIM.row(el);
      SIM.select(row, 'Vehículo', [['2a', '2a · directo, excitatorio (miedo)'], ['2b', '2b · cruzado, excitatorio (agresión)'], ['3a', '3a · directo, inhibitorio (amor)'], ['3b', '3b · cruzado, inhibitorio (explorador)']], (v) => { S.tipo = v; reiniciar(); }).value = '3a';
      const row2 = SIM.row(el);
      const bPlay = SIM.button(row2, 'Pausa', () => { S.play = !S.play; bPlay.textContent = S.play ? 'Pausa' : 'Reproducir'; if (S.play) bucle(); }, 'pri');
      SIM.button(row2, 'Avanzar 20 s', () => { for (let i = 0; i < 200; i++) paso(); pintar(); });
      SIM.button(row2, 'Reiniciar', () => reiniciar());
      const ro = SIM.readout(el);
      const cv = SIM.canvas(el, 0.55, (ctx, w, h) => {
        const e = Math.min(w / 10, h / 7);
        const P = (x, y) => [x * e, y * e];
        const g = ctx.createRadialGradient(...P(...S.luz), 0, ...P(...S.luz), 2.2 * e);
        g.addColorStop(0, 'rgba(255,214,90,0.75)'); g.addColorStop(1, 'rgba(255,214,90,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(...P(...S.luz), 2.2 * e, 0, 2 * Math.PI); ctx.fill();
        ctx.fillStyle = '#f5c542'; ctx.beginPath(); ctx.arc(...P(...S.luz), 0.15 * e, 0, 2 * Math.PI); ctx.fill();
        ctx.fillStyle = C.c1;
        S.rastro.forEach(([x, y], i) => { ctx.globalAlpha = 0.1 + (0.6 * i) / S.rastro.length; ctx.beginPath(); ctx.arc(...P(x, y), 1.8, 0, 2 * Math.PI); ctx.fill(); });
        ctx.globalAlpha = 1;
        const [x, y, th] = S.rob;
        // sensores
        for (const s of [0.8, -0.8]) { ctx.fillStyle = C.c2; ctx.beginPath(); ctx.arc(...P(x + 0.25 * Math.cos(th + s), y + 0.25 * Math.sin(th + s)), 3.5, 0, 2 * Math.PI); ctx.fill(); }
        robotDibujo(ctx, C, ...P(x, y), th, 0.2 * e, C.c1);
      });
      cv.cv.setAttribute('role', 'img');
      cv.cv.setAttribute('aria-label', 'Un vehículo de Braitenberg y su rastro alrededor de una luz');
      cv.cv.style.cursor = 'crosshair';
      cv.cv.addEventListener('click', (ev) => { const [px, py] = cv.pos(ev), e = Math.min(cv.w / 10, cv.h / 7); S.luz = [px / e, py / e]; pintar(); });
      SIM.note(el, 'Haz clic para mover la luz. Cada sensor está conectado a una rueda, sin programa ni memoria. <b>Excitatorio</b>: más luz, rueda más rápida. <b>Inhibitorio</b>: más luz, rueda más lenta. <b>Directo</b>: sensor y rueda del mismo lado; <b>cruzado</b>: de lados opuestos. El 2a huye de la luz (más luz a la izquierda, la rueda izquierda corre más y gira a la derecha). El 2b va a por ella a toda velocidad. El 3a gira hacia ella y se para delante. El 3b la rodea y se va, cada vez más rápido. El mundo es un toro: lo que sale por un borde entra por el opuesto. Desde fuera parece que el vehículo «tiene miedo» o «ama» la luz, pero son dos cables.');
      function reiniciar() { S.rob = [1.2, 1.2, 0.3]; S.rastro = []; S.t = 0; pintar(); }
      function paso() {
        let [x, y, th] = S.rob;
        const si = luzEn(x + 0.25 * Math.cos(th + 0.8), y + 0.25 * Math.sin(th + 0.8), ...S.luz);
        const sd = luzEn(x + 0.25 * Math.cos(th - 0.8), y + 0.25 * Math.sin(th - 0.8), ...S.luz);
        // en pantalla, y crece hacia abajo: la rueda «izquierda» del robot es la de ángulo negativo
        const [mi, md] = braitenberg(S.tipo, sd, si);
        const v = (mi + md) / 2, w = (mi - md) / 0.1;
        x += v * Math.cos(th) * 0.1; y += v * Math.sin(th) * 0.1; th += w * 0.1 * 0.3;
        x = (x + 10) % 10; y = (y + 7) % 7;
        S.rob = [x, y, th]; S.v = v; S.t++;
        if (S.t % 2 === 0) { S.rastro.push([x, y]); if (S.rastro.length > 250) S.rastro.shift(); }
      }
      function bucle() { if (!S.play) return; paso(); paso(); pintar(); requestAnimationFrame(bucle); }
      function pintar() {
        const [x, y] = S.rob;
        ro.innerHTML = `<span>Distancia a la luz <b data-dist>${fmt(Math.hypot(x - S.luz[0], y - S.luz[1]))} m</b></span><span>Velocidad <b data-vel>${fmt(S.v ?? 0)}</b></span>`;
        cv.redraw();
      }
      reiniciar();
      const obs = new IntersectionObserver((ents) => { ents.forEach((en) => { if (en.isIntersecting && !S.visto) { S.visto = true; S.play = true; bucle(); } }); });
      obs.observe(el);
    },
  },

  // ---------- 3. Seguidor de línea: todo o nada, P y PD ----------
  {
    tab: 'Seguidor de línea',
    title: 'Seguir una línea: todo o nada, P y PD',
    init(el, SIM) {
      const C = SIM.col();
      const S = { modo: 'pd', kp: 8, kd: 4 };
      let tray, errores;
      const row = SIM.row(el);
      SIM.select(row, 'Controlador', [['tn', 'Todo o nada'], ['p', 'Proporcional (P)'], ['pd', 'Proporcional-derivativo (PD)']], (v) => { S.modo = v; simular(); }).value = 'pd';
      SIM.slider(row, { label: 'Kp', min: 0, max: 20, step: 0.5, value: S.kp, fmt: (v) => fmt(v, 1) }, (v) => { S.kp = v; simular(); });
      SIM.slider(row, { label: 'Kd', min: 0, max: 10, step: 0.5, value: S.kd, fmt: (v) => fmt(v, 1) }, (v) => { S.kd = v; simular(); });
      const ro = SIM.readout(el);
      const pista = (x) => (x < 4 ? 0 : x < 8 ? 0.6 * Math.sin(((x - 4) * Math.PI) / 4) : 0);
      const cv = SIM.canvas(el, 0.6, (ctx, w, h) => {
        const h1 = h * 0.58, ex = w / 12, ey = h1 / 2.2, oy = h1 / 2;
        const P = (x, y) => [x * ex, oy - y * ey];
        ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.beginPath();
        for (let x = 0; x <= 12; x += 0.05) (x ? ctx.lineTo(...P(x, pista(x))) : ctx.moveTo(...P(x, pista(x)))); ctx.stroke();
        ctx.strokeStyle = C.c2; ctx.lineWidth = 2.5; ctx.beginPath();
        tray.forEach(([x, y], i) => (i ? ctx.lineTo(...P(x, y)) : ctx.moveTo(...P(x, y)))); ctx.stroke();
        const ult = tray[tray.length - 1];
        robotDibujo(ctx, C, ...P(ult[0], ult[1]), -ult[2], 9, C.c2);
        // gráfico del error
        const y0 = h1 + 14, hh = h - y0 - 6, n = errores.length;
        rotulo(ctx, C, 'Error (distancia a la línea) a lo largo del tiempo', 0, y0 + 2);
        ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, y0 + 8 + hh / 2); ctx.lineTo(w, y0 + 8 + hh / 2); ctx.stroke();
        ctx.strokeStyle = C.c1; ctx.lineWidth = 2; ctx.beginPath();
        errores.forEach((e, i) => { const px = (i / (n - 1)) * w, py = y0 + 8 + hh / 2 - clamp(e, -0.8, 0.8) * (hh / 2 - 4) / 0.8; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
        ctx.stroke();
      });
      cv.cv.setAttribute('role', 'img');
      cv.cv.setAttribute('aria-label', 'Recorrido del robot sobre una línea con una curva y gráfico del error');
      SIM.note(el, 'El robot empieza 40 cm por encima de la línea, que tiene una curva en medio. <b>Todo o nada</b>: gira al máximo hacia la línea según de qué lado esté; nunca se asienta y va en zigzag. <b>P</b>: gira en proporción al error (Kp × error); el giro cambia el rumbo y el rumbo tarda en cambiar la posición, así que llega a la línea todavía inclinado y se pasa al otro lado: oscila con cualquier Kp (bajo, despacio; alto, deprisa) y nunca se asienta. <b>PD</b> añade Kd × (lo rápido que cambia el error): frena el giro cuando se acerca a la línea, como quien suelta el volante antes de llegar. Prueba Kd = 0 y súbelo poco a poco.');
      function simular() {
        let x = 0, y = 0.4, th = 0, eAnt = 0.4;
        const dt = 0.05, v = 0.5;
        tray = [[x, y, th]]; errores = [];
        for (let i = 0; i < 480; i++) {
          const e = y - pista(x);
          let w;
          if (S.modo === 'tn') w = e > 0 ? -2 : 2;
          else if (S.modo === 'p') w = -S.kp * e;
          else w = -S.kp * e - S.kd * (e - eAnt) / dt;
          w = clamp(w, -2, 2); eAnt = e;
          th += w * dt; x += v * Math.cos(th) * dt; y += v * Math.sin(th) * dt;
          tray.push([x, y, th]); errores.push(e);
        }
        const medio = errores.reduce((s, e) => s + Math.abs(e), 0) / errores.length;
        ro.innerHTML = `<span>Error medio <b data-error-medio>${fmt(medio, 3)} m</b></span><span>Peor error tras la curva <b>${fmt(Math.max(...errores.slice(-60).map(Math.abs)), 3)} m</b></span>`;
        cv.redraw();
      }
      simular();
    },
  },

  // ---------- 4. Máquina de estados: salir del laberinto ----------
  {
    tab: 'Máquina de estados',
    title: 'Máquina de estados: salir de un laberinto siguiendo la pared',
    init(el, SIM) {
      const C = SIM.col();
      const LAB = ['#########', '#S..#...#', '#.#.#.#.#', '#.#...#.#', '#.#####.#', '#...#...#', '###.#.#.#', '#.....#.E', '#########'];
      const DIRS = [[-1, 0], [0, 1], [1, 0], [0, -1]];
      const libre = (f, c) => LAB[f][c] !== '#';
      const S = { d0: 2 };
      let M;
      const row = SIM.row(el);
      SIM.select(row, 'Empieza mirando al', [['2', 'sur (tiene la pared exterior a la derecha)'], ['1', 'este (la pared de la derecha es una isla)']], (v) => { S.d0 = +v; reiniciar(); });
      const row2 = SIM.row(el);
      SIM.button(row2, 'Un paso', () => { paso(); pintar(); }, 'pri');
      SIM.button(row2, 'Hasta el final', () => { for (let i = 0; i < 120 && M.estado !== 'META'; i++) paso(); pintar(); });
      SIM.button(row2, 'Reiniciar', () => reiniciar());
      const ro = SIM.readout(el);
      const cv = SIM.canvas(el, 0.5, (ctx, w, h) => {
        const c = Math.min((w * 0.5) / 9, h / 9);
        for (let f = 0; f < 9; f++) for (let k = 0; k < 9; k++) {
          ctx.fillStyle = LAB[f][k] === '#' ? C.muted : LAB[f][k] === 'E' ? C.good : C.mist;
          ctx.fillRect(k * c, f * c, c - 1, c - 1);
          if (M.visit.has(f * 9 + k) && LAB[f][k] !== '#') { ctx.fillStyle = C.c1; ctx.globalAlpha = 0.25; ctx.fillRect(k * c, f * c, c - 1, c - 1); ctx.globalAlpha = 1; }
        }
        robotDibujo(ctx, C, (M.c + 0.5) * c, (M.f + 0.5) * c, Math.atan2(DIRS[M.d][0], DIRS[M.d][1]), c * 0.32, C.acc);
        // diagrama de estados
        const x0 = 9 * c + 30, bw = Math.min(170, w - x0 - 10), bh = 40;
        const cajas = [['BUSCAR_PARED', 'Buscar pared', 10], ['SEGUIR_PARED', 'Seguir pared', 10 + (h - 20 - bh) / 2], ['META', 'Meta', h - 10 - bh]];
        ctx.strokeStyle = C.muted; ctx.lineWidth = 1.5;
        for (let i = 0; i < 2; i++) { const xa = x0 + bw / 2, ya = cajas[i][2] + bh, yb = cajas[i + 1][2]; ctx.beginPath(); ctx.moveTo(xa, ya); ctx.lineTo(xa, yb - 4); ctx.stroke(); ctx.beginPath(); ctx.moveTo(xa - 5, yb - 10); ctx.lineTo(xa, yb - 3); ctx.lineTo(xa + 5, yb - 10); ctx.stroke(); }
        ctx.fillStyle = C.muted; ctx.font = '11px system-ui'; ctx.textAlign = 'left';
        ctx.fillText('pared a la derecha', x0 + bw / 2 + 8, (cajas[0][2] + bh + cajas[1][2]) / 2 + 4);
        ctx.fillText('llega a la salida', x0 + bw / 2 + 8, (cajas[1][2] + bh + cajas[2][2]) / 2 + 4);
        cajas.forEach(([id, t, y]) => {
          const act = M.estado === id;
          ctx.fillStyle = act ? C.acc : C.bg; ctx.strokeStyle = act ? C.acc : C.line; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.roundRect(x0, y, bw, bh, 10); ctx.fill(); ctx.stroke();
          ctx.fillStyle = act ? '#fff' : C.ink; ctx.font = '700 13px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, x0 + bw / 2, y + bh / 2);
        });
        ctx.textBaseline = 'alphabetic';
      });
      cv.cv.setAttribute('role', 'img');
      cv.cv.setAttribute('aria-label', 'Laberinto con el robot y diagrama de la máquina de estados con el estado actual resaltado');
      SIM.note(el, 'La máquina tiene tres <b>estados</b>. En <b>Buscar pared</b> avanza hasta tener una pared a la derecha. En <b>Seguir pared</b> aplica la regla de la mano derecha: si la pared de la derecha se acaba, gira a la derecha; si hay hueco delante, avanza; si no, gira a la izquierda. Ante el mismo pasillo, el robot hace cosas distintas según el estado en que esté: eso es lo que añade una máquina de estados a un robot puramente reactivo. Elige empezar mirando al este: la pared que encuentra a su derecha es una <b>isla</b> en medio del laberinto, y la rodea para siempre sin llegar a la salida.');
      function reiniciar() { M = { f: 1, c: 1, d: S.d0, estado: 'BUSCAR_PARED', pasos: 0, visit: new Set([10]) }; pintar(); }
      function paso() {
        if (M.estado === 'META') return;
        const der = (M.d + 1) % 4;
        const pDer = !libre(M.f + DIRS[der][0], M.c + DIRS[der][1]);
        const pDel = !libre(M.f + DIRS[M.d][0], M.c + DIRS[M.d][1]);
        const avanza = () => { M.f += DIRS[M.d][0]; M.c += DIRS[M.d][1]; };
        if (M.estado === 'BUSCAR_PARED') {
          if (pDer) M.estado = 'SEGUIR_PARED';
          else if (pDel) M.d = (M.d + 3) % 4;
          else avanza();
        } else if (!pDer) { M.d = der; avanza(); } else if (!pDel) avanza(); else M.d = (M.d + 3) % 4;
        M.pasos++; M.visit.add(M.f * 9 + M.c);
        if (LAB[M.f][M.c] === 'E') M.estado = 'META';
      }
      function pintar() {
        ro.innerHTML = `<span>Estado <b data-estado>${M.estado}</b></span><span>Pasos <b data-pasos>${M.pasos}</b></span><span>Casillas visitadas <b>${M.visit.size}</b></span>`;
        cv.redraw();
      }
      reiniciar();
    },
  },

  // ---------- 5. Filtro de Kalman 1D ----------
  {
    tab: 'Filtro de Kalman',
    title: 'Filtro de Kalman: predecir, medir y corregir',
    init(el, SIM) {
      const C = SIM.col();
      const S = { Q: 0.04, R: 0.25 };
      let K;
      const row = SIM.row(el);
      SIM.slider(row, { label: 'Ruido del movimiento (Q)', min: 0.01, max: 0.5, step: 0.01, value: S.Q, fmt: (v) => `±${fmt(Math.sqrt(v))} m` }, (v) => { S.Q = v; });
      SIM.slider(row, { label: 'Ruido del sensor (R)', min: 0.01, max: 1, step: 0.01, value: S.R, fmt: (v) => `±${fmt(Math.sqrt(v))} m` }, (v) => { S.R = v; });
      const row2 = SIM.row(el);
      SIM.button(row2, 'Moverse 1 m (predecir)', () => mover(), 'pri');
      SIM.button(row2, 'Medir (corregir)', () => medir());
      SIM.button(row2, 'Reiniciar', () => reiniciar());
      const ro = SIM.readout(el);
      const gauss = (x, m, v) => Math.exp(-((x - m) ** 2) / (2 * v)) / Math.sqrt(2 * Math.PI * v);
      const cv = SIM.canvas(el, 0.45, (ctx, w, h) => {
        const x0 = Math.max(-1, K.x - 4), x1 = x0 + 10, sx = (x) => ((x - x0) / (x1 - x0)) * w, base = h - 26;
        const curvas = [];
        if (K.prior) curvas.push([K.prior.x, K.prior.P, C.muted, 'antes de medir']);
        if (K.z !== null) curvas.push([K.z, S.Rm, C.c2, 'medida']);
        curvas.push([K.x, K.P, C.c1, 'lo que cree']);
        const ymax = Math.max(...curvas.map(([, v]) => gauss(0, 0, v)));
        curvas.forEach(([m, v, col]) => {
          ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 2.5; ctx.beginPath();
          for (let i = 0; i <= 300; i++) { const x = x0 + (i / 300) * (x1 - x0), y = base - (gauss(x, m, v) / ymax) * (base - 20); i ? ctx.lineTo(sx(x), y) : ctx.moveTo(sx(x), y); }
          ctx.stroke(); ctx.globalAlpha = 0.12; ctx.lineTo(sx(x1), base); ctx.lineTo(sx(x0), base); ctx.fill(); ctx.globalAlpha = 1;
        });
        ctx.strokeStyle = C.ink; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, base); ctx.lineTo(w, base); ctx.stroke();
        ctx.fillStyle = C.muted; ctx.font = '11px system-ui'; ctx.textAlign = 'center';
        for (let m = Math.ceil(x0); m <= x1; m++) ctx.fillText(`${m} m`, sx(m), base + 14);
        ctx.fillStyle = C.bad; ctx.beginPath(); ctx.moveTo(sx(K.real), base - 2); ctx.lineTo(sx(K.real) - 6, base - 14); ctx.lineTo(sx(K.real) + 6, base - 14); ctx.closePath(); ctx.fill();
        let ly = 16; ctx.textAlign = 'left'; ctx.font = '600 12px system-ui';
        curvas.concat([[0, 0, C.bad, 'posición real (▼)']]).forEach(([, , col, t]) => { ctx.fillStyle = col; ctx.fillText(t, 8, ly); ly += 16; });
      });
      cv.cv.setAttribute('role', 'img');
      cv.cv.setAttribute('aria-label', 'Campanas de probabilidad de la posición antes de medir, de la medida y de la estimación final');
      SIM.note(el, 'Lo que el robot cree sobre su posición es una <b>campana</b>: el centro es la mejor estimación y la anchura, la duda. Al <b>moverse</b>, la campana se desplaza y se <b>ensancha</b> (cada movimiento añade incertidumbre). Al <b>medir</b>, combina la predicción con la medida en una campana más estrecha que las dos. La <b>ganancia K</b> dice en quién confía más: si el sensor es malo (R alto), K es pequeña y apenas se mueve hacia la medida; si lo que dudaba era la predicción, K es grande. Muévete varias veces sin medir y mira cómo crece la duda.');
      function reiniciar() { K = { x: 0, P: 0.01, real: 0, z: null, prior: null, k: null, r: SIM.rng(3) }; pintar(); }
      function mover() {
        K.real += 1 + Math.sqrt(S.Q) * SIM.gauss(K.r);
        K.x += 1; K.P += S.Q; K.z = null; K.prior = null; K.k = null; pintar();
      }
      function medir() {
        const z = K.real + Math.sqrt(S.R) * SIM.gauss(K.r);
        K.prior = { x: K.x, P: K.P }; S.Rm = S.R;
        const o = kalmanCorregir(K.x, K.P, z, S.R);
        K.x = o.x; K.P = o.P; K.z = z; K.k = o.K; pintar();
      }
      function pintar() {
        ro.innerHTML = `<span>Estimación <b data-x>${fmt(K.x)} m</b></span><span>Duda <b data-sigma>±${fmt(Math.sqrt(K.P))} m</b></span><span>Ganancia K <b data-k>${K.k === null ? '—' : fmt(K.k)}</b></span><span>Real <b>${fmt(K.real)} m</b></span>`;
        cv.redraw();
      }
      reiniciar();
    },
  },

  // ---------- 6. Filtro de partículas ----------
  {
    tab: 'Filtro de partículas',
    title: 'Localización de Monte Carlo: seiscientas hipótesis sobre dónde estoy',
    init(el, SIM) {
      const C = SIM.col();
      const PUERTAS = [1, 3, 7], N = 600;
      const hayPuerta = (x) => PUERTAS.some((p) => Math.abs(x - p) < 0.5);
      let F;
      const row = SIM.row(el);
      SIM.button(row, 'Medir y remuestrear', () => { medir(); pintar(); }, 'pri');
      SIM.button(row, 'Moverse 1 m', () => { mover(); pintar(); });
      SIM.button(row, 'Paso completo', () => { if (F.fase === 'medir') medir(); else { mover(); medir(); } pintar(); });
      SIM.button(row, 'Reiniciar', () => reiniciar());
      const ro = SIM.readout(el);
      const cv = SIM.canvas(el, 0.42, (ctx, w, h) => {
        const sx = (x) => 10 + (x / 10) * (w - 20), base = h - 40;
        // pasillo y puertas
        ctx.fillStyle = C.mist; ctx.fillRect(sx(0), base, sx(10) - sx(0), 14);
        PUERTAS.forEach((p) => { ctx.fillStyle = C.c4; ctx.fillRect(sx(p - 0.5), base - 2, sx(p + 0.5) - sx(p - 0.5), 18); });
        ctx.fillStyle = C.muted; ctx.font = '11px system-ui'; ctx.textAlign = 'center';
        for (let m = 0; m <= 10; m++) ctx.fillText(String(m), sx(m), base + 30);
        // histograma de partículas
        const bins = new Array(50).fill(0); F.p.forEach((x) => { bins[clamp(Math.floor(x * 5), 0, 49)]++; });
        const mx = Math.max(...bins), bw = (sx(10) - sx(0)) / 50;
        bins.forEach((b, i) => { ctx.fillStyle = C.c1; ctx.fillRect(sx(0) + i * bw + 1, base - 6 - (b / mx) * (base - 30), bw - 2, (b / mx) * (base - 30)); });
        robotDibujo(ctx, C, sx(F.real), base + 7, 0, 9, C.acc);
        rotulo(ctx, C, `Partículas (hipótesis) por zona del pasillo · el robot ve: ${F.ultima ?? '—'}`, 10, 14);
      });
      cv.cv.setAttribute('role', 'img');
      cv.cv.setAttribute('aria-label', 'Histograma de partículas a lo largo de un pasillo con tres puertas y el robot');
      SIM.note(el, 'El robot no sabe dónde está: empieza con 600 <b>partículas</b>, cada una una hipótesis de posición, repartidas por todo el pasillo. Su sensor solo dice «puerta» o «pared» (y acierta el 90 % de las veces). <b>Medir</b>: cada partícula recibe un peso según lo bien que explica lo que ve el robot, y se <b>remuestrean</b>: sobreviven, repetidas, las de más peso. <b>Moverse</b>: todas avanzan 1 m con algo de ruido. Tras la primera medida hay tres montañas (las tres puertas): la creencia es <b>multimodal</b>, algo que un filtro de Kalman, con una sola campana, no puede representar. Tras puerta, pared y puerta, solo encaja una posición.');
      function reiniciar() {
        const r = SIM.rng(5);
        F = { r, p: Array.from({ length: N }, () => r() * 10), real: 1, fase: 'medir', paso: 0, ultima: null };
        pintar();
      }
      function medir() {
        const z = hayPuerta(F.real);
        F.ultima = z ? 'puerta' : 'pared';
        const w = F.p.map((x) => (hayPuerta(x) === z ? 0.9 : 0.1));
        const tot = w.reduce((a, b) => a + b, 0), acum = []; let s = 0;
        w.forEach((v) => { s += v / tot; acum.push(s); });
        F.p = F.p.map(() => { const u = F.r(); let lo = 0, hi = N - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (acum[m] < u) lo = m + 1; else hi = m; } return F.p[lo]; });
        F.fase = 'mover'; F.paso++;
      }
      function mover() {
        if (F.real + 1 > 9.6) return;
        F.real += 1;
        F.p = F.p.map((x) => { const n = x + 1 + 0.1 * SIM.gauss(F.r); return n >= 0 && n <= 10 ? n : F.r() * 10; });
        F.fase = 'medir'; F.ultima = null;
      }
      function pintar() {
        const bins = new Array(10).fill(0); F.p.forEach((x) => { bins[clamp(Math.floor(x), 0, 9)]++; });
        const pico = bins.indexOf(Math.max(...bins));
        ro.innerHTML = `<span>Medidas <b data-paso>${F.paso}</b></span><span>Posición real <b>${fmt(F.real, 1)} m</b></span><span>Metro con más partículas <b data-pico>${pico}–${pico + 1} m</b> (${Math.round((100 * bins[pico]) / N)} %)</span>`;
        cv.redraw();
      }
      reiniciar();
    },
  },

  // ---------- 7. Lógica difusa ----------
  {
    tab: 'Lógica difusa',
    title: 'Control difuso: reglas con «un poco» y «mucho»',
    init(el, SIM) {
      const C = SIM.col();
      const S = { e: 2, n: 3 };
      const row = SIM.row(el);
      SIM.slider(row, { label: 'Error (dónde queda la línea)', min: -8, max: 8, step: 0.1, value: S.e, fmt: (v) => `${v > 0 ? '+' : ''}${fmt(v, 1)} cm` }, (v) => { S.e = v; pintar(); });
      SIM.select(row, 'Conjuntos', [['3', '3 (izquierda, centro, derecha)'], ['5', '5 (con «muy»)']], (v) => { S.n = +v; pintar(); });
      const ro = SIM.readout(el);
      let R;
      const cv = SIM.canvas(el, 0.5, (ctx, w, h) => {
        const D = DIFUSO[S.n], gw = (w - 30) / 2, gh = h - 50;
        const panel = (x0, t, min, max, sets, marca, area) => {
          rotulo(ctx, C, t, x0, 14);
          const sx = (v) => x0 + ((v - min) / (max - min)) * gw, sy = (m) => 24 + (1 - m) * gh;
          if (area) { ctx.fillStyle = C.c2; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.moveTo(sx(-90), sy(0)); area.forEach((v, i) => ctx.lineTo(sx(-90 + i * 0.5), sy(v))); ctx.lineTo(sx(90), sy(0)); ctx.fill(); ctx.globalAlpha = 1; }
          sets.forEach(([nom, f], k) => {
            ctx.strokeStyle = C.cls[k % 5]; ctx.lineWidth = 2; ctx.beginPath();
            for (let i = 0; i <= 200; i++) { const v = min + (i / 200) * (max - min); i ? ctx.lineTo(sx(v), sy(f(v))) : ctx.moveTo(sx(v), sy(f(v))); }
            ctx.stroke();
          });
          ctx.strokeStyle = C.ink; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, sy(0)); ctx.lineTo(x0 + gw, sy(0)); ctx.stroke();
          ctx.fillStyle = C.muted; ctx.font = '11px system-ui'; ctx.textAlign = 'center';
          [min, (min + max) / 2, max].forEach((v) => ctx.fillText(String(v), sx(v), sy(0) + 14));
          ctx.strokeStyle = C.acc; ctx.lineWidth = 2.5; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(sx(marca), 24); ctx.lineTo(sx(marca), sy(0)); ctx.stroke(); ctx.setLineDash([]);
        };
        panel(0, 'Entrada: error (cm)', -8, 8, D.entrada, S.e);
        panel(gw + 30, 'Salida: giro (°/s) y área resultante', -90, 90, D.salida, R.giro, R.agregado);
      });
      cv.cv.setAttribute('role', 'img');
      cv.cv.setAttribute('aria-label', 'Funciones de pertenencia de la entrada y de la salida, con el área resultante y el giro calculado');
      SIM.note(el, 'En lógica difusa un error de 2 cm no es «centro» o «derecha»: es <b>un poco de cada</b> (grado de pertenencia entre 0 y 1). 1) <b>Fuzzificar</b>: la línea vertical de la izquierda corta cada conjunto a una altura. 2) <b>Reglas</b>: SI error es derecha ENTONCES gira a la derecha (una por conjunto). 3) <b>Inferir y agregar</b>: cada regla recorta su conjunto de salida a la altura en que se cumple, y se unen (área sombreada). 4) <b>Desfuzzificar</b>: el giro es el centro de gravedad del área (línea discontinua de la derecha). Mueve el error despacio: el giro cambia de forma suave, sin saltos. Es lo que usa la práctica del seguidor de línea con <code>scikit-fuzzy</code>.');
      function pintar() {
        R = difuso(S.e, S.n);
        const D = DIFUSO[S.n];
        ro.innerHTML = D.entrada.map(([n], k) => (R.mu[k] > 0.005 ? `<span>${n} <b>${fmt(R.mu[k])}</b></span>` : '')).join('') + `<span>Giro <b data-giro>${R.giro >= 0 ? '+' : ''}${fmt(R.giro, 1)} °/s</b></span>`;
        cv.redraw();
      }
      pintar();
    },
  },

  // ---------- 8. Neuroevolución ----------
  {
    tab: 'Neuroevolución',
    title: 'Neuroevolución: robots que mejoran sin que nadie les diga cómo',
    init(el, SIM) {
      const C = SIM.col();
      const INICIOS = [0, 1.6, 3.2, 4.8].map((a, i) => [3 * Math.cos(a), 3 * Math.sin(a), a + Math.PI + [-1.2, 0.9, -0.5, 1.4][i]]);
      const S = { mut: 0.3 };
      let E;
      const row = SIM.row(el);
      SIM.slider(row, { label: 'Fuerza de la mutación', min: 0.05, max: 1, step: 0.05, value: S.mut, fmt: (v) => fmt(v) }, (v) => { S.mut = v; });
      const row2 = SIM.row(el);
      SIM.button(row2, 'Una generación', () => { generacion(); pintar(); }, 'pri');
      SIM.button(row2, '10 generaciones', () => { for (let i = 0; i < 10; i++) generacion(); pintar(); });
      SIM.button(row2, 'Reiniciar', () => reiniciar());
      const ro = SIM.readout(el);
      function recorrido(p, [x, y, th], guardar) {
        const t = guardar ? [[x, y]] : null;
        for (let i = 0; i < 150; i++) {
          const si = luzEn(x + 0.25 * Math.cos(th + 0.8), y + 0.25 * Math.sin(th + 0.8));
          const sd = luzEn(x + 0.25 * Math.cos(th - 0.8), y + 0.25 * Math.sin(th - 0.8));
          const mi = Math.tanh(p[0] * si + p[2] * sd + p[4]), md = Math.tanh(p[1] * si + p[3] * sd + p[5]);
          const v = (mi + md) / 2, w = (md - mi) / 0.3;
          x += v * Math.cos(th) * 0.1; y += v * Math.sin(th) * 0.1; th += w * 0.1;
          if (t) t.push([x, y]);
        }
        return guardar ? t : Math.hypot(x, y);
      }
      const aptitud = (p) => INICIOS.reduce((s, i) => s + recorrido(p, i), 0) / INICIOS.length;
      const cv = SIM.canvas(el, 0.5, (ctx, w, h) => {
        const lado = Math.min(h, w * 0.5), e = lado / 9, ox = lado / 2, oy = h / 2;
        const P = ([x, y]) => [ox + x * e, oy - y * e];
        ctx.save(); ctx.beginPath(); ctx.rect(0, 0, lado, h); ctx.clip();
        ctx.fillStyle = 'rgba(255,214,90,0.35)'; ctx.beginPath(); ctx.arc(ox, oy, 0.8 * e, 0, 2 * Math.PI); ctx.fill();
        ctx.fillStyle = '#f5c542'; ctx.beginPath(); ctx.arc(ox, oy, 5, 0, 2 * Math.PI); ctx.fill();
        INICIOS.forEach((ini, k) => {
          const t = recorrido(E.mejor, ini, true);
          ctx.strokeStyle = C.cls[k]; ctx.lineWidth = 2; ctx.beginPath(); t.forEach((p, i) => (i ? ctx.lineTo(...P(p)) : ctx.moveTo(...P(p)))); ctx.stroke();
          ctx.fillStyle = C.cls[k]; ctx.beginPath(); ctx.arc(...P(t[0]), 4, 0, 2 * Math.PI); ctx.fill();
        });
        ctx.restore();
        // curva de aptitud
        const x0 = lado + 30, gw = w - x0 - 8, gh = h - 40, n = Math.max(2, E.hist.length);
        rotulo(ctx, C, 'Distancia final (m): más arriba, mejor', x0, 14);
        const sy = (d) => 24 + (d / 4) * gh, sx = (i) => x0 + (i / (n - 1)) * gw;
        ctx.strokeStyle = C.line; ctx.lineWidth = 1;
        [0, 1, 2, 3, 4].forEach((d) => { ctx.beginPath(); ctx.moveTo(x0, sy(d)); ctx.lineTo(x0 + gw, sy(d)); ctx.stroke(); ctx.fillStyle = C.muted; ctx.font = '11px system-ui'; ctx.textAlign = 'right'; ctx.fillText(String(d), x0 - 4, sy(d) + 4); });
        for (const [k, col] of [[1, C.muted], [0, C.c1]]) {
          ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.beginPath();
          E.hist.forEach((hh, i) => { const y = sy(Math.min(4, hh[k])); i ? ctx.lineTo(sx(i), y) : ctx.moveTo(sx(i), y); }); ctx.stroke();
        }
        ctx.textAlign = 'left'; ctx.font = '600 12px system-ui'; ctx.fillStyle = C.c1; ctx.fillText('el mejor', x0 + 4, h - 6); ctx.fillStyle = C.muted; ctx.fillText('la media', x0 + 70, h - 6);
      });
      cv.cv.setAttribute('role', 'img');
      cv.cv.setAttribute('aria-label', 'Recorridos del mejor robot desde cuatro salidas hacia la luz y curva de su distancia final por generación');
      SIM.note(el, 'Cada robot tiene un «cerebro» de 6 números: cuánto influye cada sensor de luz en cada rueda, y un empuje de base por rueda. Nadie le dice qué hacer: se prueba desde 4 salidas y su <b>aptitud</b> es lo cerca que acaba de la luz. Cada generación sobreviven los 6 mejores de 30 (<b>selección</b>), se mezclan sus números (<b>cruce</b>) y se les suma un poco de ruido (<b>mutación</b>). Las líneas de colores son los recorridos del mejor actual. Con una mutación muy fuerte, la media empeora: los hijos se parecen poco a los padres.');
      function reiniciar() {
        const r = SIM.rng(2);
        E = { r, pob: Array.from({ length: 30 }, () => Array.from({ length: 6 }, () => SIM.gauss(r))), gen: 0, hist: [] };
        evaluar();
        pintar();
      }
      function evaluar() {
        E.notas = E.pob.map(aptitud);
        const ord = E.notas.map((n, i) => [n, i]).sort((a, b) => a[0] - b[0]);
        E.orden = ord.map(([, i]) => i);
        E.mejor = E.pob[E.orden[0]];
        E.hist.push([ord[0][0], E.notas.reduce((a, b) => a + b, 0) / E.notas.length]);
      }
      function generacion() {
        const padres = E.orden.slice(0, 6).map((i) => E.pob[i]);
        const hijos = Array.from({ length: 24 }, () => {
          const a = padres[Math.floor(E.r() * 6)], b = padres[Math.floor(E.r() * 6)];
          return a.map((v, k) => (E.r() < 0.5 ? v : b[k]) + S.mut * SIM.gauss(E.r));
        });
        E.pob = padres.concat(hijos); E.gen++; evaluar();
      }
      function pintar() {
        const [b, m] = E.hist[E.hist.length - 1];
        ro.innerHTML = `<span>Generación <b data-gen>${E.gen}</b></span><span>El mejor acaba a <b data-mejor>${fmt(b)} m</b></span><span>La media, a <b>${fmt(m)} m</b></span>`;
        cv.redraw();
      }
      reiniciar();
    },
  },

  // ---------- 9. Q-learning ----------
  {
    tab: 'Aprendizaje por refuerzo',
    title: 'Q-learning: aprender a llegar a la meta a base de recompensas',
    init(el, SIM) {
      const C = SIM.col();
      const N = 5, META = '4,4', AGUJERO = '2,3', MUROS = new Set(['1,1', '2,1', '3,3']);
      const ACC = [[-1, 0], [0, 1], [1, 0], [0, -1]];
      const S = { eps: 0.2, alfa: 0.5 };
      let Q, R;
      const row = SIM.row(el);
      SIM.slider(row, { label: 'Exploración (ε)', min: 0, max: 0.6, step: 0.05, value: S.eps, fmt: (v) => fmt(v) }, (v) => { S.eps = v; });
      SIM.slider(row, { label: 'Ritmo de aprendizaje (α)', min: 0.05, max: 1, step: 0.05, value: S.alfa, fmt: (v) => fmt(v) }, (v) => { S.alfa = v; });
      const row2 = SIM.row(el);
      SIM.button(row2, 'Un episodio', () => { episodio(true); pintar(); }, 'pri');
      SIM.button(row2, '100 episodios', () => { for (let i = 0; i < 100; i++) episodio(i === 99); pintar(); });
      SIM.button(row2, 'Reiniciar', () => reiniciar());
      const ro = SIM.readout(el);
      const mover = ([f, c], a) => {
        let nf = f + ACC[a][0], nc = c + ACC[a][1];
        if (nf < 0 || nf >= N || nc < 0 || nc >= N || MUROS.has(`${nf},${nc}`)) { nf = f; nc = c; }
        const k = `${nf},${nc}`;
        if (k === META) return [[nf, nc], 10, true];
        if (k === AGUJERO) return [[nf, nc], -10, true];
        return [[nf, nc], -1, false];
      };
      const maxQ = (s) => Math.max(...Q[s[0]][s[1]]);
      const mejorA = (s) => { const q = Q[s[0]][s[1]]; let b = 0; q.forEach((v, i) => { if (v > q[b]) b = i; }); return b; };
      const cv = SIM.canvas(el, 0.55, (ctx, w, h) => {
        const c = Math.min(w * 0.6, h) / N;
        let mn = 0, mx = 0; for (let f = 0; f < N; f++) for (let k = 0; k < N; k++) { const v = Math.max(...Q[f][k]); mn = Math.min(mn, v); mx = Math.max(mx, v); }
        for (let f = 0; f < N; f++) for (let k = 0; k < N; k++) {
          const key = `${f},${k}`, x = k * c, y = f * c;
          if (MUROS.has(key)) { ctx.fillStyle = C.ink; ctx.fillRect(x, y, c - 2, c - 2); continue; }
          if (key === META || key === AGUJERO) { ctx.fillStyle = key === META ? C.good : C.bad; ctx.fillRect(x, y, c - 2, c - 2); ctx.fillStyle = '#fff'; ctx.font = `700 ${c * 0.3}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(key === META ? 'Meta' : 'Agujero', x + c / 2, y + c / 2, c - 6); continue; }
          const v = Math.max(...Q[f][k]), t = mx > mn ? (v - mn) / (mx - mn) : 0;
          ctx.fillStyle = C.c1; ctx.globalAlpha = 0.08 + 0.5 * t; ctx.fillRect(x, y, c - 2, c - 2); ctx.globalAlpha = 1;
          if (Q[f][k].some((q) => q !== 0)) {
            const a = mejorA([f, k]); ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5;
            const cx = x + c / 2, cy = y + c / 2, dx = ACC[a][1] * c * 0.28, dy = ACC[a][0] * c * 0.28;
            ctx.beginPath(); ctx.moveTo(cx - dx, cy - dy); ctx.lineTo(cx + dx, cy + dy); ctx.stroke();
            const an = Math.atan2(dy, dx); ctx.beginPath(); ctx.moveTo(cx + dx, cy + dy); ctx.lineTo(cx + dx - 8 * Math.cos(an - 0.5), cy + dy - 8 * Math.sin(an - 0.5)); ctx.moveTo(cx + dx, cy + dy); ctx.lineTo(cx + dx - 8 * Math.cos(an + 0.5), cy + dy - 8 * Math.sin(an + 0.5)); ctx.stroke();
            ctx.fillStyle = C.muted; ctx.font = `${Math.max(9, c * 0.16)}px system-ui`; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(fmt(v, 1), x + 3, y + 3);
          }
        }
        if (R.ultimo.length) { ctx.strokeStyle = C.acc; ctx.lineWidth = 3; ctx.globalAlpha = 0.8; ctx.beginPath(); R.ultimo.forEach(([f, k], i) => (i ? ctx.lineTo((k + 0.5) * c, (f + 0.5) * c) : ctx.moveTo((k + 0.5) * c, (f + 0.5) * c))); ctx.stroke(); ctx.globalAlpha = 1; }
        robotDibujo(ctx, C, c / 2, c / 2, 0, c * 0.18, C.acc);
        const x0 = N * c + 24;
        ctx.fillStyle = C.ink; ctx.font = '600 12px system-ui'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        ['Recompensas:', 'meta +10', 'agujero −10', 'cada paso −1', '', 'Flecha: la mejor acción', 'que ha aprendido.', 'Número: su valor Q.', 'Línea: el último episodio.'].forEach((t, i) => ctx.fillText(t, x0, 20 + i * 18, w - x0 - 4));
      });
      cv.cv.setAttribute('role', 'img');
      cv.cv.setAttribute('aria-label', 'Cuadrícula con la mejor acción aprendida en cada casilla y el recorrido del último episodio');
      SIM.note(el, 'El robot sale arriba a la izquierda y no conoce el mapa: solo recibe <b>recompensas</b>. Cada vez que actúa, actualiza el valor Q de esa casilla y acción: Q ← Q + α·(recompensa + γ·mejor Q de la casilla siguiente − Q), con γ = 0,95. Al principio deambula y a veces cae al agujero. Con los episodios, el valor de la meta se propaga hacia atrás y las flechas dibujan el camino. La <b>exploración</b> ε es la probabilidad de probar una acción al azar en vez de la mejor conocida: con ε = 0 puede quedarse con el primer camino que encontró, aunque no sea el más corto.');
      function reiniciar() { Q = Array.from({ length: N }, () => Array.from({ length: N }, () => [0, 0, 0, 0])); R = { r: SIM.rng(1), ep: 0, ultimo: [], pasos: 0, fin: '' }; pintar(); }
      function episodio(guardar) {
        let s = [0, 0], fin = false, n = 0, r = 0; const cam = [s];
        while (!fin && n < 100) {
          const a = R.r() < S.eps ? Math.floor(R.r() * 4) : mejorA(s);
          let s2; [s2, r, fin] = mover(s, a);
          const obj = fin ? r : r + 0.95 * maxQ(s2);
          Q[s[0]][s[1]][a] += S.alfa * (obj - Q[s[0]][s[1]][a]);
          s = s2; n++; cam.push(s);
        }
        R.ep++; R.pasos = n; R.fin = r === 10 ? 'llega' : r === -10 ? 'cae al agujero' : 'no llega';
        if (guardar) R.ultimo = cam;
      }
      function pintar() {
        ro.innerHTML = `<span>Episodios <b data-episodios>${R.ep}</b></span><span>Último episodio <b data-pasos>${R.ep ? `${R.pasos} pasos, ${R.fin}` : '—'}</b></span>`;
        cv.redraw();
      }
      reiniciar();
    },
  },
]);
