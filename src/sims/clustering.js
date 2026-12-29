// Simuladores del tema «clustering», adaptados del artefacto «Repaso de Machine Learning» (sin las preguntas).
// Generado por script: edítalo a mano solo si hace falta.
import { registerTopic, addSims } from './registro.js';

/* clustering.js */
(function () {
  registerTopic({
    id: 'clustering',
    title: 'Clustering',
    simTitle: 'K-means vs DBSCAN',
    initSim(el, SIM) {
      const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      void reduce;
      const XW = 1.4;
      const gen = {
        blobs(r) {
          const p = [];
          [[.25, .3], [.72, .3], [.5, .75]].forEach(([x, y]) => {
            for (let i = 0; i < 50; i++) p.push([x + .2 + SIM.gauss(r) * .055, y + SIM.gauss(r) * .055]);
          });
          return p;
        },
        moons(r) {
          const p = [];
          for (let i = 0; i < 75; i++) {
            const t = Math.PI * r();
            p.push([.55 + .3 * Math.cos(t) + SIM.gauss(r) * .03, .4 + .3 * Math.sin(t) + SIM.gauss(r) * .03]);
            const u = Math.PI * r();
            p.push([.85 + .3 * Math.cos(u) + SIM.gauss(r) * .03, .55 - .3 * Math.sin(u) + SIM.gauss(r) * .03]);
          }
          return p;
        },
        rings(r) {
          const p = [];
          for (let i = 0; i < 150; i++) {
            const inner = i < 50, rad = (inner ? .12 : .35) + SIM.gauss(r) * .015, t = 2 * Math.PI * r();
            p.push([.7 + rad * Math.cos(t), .5 + rad * Math.sin(t)]);
          }
          return p;
        },
        noise(r) {
          const p = gen.blobs(r).filter((_, i) => i % 50 < 40);
          for (let i = 0; i < 30; i++) p.push([.2 + r() * 1.0, .03 + r() * .94]);
          return p;
        }
      };
      const S = {
        ds: 'blobs',
        mode: 'km',
        pts: [],
        k: 3,
        cents: [],
        labels: null,
        iter: 0,
        next: 'assign',
        conv: false,
        seed: 11,
        eps: .07,
        ms: 5,
        db: [],
        hover: null,
        sil: null,
        elbow: null
      };
      const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
      const nearest = (p, C) => {
        let b = 0, bd = Infinity;
        C.forEach((c, i) => {
          const d = d2(p, c);
          if (d < bd) {
            bd = d;
            b = i;
          }
        });
        return b;
      };
      const update = (pts, labels, C) => C.map((c, j) => {
        let sx = 0, sy = 0, n = 0;
        pts.forEach((p, i) => {
          if (labels[i] === j) {
            sx += p[0];
            sy += p[1];
            n++;
          }
        });
        return n ? [sx / n, sy / n] : c;
      });
      const inertia = (pts, labels, C) => pts.reduce((s, p, i) => s + d2(p, C[labels[i]]), 0);
      const silhouette = (pts, labels) => {
        const ks = [...new Set(labels)];
        if (ks.length < 2) return null;
        let tot = 0;
        pts.forEach((p, i) => {
          const sum = {}, cnt = {};
          pts.forEach((q, j) => {
            if (i !== j) {
              const l = labels[j];
              sum[l] = (sum[l] || 0) + Math.sqrt(d2(p, q));
              cnt[l] = (cnt[l] || 0) + 1;
            }
          });
          if (!cnt[labels[i]]) return;
          const a = sum[labels[i]] / cnt[labels[i]];
          let b = Infinity;
          ks.forEach(l => {
            if (l !== labels[i] && cnt[l]) b = Math.min(b, sum[l] / cnt[l]);
          });
          tot += (b - a) / Math.max(a, b);
        });
        return tot / pts.length;
      };
      const bbox = () => {
        let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
        S.pts.forEach(p => {
          x0 = Math.min(x0, p[0]);
          x1 = Math.max(x1, p[0]);
          y0 = Math.min(y0, p[1]);
          y1 = Math.max(y1, p[1]);
        });
        return [x0, x1, y0, y1];
      };
      const randCents = () => {
        const [x0, x1, y0, y1] = bbox(), r = SIM.rng(S.seed++ * 7919 + 13);
        return Array.from({
          length: S.k
        }, () => [x0 + r() * (x1 - x0), y0 + r() * (y1 - y0)]);
      };
      const dbscan = (pts, eps, ms) => {
        const n = pts.length, lab = new Array(n).fill(undefined), e2 = eps * eps;
        const nb = i => {
          const o = [];
          for (let j = 0; j < n; j++) if (d2(pts[i], pts[j]) <= e2) o.push(j);
          return o;
        };
        let c = 0;
        for (let i = 0; i < n; i++) {
          if (lab[i] !== undefined) continue;
          const N = nb(i);
          if (N.length < ms) {
            lab[i] = -1;
            continue;
          }
          lab[i] = c;
          const q = N.slice();
          while (q.length) {
            const j = q.pop();
            if (lab[j] === -1) lab[j] = c;
            if (lab[j] !== undefined) continue;
            lab[j] = c;
            const M = nb(j);
            if (M.length >= ms) q.push(...M);
          }
          c++;
        }
        return {
          lab,
          n: c
        };
      };
      const computeElbow = () => {
        const res = [];
        for (let k = 1; k <= 8; k++) {
          let best = Infinity;
          for (let t = 0; t < 4; t++) {
            const r = SIM.rng(k * 101 + t * 17 + 5);
            let C = Array.from({
              length: k
            }, () => S.pts[Math.floor(r() * S.pts.length)].slice()), L = null;
            for (let it = 0; it < 60; it++) {
              const nl = S.pts.map(p => nearest(p, C));
              if (L && nl.every((v, i) => v === L[i])) break;
              L = nl;
              C = update(S.pts, L, C);
            }
            L = S.pts.map(p => nearest(p, C));
            best = Math.min(best, inertia(S.pts, L, C));
          }
          res.push(best);
        }
        S.elbow = res;
      };
      const row1 = SIM.row(el), rowK = SIM.row(el), rowD = SIM.row(el);
      SIM.select(row1, 'Dataset', [['blobs', 'Blobs (3 grupos)'], ['moons', 'Lunas'], ['rings', 'Anillos'], ['noise', 'Blobs + ruido']], v => {
        S.ds = v;
        loadData();
      });
      SIM.select(row1, 'Algoritmo', [['km', 'K-means'], ['db', 'DBSCAN']], v => {
        S.mode = v;
        refresh();
      });
      const kSl = SIM.slider(rowK, {
        label: 'k (clusters)',
        min: 1,
        max: 8,
        step: 1,
        value: 3
      }, v => {
        S.k = v;
        resetKM();
        refresh();
      });
      SIM.button(rowK, 'Nuevos centroides aleatorios', () => {
        resetKM();
        refresh();
      });
      SIM.button(rowK, '1 paso', () => {
        step();
        refresh();
      }, 'sig');
      SIM.button(rowK, 'Hasta converger', () => {
        let g = 0;
        while (!S.conv && g++ < 100) step();
        refresh();
      }, 'pri');
      SIM.slider(rowD, {
        label: 'eps',
        min: .01,
        max: .3,
        step: .01,
        value: S.eps,
        fmt: v => v.toFixed(2)
      }, v => {
        S.eps = v;
        refresh();
      });
      SIM.slider(rowD, {
        label: 'min_samples',
        min: 2,
        max: 15,
        step: 1,
        value: S.ms
      }, v => {
        S.ms = v;
        refresh();
      });
      const ro = SIM.readout(el);
      const main = SIM.canvas(el, 1 / XW, draw);
      main.cv.style.touchAction = 'none';
      const elbowWrap = document.createElement('div');
      el.appendChild(elbowWrap);
      const eb = SIM.canvas(elbowWrap, .38, drawElbow);
      SIM.note(el, 'Mira: con K-means pulsa "1 paso" y observa cómo alterna <b>asignar</b> y <b>mover centroides</b>; en Lunas/Anillos nunca acierta. Con DBSCAN mueve <b>eps</b>: muy bajo = ruido gris, muy alto = un solo cluster. Pasa el puntero por el lienzo para ver el círculo de radio eps.');
      function geo(w, h) {
        const p = 10, s = Math.min((w - 2 * p) / XW, h - 2 * p);
        return {
          s,
          ox: (w - XW * s) / 2,
          oy: (h - s) / 2
        };
      }
      function shape(ctx, kind, x, y, r) {
        ctx.beginPath();
        if (kind === 0) ctx.arc(x, y, r, 0, 6.2832); else if (kind === 1) ctx.rect(x - r, y - r, 2 * r, 2 * r); else {
          ctx.moveTo(x, y - r * 1.2);
          ctx.lineTo(x + r * 1.1, y + r * .8);
          ctx.lineTo(x - r * 1.1, y + r * .8);
          ctx.closePath();
        }
        ctx.fill();
      }
      function draw(ctx, w, h) {
        const C = SIM.col(), g = geo(w, h), X = x => g.ox + x * g.s, Y = y => g.oy + (1 - y) * g.s;
        ctx.strokeStyle = C.line;
        ctx.lineWidth = 1;
        ctx.strokeRect(g.ox, g.oy, XW * g.s, g.s);
        ctx.font = '13px Inter, sans-serif';
        ctx.fillStyle = C.muted;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText('x1', g.ox + XW * g.s - 4, g.oy + g.s - 3);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('x2', g.ox + 4, g.oy + 3);
        const km = S.mode === 'km', L = km ? S.labels : S.db.lab;
        S.pts.forEach((p, i) => {
          const l = L ? L[i] : 0;
          if (l === -1) {
            ctx.fillStyle = C.muted;
            ctx.globalAlpha = .6;
            shape(ctx, 0, X(p[0]), Y(p[1]), 2.2);
            ctx.globalAlpha = 1;
          } else {
            ctx.fillStyle = C.cls[l % 5];
            shape(ctx, Math.floor(l / 5) % 3, X(p[0]), Y(p[1]), 4);
          }
        });
        if (km) S.cents.forEach((c, j) => {
          const x = X(c[0]), y = Y(c[1]), r = 11;
          ctx.beginPath();
          ctx.moveTo(x, y - r);
          ctx.lineTo(x + r, y);
          ctx.lineTo(x, y + r);
          ctx.lineTo(x - r, y);
          ctx.closePath();
          ctx.fillStyle = C.cls[j % 5];
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = C.ink;
          ctx.stroke();
        }); else if (S.hover) {
          const x = X(S.hover[0]), y = Y(S.hover[1]);
          ctx.beginPath();
          ctx.arc(x, y, S.eps * g.s, 0, 6.2832);
          ctx.fillStyle = C.acc;
          ctx.globalAlpha = .12;
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = C.acc;
          ctx.setLineDash([5, 4]);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      function drawElbow(ctx, w, h) {
        const C = SIM.col();
        if (!S.elbow) return;
        const L = 44, R = 12, T = 12, B = 26, mx = Math.max(...S.elbow), X = k => L + (k - 1) / 7 * (w - L - R), Y = v => T + (1 - v / mx) * (h - T - B);
        ctx.strokeStyle = C.line;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(L, T);
        ctx.lineTo(L, h - B);
        ctx.lineTo(w - R, h - B);
        ctx.stroke();
        ctx.font = '12px Inter, sans-serif';
        ctx.fillStyle = C.muted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        for (let k = 1; k <= 8; k++) ctx.fillText(k, X(k), h - B + 4);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('inercia (codo)', L + 6, T - 2);
        ctx.textAlign = 'right';
        ctx.fillText('k', w - 2, h - 14);
        ctx.strokeStyle = C.c1;
        ctx.lineWidth = 2;
        ctx.beginPath();
        S.elbow.forEach((v, i) => {
          i ? ctx.lineTo(X(i + 1), Y(v)) : ctx.moveTo(X(1), Y(v));
        });
        ctx.stroke();
        S.elbow.forEach((v, i) => {
          const on = i + 1 === S.k;
          ctx.fillStyle = on ? C.acc : C.c1;
          ctx.beginPath();
          ctx.arc(X(i + 1), Y(v), on ? 6 : 3.5, 0, 6.2832);
          ctx.fill();
        });
      }
      function resetKM() {
        S.cents = randCents();
        S.labels = null;
        S.iter = 0;
        S.next = 'assign';
        S.conv = false;
        step();
      }
      function step() {
        if (S.conv) return;
        if (S.next === 'assign') {
          const nl = S.pts.map(p => nearest(p, S.cents)), ch = !S.labels || nl.some((v, i) => v !== S.labels[i]);
          S.labels = nl;
          if (!ch) S.conv = true;
          S.next = 'update';
        } else {
          S.cents = update(S.pts, S.labels, S.cents);
          S.iter++;
          S.next = 'assign';
        }
      }
      function loadData() {
        S.pts = gen[S.ds](SIM.rng(5));
        S.elbow = null;
        computeElbow();
        resetKM();
        refresh();
      }
      function refresh() {
        const km = S.mode === 'km';
        rowK.style.display = km ? '' : 'none';
        rowD.style.display = km ? 'none' : '';
        elbowWrap.style.display = km ? '' : 'none';
        if (km) {
          const sil = silhouette(S.pts, S.labels), inr = inertia(S.pts, S.labels, S.cents);
          ro.innerHTML = `<span>Iteración <b>${S.iter}</b></span><span>Siguiente paso <b>${S.conv ? 'convergido' : S.next === 'assign' ? 'asignar puntos' : 'mover centroides'}</b></span><span>Inercia <b>${inr.toFixed(2)}</b></span><span>Silhouette medio <b>${sil === null ? '— (k=1)' : sil.toFixed(3)}</b></span>`;
          eb.redraw();
        } else {
          S.db = dbscan(S.pts, S.eps, S.ms);
          const noise = S.db.lab.filter(l => l === -1).length;
          ro.innerHTML = `<span>Clusters <b>${S.db.n}</b></span><span>Puntos ruido <b>${noise}</b></span><span>eps <b>${S.eps.toFixed(2)}</b></span><span>min_samples <b>${S.ms}</b></span>`;
        }
        main.redraw();
      }
      const setHover = e => {
        const [px, py] = main.pos(e), g = geo(main.w, main.h);
        S.hover = [(px - g.ox) / g.s, 1 - (py - g.oy) / g.s];
        if (S.mode === 'db') main.redraw();
      };
      main.cv.addEventListener('pointermove', setHover);
      main.cv.addEventListener('pointerdown', setHover);
      main.cv.addEventListener('pointerleave', () => {
        S.hover = null;
        if (S.mode === 'db') main.redraw();
      });
      kSl.set(3);
      loadData();
    }
  });
})();


/* clustering-extra.js */
(function () {
  const XW = 1.4;
  function geo(w, h, xw) {
    const p = 10, s = Math.min((w - 2 * p) / xw, h - 2 * p);
    return {
      s,
      ox: (w - xw * s) / 2,
      oy: (h - s) / 2
    };
  }
  function dist(a, b) {
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  }
  function shapeAt(ctx, kind, x, y, r) {
    ctx.beginPath();
    if (kind === 0) ctx.arc(x, y, r, 0, 6.2832); else ctx.rect(x - r, y - r, 2 * r, 2 * r);
  }
  addSims('clustering', [{
    tab: 'DBSCAN',
    title: 'DBSCAN: núcleo, frontera y ruido',
    init(el, SIM) {
      const gen = {
        moons(r) {
          const p = [];
          for (let i = 0; i < 75; i++) {
            const t = Math.PI * r();
            p.push([.55 + .3 * Math.cos(t) + SIM.gauss(r) * .03, .4 + .3 * Math.sin(t) + SIM.gauss(r) * .03]);
            const u = Math.PI * r();
            p.push([.85 + .3 * Math.cos(u) + SIM.gauss(r) * .03, .55 - .3 * Math.sin(u) + SIM.gauss(r) * .03]);
          }
          return p;
        },
        rings(r) {
          const p = [];
          for (let i = 0; i < 150; i++) {
            const inner = i < 50, rad = (inner ? .12 : .35) + SIM.gauss(r) * .015, t = 2 * Math.PI * r();
            p.push([.7 + rad * Math.cos(t), .5 + rad * Math.sin(t)]);
          }
          return p;
        },
        blobs(r) {
          const p = [];
          [[.45, .3], [.92, .3], [.7, .75]].forEach(([x, y]) => {
            for (let i = 0; i < 50; i++) p.push([x + SIM.gauss(r) * .055, y + SIM.gauss(r) * .055]);
          });
          return p;
        },
        noise(r) {
          const p = [];
          [[.45, .3], [.92, .3], [.7, .75]].forEach(([x, y]) => {
            for (let i = 0; i < 40; i++) p.push([x + SIM.gauss(r) * .055, y + SIM.gauss(r) * .055]);
          });
          for (let i = 0; i < 30; i++) p.push([.2 + r() * 1.0, .03 + r() * .94]);
          return p;
        }
      };
      const S = {
        ds: 'moons',
        pts: [],
        eps: .08,
        ms: 5,
        lab: [],
        cnt: [],
        core: [],
        sel: 0
      };
      const row1 = SIM.row(el);
      SIM.select(row1, 'Dataset', [['moons', 'Lunas'], ['rings', 'Anillos'], ['blobs', 'Blobs (3 grupos)'], ['noise', 'Blobs + ruido']], v => {
        S.ds = v;
        load();
      });
      const sEps = SIM.slider(row1, {
        label: 'eps (radio)',
        min: .02,
        max: .3,
        step: .005,
        value: S.eps,
        fmt: v => v.toFixed(3)
      }, v => {
        S.eps = v;
        run();
      });
      const sMs = SIM.slider(row1, {
        label: 'min_samples',
        min: 2,
        max: 15,
        step: 1,
        value: S.ms
      }, v => {
        S.ms = v;
        run();
      });
      const main = SIM.canvas(el, 1 / XW, draw);
      main.cv.style.touchAction = 'none';
      const ro = SIM.readout(el);
      SIM.note(el, 'Mira: <b>grande</b> = núcleo (≥ min_samples vecinos en eps), <b>pequeño con borde</b> = frontera (alcanzable desde un núcleo, pero con pocos vecinos), <b>cruz gris</b> = ruido. Toca o pasa el puntero por un punto para ver su círculo eps y su nº de vecinos.');
      function run() {
        const P = S.pts, n = P.length, e = S.eps;
        S.cnt = P.map((p, i) => {
          let c = 0;
          for (let j = 0; j < n; j++) if (dist(p, P[j]) <= e) c++;
          return c;
        });
        S.core = S.cnt.map(c => c >= S.ms);
        S.lab = new Array(n).fill(-2);
        let cl = 0;
        for (let i = 0; i < n; i++) {
          if (S.lab[i] !== -2 || !S.core[i]) continue;
          const st = [i];
          S.lab[i] = cl;
          while (st.length) {
            const a = st.pop();
            for (let j = 0; j < n; j++) if (S.lab[j] < 0 && dist(P[a], P[j]) <= e) {
              S.lab[j] = cl;
              if (S.core[j]) st.push(j);
            }
          }
          cl++;
        }
        for (let i = 0; i < n; i++) if (S.lab[i] === -2) S.lab[i] = -1;
        S.ncl = cl;
        main.redraw();
        info();
      }
      function load() {
        S.pts = gen[S.ds](SIM.rng(5));
        S.sel = 0;
        run();
      }
      function info() {
        const n = S.pts.length, noise = S.lab.filter(l => l < 0).length, core = S.core.filter(Boolean).length;
        const i = S.sel;
        let h = '';
        if (i != null && i >= 0) {
          const t = S.core[i] ? 'núcleo' : S.lab[i] < 0 ? 'ruido' : 'frontera';
          h = `<span>Punto elegido: <b>${S.cnt[i]} vecinos</b> (con él) → <b>${t}</b></span>`;
        }
        ro.innerHTML = `<span>Clusters <b>${S.ncl}</b></span><span>Ruido <b>${noise}</b></span><span>Núcleo <b>${core}</b></span><span>Frontera <b>${n - core - noise}</b></span>` + h;
      }
      function draw(ctx, w, h) {
        const C = SIM.col(), g = geo(w, h, XW), X = x => g.ox + x * g.s, Y = y => g.oy + (1 - y) * g.s;
        ctx.strokeStyle = C.line;
        ctx.lineWidth = 1;
        ctx.strokeRect(g.ox, g.oy, XW * g.s, g.s);
        const P = S.pts;
        for (let i = 0; i < P.length; i++) if (S.lab[i] < 0) {
          const x = X(P[i][0]), y = Y(P[i][1]);
          ctx.strokeStyle = C.muted;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x - 3.5, y - 3.5);
          ctx.lineTo(x + 3.5, y + 3.5);
          ctx.moveTo(x + 3.5, y - 3.5);
          ctx.lineTo(x - 3.5, y + 3.5);
          ctx.stroke();
        }
        for (let i = 0; i < P.length; i++) if (S.lab[i] >= 0 && !S.core[i]) {
          ctx.fillStyle = C.cls[S.lab[i] % 5];
          ctx.strokeStyle = C.ink;
          ctx.lineWidth = 1.5;
          shapeAt(ctx, S.lab[i] >= 5 ? 1 : 0, X(P[i][0]), Y(P[i][1]), 3);
          ctx.fill();
          ctx.stroke();
        }
        for (let i = 0; i < P.length; i++) if (S.core[i]) {
          ctx.fillStyle = C.cls[S.lab[i] % 5];
          shapeAt(ctx, S.lab[i] >= 5 ? 1 : 0, X(P[i][0]), Y(P[i][1]), 5.5);
          ctx.fill();
        }
        const i = S.sel;
        if (i != null && i >= 0 && P[i]) {
          const x = X(P[i][0]), y = Y(P[i][1]);
          ctx.save();
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = C.acc;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, y, S.eps * g.s, 0, 6.2832);
          ctx.stroke();
          ctx.restore();
          ctx.globalAlpha = .12;
          ctx.fillStyle = C.acc;
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.strokeStyle = C.ink;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, y, 8, 0, 6.2832);
          ctx.stroke();
          ctx.font = '13px Inter, sans-serif';
          ctx.fillStyle = C.ink;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(`vecinos en eps: ${S.cnt[i]} ${S.cnt[i] >= S.ms ? '≥' : '<'} ${S.ms}`, g.ox + 6, g.oy + 5);
        }
      }
      function pick(e) {
        const [mx, my] = main.pos(e), g = geo(main.w, main.h, XW);
        let b = -1, bd = 22;
        S.pts.forEach((p, i) => {
          const d = Math.hypot(g.ox + p[0] * g.s - mx, g.oy + (1 - p[1]) * g.s - my);
          if (d < bd) {
            bd = d;
            b = i;
          }
        });
        if (b >= 0 && b !== S.sel) {
          S.sel = b;
          main.redraw();
          info();
        }
      }
      main.cv.addEventListener('pointerdown', pick);
      main.cv.addEventListener('pointermove', pick);
      load();
    }
  }, {
    tab: 'Jerárquico',
    title: 'Clustering jerárquico aglomerativo y dendrograma',
    init(el, SIM) {
      const XH = 1.25;
      const P = [[.12, .2], [.2, .3], [.17, .1], [.28, .19], [.38, .24], [.45, .84], [.56, .9], [.52, .72], [1.0, .3], [1.09, .42], [.98, .46], [.9, .82]];
      const n = P.length;
      const S = {
        link: 'ward',
        step: n - 1,
        cut: 0,
        merges: []
      };
      const row = SIM.row(el);
      SIM.select(row, 'Linkage', [['ward', 'Ward'], ['single', 'Single (mínimo)'], ['complete', 'Complete (máximo)'], ['average', 'Average (media)']], v => {
        S.link = v;
        build();
        sl.set(S.def);
        S.step = n - 1;
        sync();
      });
      const row2 = SIM.row(el);
      SIM.button(row2, 'Siguiente fusión', () => {
        if (S.step < n - 1) S.step++;
        sync();
      }, 'sig');
      SIM.button(row2, 'Todas', () => {
        S.step = n - 1;
        sync();
      });
      SIM.button(row2, 'Reiniciar', () => {
        S.step = 0;
        sync();
      });
      const sl = SIM.slider(row2, {
        label: 'Cortar a altura',
        min: 0,
        max: 100,
        step: .5,
        value: 50,
        fmt: v => (v / 100 * (S.maxH || 1)).toFixed(2)
      }, v => {
        S.cutPct = v;
        sync();
      });
      const sc = SIM.canvas(el, .8, drawSc);
      const dw = document.createElement('div');
      el.appendChild(dw);
      const dn = SIM.canvas(dw, .6, drawDn);
      const ro = SIM.readout(el);
      SIM.note(el, 'Mira: cada "Siguiente fusión" une los dos clusters más cercanos (línea gruesa en el scatter, nueva "U" en el dendrograma, a altura = distancia de fusión). Mueve el corte: lo que queda por debajo de la línea son los clusters. Cambia el linkage y compara.');
      function build() {
        let cl = P.map((p, i) => ({
          id: i,
          pts: [i]
        })), id = n;
        S.merges = [];
        const cen = c => {
          let x = 0, y = 0;
          c.pts.forEach(i => {
            x += P[i][0];
            y += P[i][1];
          });
          return [x / c.pts.length, y / c.pts.length];
        };
        while (cl.length > 1) {
          let best = null;
          for (let a = 0; a < cl.length; a++) for (let b = a + 1; b < cl.length; b++) {
            const A = cl[a], B = cl[b];
            let d, seg;
            if (S.link === 'single' || S.link === 'complete') {
              let bd = S.link === 'single' ? 1e9 : -1, bp = null;
              A.pts.forEach(i => B.pts.forEach(j => {
                const dd = dist(P[i], P[j]);
                if (S.link === 'single' ? dd < bd : dd > bd) {
                  bd = dd;
                  bp = [i, j];
                }
              }));
              d = bd;
              seg = [P[bp[0]][0], P[bp[0]][1], P[bp[1]][0], P[bp[1]][1]];
            } else if (S.link === 'average') {
              let s = 0;
              A.pts.forEach(i => B.pts.forEach(j => s += dist(P[i], P[j])));
              d = s / (A.pts.length * B.pts.length);
              const ca = cen(A), cb = cen(B);
              seg = [ca[0], ca[1], cb[0], cb[1]];
            } else {
              const ca = cen(A), cb = cen(B), na = A.pts.length, nb = B.pts.length;
              d = Math.sqrt(2 * na * nb / (na + nb)) * dist(ca, cb);
              seg = [ca[0], ca[1], cb[0], cb[1]];
            }
            if (!best || d < best.d) best = {
              a,
              b,
              d,
              seg
            };
          }
          const A = cl[best.a], B = cl[best.b], nc = {
            id: id++,
            pts: A.pts.concat(B.pts)
          };
          S.merges.push({
            a: A.id,
            b: B.id,
            h: best.d,
            seg: best.seg,
            id: nc.id,
            pts: nc.pts,
            pa: A.pts,
            pb: B.pts
          });
          cl = cl.filter((_, k) => k !== best.a && k !== best.b);
          cl.push(nc);
        }
        S.maxH = S.merges[n - 2].h;
        let gap = 0, at = S.maxH / 2;
        for (let i = n - 3; i >= Math.max(0, n - 8); i--) {
          const g = S.merges[i + 1].h - S.merges[i].h;
          if (g > gap) {
            gap = g;
            at = (S.merges[i + 1].h + S.merges[i].h) / 2;
          }
        }
        S.def = Math.round(at / S.maxH * 200) / 2;
        S.cutPct = S.def;
      }
      function state() {
        const cut = S.cutPct / 100 * S.maxH, par = P.map((_, i) => i);
        const f = i => par[i] === i ? i : par[i] = f(par[i]);
        let cnt = n;
        for (let m = 0; m < S.step; m++) if (S.merges[m].h <= cut + 1e-9) {
          const r = f(S.merges[m].pa[0]), q = f(S.merges[m].pb[0]);
          par[r] = q;
          cnt--;
        }
        const size = {}, root = P.map((_, i) => f(i));
        root.forEach(r => size[r] = (size[r] || 0) + 1);
        const colIdx = {};
        let k = 0;
        root.forEach(r => {
          if (size[r] > 1 && colIdx[r] == null) colIdx[r] = k++;
        });
        return {
          cut,
          cnt,
          root,
          colIdx,
          size
        };
      }
      function colOf(C, st, i) {
        const r = st.root[i];
        return st.colIdx[r] == null ? C.muted : C.cls[st.colIdx[r] % 5];
      }
      function sync() {
        sc.redraw();
        dn.redraw();
        const st = state(), last = S.step ? S.merges[S.step - 1] : null;
        ro.innerHTML = `<span>Fusiones <b>${S.step}/${n - 1}</b></span><span>Clusters con este corte <b>${st.cnt}</b></span>` + (last ? `<span>Última: {${last.pa.map(i => i + 1).join(',')}} + {${last.pb.map(i => i + 1).join(',')}} a altura <b>${last.h.toFixed(2)}</b></span>` : '<span>Cada punto es su propio cluster</span>');
      }
      function drawSc(ctx, w, h) {
        const C = SIM.col(), g = geo(w, h, XH), X = x => g.ox + x * g.s, Y = y => g.oy + (1 - y) * g.s, st = state();
        ctx.strokeStyle = C.line;
        ctx.lineWidth = 1;
        ctx.strokeRect(g.ox, g.oy, XH * g.s, g.s);
        for (let m = 0; m < S.step; m++) {
          const s = S.merges[m].seg, lastM = m === S.step - 1;
          ctx.strokeStyle = lastM ? C.acc : C.muted;
          ctx.lineWidth = lastM ? 3.5 : 1.5;
          ctx.globalAlpha = lastM ? 1 : .6;
          ctx.beginPath();
          ctx.moveTo(X(s[0]), Y(s[1]));
          ctx.lineTo(X(s[2]), Y(s[3]));
          ctx.stroke();
          ctx.globalAlpha = 1;
          if (lastM && (S.link === 'average' || S.link === 'ward')) {
            [[s[0], s[1]], [s[2], s[3]]].forEach(([x, y]) => {
              ctx.fillStyle = C.acc;
              ctx.fillRect(X(x) - 3, Y(y) - 3, 6, 6);
            });
          }
        }
        ctx.font = '13px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        P.forEach((p, i) => {
          const x = X(p[0]), y = Y(p[1]);
          ctx.fillStyle = colOf(C, st, i);
          ctx.beginPath();
          ctx.arc(x, y, 11, 0, 6.2832);
          ctx.fill();
          ctx.strokeStyle = C.ink;
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = C.bg;
          ctx.fillText(i + 1, x, y + .5);
        });
      }
      function drawDn(ctx, w, h) {
        const C = SIM.col(), st = state(), L = 36, R = 8, T = 10, B = 24, ymax = S.maxH * 1.08;
        const Y = v => T + (1 - v / ymax) * (h - T - B);
        const act = new Set(P.map((_, i) => i));
        const roots = [];
        for (let i = 0; i < n; i++) roots.push(i);
        const kid = {};
        for (let m = 0; m < S.step; m++) {
          kid[S.merges[m].id] = S.merges[m];
          kid[S.merges[m].a] && 0;
        }
        const hasPar = new Set();
        for (let m = 0; m < S.step; m++) {
          hasPar.add(S.merges[m].a);
          hasPar.add(S.merges[m].b);
        }
        const top = [];
        for (let i = 0; i < n; i++) if (!hasPar.has(i)) top.push(i);
        for (let m = 0; m < S.step; m++) if (!hasPar.has(S.merges[m].id)) top.push(S.merges[m].id);
        const order = id => kid[id] ? order(kid[id].a).concat(order(kid[id].b)) : [id];
        const leaves = [].concat(...top.map(order)), xs = {};
        leaves.forEach((id, k) => xs[id] = L + (k + .5) * (w - L - R) / n);
        const ys = {};
        for (let i = 0; i < n; i++) ys[i] = 0;
        ctx.font = '12px Inter, sans-serif';
        ctx.textBaseline = 'middle';
        ctx.strokeStyle = C.line;
        ctx.lineWidth = 1;
        ctx.fillStyle = C.muted;
        ctx.textAlign = 'right';
        for (let t = 0; t <= 4; t++) {
          const v = S.maxH * t / 4;
          ctx.beginPath();
          ctx.moveTo(L, Y(v));
          ctx.lineTo(w - R, Y(v));
          ctx.stroke();
          ctx.fillText(v.toFixed(2), L - 4, Y(v));
        }
        ctx.save();
        ctx.translate(10, h / 2 - 6);
        ctx.rotate(-Math.PI / 2);
        ctx.textAlign = 'center';
        ctx.fillText('altura', 0, 0);
        ctx.restore();
        for (let m = 0; m < S.step; m++) {
          const M = S.merges[m];
          xs[M.id] = (xs[M.a] + xs[M.b]) / 2;
          ys[M.id] = M.h;
          const under = M.h <= st.cut + 1e-9;
          ctx.strokeStyle = under ? C.cls[(st.colIdx[st.root[M.pts[0]]] || 0) % 5] : C.muted;
          ctx.lineWidth = m === S.step - 1 ? 3.5 : 2.2;
          ctx.beginPath();
          ctx.moveTo(xs[M.a], Y(ys[M.a]));
          ctx.lineTo(xs[M.a], Y(M.h));
          ctx.lineTo(xs[M.b], Y(M.h));
          ctx.lineTo(xs[M.b], Y(ys[M.b]));
          ctx.stroke();
        }
        ctx.fillStyle = C.ink;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        leaves.forEach(id => ctx.fillText(id + 1, xs[id], h - B + 5));
        ctx.save();
        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = C.acc;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(L, Y(st.cut));
        ctx.lineTo(w - R, Y(st.cut));
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = C.acc;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText('corte', w - R - 2, Y(st.cut) - 2);
      }
      build();
      sl.set(S.def);
      sync();
    }
  }, {
    tab: 'Elegir k',
    title: 'Elegir k: codo (inercia) y silhouette',
    init(el, SIM) {
      const CEN = [[.25, .28], [1.1, .72], [.7, .78], [1.12, .25], [.3, .78], [.68, .25]];
      const S = {
        kt: 4,
        pts: [],
        res: [],
        k: 4
      };
      const row = SIM.row(el);
      SIM.select(row, 'Nº real de grupos', [2, 3, 4, 5, 6].map(v => [v, v + ' grupos']), v => {
        S.kt = +v;
        load();
      });
      const sk = SIM.slider(row, {
        label: 'k (K-means)',
        min: 1,
        max: 10,
        step: 1,
        value: 4
      }, v => {
        S.k = v;
        refresh();
      });
      const sc = SIM.canvas(el, 1 / XW, drawSc);
      const c1 = SIM.canvas(el, .42, (ctx, w, h) => chart(ctx, w, h, 'Inercia (codo)', S.res.map(r => r.inertia), 1, false));
      const c2 = SIM.canvas(el, .42, (ctx, w, h) => chart(ctx, w, h, 'Silhouette medio', S.res.map(r => r.sil), 2, true));
      const ro = SIM.readout(el);
      SIM.note(el, 'Mira: la inercia siempre baja; el <b>codo</b> está donde deja de bajar rápido. El silhouette tiene un <b>máximo</b> (anillo) que suele coincidir con el nº real. Mueve k y compara el scatter con las dos curvas; cambia el nº real de grupos.');
      function km(P, k, r) {
        let best = null;
        for (let it = 0; it < 8; it++) {
          const C = [P[Math.floor(r() * P.length)].slice()];
          while (C.length < k) {
            const d = P.map(p => Math.min(...C.map(c => (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2)));
            let t = r() * d.reduce((a, b) => a + b, 0), j = 0;
            while (j < P.length - 1 && (t -= d[j]) > 0) j++;
            C.push(P[j].slice());
          }
          let lab = new Array(P.length).fill(-1);
          for (let q = 0; q < 50; q++) {
            let ch = false;
            P.forEach((p, i) => {
              let b = 0, bd = 1e9;
              C.forEach((c, j) => {
                const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2;
                if (d < bd) {
                  bd = d;
                  b = j;
                }
              });
              if (lab[i] !== b) {
                lab[i] = b;
                ch = true;
              }
            });
            if (!ch) break;
            C.forEach((c, j) => {
              let x = 0, y = 0, m = 0;
              P.forEach((p, i) => {
                if (lab[i] === j) {
                  x += p[0];
                  y += p[1];
                  m++;
                }
              });
              if (m) {
                c[0] = x / m;
                c[1] = y / m;
              }
            });
          }
          let inertia = 0;
          P.forEach((p, i) => inertia += (p[0] - C[lab[i]][0]) ** 2 + (p[1] - C[lab[i]][1]) ** 2);
          if (!best || inertia < best.inertia) best = {
            inertia,
            lab,
            C
          };
        }
        return best;
      }
      function silh(P, lab, k) {
        if (k < 2) return null;
        let tot = 0;
        for (let i = 0; i < P.length; i++) {
          const s = new Array(k).fill(0), m = new Array(k).fill(0);
          for (let j = 0; j < P.length; j++) if (j !== i) {
            s[lab[j]] += dist(P[i], P[j]);
            m[lab[j]]++;
          }
          const own = lab[i];
          if (m[own] === 0) continue;
          const a = s[own] / m[own];
          let b = 1e9;
          for (let c = 0; c < k; c++) if (c !== own && m[c]) b = Math.min(b, s[c] / m[c]);
          tot += (b - a) / Math.max(a, b);
        }
        return tot / P.length;
      }
      function load() {
        const r = SIM.rng(21 + S.kt);
        S.pts = [];
        for (let g = 0; g < S.kt; g++) for (let i = 0; i < 40; i++) S.pts.push([CEN[g][0] + SIM.gauss(r) * .06, CEN[g][1] + SIM.gauss(r) * .06]);
        S.res = [];
        const rr = SIM.rng(7);
        for (let k = 1; k <= 10; k++) {
          const b = km(S.pts, k, rr);
          b.sil = silh(S.pts, b.lab, k);
          S.res.push(b);
        }
        let bi = 1;
        for (let k = 2; k <= 10; k++) if (S.res[k - 1].sil > S.res[bi].sil) bi = k - 1;
        S.best = bi + 1;
        S.k = S.kt;
        sk.set(S.k);
        refresh();
      }
      function refresh() {
        sc.redraw();
        c1.redraw();
        c2.redraw();
        const r = S.res[S.k - 1];
        ro.innerHTML = `<span>k <b>${S.k}</b></span><span>Inercia <b>${r.inertia.toFixed(3)}</b></span><span>Silhouette <b>${r.sil == null ? 'n/d (k=1)' : r.sil.toFixed(3)}</b></span><span>k con mejor silhouette <b>${S.best}</b></span><span>Grupos reales <b>${S.kt}</b></span>`;
      }
      function drawSc(ctx, w, h) {
        const C = SIM.col(), g = geo(w, h, XW), X = x => g.ox + x * g.s, Y = y => g.oy + (1 - y) * g.s, r = S.res[S.k - 1];
        ctx.strokeStyle = C.line;
        ctx.lineWidth = 1;
        ctx.strokeRect(g.ox, g.oy, XW * g.s, g.s);
        S.pts.forEach((p, i) => {
          const l = r.lab[i];
          ctx.fillStyle = C.cls[l % 5];
          shapeAt(ctx, l >= 5 ? 1 : 0, X(p[0]), Y(p[1]), 4);
          ctx.fill();
        });
        r.C.forEach(c => {
          ctx.fillStyle = C.bg;
          ctx.strokeStyle = C.ink;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(X(c[0]), Y(c[1]) - 9);
          ctx.lineTo(X(c[0]) + 9, Y(c[1]));
          ctx.lineTo(X(c[0]), Y(c[1]) + 9);
          ctx.lineTo(X(c[0]) - 9, Y(c[1]));
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        });
      }
      function chart(ctx, w, h, title, vals, k0, isSil) {
        const C = SIM.col(), L = 46, R = 12, T = 22, B = 24;
        const idx = vals.map((v, i) => i + 1).filter(k => k >= k0), vs = idx.map(k => vals[k - 1]);
        let lo = isSil ? Math.min(0, ...vs) : 0, hi = Math.max(...vs) * 1.08;
        if (hi <= lo) hi = lo + 1;
        const X = k => L + (k - 1) / 9 * (w - L - R), Y = v => T + (1 - (v - lo) / (hi - lo)) * (h - T - B);
        ctx.font = '12px Inter, sans-serif';
        ctx.strokeStyle = C.line;
        ctx.lineWidth = 1;
        ctx.fillStyle = C.muted;
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'right';
        for (let t = 0; t <= 3; t++) {
          const v = lo + (hi - lo) * t / 3;
          ctx.beginPath();
          ctx.moveTo(L, Y(v));
          ctx.lineTo(w - R, Y(v));
          ctx.stroke();
          ctx.fillText(v.toFixed(isSil ? 2 : 1), L - 4, Y(v));
        }
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        for (let k = 1; k <= 10; k++) ctx.fillText(k, X(k), h - B + 5);
        ctx.fillStyle = C.ink;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.font = '13px Inter, sans-serif';
        ctx.fillText(title, L, 3);
        ctx.strokeStyle = C.c1;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        idx.forEach((k, i) => i ? ctx.lineTo(X(k), Y(vals[k - 1])) : ctx.moveTo(X(k), Y(vals[k - 1])));
        ctx.stroke();
        idx.forEach(k => {
          ctx.fillStyle = C.c1;
          ctx.beginPath();
          ctx.arc(X(k), Y(vals[k - 1]), 3.5, 0, 6.2832);
          ctx.fill();
        });
        if (isSil) {
          const bk = S.best;
          ctx.strokeStyle = C.good;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(X(bk), Y(vals[bk - 1]), 9, 0, 6.2832);
          ctx.stroke();
          ctx.fillStyle = C.good;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.font = '12px Inter, sans-serif';
          ctx.fillText('máx', X(bk), Y(vals[bk - 1]) - 11);
        }
        if (S.k >= k0) {
          const x = X(S.k), y = Y(vals[S.k - 1]);
          ctx.save();
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = C.acc;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x, T);
          ctx.lineTo(x, h - B);
          ctx.stroke();
          ctx.restore();
          ctx.fillStyle = C.acc;
          ctx.beginPath();
          ctx.arc(x, y, 6, 0, 6.2832);
          ctx.fill();
        }
      }
      load();
    }
  }]);
})();

