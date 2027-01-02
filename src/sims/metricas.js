// Simuladores del tema «metricas», adaptados del artefacto «Repaso de Machine Learning» (sin las preguntas).
// Generado por script: edítalo a mano solo si hace falta.
import { registerTopic, addSims } from './registro.js';

/* metricas.js */
(function () {
  registerTopic({
    id: 'metricas',
    title: 'Métricas',
    simTitle: 'Mueve el umbral',
    initSim(el, SIM) {
      const N = 200, r = SIM.rng(11), Z = [];
      for (let i = 0; i < N; i++) Z.push(SIM.gauss(r));
      const st = {
        prop: 0.1,
        sep: 2,
        thr: 0.8
      };
      let sc = [], lb = [], roc = [[0, 0], [1, 1]], auc = 0.5, np = 0, nn = 0;
      const BINS = 20;
      function build() {
        np = Math.round(st.prop * N);
        nn = N - np;
        sc = [];
        lb = [];
        for (let i = 0; i < N; i++) {
          const l = i * 37 % N < np ? 1 : 0;
          lb.push(l);
          sc.push(1 / (1 + Math.exp(-(st.sep * (l ? 0.5 : -0.5) + Z[i]))));
        }
        const idx = sc.map((_, i) => i).sort((a, b) => sc[b] - sc[a]);
        let tp = 0, fp = 0;
        roc = [[0, 0]];
        auc = 0;
        for (const i of idx) {
          const px = fp / nn, py = tp / np;
          if (lb[i]) tp++; else fp++;
          const x = fp / nn, y = tp / np;
          auc += (x - px) * (y + py) / 2;
          roc.push([x, y]);
        }
      }
      function conf() {
        let tn = 0, fp = 0, fn = 0, tp = 0;
        for (let i = 0; i < N; i++) {
          const p = sc[i] >= st.thr;
          if (lb[i]) {
            p ? tp++ : fn++;
          } else {
            p ? fp++ : tn++;
          }
        }
        return {
          tn,
          fp,
          fn,
          tp
        };
      }
      const row = SIM.row(el);
      const sP = SIM.slider(row, {
        label: 'Proporción de positivos',
        min: 5,
        max: 50,
        step: 1,
        value: 10,
        fmt: v => v + '%'
      }, v => {
        st.prop = v / 100;
        build();
        update();
      });
      const sS = SIM.slider(row, {
        label: 'Separación entre clases',
        min: 0,
        max: 5,
        step: 0.1,
        value: 2,
        fmt: v => v.toFixed(1)
      }, v => {
        st.sep = v;
        build();
        update();
      });
      const sT = SIM.slider(row, {
        label: 'Umbral',
        min: 0,
        max: 1,
        step: 0.01,
        value: 0.8,
        fmt: v => v.toFixed(2)
      }, v => {
        st.thr = v;
        update();
      });
      const row2 = SIM.row(el);
      function preset(prop, sep, thr) {
        st.prop = prop;
        st.sep = sep;
        st.thr = thr;
        sP.set(Math.round(prop * 100));
        sS.set(sep);
        sT.set(thr);
        build();
        update();
      }
      SIM.button(row2, 'Detector de cáncer', () => preset(0.08, 2, 0.15), 'pri');
      SIM.button(row2, 'Filtro de spam', () => preset(0.3, 2, 0.85), 'pri');
      const hist = SIM.canvas(el, 0.6, (ctx, w, h) => {
        const c = SIM.col(), L = 36, R = 10, T = 24, B = 36, pw = w - L - R, ph = h - T - B;
        const cn = new Array(BINS).fill(0), cp = new Array(BINS).fill(0);
        for (let i = 0; i < N; i++) {
          const b = Math.min(BINS - 1, Math.floor(sc[i] * BINS));
          (lb[i] ? cp : cn)[b]++;
        }
        const mx = Math.max(4, ...cn, ...cp);
        ctx.font = '13px Inter, sans-serif';
        ctx.fillStyle = c.muted;
        ctx.strokeStyle = c.line;
        ctx.lineWidth = 1;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.beginPath();
        ctx.moveTo(L, T);
        ctx.lineTo(L, T + ph);
        ctx.lineTo(L + pw, T + ph);
        ctx.stroke();
        ctx.fillText(String(mx), L - 5, T + 4);
        ctx.fillText('0', L - 5, T + ph);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        [0, 0.5, 1].forEach(v => ctx.fillText(v.toString(), L + v * pw, T + ph + 4));
        ctx.fillText('Puntuación del modelo (prob. de positivo)', L + pw / 2, T + ph + 19);
        const bw = pw / BINS;
        for (let b = 0; b < BINS; b++) {
          const x = L + b * bw, hn = cn[b] / mx * ph, hp = cp[b] / mx * ph;
          ctx.fillStyle = c.c1;
          ctx.fillRect(x + 1, T + ph - hn, bw / 2 - 1, hn);
          ctx.fillStyle = c.c2;
          ctx.fillRect(x + bw / 2, T + ph - hp, bw / 2 - 1, hp);
        }
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        ctx.fillStyle = c.c1;
        ctx.fillText('Negativos', L + 8, T + 8);
        ctx.fillStyle = c.c2;
        ctx.fillText('Positivos', L + 92, T + 8);
        const x = L + st.thr * pw;
        ctx.strokeStyle = c.ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, T);
        ctx.lineTo(x, T + ph);
        ctx.stroke();
        ctx.fillStyle = c.ink;
        ctx.beginPath();
        ctx.moveTo(x - 6, T);
        ctx.lineTo(x + 6, T);
        ctx.lineTo(x, T + 9);
        ctx.fill();
        ctx.textAlign = x > L + pw - 110 ? 'right' : 'left';
        ctx.fillText('umbral ' + st.thr.toFixed(2) + ' → positivo', x + (ctx.textAlign === 'left' ? 8 : -8), T + 22);
      });
      hist.cv.style.touchAction = 'pan-y';
      hist.cv.style.cursor = 'ew-resize';
      let drag = false;
      const setFromEvt = e => {
        const L = 36, R = 10, pw = hist.w - L - R, [px] = hist.pos(e);
        const v = Math.round(Math.max(0, Math.min(1, (px - L) / pw)) * 100) / 100;
        st.thr = v;
        sT.set(v);
        update();
      };
      hist.cv.addEventListener('pointerdown', e => {
        drag = true;
        hist.cv.setPointerCapture(e.pointerId);
        setFromEvt(e);
      });
      hist.cv.addEventListener('pointermove', e => {
        if (drag) setFromEvt(e);
      });
      const stop = () => {
        drag = false;
      };
      hist.cv.addEventListener('pointerup', stop);
      hist.cv.addEventListener('pointercancel', stop);
      const warn = document.createElement('div');
      warn.style.cssText = 'display:none;margin:8px 0;padding:8px 12px;border-left:4px solid var(--bad);background:var(--mist);font-weight:600';
      warn.textContent = 'Fíjate: accuracy alta aunque el recall sea bajo (clases desbalanceadas).';
      el.appendChild(warn);
      const mat = document.createElement('div');
      mat.style.cssText = 'display:flex;flex-wrap:wrap;gap:16px;align-items:flex-start;margin:8px 0';
      el.appendChild(mat);
      const left = document.createElement('div');
      left.style.cssText = 'flex:1 1 260px;min-width:240px';
      const right = document.createElement('div');
      right.style.cssText = 'flex:1 1 240px;min-width:220px';
      mat.appendChild(left);
      mat.appendChild(right);
      const cell = (k, lab, col) => `<div style="background:var(--mist);border-radius:8px;padding:8px 4px;text-align:center;border-bottom:4px solid var(${col})"><div style="font-size:12px;opacity:.8">${lab}</div><div id="mx-${k}" style="font-size:30px;font-weight:700;line-height:1.1;color:var(${col})">0</div></div>`;
      const hd = t => `<div style="font-size:12px;text-align:center;align-self:center;opacity:.8">${t}</div>`;
      left.innerHTML = `<div style="display:grid;grid-template-columns:70px 1fr 1fr;gap:6px">
      <div></div>${hd('Predice negativo')}${hd('Predice positivo')}
      ${hd('Real negativo')}${cell('tn', 'TN (acierto)', '--good')}${cell('fp', 'FP (falsa alarma)', '--bad')}
      ${hd('Real positivo')}${cell('fn', 'FN (se escapa)', '--bad')}${cell('tp', 'TP (acierto)', '--good')}
    </div>`;
      const ro = SIM.readout(left);
      const $ = id => left.querySelector('#mx-' + id);
      const rocC = SIM.canvas(right, 1, (ctx, w, h) => {
        const c = SIM.col(), L = 40, R = 10, T = 10, B = 38, pw = w - L - R, ph = h - T - B;
        const X = v => L + v * pw, Y = v => T + (1 - v) * ph;
        ctx.font = '13px Inter, sans-serif';
        ctx.lineWidth = 1;
        ctx.strokeStyle = c.line;
        ctx.fillStyle = c.muted;
        ctx.strokeRect(L, T, pw, ph);
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(X(0), Y(0));
        ctx.lineTo(X(1), Y(1));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('FPR (1 − especificidad)', L + pw / 2, T + ph + 18);
        [0, 1].forEach(v => ctx.fillText(String(v), X(v), T + ph + 3));
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        [0, 1].forEach(v => ctx.fillText(String(v), L - 5, Y(v)));
        ctx.save();
        ctx.translate(11, T + ph / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.textAlign = 'center';
        ctx.fillText('TPR (recall)', 0, 0);
        ctx.restore();
        ctx.strokeStyle = c.c3;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        roc.forEach(([x, y], i) => i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y)));
        ctx.stroke();
        const m = conf(), tpr = np ? m.tp / np : 0, fpr = nn ? m.fp / nn : 0;
        ctx.fillStyle = c.bad;
        ctx.strokeStyle = c.ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(X(fpr), Y(tpr), 6, 0, 7);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = c.ink;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText('AUC = ' + auc.toFixed(3), L + pw - 8, T + ph - 8);
      });
      SIM.note(right, 'El punto rojo es el umbral actual sobre la curva ROC; la diagonal es el azar (AUC 0.5).');
      function update() {
        const m = conf(), tot = N;
        $('tn').textContent = m.tn;
        $('fp').textContent = m.fp;
        $('fn').textContent = m.fn;
        $('tp').textContent = m.tp;
        const f = (a, b) => b ? a / b : null, fm = v => v === null ? '—' : v.toFixed(3);
        const acc = (m.tp + m.tn) / tot, rec = f(m.tp, m.tp + m.fn), esp = f(m.tn, m.tn + m.fp), pre = f(m.tp, m.tp + m.fp);
        const f1 = pre !== null && rec !== null && pre + rec > 0 ? 2 * pre * rec / (pre + rec) : null;
        ro.innerHTML = `<span>Accuracy <b>${fm(acc)}</b></span><span>Precisión <b>${fm(pre)}</b></span><span>Recall <b>${fm(rec)}</b></span><span>Especificidad <b>${fm(esp)}</b></span><span>F1 <b>${fm(f1)}</b></span>`;
        warn.style.display = st.prop <= 0.15 && rec !== null && acc >= 0.8 && acc - rec > 0.15 || st.prop <= 0.15 && rec === null ? 'block' : 'none';
        if (st.prop <= 0.15 && acc >= 0.8 && (rec === null || acc - rec > 0.15)) warn.style.display = 'block'; else warn.style.display = 'none';
        hist.redraw();
        rocC.redraw();
      }
      SIM.note(el, 'Qué mirar: arrastra la línea del umbral (o el slider). Bajarlo sube el recall y baja la precisión; con pocos positivos la accuracy sigue alta aunque el recall sea bajo. El AUC solo cambia con la separación entre clases, nunca con el umbral.');
      build();
      update();
    }
  });
})();


