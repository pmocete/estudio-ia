// Simuladores del tema «regresion», adaptados del artefacto «Repaso de Machine Learning» (sin las preguntas).
// Generado por script: edítalo a mano solo si hace falta.
import { registerTopic, addSims } from './registro.js';

/* regresion.js */
(function () {
  registerTopic({
    id: 'regresion',
    title: 'Regresión',
    simTitle: 'Descenso del gradiente en vivo',
    initSim(el, SIM) {
      const XMAX = 10, YMIN = -2, YMAX = 26;
      const mkData = () => {
        const r = SIM.rng(11), d = [];
        for (let i = 0; i < 25; i++) {
          const x = 0.6 + r() * 8.8;
          d.push([x, 2 * x + 3 + SIM.gauss(r) * 2.2]);
        }
        return d;
      };
      const rnd = SIM.rng(5);
      let pts = mkData(), m = 0, b = 0, it = 0, div = false, mode = 'full', lr = 0.05, hist = [], drag = -1;
      const stats = () => {
        const n = pts.length;
        let mx = 0, my = 0;
        pts.forEach(p => {
          mx += p[0];
          my += p[1];
        });
        mx /= n;
        my /= n;
        let vx = 0, vy = 0;
        pts.forEach(p => {
          vx += (p[0] - mx) ** 2;
          vy += (p[1] - my) ** 2;
        });
        const sx = Math.sqrt(vx / n) || 1, sy = Math.sqrt(vy / n) || 1;
        return {
          n,
          mx,
          my,
          sx,
          sy,
          sst: vy
        };
      };
      const metrics = () => {
        const s = stats();
        let sse = 0;
        pts.forEach(p => {
          sse += (p[1] - (m * p[0] + b)) ** 2;
        });
        return {
          mse: sse / s.n,
          r2: s.sst > 0 ? 1 - sse / s.sst : 0
        };
      };
      const fnum = (v, d = 2) => {
        if (!isFinite(v)) return v > 0 ? '∞' : v < 0 ? '−∞' : 'NaN';
        if (Math.abs(v) >= 1e6) return v.toExponential(1);
        return v.toFixed(d).replace('-', '−');
      };
      const record = () => {
        hist.push([it, metrics().mse]);
        if (hist.length > 400) hist.shift();
      };
      const step = () => {
        if (div || pts.length < 2) return;
        const s = stats();
        let M = m * s.sx / s.sy, B = (m * s.mx + b - s.my) / s.sy;
        let idx;
        if (mode === 'sgd') idx = [Math.floor(rnd() * s.n)]; else if (mode === 'mini') {
          idx = [];
          const k = Math.min(5, s.n);
          while (idx.length < k) {
            const j = Math.floor(rnd() * s.n);
            if (idx.indexOf(j) < 0) idx.push(j);
          }
        } else idx = pts.map((_, i) => i);
        let gM = 0, gB = 0;
        idx.forEach(i => {
          const xn = (pts[i][0] - s.mx) / s.sx, yn = (pts[i][1] - s.my) / s.sy;
          const e = yn - (M * xn + B);
          gM += -2 * xn * e;
          gB += -2 * e;
        });
        gM /= idx.length;
        gB /= idx.length;
        M -= lr * gM;
        B -= lr * gB;
        m = M * s.sy / s.sx;
        b = s.my + s.sy * B - m * s.mx;
        it++;
        const mse = metrics().mse;
        if (!isFinite(mse) || !isFinite(m) || !isFinite(b) || mse / (s.sy * s.sy) > 1e8) div = true;
        hist.push([it, isFinite(mse) ? Math.min(mse, 1e30) : 1e30]);
        if (hist.length > 400) hist.shift();
      };
      const run = n => {
        for (let i = 0; i < n && !div; i++) step();
        update();
      };
      const reset = () => {
        pts = mkData();
        m = 0;
        b = 0;
        it = 0;
        div = false;
        hist = [];
        record();
        update();
      };
      const ctl = SIM.row(el);
      const sl = SIM.slider(ctl, {
        label: 'Learning rate',
        min: -3,
        max: 0.2,
        step: 0.01,
        value: Math.log10(0.05),
        fmt: v => Math.pow(10, v).toPrecision(2)
      }, v => {
        lr = Math.pow(10, v);
      });
      SIM.select(ctl, 'Modo', [['full', 'Lote completo'], ['sgd', 'Estocástico (1 punto)'], ['mini', 'Minilote (5)']], v => {
        mode = v;
      });
      const row2 = SIM.row(el);
      SIM.button(row2, '1 paso', () => run(1), 'pri');
      SIM.button(row2, '20 pasos', () => run(20), 'sig');
      SIM.button(row2, 'Reiniciar', reset);
      const ro = SIM.readout(el);
      const L = 38, R = 10, T = 10, Bt = 28;
      const X = (x, w) => L + x / XMAX * (w - L - R);
      const Y = (y, h) => h - Bt - (y - YMIN) / (YMAX - YMIN) * (h - T - Bt);
      const unX = (px, w) => (px - L) / (w - L - R) * XMAX;
      const unY = (py, h) => YMIN + (h - Bt - py) / (h - T - Bt) * (YMAX - YMIN);
      const main = SIM.canvas(el, 0.68, (ctx, w, h) => {
        const c = SIM.col();
        ctx.font = '13px Inter, sans-serif';
        ctx.lineWidth = 1;
        ctx.strokeStyle = c.line;
        ctx.fillStyle = c.muted;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        for (let y = 0; y <= 25; y += 5) {
          ctx.beginPath();
          ctx.moveTo(L, Y(y, h));
          ctx.lineTo(w - R, Y(y, h));
          ctx.stroke();
          ctx.fillText(y, L - 5, Y(y, h));
        }
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        for (let x = 0; x <= 10; x += 2) ctx.fillText(x, X(x, w), h - Bt + 5);
        ctx.save();
        ctx.beginPath();
        ctx.rect(L, T, w - L - R, h - T - Bt);
        ctx.clip();
        if (!div) {
          ctx.strokeStyle = c.mist;
          ctx.lineWidth = 1;
          pts.forEach(p => {
            ctx.beginPath();
            ctx.moveTo(X(p[0], w), Y(p[1], h));
            ctx.lineTo(X(p[0], w), Y(m * p[0] + b, h));
            ctx.stroke();
          });
        }
        ctx.strokeStyle = div ? c.bad : c.c2;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(X(0, w), Y(m * 0 + b, h));
        ctx.lineTo(X(XMAX, w), Y(m * XMAX + b, h));
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = c.c1;
        pts.forEach((p, i) => {
          ctx.beginPath();
          ctx.arc(X(p[0], w), Y(p[1], h), i === drag ? 7 : 5, 0, 7);
          ctx.fill();
        });
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = c.ink;
        ctx.fillText('y = ' + fnum(m) + '·x ' + (b < 0 ? '− ' : '+ ') + fnum(Math.abs(b)), L + 8, T + 4);
        if (div) {
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = c.bad;
          ctx.font = 'bold 16px Inter, sans-serif';
          ctx.fillText('¡Diverge! learning rate demasiado alto', (L + w - R) / 2, h / 2);
        }
      });
      main.cv.style.touchAction = 'none';
      main.cv.style.cursor = 'crosshair';
      const lc = SIM.canvas(el, 0.4, (ctx, w, h) => {
        const c = SIM.col();
        ctx.font = '13px Inter, sans-serif';
        const l = 44, r = 10, t = 8, bt = 26;
        const vals = hist.map(p => Math.log10(Math.max(p[1], 1e-6)));
        let lo = Math.min(...vals), hi = Math.max(...vals);
        lo = Math.floor(lo);
        hi = Math.ceil(hi);
        if (hi - lo < 1) hi = lo + 1;
        const i0 = hist[0][0], i1 = Math.max(hist[hist.length - 1][0], i0 + 10);
        const px = i => l + (i - i0) / (i1 - i0) * (w - l - r);
        const py = v => h - bt - (v - lo) / (hi - lo) * (h - t - bt);
        ctx.strokeStyle = c.line;
        ctx.fillStyle = c.muted;
        ctx.lineWidth = 1;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        const stepE = Math.max(1, Math.ceil((hi - lo) / 4));
        for (let e = lo; e <= hi; e += stepE) {
          ctx.beginPath();
          ctx.moveTo(l, py(e));
          ctx.lineTo(w - r, py(e));
          ctx.stroke();
          ctx.fillText('1e' + e, l - 4, py(e));
        }
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('iteración ' + i0 + ' … ' + i1 + '   (eje y: MSE, escala log)', (l + w - r) / 2, h - bt + 6);
        ctx.strokeStyle = div ? c.bad : c.c1;
        ctx.lineWidth = 2;
        ctx.beginPath();
        hist.forEach((p, k) => {
          const x = px(p[0]), y = py(vals[k]);
          k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        });
        ctx.stroke();
      });
      function update() {
        const mt = metrics();
        ro.innerHTML = `<span>Iteración <b>${it}</b></span> <span>m <b>${fnum(m, 3)}</b></span> <span>b <b>${fnum(b, 3)}</b></span> <span>MSE <b>${fnum(mt.mse)}</b></span> <span>R² <b>${fnum(mt.r2, 3)}</b></span>` + (div ? ' <span style="color:var(--bad)"><b>¡Diverge! learning rate demasiado alto</b></span>' : '');
        main.redraw();
        lc.redraw();
      }
      const nearest = (px, py) => {
        let best = -1, bd = 16;
        pts.forEach((p, i) => {
          const d = Math.hypot(X(p[0], main.w) - px, Y(p[1], main.h) - py);
          if (d < bd) {
            bd = d;
            best = i;
          }
        });
        return best;
      };
      const clampPt = (px, py) => [Math.min(XMAX, Math.max(0, unX(px, main.w))), Math.min(YMAX, Math.max(YMIN, unY(py, main.h)))];
      main.cv.addEventListener('pointerdown', e => {
        const [px, py] = main.pos(e);
        const i = nearest(px, py);
        if (i >= 0) {
          drag = i;
          main.cv.setPointerCapture(e.pointerId);
        } else if (px > L && px < main.w - R && py > T && py < main.h - Bt && pts.length < 60) {
          pts.push(clampPt(px, py));
          if (!div) record();
        }
        update();
      });
      main.cv.addEventListener('pointermove', e => {
        if (drag < 0) return;
        const [px, py] = main.pos(e);
        pts[drag] = clampPt(px, py);
        if (hist.length) hist[hist.length - 1][1] = Math.min(metrics().mse, 1e30);
        update();
      });
      const end = () => {
        if (drag >= 0) {
          drag = -1;
          update();
        }
      };
      main.cv.addEventListener('pointerup', end);
      main.cv.addEventListener('pointercancel', end);
      SIM.note(el, 'Arrastra un punto o haz clic en vacío para añadir uno. Prueba: learning rate ~1,3 (diverge), ~0,002 (muy lento) y modo estocástico (la curva de MSE baja con zigzag). Los datos se normalizan internamente; m y b se muestran en las unidades originales.');
      record();
      update();
    }
  });
})();


