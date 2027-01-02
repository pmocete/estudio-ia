// Simuladores del tema «supervisado», adaptados del artefacto «Repaso de Machine Learning» (sin las preguntas).
// Generado por script: edítalo a mano solo si hace falta.
import { registerTopic, addSims } from './registro.js';

/* supervisado.js */
(function () {
  registerTopic({
    id: 'supervisado',
    title: 'Aprendizaje supervisado',
    simTitle: 'Frontera de decisión',
    initSim(el, SIM) {
      let seed = 7, ds = 'sep', model = 'knn', k = 1, depth = 1, data = [], tree = null;
      const X0 = -3, X1 = 3, Y0 = -2, Y1 = 2, GX = 60, GY = 40;
      function gen() {
        const r = SIM.rng(seed * 7919 + 13), g = () => SIM.gauss(r), P = [];
        const add = (cx, cy, s, c, n) => {
          for (let i = 0; i < n; i++) P.push({
            x: Math.max(X0 + .1, Math.min(X1 - .1, cx + g() * s)),
            y: Math.max(Y0 + .1, Math.min(Y1 - .1, cy + g() * s)),
            c,
            t: 0
          });
        };
        if (ds === 'sep') {
          add(-1.5, -.5, .55, 0, 40);
          add(1.5, .5, .55, 1, 40);
        } else if (ds === 'ov') {
          add(-.8, -.2, .9, 0, 40);
          add(.8, .2, .9, 1, 40);
        } else {
          add(-1.5, -.9, .5, 0, 20);
          add(1.5, .9, .5, 0, 20);
          add(-1.5, .9, .5, 1, 20);
          add(1.5, -.9, .5, 1, 20);
        }
        const idx = P.map((_, i) => i);
        for (let i = idx.length - 1; i > 0; i--) {
          const j = Math.floor(r() * (i + 1));
          [idx[i], idx[j]] = [idx[j], idx[i]];
        }
        const nt = Math.round(P.length * .3);
        for (let i = 0; i < nt; i++) P[idx[i]].t = 1;
        data = P;
      }
      const gini = a => {
        if (!a.length) return 0;
        let n1 = 0;
        for (const p of a) n1 += p.c;
        const p1 = n1 / a.length;
        return 1 - p1 * p1 - (1 - p1) * (1 - p1);
      };
      const maj = a => {
        let n1 = 0;
        for (const p of a) n1 += p.c;
        return n1 * 2 > a.length ? 1 : 0;
      };
      function build(a, d) {
        const node = {
          leaf: true,
          cls: maj(a),
          g: gini(a),
          n: a.length
        };
        if (d >= depth || node.g === 0 || a.length < 2) return node;
        let best = null;
        for (const f of ['x', 'y']) {
          const s = a.slice().sort((p, q) => p[f] - q[f]);
          for (let i = 1; i < s.length; i++) {
            if (s[i][f] === s[i - 1][f]) continue;
            const th = (s[i][f] + s[i - 1][f]) / 2, L = s.slice(0, i), R = s.slice(i);
            const w = (L.length * gini(L) + R.length * gini(R)) / s.length;
            if (!best || w < best.w - 1e-12) best = {
              w,
              f,
              th,
              L,
              R
            };
          }
        }
        if (!best || best.w >= node.g - 1e-12) return node;
        return {
          leaf: false,
          f: best.f,
          th: best.th,
          g: node.g,
          n: node.n,
          l: build(best.L, d + 1),
          r: build(best.R, d + 1)
        };
      }
      const treePred = (n, x, y) => {
        while (!n.leaf) n = (n.f === 'x' ? x : y) < n.th ? n.l : n.r;
        return n.cls;
      };
      const leaves = n => n.leaf ? 1 : leaves(n.l) + leaves(n.r);
      const trainSet = () => data.filter(p => !p.t);
      function knnPred(tr, x, y) {
        const d = tr.map(p => [(p.x - x) * (p.x - x) + (p.y - y) * (p.y - y), p.c]).sort((a, b) => a[0] - b[0]);
        let s = 0;
        const kk = Math.min(k, d.length);
        for (let i = 0; i < kk; i++) s += d[i][1];
        return s * 2 > kk ? 1 : 0;
      }
      let tr = [];
      function fit() {
        tr = trainSet();
        if (model === 'tree') tree = build(tr, 0);
      }
      const pred = (x, y) => model === 'knn' ? knnPred(tr, x, y) : treePred(tree, x, y);
      const acc = a => a.length ? a.filter(p => pred(p.x, p.y) === p.c).length / a.length : 0;
      const row = SIM.row(el);
      SIM.select(row, 'Dataset', [['sep', 'Separables'], ['ov', 'Solapados'], ['xor', 'XOR / no lineal']], v => {
        ds = v;
        gen();
        upd();
      }).value = 'sep';
      const msel = SIM.select(row, 'Modelo', [['knn', 'KNN'], ['tree', 'Árbol de decisión']], v => {
        model = v;
        vis();
        upd();
      });
      const sk = SIM.slider(row, {
        label: 'k (vecinos)',
        min: 1,
        max: 31,
        step: 2,
        value: k
      }, v => {
        k = v;
        upd();
      });
      const sd = SIM.slider(row, {
        label: 'Profundidad máx.',
        min: 1,
        max: 10,
        step: 1,
        value: depth
      }, v => {
        depth = v;
        upd();
      });
      SIM.button(row, 'Nuevos datos', () => {
        seed++;
        gen();
        upd();
      }, 'pri');
      const ro = SIM.readout(el);
      const o = SIM.canvas(el, .65, draw);
      SIM.note(el, 'Círculos rellenos = train, huecos = test. Con KNN, prueba k = 1 y luego sube k; con el árbol, sube la profundidad en "XOR" y compara train con test. Overfitting: train − test &gt; 0.12 y train &gt; 0.95; Underfitting: train &lt; 0.75.');
      function vis() {
        sk.parentNode.style.display = model === 'knn' ? '' : 'none';
        sd.parentNode.style.display = model === 'tree' ? '' : 'none';
      }
      function upd() {
        fit();
        const a1 = acc(tr), a2 = acc(data.filter(p => p.t));
        const lab = a1 - a2 > 0.12 && a1 > 0.95 ? 'Overfitting' : a1 < 0.75 ? 'Underfitting' : 'Balanceado';
        const col = SIM.col();
        const cc = lab === 'Balanceado' ? col.good : col.bad;
        let extra = '';
        if (model === 'tree') extra = `<span>Gini raíz <b>${tree.g.toFixed(3)}</b></span><span>Hojas <b>${leaves(tree)}</b></span>`;
        ro.innerHTML = `<span>Accuracy train <b>${(a1 * 100).toFixed(0)}%</b></span><span>Accuracy test <b>${(a2 * 100).toFixed(0)}%</b></span><span>Diagnóstico <b style="color:${cc}">${lab}</b></span>${extra}`;
        o.redraw();
      }
      function draw(ctx, w, h) {
        const c = SIM.col(), L = 34, T = 8, R = 8, B = 26, pw = w - L - R, ph = h - T - B;
        if (!tr.length) return;
        const sx = x => L + (x - X0) / (X1 - X0) * pw, sy = y => T + (Y1 - y) / (Y1 - Y0) * ph;
        const cw = pw / GX, ch = ph / GY;
        ctx.globalAlpha = .28;
        for (let i = 0; i < GX; i++) for (let j = 0; j < GY; j++) {
          const x = X0 + (i + .5) / GX * (X1 - X0), y = Y1 - (j + .5) / GY * (Y1 - Y0);
          ctx.fillStyle = c.cls[pred(x, y)];
          ctx.fillRect(L + i * cw, T + j * ch, cw + .6, ch + .6);
        }
        ctx.globalAlpha = 1;
        ctx.strokeStyle = c.line;
        ctx.lineWidth = 1;
        ctx.strokeRect(L, T, pw, ph);
        ctx.fillStyle = c.muted;
        ctx.font = '13px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('x1', L + pw / 2, h - 6);
        ctx.save();
        ctx.translate(11, T + ph / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText('x2', 0, 0);
        ctx.restore();
        const r = Math.max(4, Math.min(6, w / 70));
        for (const p of data) {
          ctx.beginPath();
          ctx.arc(sx(p.x), sy(p.y), r, 0, 6.2832);
          const col = c.cls[p.c];
          if (p.t) {
            ctx.fillStyle = c.bg;
            ctx.fill();
            ctx.strokeStyle = col;
            ctx.lineWidth = 2.2;
            ctx.stroke();
          } else {
            ctx.fillStyle = col;
            ctx.fill();
            ctx.strokeStyle = c.bg;
            ctx.lineWidth = 1.2;
            ctx.stroke();
          }
        }
        ctx.textAlign = 'left';
        ctx.fillStyle = c.cls[0];
        ctx.fillText('Clase 1', L + 6, T + 16);
        ctx.fillStyle = c.cls[1];
        ctx.fillText('Clase 2', L + 66, T + 16);
      }
      gen();
      vis();
      upd();
    }
  });
})();


/* supervisado-extra.js */
(function () {
  function geom(w, h, L, T, R, B) {
    const pw = w - L - R, ph = h - T - B, s = Math.min(pw / 10, ph / 7), W = 10 * s, H = 7 * s, ox = L + (pw - W) / 2, oy = T + (ph - H) / 2;
    return {
      s,
      ox,
      oy,
      W,
      H,
      sx: x => ox + x * s,
      sy: y => oy + (7 - y) * s,
      ix: px => (px - ox) / s,
      iy: py => 7 - (py - oy) / s
    };
  }
  function frame(ctx, c, g, w, h, xl, yl) {
    ctx.strokeStyle = c.line;
    ctx.lineWidth = 1;
    ctx.strokeRect(g.ox, g.oy, g.W, g.H);
    ctx.fillStyle = c.muted;
    ctx.font = '12px Inter, sans-serif';
    ctx.textAlign = 'center';
    for (const v of [0, 5, 10]) ctx.fillText(v, g.sx(v), g.oy + g.H + 13);
    ctx.textAlign = 'right';
    for (const v of [0, 5]) ctx.fillText(v, g.ox - 4, g.sy(v) + 4);
    ctx.textAlign = 'center';
    ctx.font = '13px Inter, sans-serif';
    ctx.fillText(xl, g.ox + g.W / 2, h - 3);
    ctx.save();
    ctx.translate(10, g.oy + g.H / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(yl, 0, 0);
    ctx.restore();
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function blob(P, r, cx, cy, s, c, n) {
    for (let i = 0; i < n; i++) P.push({
      x: clamp(cx + SIMg(r) * s, .25, 9.75),
      y: clamp(cy + SIMg(r) * s, .25, 6.75),
      c
    });
  }
  function SIMg(r) {
    let u = 0, v = 0;
    while (!u) u = r();
    while (!v) v = r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  function dot(c, x, y, r, col, hollow) {
    c.beginPath();
    c.arc(x, y, r, 0, 6.2832);
    if (hollow) {
      c.fillStyle = c.__bg;
      c.fill();
      c.strokeStyle = col;
      c.lineWidth = 2.2;
      c.stroke();
    } else {
      c.fillStyle = col;
      c.fill();
      c.strokeStyle = c.__bg;
      c.lineWidth = 1.2;
      c.stroke();
    }
  }
  addSims('supervisado', [{
    tab: 'KNN',
    title: 'KNN: vecinos, votos y distancia',
    init(el, SIM) {
      let seed = 11, k = 5, wt = false, metric = 'e', data = [], q = {
        x: 5,
        y: 3.5
      };
      function gen() {
        const r = SIM.rng(seed * 131 + 7), P = [];
        blob(P, r, 3.7, 2.9, 1.1, 0, 20);
        blob(P, r, 6.3, 4.1, 1.1, 1, 20);
        data = P;
      }
      const dist = p => metric === 'e' ? Math.hypot(p.x - q.x, p.y - q.y) : Math.abs(p.x - q.x) + Math.abs(p.y - q.y);
      function calc() {
        const d = data.map(p => ({
          p,
          d: dist(p)
        })).sort((a, b) => a.d - b.d), nb = d.slice(0, k);
        const cnt = [0, 0], wv = [0, 0];
        for (const e of nb) {
          cnt[e.p.c]++;
          wv[e.p.c] += 1 / (e.d + 1e-6);
        }
        let pred, tie = false;
        const a = wt ? wv : cnt;
        if (Math.abs(a[0] - a[1]) < 1e-9) {
          tie = true;
          pred = nb[0].p.c;
        } else pred = a[1] > a[0] ? 1 : 0;
        return {
          nb,
          cnt,
          wv,
          pred,
          tie,
          r: nb[k - 1].d
        };
      }
      const row = SIM.row(el);
      SIM.slider(row, {
        label: 'k (vecinos)',
        min: 1,
        max: 15,
        step: 1,
        value: k
      }, v => {
        k = v;
        upd();
      });
      const row2 = SIM.row(el);
      const cb = document.createElement('label');
      cb.className = 'ctrl';
      cb.style.cssText = 'display:flex;gap:6px;align-items:center;cursor:pointer';
      cb.innerHTML = '<input type="checkbox"><span>Ponderar por distancia (1/d)</span>';
      row2.appendChild(cb);
      cb.querySelector('input').addEventListener('change', e => {
        wt = e.target.checked;
        upd();
      });
      SIM.select(row2, 'Distancia', [['e', 'Euclídea'], ['m', 'Manhattan']], v => {
        metric = v;
        upd();
      });
      SIM.button(row2, 'Nuevos datos', () => {
        seed++;
        gen();
        upd();
      }, 'pri');
      const ro = SIM.readout(el);
      const o = SIM.canvas(el, .75, draw);
      o.cv.style.touchAction = 'none';
      o.cv.style.cursor = 'crosshair';
      let drag = false;
      const mv = e => {
        const g = geom(o.w, o.h, 26, 6, 6, 34), [px, py] = o.pos(e);
        q = {
          x: clamp(g.ix(px), .1, 9.9),
          y: clamp(g.iy(py), .1, 6.9)
        };
        upd();
      };
      o.cv.addEventListener('pointerdown', e => {
        drag = true;
        try {
          o.cv.setPointerCapture(e.pointerId);
        } catch (_) {}
        mv(e);
      });
      o.cv.addEventListener('pointermove', e => {
        if (drag) mv(e);
      });
      const end = () => {
        drag = false;
      };
      o.cv.addEventListener('pointerup', end);
      o.cv.addEventListener('pointercancel', end);
      SIM.note(el, 'Arrastra o toca el lienzo para mover el punto de consulta (estrella). Las líneas unen con sus k vecinos; la curva discontinua es el radio del vecindario. Sube k en la zona de solape y activa 1/d: mira cómo cambian los votos.');
      function upd() {
        const r = calc(), c = SIM.col(), nm = ['A', 'B'], h = (i, t) => `<b style="color:${c.cls[i]}">${t}</b>`;
        const bold = (s, on) => on ? `<u>${s}</u>` : s;
        ro.innerHTML = `<span>${bold('Votos', !wt)} ${h(0, 'A ' + r.cnt[0])} · ${h(1, 'B ' + r.cnt[1])}</span><span>${bold('Ponderados 1/d', wt)} ${h(0, 'A ' + r.wv[0].toFixed(1))} · ${h(1, 'B ' + r.wv[1].toFixed(1))}</span><span>Radio <b>${r.r.toFixed(2)}</b></span><span>Predicción <b style="color:${c.cls[r.pred]}">Clase ${nm[r.pred]}</b>${r.tie ? ' (empate → vecino más cercano)' : ''}</span>`;
        o.redraw();
      }
      function draw(ctx, w, h) {
        const c = SIM.col();
        ctx.__bg = c.bg;
        const g = geom(w, h, 26, 6, 6, 34), r = calc();
        frame(ctx, c, g, w, h, 'x1', 'x2');
        ctx.save();
        ctx.beginPath();
        ctx.rect(g.ox, g.oy, g.W, g.H);
        ctx.clip();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = c.ink;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        if (metric === 'e') ctx.arc(g.sx(q.x), g.sy(q.y), r.r * g.s, 0, 6.2832); else {
          const X = g.sx(q.x), Y = g.sy(q.y), d = r.r * g.s;
          ctx.moveTo(X - d, Y);
          ctx.lineTo(X, Y - d);
          ctx.lineTo(X + d, Y);
          ctx.lineTo(X, Y + d);
          ctx.closePath();
        }
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.lineWidth = 2;
        for (const e of r.nb) {
          ctx.strokeStyle = c.cls[e.p.c];
          ctx.beginPath();
          ctx.moveTo(g.sx(q.x), g.sy(q.y));
          ctx.lineTo(g.sx(e.p.x), g.sy(e.p.y));
          ctx.stroke();
        }
        ctx.restore();
        const sel = new Set(r.nb.map(e => e.p)), rad = Math.max(4, Math.min(6, w / 70));
        for (const p of data) {
          dot(ctx, g.sx(p.x), g.sy(p.y), rad, c.cls[p.c], false);
          if (sel.has(p)) {
            ctx.beginPath();
            ctx.arc(g.sx(p.x), g.sy(p.y), rad + 3, 0, 6.2832);
            ctx.strokeStyle = c.ink;
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
        }
        const X = g.sx(q.x), Y = g.sy(q.y), s = 9;
        ctx.beginPath();
        ctx.moveTo(X, Y - s);
        ctx.lineTo(X + s, Y);
        ctx.lineTo(X, Y + s);
        ctx.lineTo(X - s, Y);
        ctx.closePath();
        ctx.fillStyle = c.cls[r.pred];
        ctx.fill();
        ctx.strokeStyle = c.ink;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.font = '13px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillStyle = c.cls[0];
        ctx.fillText('● Clase A', g.ox + 6, g.oy + 16);
        ctx.fillStyle = c.cls[1];
        ctx.fillText('● Clase B', g.ox + 78, g.oy + 16);
      }
      gen();
      upd();
    }
  }, {
    tab: 'Árbol (gini)',
    title: 'Árbol de decisión: particiones, gini y profundidad',
    init(el, SIM) {
      let seed = 5, depth = 2, data = [], tree = null;
      function gen() {
        const r = SIM.rng(seed * 977 + 3), P = [];
        blob(P, r, 2.4, 3.5, 1.0, 0, 28);
        blob(P, r, 7.4, 3.5, 1.0, 1, 28);
        blob(P, r, 5, 6, .8, 0, 12);
        blob(P, r, 5, .9, .8, 1, 12);
        for (let i = P.length - 1; i > 0; i--) {
          const j = Math.floor(r() * (i + 1));
          [P[i], P[j]] = [P[j], P[i]];
        }
        for (let i = 0; i < 6; i++) P[i].c = 1 - P[i].c;
        for (let i = P.length - 1; i > 0; i--) {
          const j = Math.floor(r() * (i + 1));
          [P[i], P[j]] = [P[j], P[i]];
        }
        P.forEach((p, i) => p.t = i < 26 ? 1 : 0);
        data = P;
      }
      const gini = (a, b) => {
        const n = a + b;
        return n ? 1 - a / n * (a / n) - b / n * (b / n) : 0;
      };
      function cnt(a) {
        let n1 = 0;
        for (const p of a) n1 += p.c;
        return [a.length - n1, n1];
      }
      function build(a, d, b) {
        const v = cnt(a), node = {
          leaf: true,
          n: a.length,
          val: v,
          g: gini(v[0], v[1]),
          cls: v[1] > v[0] ? 1 : 0,
          d,
          b
        };
        if (d >= depth || node.g === 0 || a.length < 2) return node;
        let best = null;
        for (const f of ['x', 'y']) {
          const s = a.slice().sort((p, q) => p[f] - q[f]);
          for (let i = 1; i < s.length; i++) {
            if (s[i][f] === s[i - 1][f]) continue;
            const L = s.slice(0, i), R = s.slice(i), vl = cnt(L), vr = cnt(R);
            const wg = (L.length * gini(vl[0], vl[1]) + R.length * gini(vr[0], vr[1])) / s.length;
            if (!best || wg < best.wg - 1e-12) best = {
              wg,
              f,
              th: (s[i][f] + s[i - 1][f]) / 2,
              L,
              R
            };
          }
        }
        if (!best || best.wg >= node.g - 1e-12) return node;
        const bl = Object.assign({}, b), br = Object.assign({}, b);
        if (best.f === 'x') {
          bl.x1 = best.th;
          br.x0 = best.th;
        } else {
          bl.y1 = best.th;
          br.y0 = best.th;
        }
        return Object.assign(node, {
          leaf: false,
          f: best.f,
          th: best.th,
          l: build(best.L, d + 1, bl),
          r: build(best.R, d + 1, br)
        });
      }
      const pred = (n, x, y) => {
        while (!n.leaf) n = (n.f === 'x' ? x : y) <= n.th ? n.l : n.r;
        return n.cls;
      };
      const leaves = n => n.leaf ? [n] : leaves(n.l).concat(leaves(n.r));
      const maxd = n => n.leaf ? n.d : Math.max(maxd(n.l), maxd(n.r));
      const acc = a => a.length ? a.filter(p => pred(tree, p.x, p.y) === p.c).length / a.length : 0;
      const row = SIM.row(el);
      SIM.slider(row, {
        label: 'Profundidad máx.',
        min: 1,
        max: 6,
        step: 1,
        value: depth
      }, v => {
        depth = v;
        upd();
      });
      SIM.button(row, 'Nuevos datos', () => {
        seed++;
        gen();
        upd();
      }, 'pri');
      const ro = SIM.readout(el);
      const o = SIM.canvas(el, .7, draw);
      const panel = document.createElement('div');
      panel.style.cssText = 'margin-top:10px;max-height:300px;overflow:auto;border:1px solid var(--line);border-radius:8px;padding:8px 10px;font-size:12.5px;line-height:1.5';
      el.appendChild(panel);
      SIM.note(el, 'Círculos rellenos = train, huecos = test; cada rectángulo es una hoja. Abajo, el árbol nodo a nodo (sí = condición cierta, va a la izquierda). Sube la profundidad: el gini de las hojas baja a 0 y train sube, pero mira el test.');
      const nm = ['A', 'B'];
      function nodeHTML(n, pre) {
        const cond = n.leaf ? 'hoja' : `x${n.f === 'x' ? 1 : 2} ≤ ${n.th.toFixed(2)}`;
        let s = `<div style="padding-left:${n.d * 14}px;border-left:2px solid var(--line);margin-left:2px;padding-top:2px"><span style="color:var(--muted)">${pre}</span> <b>${cond}</b> · gini <b>${n.g.toFixed(3)}</b> · samples <b>${n.n}</b> · value <b>[${n.val[0]}, ${n.val[1]}]</b> · class <b style="color:var(--c${n.cls + 1})">${nm[n.cls]}</b></div>`;
        if (!n.leaf) s += nodeHTML(n.l, 'sí:') + nodeHTML(n.r, 'no:');
        return s;
      }
      function upd() {
        const tr = data.filter(p => !p.t), te = data.filter(p => p.t);
        tree = build(tr, 0, {
          x0: 0,
          x1: 10,
          y0: 0,
          y1: 7
        });
        const a1 = acc(tr), a2 = acc(te);
        ro.innerHTML = `<span>Accuracy train <b>${(a1 * 100).toFixed(0)}%</b></span><span>Accuracy test <b>${(a2 * 100).toFixed(0)}%</b></span><span>Hojas <b>${leaves(tree).length}</b></span><span>Profundidad real <b>${maxd(tree)}</b></span>`;
        panel.innerHTML = nodeHTML(tree, 'raíz');
        o.redraw();
      }
      function draw(ctx, w, h) {
        if (!tree) return;
        const c = SIM.col();
        ctx.__bg = c.bg;
        const g = geom(w, h, 26, 6, 6, 34);
        for (const l of leaves(tree)) {
          ctx.globalAlpha = .25;
          ctx.fillStyle = c.cls[l.cls];
          ctx.fillRect(g.sx(l.b.x0), g.sy(l.b.y1), (l.b.x1 - l.b.x0) * g.s, (l.b.y1 - l.b.y0) * g.s);
        }
        ctx.globalAlpha = 1;
        frame(ctx, c, g, w, h, 'x1', 'x2');
        ctx.strokeStyle = c.ink;
        ctx.lineWidth = 1.5;
        (function seg(n, b) {
          if (n.leaf) return;
          ctx.beginPath();
          if (n.f === 'x') {
            ctx.moveTo(g.sx(n.th), g.sy(n.l.b.y0));
            ctx.lineTo(g.sx(n.th), g.sy(n.l.b.y1));
          } else {
            ctx.moveTo(g.sx(n.l.b.x0), g.sy(n.th));
            ctx.lineTo(g.sx(n.l.b.x1), g.sy(n.th));
          }
          ctx.stroke();
          seg(n.l);
          seg(n.r);
        })(tree);
        const rad = Math.max(4, Math.min(6, w / 70));
        for (const p of data) dot(ctx, g.sx(p.x), g.sy(p.y), rad, c.cls[p.c], !!p.t);
        ctx.font = '13px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillStyle = c.cls[0];
        ctx.fillText('● A', g.ox + 6, g.oy + 16);
        ctx.fillStyle = c.cls[1];
        ctx.fillText('● B', g.ox + 40, g.oy + 16);
      }
      gen();
      upd();
    }
  }, {
    tab: 'SVM',
    title: 'SVM: margen, C y kernel',
    init(el, SIM) {
      let seed = 3, ds = 'sep', kern = 'lin', C = 1, gam = 2, data = [], mod = null;
      const R2 = 9;
      function gen() {
        const r = SIM.rng(seed * 613 + 17), P = [];
        if (ds === 'sep') {
          blob(P, r, 2.8, 2.6, .6, 0, 22);
          blob(P, r, 7.2, 4.4, .6, 1, 22);
        } else if (ds === 'ov') {
          blob(P, r, 3.6, 2.9, 1.1, 0, 28);
          blob(P, r, 6.4, 4.1, 1.1, 1, 28);
        } else {
          blob(P, r, 5, 3.5, .45, 0, 22);
          for (let i = 0; i < 36; i++) {
            const a = r() * 6.2832, rr = 2.6 + SIMg(r) * .25;
            P.push({
              x: clamp(5 + rr * Math.cos(a), .25, 9.75),
              y: clamp(3.5 + rr * Math.sin(a), .25, 6.75),
              c: 1
            });
          }
        }
        data = P;
      }
      const U = p => [(p.x - 5) / 5, (p.y - 3.5) / 5];
      const K = (a, b) => kern === 'lin' ? a[0] * b[0] + a[1] * b[1] : Math.exp(-gam * ((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1])));
      function fit() {
        const n = data.length, u = data.map(U), y = data.map(p => p.c ? 1 : -1), Km = u.map(a => u.map(b => K(a, b) + R2));
        const al = new Array(n).fill(0), f = new Array(n).fill(0);
        for (let sw = 0; sw < 500; sw++) {
          let mx = 0;
          for (let i = 0; i < n; i++) {
            const na = clamp(al[i] + (1 - y[i] * f[i]) / Km[i][i], 0, C), d = na - al[i];
            if (d !== 0) {
              al[i] = na;
              const dy = d * y[i];
              for (let j = 0; j < n; j++) f[j] += dy * Km[i][j];
              mx = Math.max(mx, Math.abs(d));
            }
          }
          if (mx < 1e-7) break;
        }
        const sv = [];
        al.forEach((a, i) => {
          if (a > 1e-6) sv.push(i);
        });
        let w = [0, 0], b = 0;
        for (const i of sv) {
          w[0] += al[i] * y[i] * u[i][0];
          w[1] += al[i] * y[i] * u[i][1];
          b += al[i] * y[i] * R2;
        }
        let err = 0;
        for (let i = 0; i < n; i++) if (y[i] * f[i] <= 0) err++;
        mod = {
          al,
          y,
          u,
          sv,
          w,
          b,
          err,
          f
        };
      }
      const F = (ux, uy) => {
        if (kern === 'lin') return mod.w[0] * ux + mod.w[1] * uy + mod.b;
        let s = mod.b * 0;
        const q = [ux, uy];
        for (const i of mod.sv) s += mod.al[i] * mod.y[i] * (K(mod.u[i], q) + R2);
        return s;
      };
      const row = SIM.row(el);
      SIM.select(row, 'Dataset', [['sep', 'Separable'], ['ov', 'Solapado'], ['ring', 'Círculo en anillo']], v => {
        ds = v;
        gen();
        upd();
      });
      const ks = SIM.select(row, 'Kernel', [['lin', 'Lineal'], ['rbf', 'RBF']], v => {
        kern = v;
        vis();
        upd();
      });
      const row2 = SIM.row(el);
      SIM.slider(row2, {
        label: 'C',
        min: -2,
        max: 2,
        step: .05,
        value: 0,
        fmt: v => {
          const x = Math.pow(10, v);
          return x >= 10 ? x.toFixed(0) : x >= 1 ? x.toFixed(1) : x.toFixed(2);
        }
      }, v => {
        C = Math.pow(10, v);
        upd();
      });
      const sg = SIM.slider(row2, {
        label: 'gamma (RBF)',
        min: .1,
        max: 20,
        step: .1,
        value: gam,
        fmt: v => v.toFixed(1)
      }, v => {
        gam = v;
        upd();
      });
      SIM.button(row2, 'Nuevos datos', () => {
        seed++;
        gen();
        upd();
      }, 'pri');
      const ro = SIM.readout(el);
      const o = SIM.canvas(el, .75, draw);
      SIM.note(el, 'Línea continua = hiperplano; discontinuas = márgenes (f = ±1); puntos con aro negro = vectores soporte. Solver: descenso por coordenadas en el problema dual (el mismo coste hinge que minimiza una SVM). Prueba C = 0,01 vs 100 en "Solapado", y "Círculo en anillo" con kernel lineal vs RBF.');
      function vis() {
        sg.parentNode.style.display = kern === 'rbf' ? '' : 'none';
      }
      function upd() {
        fit();
        const c = SIM.col();
        let marg = '—';
        if (kern === 'lin') {
          const nw = Math.hypot(mod.w[0], mod.w[1]);
          {
            const m = 2 / nw * 5;
            marg = m > 100 ? '> 100' : m.toFixed(2);
          }
        }
        const ec = mod.err === 0 ? c.good : c.bad;
        ro.innerHTML = `<span>Anchura del margen <b>${marg}</b></span><span>Vectores soporte <b>${mod.sv.length}</b> de ${data.length}</span><span>Errores train <b style="color:${ec}">${mod.err}</b> de ${data.length}</span>`;
        o.redraw();
      }
      function draw(ctx, w, h) {
        if (!mod) return;
        const c = SIM.col();
        ctx.__bg = c.bg;
        const g = geom(w, h, 26, 6, 6, 34), GX = 64, GY = 45, cw = g.W / GX, ch = g.H / GY;
        for (let i = 0; i < GX; i++) for (let j = 0; j < GY; j++) {
          const x = (i + .5) / GX * 10, y = 7 - (j + .5) / GY * 7, v = F((x - 5) / 5, (y - 3.5) / 5);
          ctx.globalAlpha = Math.abs(v) < 1 ? .1 : .26;
          ctx.fillStyle = c.cls[v > 0 ? 1 : 0];
          ctx.fillRect(g.ox + i * cw, g.oy + j * ch, cw + .6, ch + .6);
        }
        ctx.globalAlpha = 1;
        frame(ctx, c, g, w, h, 'x1', 'x2');
        if (kern === 'lin') {
          ctx.save();
          ctx.beginPath();
          ctx.rect(g.ox, g.oy, g.W, g.H);
          ctx.clip();
          const [a, bb] = mod.w, nw2 = a * a + bb * bb;
          if (nw2 > 1e-12) {
            for (const off of [-1, 0, 1]) {
              const px = a * (off - mod.b) / nw2, py = bb * (off - mod.b) / nw2, dx = -bb / Math.sqrt(nw2), dy = a / Math.sqrt(nw2);
              const P1 = [px - dx * 20, py - dy * 20], P2 = [px + dx * 20, py + dy * 20], X = u => g.sx(u * 5 + 5), Y = u => g.sy(u * 5 + 3.5);
              ctx.setLineDash(off ? [6, 4] : []);
              ctx.strokeStyle = c.ink;
              ctx.lineWidth = off ? 1.3 : 2.2;
              ctx.beginPath();
              ctx.moveTo(X(P1[0]), Y(P1[1]));
              ctx.lineTo(X(P2[0]), Y(P2[1]));
              ctx.stroke();
            }
            ctx.setLineDash([]);
          }
          ctx.restore();
        }
        const rad = Math.max(4, Math.min(6, w / 70)), isSV = new Set(mod.sv);
        data.forEach((p, i) => {
          dot(ctx, g.sx(p.x), g.sy(p.y), rad, c.cls[p.c], false);
          if (isSV.has(i)) {
            ctx.beginPath();
            ctx.arc(g.sx(p.x), g.sy(p.y), rad + 3.5, 0, 6.2832);
            ctx.strokeStyle = c.ink;
            ctx.lineWidth = 1.8;
            ctx.stroke();
          }
        });
        ctx.font = '13px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillStyle = c.cls[0];
        ctx.fillText('● Clase A', g.ox + 6, g.oy + 16);
        ctx.fillStyle = c.cls[1];
        ctx.fillText('● Clase B', g.ox + 78, g.oy + 16);
      }
      vis();
      gen();
      upd();
    }
  }, {
    tab: 'Ridge vs Lasso',
    title: 'Ridge (L2) vs Lasso (L1): coeficientes según λ',
    init(el, SIM) {
      let seed = 4, lamE = 1.2, P = null;
      const NF = 8, NTR = 40, NTE = 200, BETA = [3, -2, 0, 0, 1.5, 1.5, 0, 0], IRR = [2, 3, 6, 7];
      function gen() {
        const r = SIM.rng(seed * 271 + 5), g = () => SIMg(r);
        const mk = n => {
          const X = [], y = [];
          for (let i = 0; i < n; i++) {
            const z = [];
            for (let j = 0; j < NF; j++) z.push(g());
            z[5] = .9 * z[4] + Math.sqrt(1 - .81) * z[5];
            let t = 0;
            for (let j = 0; j < NF; j++) t += BETA[j] * z[j];
            X.push(z);
            y.push(t + 2.5 * g());
          }
          return {
            X,
            y
          };
        };
        const tr = mk(NTR), te = mk(NTE), mu = [], sd = [];
        for (let j = 0; j < NF; j++) {
          let m = 0;
          for (const z of tr.X) m += z[j];
          m /= NTR;
          let v = 0;
          for (const z of tr.X) v += (z[j] - m) * (z[j] - m);
          mu.push(m);
          sd.push(Math.sqrt(v / NTR));
        }
        const sc = d => d.X.map(z => z.map((x, j) => (x - mu[j]) / sd[j]));
        const ym = tr.y.reduce((a, b) => a + b, 0) / NTR;
        const Xtr = sc(tr), Xte = sc(te), ytr = tr.y.map(v => v - ym), yte = te.y.map(v => v - ym);
        const XtX = [], Xty = [];
        for (let a = 0; a < NF; a++) {
          XtX.push([]);
          let s = 0;
          for (let i = 0; i < NTR; i++) s += Xtr[i][a] * ytr[i];
          Xty.push(s);
          for (let b = 0; b < NF; b++) {
            let t = 0;
            for (let i = 0; i < NTR; i++) t += Xtr[i][a] * Xtr[i][b];
            XtX[a].push(t);
          }
        }
        P = {
          Xtr,
          Xte,
          ytr,
          yte,
          XtX,
          Xty,
          ridgePath: [],
          lassoPath: []
        };
        const LG = [];
        for (let i = 0; i <= 60; i++) LG.push(-2 + i * 5 / 60);
        let w = new Array(NF).fill(0);
        const lp = [];
        for (let i = LG.length - 1; i >= 0; i--) {
          w = lasso(Math.pow(10, LG[i]), w);
          lp[i] = w.slice();
        }
        P.lg = LG;
        P.lassoPath = lp;
        P.ridgePath = LG.map(e => ridge(Math.pow(10, e)));
      }
      function ridge(lam) {
        const n = NF, A = P.XtX.map((r, i) => r.map((v, j) => v + (i === j ? lam + 1e-9 : 0))), b = P.Xty.slice();
        for (let i = 0; i < n; i++) {
          let p = i;
          for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
          [A[i], A[p]] = [A[p], A[i]];
          [b[i], b[p]] = [b[p], b[i]];
          for (let r = i + 1; r < n; r++) {
            const f = A[r][i] / A[i][i];
            for (let c = i; c < n; c++) A[r][c] -= f * A[i][c];
            b[r] -= f * b[i];
          }
        }
        const w = new Array(n).fill(0);
        for (let i = n - 1; i >= 0; i--) {
          let s = b[i];
          for (let c = i + 1; c < n; c++) s -= A[i][c] * w[c];
          w[i] = s / A[i][i];
        }
        return w;
      }
      function lasso(lam, w0) {
        const w = w0.slice(), t = lam / 2;
        for (let it = 0; it < 1000; it++) {
          let mx = 0;
          for (let j = 0; j < NF; j++) {
            let rho = P.Xty[j];
            for (let k = 0; k < NF; k++) if (k !== j) rho -= P.XtX[j][k] * w[k];
            const nw = Math.sign(rho) * Math.max(Math.abs(rho) - t, 0) / P.XtX[j][j];
            mx = Math.max(mx, Math.abs(nw - w[j]));
            w[j] = nw;
          }
          if (mx < 1e-10) break;
        }
        return w;
      }
      const mse = (X, y, w) => {
        let s = 0;
        for (let i = 0; i < X.length; i++) {
          let p = 0;
          for (let j = 0; j < NF; j++) p += X[i][j] * w[j];
          s += (y[i] - p) * (y[i] - p);
        }
        return s / X.length;
      };
      const row = SIM.row(el);
      SIM.slider(row, {
        label: 'λ (escala log)',
        min: -2,
        max: 3,
        step: .05,
        value: lamE,
        fmt: v => {
          const x = Math.pow(10, v);
          return x >= 10 ? x.toFixed(0) : x >= 1 ? x.toFixed(1) : x.toFixed(2);
        }
      }, v => {
        lamE = v;
        upd();
      });
      SIM.button(row, 'Nuevos datos', () => {
        seed++;
        gen();
        upd();
      }, 'pri');
      const ro = SIM.readout(el);
      const o1 = SIM.canvas(el, .62, drawBars);
      const o2 = SIM.canvas(el, .5, (c, w, h) => drawPath(c, w, h, 'ridge'));
      const o3 = SIM.canvas(el, .5, (c, w, h) => drawPath(c, w, h, 'lasso'));
      SIM.note(el, '8 variables estandarizadas: x1, x2, x5 y x6 influyen (x5 y x6 correlacionadas, ρ≈0,9); x3, x4, x7 y x8 son ruido. Coste: RSS + λ·penalización (como en el notebook). Sube λ y mira cuántas barras de Lasso caen a 0 (punto en el eje) mientras Ridge solo se encoge; el test MSE baja y luego sube.');
      let cur = null;
      function models() {
        const lam = Math.pow(10, lamE);
        return {
          lam,
          lin: ridge(0),
          rid: ridge(lam),
          las: lasso(lam, P.lassoPath[Math.round((lamE + 2) / 5 * 60)])
        };
      }
      function upd() {
        cur = models();
        const m = w => `${mse(P.Xtr, P.ytr, w).toFixed(1)} / ${mse(P.Xte, P.yte, w).toFixed(1)}`;
        const zeros = cur.las.filter(v => v === 0).length;
        ro.innerHTML = `<span>λ <b>${cur.lam.toFixed(2)}</b></span><span>Ceros en Lasso <b>${zeros}</b> de ${NF}</span><span>MSE train / test: Lineal <b>${m(cur.lin)}</b></span><span>Ridge <b>${m(cur.rid)}</b></span><span>Lasso <b>${m(cur.las)}</b></span>`;
        o1.redraw();
        o2.redraw();
        o3.redraw();
      }
      function drawBars(ctx, w, h) {
        if (!cur) return;
        const c = SIM.col(), L = 34, T = 26, R = 6, B = 22, pw = w - L - R, ph = h - T - B, gw = pw / NF, bw = Math.min(gw * .28, 18);
        let mx = 0;
        for (const v of cur.lin) mx = Math.max(mx, Math.abs(v));
        mx = Math.max(mx * 1.1, 1);
        const Y = v => T + ph / 2 - v / mx * ph / 2, cols = [c.muted, c.c1, c.c2], ms = [cur.lin, cur.rid, cur.las], names = ['Lineal (λ=0)', 'Ridge', 'Lasso'];
        ctx.font = '12px Inter, sans-serif';
        ctx.textAlign = 'left';
        let lx = L;
        names.forEach((nme, i) => {
          ctx.fillStyle = cols[i];
          ctx.fillRect(lx, 8, 10, 10);
          ctx.fillStyle = c.ink;
          ctx.fillText(nme, lx + 14, 17);
          lx += ctx.measureText(nme).width + 30;
        });
        ctx.strokeStyle = c.line;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(L, Y(0));
        ctx.lineTo(w - R, Y(0));
        ctx.stroke();
        ctx.fillStyle = c.muted;
        ctx.textAlign = 'right';
        ctx.fillText(mx.toFixed(1), L - 4, Y(mx) + 4);
        ctx.fillText('0', L - 4, Y(0) + 4);
        ctx.fillText((-mx).toFixed(1), L - 4, Y(-mx) + 4);
        for (let j = 0; j < NF; j++) {
          const cx = L + gw * (j + .5);
          for (let m = 0; m < 3; m++) {
            const v = ms[m][j], x = cx + (m - 1) * (bw + 2) - bw / 2;
            ctx.fillStyle = cols[m];
            if (v === 0 && m === 2) {
              ctx.beginPath();
              ctx.arc(x + bw / 2, Y(0), 3.5, 0, 6.2832);
              ctx.fill();
            } else ctx.fillRect(x, Math.min(Y(0), Y(v)), bw, Math.max(1, Math.abs(Y(v) - Y(0))));
          }
          ctx.fillStyle = IRR.indexOf(j) >= 0 ? c.muted : c.ink;
          ctx.textAlign = 'center';
          ctx.font = (IRR.indexOf(j) >= 0 ? '' : 'bold ') + '12px Inter, sans-serif';
          ctx.fillText('x' + (j + 1), cx, h - 6);
        }
      }
      function drawPath(ctx, w, h, kind) {
        if (!P) return;
        const c = SIM.col(), L = 34, T = 20, R = 8, B = 26, pw = w - L - R, ph = h - T - B, paths = kind === 'ridge' ? P.ridgePath : P.lassoPath;
        let mx = 1;
        for (const p of P.ridgePath) for (const v of p) mx = Math.max(mx, Math.abs(v));
        mx *= 1.1;
        const X = e => L + (e + 2) / 5 * pw, Y = v => T + ph / 2 - v / mx * ph / 2;
        ctx.font = '13px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillStyle = c.ink;
        ctx.fillText(kind === 'ridge' ? 'Camino Ridge: coeficientes vs λ' : 'Camino Lasso: coeficientes vs λ', L, 13);
        ctx.strokeStyle = c.line;
        ctx.lineWidth = 1;
        ctx.strokeRect(L, T, pw, ph);
        ctx.beginPath();
        ctx.moveTo(L, Y(0));
        ctx.lineTo(L + pw, Y(0));
        ctx.stroke();
        ctx.fillStyle = c.muted;
        ctx.font = '12px Inter, sans-serif';
        ctx.textAlign = 'center';
        for (let e = -2; e <= 3; e++) ctx.fillText(e === -2 ? '0,01' : e === -1 ? '0,1' : String(Math.pow(10, e)), X(e), h - 12);
        ctx.fillText('λ (log)', L + pw / 2, h - 1);
        ctx.textAlign = 'right';
        ctx.fillText(mx.toFixed(0), L - 4, T + 8);
        ctx.fillText('0', L - 4, Y(0) + 4);
        const pc = [c.c1, c.c2, null, null, c.c3, c.c4, null, null];
        for (let j = 0; j < NF; j++) {
          ctx.beginPath();
          ctx.strokeStyle = pc[j] || c.muted;
          ctx.lineWidth = pc[j] ? 2.2 : 1.2;
          ctx.globalAlpha = pc[j] ? 1 : .7;
          paths.forEach((p, i) => {
            const x = X(P.lg[i]), y = Y(p[j]);
            i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
          });
          ctx.stroke();
          ctx.globalAlpha = 1;
          if (pc[j]) {
            ctx.fillStyle = pc[j];
            ctx.textAlign = 'left';
            ctx.fillText('x' + (j + 1), L + 3, Y(paths[0][j]) + (j === 5 ? 12 : j === 4 ? -3 : 4));
          }
        }
        ctx.strokeStyle = c.acc;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 3]);
        ctx.beginPath();
        ctx.moveTo(X(lamE), T);
        ctx.lineTo(X(lamE), T + ph);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      gen();
      upd();
    }
  }]);
})();