/* metricas-extra.js */
(function () {
  function hbar(ctx, x, y, w, h, v, color, col) {
    ctx.fillStyle = col.mist;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, Math.max(0, Math.min(1, v)) * w, h);
  }
  addSims('metricas', [{
    tab: 'Regresión: MSE, MAE, R²',
    title: 'Regresión: el outlier y MSE vs MAE',
    init(el, SIM) {
      const X0 = [0.5, 1, 1.6, 2.2, 2.8, 3.4, 4, 4.6, 5.2, 5.8, 6.4, 7, 7.6, 9, 9.6];
      const r = SIM.rng(7);
      const pts = X0.map(x => ({
        x,
        y: 2 + 1.2 * x + SIM.gauss(r) * 1.3
      }));
      pts.push({
        x: 8.2,
        y: 19
      });
      const OI = pts.length - 1;
      const st = {
        mode: 'fit',
        drag: false
      };
      const XR = [0, 10.5], YR = [-4, 26];
      const fixedLine = {
        a: 2,
        b: 1.2
      };
      function fit() {
        const n = pts.length;
        let mx = 0, my = 0;
        pts.forEach(p => {
          mx += p.x;
          my += p.y;
        });
        mx /= n;
        my /= n;
        let sxy = 0, sxx = 0;
        pts.forEach(p => {
          sxy += (p.x - mx) * (p.y - my);
          sxx += (p.x - mx) ** 2;
        });
        const b = sxy / sxx;
        return {
          a: my - b * mx,
          b
        };
      }
      function line() {
        if (st.mode === 'fit') return fit();
        if (st.mode === 'mean') {
          let m = 0;
          pts.forEach(p => m += p.y);
          return {
            a: m / pts.length,
            b: 0
          };
        }
        if (st.mode === 'bad') return {
          a: 18,
          b: -1.1
        };
        return fixedLine;
      }
      function stats() {
        const L = line(), n = pts.length;
        let se = 0, ae = 0, my = 0;
        pts.forEach(p => my += p.y);
        my /= n;
        let st2 = 0;
        const res = pts.map(p => {
          const e = p.y - (L.a + L.b * p.x);
          se += e * e;
          ae += Math.abs(e);
          st2 += (p.y - my) ** 2;
          return e;
        });
        return {
          L,
          res,
          mse: se / n,
          mae: ae / n,
          rmse: Math.sqrt(se / n),
          r2: 1 - se / st2,
          se,
          ae
        };
      }
      const o = SIM.canvas(el, 0.68, (ctx, w, h) => {
        const c = SIM.col(), S = stats(), m = {
          l: 34,
          r: 10,
          t: 10,
          b: 24
        };
        const px = x => m.l + (x - XR[0]) / (XR[1] - XR[0]) * (w - m.l - m.r), py = y => h - m.b - (y - YR[0]) / (YR[1] - YR[0]) * (h - m.t - m.b);
        ctx.font = '13px Inter, sans-serif';
        ctx.strokeStyle = c.line;
        ctx.fillStyle = c.muted;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(m.l, m.t);
        ctx.lineTo(m.l, h - m.b);
        ctx.lineTo(w - m.r, h - m.b);
        ctx.stroke();
        ctx.textAlign = 'right';
        [0, 10, 20].forEach(v => ctx.fillText(v, m.l - 5, py(v) + 4));
        ctx.textAlign = 'center';
        [0, 5, 10].forEach(v => ctx.fillText(v, px(v), h - 8));
        ctx.strokeStyle = c.c1;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(px(XR[0]), py(S.L.a + S.L.b * XR[0]));
        ctx.lineTo(px(XR[1]), py(S.L.a + S.L.b * XR[1]));
        ctx.stroke();
        pts.forEach((p, i) => {
          ctx.strokeStyle = i === OI ? c.bad : c.muted;
          ctx.lineWidth = i === OI ? 2.5 : 1.2;
          ctx.beginPath();
          ctx.moveTo(px(p.x), py(p.y));
          ctx.lineTo(px(p.x), py(p.y - S.res[i]));
          ctx.stroke();
        });
        pts.forEach((p, i) => {
          ctx.fillStyle = i === OI ? c.bad : c.c2;
          ctx.beginPath();
          ctx.arc(px(p.x), py(p.y), i === OI ? 8 : 4.5, 0, 7);
          ctx.fill();
          if (i === OI) {
            ctx.strokeStyle = c.ink;
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.fillStyle = c.ink;
            ctx.textAlign = 'right';
            ctx.fillText('outlier ↕', px(p.x) - 12, py(p.y) + 4);
          }
        });
        o.map = {
          px,
          py
        };
      });
      o.cv.style.touchAction = 'none';
      o.cv.style.cursor = 'ns-resize';
      const ro = SIM.readout(el);
      const bars = SIM.canvas(el, 0.3, (ctx, w, h) => {
        const c = SIM.col(), S = stats();
        ctx.font = '13px Inter, sans-serif';
        ctx.textBaseline = 'middle';
        const fm = S.res[OI] ** 2 / S.se, fa = Math.abs(S.res[OI]) / S.ae, lw = 118, bw = w - lw - 52;
        ctx.fillStyle = c.ink;
        ctx.textAlign = 'left';
        ctx.fillText('Outlier en el MSE', 2, h * 0.27);
        ctx.fillText('Outlier en el MAE', 2, h * 0.73);
        hbar(ctx, lw, h * 0.27 - 8, bw, 16, fm, c.bad, c);
        hbar(ctx, lw, h * 0.73 - 8, bw, 16, fa, c.c1, c);
        ctx.fillStyle = c.ink;
        ctx.fillText(Math.round(fm * 100) + '%', lw + bw + 6, h * 0.27);
        ctx.fillText(Math.round(fa * 100) + '%', lw + bw + 6, h * 0.73);
      });
      function upd() {
        const S = stats();
        ro.innerHTML = `<span>MSE <b>${S.mse.toFixed(2)}</b></span><span>MAE <b>${S.mae.toFixed(2)}</b></span><span>RMSE <b>${S.rmse.toFixed(2)}</b></span><span>R² <b>${S.r2.toFixed(3)}</b></span>`;
        o.redraw();
        bars.redraw();
      }
      o.cv.addEventListener('pointerdown', e => {
        const [x, y] = o.pos(e), p = pts[OI];
        if (Math.hypot(x - o.map.px(p.x), y - o.map.py(p.y)) < 26) {
          st.drag = true;
          o.cv.setPointerCapture(e.pointerId);
          mv(e);
        }
      });
      function mv(e) {
        const [, y] = o.pos(e);
        const m = o.map;
        const yy = YR[0] + (o.h - 24 - y) / (o.h - 24 - 10) * (YR[1] - YR[0]);
        pts[OI].y = Math.max(YR[0] + 1, Math.min(YR[1] - 1, yy));
        upd();
      }
      o.cv.addEventListener('pointermove', e => {
        if (st.drag) mv(e);
      });
      const end = () => {
        st.drag = false;
      };
      o.cv.addEventListener('pointerup', end);
      o.cv.addEventListener('pointercancel', end);
      const row = SIM.row(el);
      const bt = SIM.button(row, 'Reajustar recta: SÍ', () => {
        st.mode = st.mode === 'fit' ? 'fixed' : 'fit';
        lab();
        upd();
      }, 'pri');
      function lab() {
        bt.textContent = 'Reajustar recta: ' + (st.mode === 'fit' ? 'SÍ' : 'NO');
      }
      SIM.button(row, 'Recta original', () => {
        st.mode = 'fixed';
        lab();
        upd();
      });
      SIM.button(row, 'Modelo = la media', () => {
        st.mode = 'mean';
        lab();
        upd();
      });
      SIM.button(row, 'Modelo malo', () => {
        st.mode = 'bad';
        lab();
        upd();
      });
      SIM.button(row, 'Reiniciar outlier', () => {
        pts[OI].y = 19;
        upd();
      });
      SIM.note(el, 'Arrastra el punto rojo en vertical. Con "Reajustar" en NO la recta es fija: mira cómo el MSE se dispara y la barra roja se come casi todo, mientras el MAE sube poco. Con SÍ la recta se inclina hacia el outlier. "Modelo = la media" da R² = 0; "Modelo malo" da R² negativo (peor que predecir la media).');
      upd();
    }
  }, {
    tab: 'Micro vs macro',
    title: 'Micro vs macro con clases desbalanceadas',
    init(el, SIM) {
      const names = ['A', 'B', 'C'], S = {
        n: [200, 30, 20],
        acc: [90, 50, 40]
      };
      const sl = [], ac = [];
      function calc() {
        const act = [0, 1, 2].filter(k => S.n[k] > 0), tp = [0, 0, 0], fp = [0, 0, 0];
        act.forEach(k => {
          tp[k] = S.n[k] * S.acc[k] / 100;
          const err = S.n[k] - tp[k], oth = act.filter(j => j !== k);
          oth.forEach(j => fp[j] += err / oth.length);
        });
        const pr = [0, 0, 0], rc = [0, 0, 0];
        act.forEach(k => {
          pr[k] = tp[k] + fp[k] > 0 ? tp[k] / (tp[k] + fp[k]) : 0;
          rc[k] = tp[k] / S.n[k];
        });
        const N = act.reduce((s, k) => s + S.n[k], 0), T = act.reduce((s, k) => s + tp[k], 0);
        const mac = a => act.length ? act.reduce((s, k) => s + a[k], 0) / act.length : 0;
        return {
          act,
          pr,
          rc,
          micro: N ? T / N : 0,
          macP: mac(pr),
          macR: mac(rc)
        };
      }
      const o = SIM.canvas(el, 0.78, (ctx, w, h) => {
        const c = SIM.col(), R = calc();
        ctx.font = '13px Inter, sans-serif';
        ctx.textBaseline = 'middle';
        const rows = [['A', 0], ['B', 1], ['C', 2], ['Macro', 3], ['Micro', 4]], rh = h / rows.length, lw = 52, bw = w - lw - 8;
        ctx.strokeStyle = c.line;
        ctx.lineWidth = 1;
        rows.forEach(([nm, i], ri) => {
          const y = ri * rh, off = i < 3 && !R.act.includes(i);
          let p, r2;
          if (i < 3) {
            p = R.pr[i];
            r2 = R.rc[i];
          } else if (i === 3) {
            p = R.macP;
            r2 = R.macR;
          } else {
            p = R.micro;
            r2 = R.micro;
          }
          if (i === 3) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
          }
          ctx.fillStyle = i >= 3 ? c.acc : c.ink;
          ctx.textAlign = 'left';
          ctx.fillText(nm, 2, y + rh / 2);
          if (off) {
            ctx.fillStyle = c.muted;
            ctx.fillText('sin muestras', lw, y + rh / 2);
            return;
          }
          const bh = Math.min(15, rh * 0.3);
          hbar(ctx, lw, y + rh / 2 - bh - 1, bw, bh, p, c.c1, c);
          hbar(ctx, lw, y + rh / 2 + 1, bw, bh, r2, c.c2, c);
          ctx.font = '12px Inter, sans-serif';
          ctx.fillStyle = c.ink;
          ctx.fillText('P ' + p.toFixed(3), lw + 4, y + rh / 2 - bh / 2 - 1);
          ctx.fillText('R ' + r2.toFixed(3), lw + 4, y + rh / 2 + bh / 2 + 1);
          ctx.font = '13px Inter, sans-serif';
        });
      });
      const ro = SIM.readout(el);
      function upd() {
        const R = calc();
        ro.innerHTML = `<span>Micro (P=R=acc) <b>${R.micro.toFixed(3)}</b></span><span>Macro precisión <b>${R.macP.toFixed(3)}</b></span><span>Macro recall <b>${R.macR.toFixed(3)}</b></span>`;
        o.redraw();
      }
      const rowN = SIM.row(el), rowA = SIM.row(el);
      names.forEach((nm, k) => {
        sl.push(SIM.slider(rowN, {
          label: 'Muestras ' + nm,
          min: 0,
          max: 300,
          step: 5,
          value: S.n[k]
        }, v => {
          S.n[k] = v;
          upd();
        }));
        ac.push(SIM.slider(rowA, {
          label: 'Acierto ' + nm,
          min: 0,
          max: 100,
          step: 0.01,
          value: S.acc[k],
          fmt: v => v.toFixed(0) + '%'
        }, v => {
          S.acc[k] = v;
          upd();
        }));
      });
      function load(n, a) {
        for (let k = 0; k < 3; k++) {
          S.n[k] = n[k];
          S.acc[k] = a[k];
          sl[k].set(n[k]);
          ac[k].set(a[k]);
        }
        upd();
      }
      const rb = SIM.row(el);
      SIM.button(rb, 'Ejemplo del notebook', () => load([150, 100, 0], [200 / 3, 75, 0]), 'pri');
      SIM.button(rb, 'Desbalanceo (A grande)', () => load([200, 30, 20], [90, 50, 40]));
      SIM.button(rb, 'Clases iguales', () => load([100, 100, 100], [90, 50, 40]));
      SIM.note(el, 'Azul = precisión, naranja = recall por clase. <b>Micro</b> suma todos los aciertos y pesa por nº de muestras (domina la clase grande). <b>Macro</b> promedia las clases por igual: úsalo si te importan todas las clases, también las pequeñas, porque no esconde su mal rendimiento. Los errores de una clase se reparten a partes iguales entre las otras.');
      upd();
    }
  }, {
    tab: 'Métricas de clustering',
    title: 'Homogeneidad, completitud y V-measure',
    init(el, SIM) {
      const NC = 3, PER = 6, K = 4;
      const r = SIM.rng(11), centers = [[0.2, 0.3], [0.72, 0.28], [0.45, 0.78]];
      const P = [];
      centers.forEach((cc, ci) => {
        for (let i = 0; i < PER; i++) P.push({
          x: Math.max(0.05, Math.min(0.95, cc[0] + SIM.gauss(r) * 0.07)),
          y: Math.max(0.07, Math.min(0.93, cc[1] + SIM.gauss(r) * 0.08)),
          cls: ci,
          k: ci
        });
      });
      const set = f => P.forEach((p, i) => {
        p.k = f(p, i);
      });
      function metrics() {
        const N = P.length, n = [], nk = Array(K).fill(0), nc = Array(NC).fill(0);
        for (let c = 0; c < NC; c++) n.push(Array(K).fill(0));
        P.forEach(p => {
          n[p.cls][p.k]++;
          nk[p.k]++;
          nc[p.cls]++;
        });
        const H = a => -a.reduce((s, v) => v > 0 ? s + v / N * Math.log(v / N) : s, 0);
        const Hc = H(nc), Hk = H(nk);
        let HcK = 0, HkC = 0;
        for (let c = 0; c < NC; c++) for (let k = 0; k < K; k++) {
          const v = n[c][k];
          if (v > 0) {
            HcK -= v / N * Math.log(v / nk[k]);
            HkC -= v / N * Math.log(v / nc[c]);
          }
        }
        const hom = Hc === 0 ? 1 : 1 - HcK / Hc, com = Hk === 0 ? 1 : 1 - HkC / Hk, v = hom + com === 0 ? 0 : 2 * hom * com / (hom + com);
        return {
          hom,
          com,
          v
        };
      }
      const o = SIM.canvas(el, 0.62, (ctx, w, h) => {
        const c = SIM.col();
        ctx.font = '13px Inter, sans-serif';
        ctx.strokeStyle = c.line;
        ctx.lineWidth = 1;
        ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
        P.forEach(p => {
          const x = p.x * w, y = p.y * h, s = 11;
          ctx.fillStyle = c.cls[p.k];
          ctx.strokeStyle = c.ink;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          if (p.cls === 0) ctx.arc(x, y, s, 0, 7); else if (p.cls === 1) ctx.rect(x - s, y - s, 2 * s, 2 * s); else {
            ctx.moveTo(x, y - s - 1);
            ctx.lineTo(x + s + 1, y + s);
            ctx.lineTo(x - s - 1, y + s);
            ctx.closePath();
          }
          ctx.fill();
          ctx.stroke();
        });
        ctx.fillStyle = c.muted;
        ctx.textAlign = 'left';
        ctx.fillText('forma = clase real · color = cluster', 8, h - 8);
      });
      o.cv.style.cursor = 'pointer';
      const ro = SIM.readout(el);
      const bars = SIM.canvas(el, 0.36, (ctx, w, h) => {
        const c = SIM.col(), M = metrics();
        ctx.font = '13px Inter, sans-serif';
        ctx.textBaseline = 'middle';
        const items = [['Homogeneidad', M.hom, c.c1], ['Completitud', M.com, c.c2], ['V-measure', M.v, c.acc]], lw = 108, bw = w - lw - 48, rh = h / 3;
        items.forEach(([nm, v, col], i) => {
          const y = i * rh + rh / 2;
          ctx.fillStyle = c.ink;
          ctx.textAlign = 'left';
          ctx.fillText(nm, 2, y);
          hbar(ctx, lw, y - 8, bw, 16, v, col, c);
          ctx.fillStyle = c.ink;
          ctx.fillText(v.toFixed(2), lw + bw + 6, y);
        });
      });
      function upd() {
        const M = metrics();
        ro.innerHTML = `<span>Homogeneidad <b>${M.hom.toFixed(3)}</b></span><span>Completitud <b>${M.com.toFixed(3)}</b></span><span>V-measure <b>${M.v.toFixed(3)}</b></span>`;
        o.redraw();
        bars.redraw();
      }
      o.cv.addEventListener('click', e => {
        const [x, y] = o.pos(e);
        let b = -1, bd = 24;
        P.forEach((p, i) => {
          const d = Math.hypot(p.x * o.w - x, p.y * o.h - y);
          if (d < bd) {
            bd = d;
            b = i;
          }
        });
        if (b >= 0) {
          P[b].k = (P[b].k + 1) % K;
          upd();
        }
      });
      const row = SIM.row(el);
      SIM.button(row, 'Perfecto', () => {
        set(p => p.cls);
        upd();
      }, 'pri');
      SIM.button(row, 'Partir una clase en 2 clusters', () => {
        let j = 0;
        set(p => p.cls === 0 ? j++ % 2 ? 3 : 0 : p.cls);
        upd();
      });
      SIM.button(row, 'Juntar dos clases en 1 cluster', () => {
        set(p => p.cls === 2 ? 1 : p.cls);
        upd();
      });
      SIM.button(row, 'Aleatorio', () => {
        const q = SIM.rng(Math.random() * 1e9 | 0);
        set(() => Math.floor(q() * 3));
        upd();
      });
      SIM.note(el, 'Haz clic en un punto para cambiarle de cluster (color). <b>Homogeneidad</b> = 1 si cada cluster tiene una sola clase; <b>completitud</b> = 1 si cada clase está entera en un solo cluster; V-measure = su media armónica. Se calculan con entropías: h = 1 − H(C|K)/H(C), c = 1 − H(K|C)/H(K).');
      upd();
    }
  }]);
})();