/* regresion-extra.js */
(function () {
  addSims('regresion', [{
    tab: 'Polinómica',
    title: 'Regresión polinómica: grado, underfitting y overfitting',
    init(el, SIM) {
      const XL = 3, YMIN = -4, YMAX = 6, NT = 12, NV = 8, DMAX = 12;
      let seed = 7, deg = 2, train = [], test = [], curve = [];
      const trueF = x => 1.5 + 0.8 * x - 0.35 * x * x;
      const gen = () => {
        const r = SIM.rng(seed), all = [];
        for (let i = 0; i < NT + NV; i++) {
          const x = -XL + 2 * XL * r();
          all.push([x, trueF(x) + SIM.gauss(r) * 0.6]);
        }
        train = all.slice(0, NT);
        test = all.slice(NT);
      };
      const pw = (x, d) => {
        const t = x / XL, v = [1];
        for (let k = 1; k <= d; k++) v.push(v[k - 1] * t);
        return v;
      };
      const fit = d => {
        const n = d + 1, A = [], bv = new Array(n).fill(0);
        for (let i = 0; i < n; i++) A.push(new Array(n).fill(0));
        for (const [x, y] of train) {
          const v = pw(x, d);
          for (let i = 0; i < n; i++) {
            bv[i] += v[i] * y;
            for (let j = 0; j < n; j++) A[i][j] += v[i] * v[j];
          }
        }
        for (let i = 0; i < n; i++) A[i][i] += 1e-8;
        for (let c = 0; c < n; c++) {
          let p = c;
          for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
          [A[c], A[p]] = [A[p], A[c]];
          [bv[c], bv[p]] = [bv[p], bv[c]];
          for (let r = c + 1; r < n; r++) {
            const f = A[r][c] / A[c][c];
            for (let k = c; k < n; k++) A[r][k] -= f * A[c][k];
            bv[r] -= f * bv[c];
          }
        }
        const w = new Array(n).fill(0);
        for (let i = n - 1; i >= 0; i--) {
          let s = bv[i];
          for (let j = i + 1; j < n; j++) s -= A[i][j] * w[j];
          w[i] = s / A[i][i];
        }
        return w;
      };
      const pred = (w, x) => {
        const v = pw(x, w.length - 1);
        let s = 0;
        for (let i = 0; i < v.length; i++) s += w[i] * v[i];
        return s;
      };
      const evalSet = (w, set) => {
        let sse = 0, m = 0;
        set.forEach(p => m += p[1]);
        m /= set.length;
        let sst = 0;
        set.forEach(p => {
          sse += (p[1] - pred(w, p[0])) ** 2;
          sst += (p[1] - m) ** 2;
        });
        return {
          mse: sse / set.length,
          r2: sst > 0 ? 1 - sse / sst : 0
        };
      };
      let table = [];
      const compute = () => {
        table = [];
        for (let d = 1; d <= DMAX; d++) {
          const w = fit(d);
          table.push({
            tr: evalSet(w, train),
            te: evalSet(w, test),
            w
          });
        }
      };
      const fnum = (v, d = 2) => !isFinite(v) ? 'NaN' : Math.abs(v) >= 1e4 ? v.toExponential(1) : v.toFixed(d).replace('-', '−');
      const label = e => {
        if (e.tr.r2 < 0.8) return ['Underfitting', 'bad'];
        if (e.te.mse > 4 * Math.max(e.tr.mse, 0.05) + 0.5) return ['Overfitting', 'bad'];
        return ['Balanceado', 'good'];
      };
      const box = document.createElement('div');
      el.appendChild(box);
      const main = SIM.canvas(box, 0.62, (ctx, w, h) => {
        const C = SIM.col(), L = 36, R = 8, T = 10, B = 28, pw_ = w - L - R, ph = h - T - B;
        const X = x => L + (x + XL) / (2 * XL) * pw_, Y = y => T + (YMAX - y) / (YMAX - YMIN) * ph;
        ctx.font = '12px Inter, sans-serif';
        ctx.lineWidth = 1;
        ctx.strokeStyle = C.line;
        ctx.fillStyle = C.muted;
        ctx.textAlign = 'right';
        for (let y = YMIN; y <= YMAX; y += 2) {
          ctx.beginPath();
          ctx.moveTo(L, Y(y));
          ctx.lineTo(w - R, Y(y));
          ctx.stroke();
          ctx.fillText(y, L - 4, Y(y) + 4);
        }
        ctx.textAlign = 'center';
        for (let x = -3; x <= 3; x += 1) ctx.fillText(x, X(x), h - 10);
        ctx.save();
        ctx.beginPath();
        ctx.rect(L, T, pw_, ph);
        ctx.clip();
        ctx.strokeStyle = C.muted;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        for (let i = 0; i <= 60; i++) {
          const x = -XL + 2 * XL * i / 60;
          i ? ctx.lineTo(X(x), Y(trueF(x))) : ctx.moveTo(X(x), Y(trueF(x)));
        }
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = C.c1;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        const w_ = table[deg - 1].w;
        for (let i = 0; i <= 240; i++) {
          const x = -XL + 2 * XL * i / 240;
          const px = X(x), py = Y(pred(w_, x));
          i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
        train.forEach(p => {
          ctx.fillStyle = C.c2;
          ctx.beginPath();
          ctx.arc(X(p[0]), Y(p[1]), 5, 0, 7);
          ctx.fill();
        });
        test.forEach(p => {
          ctx.strokeStyle = C.c3;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(X(p[0]), Y(p[1]), 5, 0, 7);
          ctx.stroke();
        });
        ctx.textAlign = 'left';
        ctx.fillStyle = C.c2;
        ctx.fillText('● train', L + 6, T + 14);
        ctx.fillStyle = C.c3;
        ctx.fillText('○ test', L + 62, T + 14);
        ctx.fillStyle = C.c1;
        ctx.fillText('— ajuste', L + 112, T + 14);
        ctx.fillStyle = C.muted;
        ctx.fillText('--- curva real', L + 180, T + 14);
      });
      const ctrl = SIM.row(box);
      const sl = SIM.slider(ctrl, {
        label: 'Grado',
        min: 1,
        max: DMAX,
        step: 1,
        value: deg
      }, v => {
        deg = v;
        update();
      });
      SIM.button(ctrl, 'Nuevos datos', () => {
        seed = (seed * 31 + 17) % 100000;
        gen();
        compute();
        update();
      }, 'pri');
      const ro = SIM.readout(box);
      const mini = SIM.canvas(box, 0.45, (ctx, w, h) => {
        const C = SIM.col(), L = 40, R = 8, T = 10, B = 26, pw_ = w - L - R, ph = h - T - B;
        const lg = v => Math.log10(Math.max(v, 1e-4));
        let lo = Infinity, hi = -Infinity;
        table.forEach(e => [e.tr.mse, e.te.mse].forEach(v => {
          lo = Math.min(lo, lg(v));
          hi = Math.max(hi, lg(v));
        }));
        lo = Math.floor(lo);
        hi = Math.min(Math.ceil(hi), 6);
        if (hi <= lo) hi = lo + 1;
        const X = d => L + (d - 1) / (DMAX - 1) * pw_, Y = v => T + (hi - Math.min(Math.max(lg(v), lo), hi)) / (hi - lo) * ph;
        ctx.font = '12px Inter, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillStyle = C.muted;
        ctx.strokeStyle = C.line;
        ctx.lineWidth = 1;
        for (let e = lo; e <= hi; e++) {
          const y = Y(Math.pow(10, e));
          ctx.beginPath();
          ctx.moveTo(L, y);
          ctx.lineTo(w - R, y);
          ctx.stroke();
          ctx.fillText('1e' + e, L - 4, y + 4);
        }
        ctx.textAlign = 'center';
        for (let d = 1; d <= DMAX; d += 1) if (d % 2 === 1 || d === DMAX) ctx.fillText(d, X(d), h - 8);
        const line = (key, col) => {
          ctx.strokeStyle = col;
          ctx.lineWidth = 2;
          ctx.beginPath();
          table.forEach((e, i) => {
            const x = X(i + 1), y = Y(e[key].mse);
            i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
          });
          ctx.stroke();
        };
        line('tr', C.c2);
        line('te', C.c3);
        ctx.strokeStyle = C.ink;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(X(deg), T);
        ctx.lineTo(X(deg), T + ph);
        ctx.stroke();
        ctx.setLineDash([]);
        [['tr', C.c2], ['te', C.c3]].forEach(([k, c]) => {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.arc(X(deg), Y(table[deg - 1][k].mse), 5, 0, 7);
          ctx.fill();
        });
        ctx.textAlign = 'left';
        ctx.fillStyle = C.c2;
        ctx.fillText('MSE train', L + 6, T + 12);
        ctx.fillStyle = C.c3;
        ctx.fillText('MSE test', L + 80, T + 12);
        ctx.fillStyle = C.muted;
        ctx.fillText('(escala log, eje x = grado)', L + 150, T + 12);
      });
      function update() {
        const e = table[deg - 1], lb = label(e);
        ro.innerHTML = `<span>Grado <b>${deg}</b></span><span>MSE train <b>${fnum(e.tr.mse)}</b></span><span>MSE test <b>${fnum(e.te.mse)}</b></span>` + `<span>R² train <b>${fnum(e.tr.r2)}</b></span><span>R² test <b>${fnum(e.te.r2)}</b></span>` + `<span><b style="color:var(--${lb[1]})">${lb[0]}</b></span>`;
        main.redraw();
        mini.redraw();
      }
      gen();
      compute();
      update();
      SIM.note(box, 'Sube el grado: el MSE de <b>train</b> solo baja, pero el de <b>test</b> baja y luego sube (overfitting). Mira cómo la curva oscila entre los puntos a grado alto y cambia mucho con "Nuevos datos".');
    }
  }, {
    tab: 'Logística',
    title: 'Regresión logística: sigmoide, umbral y frontera',
    init(el, SIM) {
      const XL = 6, NP = 22;
      let w = 0.3, b = 1.5, thr = 0.5, pts = [];
      const r = SIM.rng(23);
      for (let i = 0; i < NP; i++) pts.push([-1.6 + SIM.gauss(r) * 1.7, 0, (r() - 0.5) * 0.08]);
      for (let i = 0; i < NP; i++) pts.push([1.6 + SIM.gauss(r) * 1.7, 1, (r() - 0.5) * 0.08]);
      pts.forEach(p => p[0] = Math.max(-XL + 0.2, Math.min(XL - 0.2, p[0])));
      const sig = z => 1 / (1 + Math.exp(-z));
      const fnum = (v, d = 3) => isFinite(v) ? v.toFixed(d).replace('-', '−') : '∞';
      const metrics = () => {
        let ll = 0, ok = 0;
        pts.forEach(p => {
          const q = Math.min(Math.max(sig(w * p[0] + b), 1e-12), 1 - 1e-12);
          ll -= p[1] ? Math.log(q) : Math.log(1 - q);
          if ((q >= thr ? 1 : 0) === p[1]) ok++;
        });
        return {
          ll: ll / pts.length,
          acc: ok / pts.length
        };
      };
      const box = document.createElement('div');
      el.appendChild(box);
      const cv = SIM.canvas(box, 0.6, (ctx, ww, h) => {
        const C = SIM.col(), L = 34, R = 10, T = 12, B = 28, pw = ww - L - R, ph = h - T - B;
        const X = x => L + (x + XL) / (2 * XL) * pw, Y = y => T + (1 - y) * ph;
        ctx.font = '12px Inter, sans-serif';
        ctx.lineWidth = 1;
        ctx.strokeStyle = C.line;
        ctx.fillStyle = C.muted;
        ctx.textAlign = 'right';
        [0, 0.25, 0.5, 0.75, 1].forEach(v => {
          ctx.beginPath();
          ctx.moveTo(L, Y(v));
          ctx.lineTo(ww - R, Y(v));
          ctx.stroke();
          ctx.fillText(v, L - 4, Y(v) + 4);
        });
        ctx.textAlign = 'center';
        for (let x = -XL; x <= XL; x += 2) ctx.fillText(x, X(x), h - 10);
        const zt = Math.log(thr / (1 - thr));
        if (thr > 0 && thr < 1 && Math.abs(w) > 1e-3) {
          const xb = (zt - b) / w;
          if (xb > -XL && xb < XL) {
            ctx.strokeStyle = C.acc;
            ctx.lineWidth = 2;
            ctx.setLineDash([6, 4]);
            ctx.beginPath();
            ctx.moveTo(X(xb), T);
            ctx.lineTo(X(xb), T + ph);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = C.acc;
            ctx.textAlign = xb > 0 ? 'right' : 'left';
            ctx.fillText('frontera x=' + fnum(xb, 2), X(xb) + (xb > 0 ? -5 : 5), T + 28);
          }
        }
        ctx.strokeStyle = C.bad;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.moveTo(L, Y(thr));
        ctx.lineTo(ww - R, Y(thr));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = C.bad;
        ctx.textAlign = 'left';
        ctx.fillText('umbral ' + thr.toFixed(2), L + 4, Y(thr) - 4);
        ctx.strokeStyle = C.c1;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let i = 0; i <= 200; i++) {
          const x = -XL + 2 * XL * i / 200, px = X(x), py = Y(sig(w * x + b));
          i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        }
        ctx.stroke();
        ctx.fillStyle = C.c1;
        ctx.textAlign = 'right';
        ctx.fillText('P(y=1|x)', ww - R - 4, T + 14);
        pts.forEach(p => {
          const q = sig(w * p[0] + b), pr = q >= thr ? 1 : 0, y = p[1] + (p[1] ? -1 : 1) * Math.abs(p[2]) + p[2] * 0.5;
          ctx.fillStyle = p[1] ? C.c3 : C.c2;
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.arc(X(p[0]), Y(Math.min(1.04, Math.max(-0.04, y))), 5, 0, 7);
          ctx.fill();
          ctx.globalAlpha = 1;
          if (pr !== p[1]) {
            ctx.strokeStyle = C.bad;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(X(p[0]), Y(Math.min(1.04, Math.max(-0.04, y))), 8, 0, 7);
            ctx.stroke();
          }
        });
      });
      const ctrl = SIM.row(box);
      const sw = SIM.slider(ctrl, {
        label: 'w (pendiente)',
        min: -3,
        max: 3,
        step: 0.05,
        value: w,
        fmt: v => v.toFixed(2)
      }, v => {
        w = v;
        update();
      });
      const sb = SIM.slider(ctrl, {
        label: 'b (sesgo)',
        min: -6,
        max: 6,
        step: 0.05,
        value: b,
        fmt: v => v.toFixed(2)
      }, v => {
        b = v;
        update();
      });
      const st = SIM.slider(ctrl, {
        label: 'Umbral',
        min: 0.01,
        max: 0.99,
        step: 0.01,
        value: thr,
        fmt: v => v.toFixed(2)
      }, v => {
        thr = v;
        update();
      });
      const rd = SIM.readout(box);
      const btns = SIM.row(box);
      SIM.button(btns, 'Ajustar (descenso del gradiente)', () => {
        const n = pts.length, lr = 0.4;
        for (let it = 0; it < 200; it++) {
          let gw = 0, gb = 0;
          pts.forEach(p => {
            const e = sig(w * p[0] + b) - p[1];
            gw += e * p[0];
            gb += e;
          });
          w -= lr * gw / n;
          b -= lr * gb / n;
        }
        w = Math.max(-3, Math.min(3, w));
        b = Math.max(-6, Math.min(6, b));
        sw.set(w);
        sb.set(b);
        update();
      }, 'pri');
      SIM.button(btns, 'Reiniciar w, b', () => {
        w = -0.4;
        b = -2;
        sw.set(w);
        sb.set(b);
        update();
      });
      function update() {
        const m = metrics();
        rd.innerHTML = `<span>z = <b>${fnum(w, 2)}·x + ${fnum(b, 2)}</b></span><span>Log loss media <b>${fnum(m.ll)}</b></span><span>Accuracy <b>${(m.acc * 100).toFixed(0)}%</b></span>`;
        cv.redraw();
      }
      update();
      SIM.note(box, 'Puntos azules = clase 0 (abajo), naranjas = clase 1 (arriba); los rodeados en rojo están mal clasificados con ese umbral. Mueve <b>w</b> (pendiente), <b>b</b> (desplaza) y el <b>umbral</b> (solo mueve la frontera, no la sigmoide).');
    }
  }]);
})();

