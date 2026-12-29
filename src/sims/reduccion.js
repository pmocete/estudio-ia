// Simuladores del tema «reduccion», adaptados del artefacto «Repaso de Machine Learning» (sin las preguntas).
// Generado por script: edítalo a mano solo si hace falta.
import { registerTopic, addSims } from './registro.js';

/* reduccion.js */
(function () {
  registerTopic({
    id: 'reduccion',
    title: 'Reducción de dimensionalidad',
    simTitle: 'PCA a mano: ¿el eje de máxima varianza separa las clases?',
    initSim(el, SIM) {
      const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      const r = SIM.rng(11), N = 60, S = Math.SQRT1_2;
      const base = [];
      for (let i = 0; i < N; i++) {
        const k = i % 2, u = SIM.gauss(r) * 3, v = (k ? 1 : -1) * 1.3 + SIM.gauss(r) * 0.55;
        base.push({
          x: (u - v) * S,
          y: (u + v) * S,
          k
        });
      }
      let std = true, ang = 45, anim = 0;
      let P = [], st = {};
      const mod180 = a => (a % 180 + 180) % 180;
      function compute() {
        const n = base.length;
        let xs = base.map(p => p.x), ys = base.map(p => p.y);
        const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
        const sd = (a, m) => Math.sqrt(a.reduce((s, v) => s + (v - m) * (v - m), 0) / a.length);
        const mx0 = mean(xs), my0 = mean(ys), sx0 = sd(xs, mx0), sy0 = sd(ys, my0);
        P = base.map(p => std ? {
          x: (p.x - mx0) / sx0,
          y: (p.y - my0) / sy0,
          k: p.k
        } : {
          x: (p.x - mx0) * 10,
          y: p.y - my0,
          k: p.k
        });
        let sxx = 0, syy = 0, sxy = 0, maxX = 0, maxY = 0;
        P.forEach(p => {
          sxx += p.x * p.x;
          syy += p.y * p.y;
          sxy += p.x * p.y;
          maxX = Math.max(maxX, Math.abs(p.x));
          maxY = Math.max(maxY, Math.abs(p.y));
        });
        sxx /= n;
        syy /= n;
        sxy /= n;
        const pc = mod180(0.5 * Math.atan2(2 * sxy, sxx - syy) * 180 / Math.PI);
        const m = [[0, 0, 0], [0, 0, 0]];
        P.forEach(p => {
          m[p.k][0] += p.x;
          m[p.k][1] += p.y;
          m[p.k][2]++;
        });
        const mu = m.map(c => [c[0] / c[2], c[1] / c[2]]);
        let a = 0, b = 0, c = 0;
        P.forEach(p => {
          const dx = p.x - mu[p.k][0], dy = p.y - mu[p.k][1];
          a += dx * dx;
          b += dx * dy;
          c += dy * dy;
        });
        const dx = mu[0][0] - mu[1][0], dy = mu[0][1] - mu[1][1], det = a * c - b * b;
        const wx = (c * dx - b * dy) / det, wy = (-b * dx + a * dy) / det;
        const lda = mod180(Math.atan2(wy, wx) * 180 / Math.PI);
        let tmax = 0;
        P.forEach(p => {
          tmax = Math.max(tmax, Math.hypot(p.x, p.y));
        });
        st = {
          tot: sxx + syy,
          pc,
          lda,
          maxX,
          maxY,
          tmax,
          mu
        };
      }
      function evalAng(deg) {
        const rad = deg * Math.PI / 180, ux = Math.cos(rad), uy = Math.sin(rad);
        const t = P.map(p => p.x * ux + p.y * uy);
        const v = t.reduce((s, x) => s + x * x, 0) / t.length;
        const g = [[], []];
        P.forEach((p, i) => g[p.k].push(t[i]));
        const mm = g.map(a => a.reduce((s, x) => s + x, 0) / a.length);
        const vv = g.map((a, i) => a.reduce((s, x) => s + (x - mm[i]) * (x - mm[i]), 0) / a.length);
        return {
          ux,
          uy,
          t,
          pct: v / st.tot,
          J: (mm[0] - mm[1]) * (mm[0] - mm[1]) / (vv[0] + vv[1] + 1e-12),
          mm
        };
      }
      const wrap = document.createElement('div');
      el.appendChild(wrap);
      const main = SIM.canvas(wrap, 0.68, function (ctx, w, h) {
        const C = SIM.col(), pad = 26;
        const s = Math.min((w - 2 * pad) / (2 * st.maxX * 1.08), (h - 2 * pad) / (2 * st.maxY * 1.08));
        const cx = w / 2, cy = h / 2, E = evalAng(ang);
        const X = x => cx + x * s, Y = y => cy - y * s;
        ctx.font = '13px Inter, sans-serif';
        ctx.lineWidth = 1;
        ctx.strokeStyle = C.line;
        ctx.beginPath();
        ctx.moveTo(0, cy);
        ctx.lineTo(w, cy);
        ctx.moveTo(cx, 0);
        ctx.lineTo(cx, h);
        ctx.stroke();
        const L = w + h, dxp = E.ux, dyp = -E.uy;
        ctx.strokeStyle = C.acc;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx - dxp * L, cy - dyp * L);
        ctx.lineTo(cx + dxp * L, cy + dyp * L);
        ctx.stroke();
        ctx.lineWidth = 1;
        ctx.strokeStyle = C.muted;
        ctx.globalAlpha = 0.55;
        P.forEach((p, i) => {
          const q = E.t[i];
          ctx.beginPath();
          ctx.moveTo(X(p.x), Y(p.y));
          ctx.lineTo(X(q * E.ux), Y(q * E.uy));
          ctx.stroke();
        });
        ctx.globalAlpha = 1;
        P.forEach((p, i) => {
          const q = E.t[i];
          ctx.fillStyle = C.cls[p.k];
          ctx.globalAlpha = 0.5;
          ctx.beginPath();
          ctx.arc(X(q * E.ux), Y(q * E.uy), 2.6, 0, 7);
          ctx.fill();
        });
        ctx.globalAlpha = 1;
        P.forEach(p => {
          ctx.fillStyle = C.cls[p.k];
          ctx.strokeStyle = C.bg;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(X(p.x), Y(p.y), 4.6, 0, 7);
          ctx.fill();
          ctx.stroke();
        });
        const hx = cx + dxp * Math.min(w, h) * 0.42, hy = cy + dyp * Math.min(w, h) * 0.42;
        ctx.fillStyle = C.acc;
        ctx.beginPath();
        ctx.arc(hx, hy, 7, 0, 7);
        ctx.fill();
        ctx.fillStyle = C.ink;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText('x1 →', w - 44, h - 8);
        ctx.fillText('↑ x2', 8, 18 + 16);
        ctx.fillText(std ? 'Estandarizado' : 'Sin estandarizar (x1 ×10)', 8, h - 8);
        ctx.textAlign = 'right';
        ctx.fillStyle = C.c1;
        ctx.beginPath();
        ctx.arc(w - 74, 14, 5, 0, 7);
        ctx.fill();
        ctx.fillStyle = C.ink;
        ctx.fillText('Clase A', w - 8, 18);
        ctx.fillStyle = C.c2;
        ctx.beginPath();
        ctx.arc(w - 74, 34, 5, 0, 7);
        ctx.fill();
        ctx.fillStyle = C.ink;
        ctx.fillText('Clase B', w - 8, 38);
        ctx.textAlign = 'left';
        ctx.fillText('Eje: ' + Math.round(ang) + '°', 8, 18);
      });
      main.cv.style.touchAction = 'none';
      main.cv.style.cursor = 'grab';
      const one = SIM.canvas(wrap, 0.3, function (ctx, w, h) {
        const C = SIM.col(), E = evalAng(ang);
        const s = (w - 40) / (2 * st.tmax * 1.05), cx = w / 2;
        ctx.font = '13px Inter, sans-serif';
        ctx.strokeStyle = C.acc;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(10, h / 2);
        ctx.lineTo(w - 10, h / 2);
        ctx.stroke();
        P.forEach((p, i) => {
          const yy = h / 2 + (p.k ? 14 : -14);
          ctx.fillStyle = C.cls[p.k];
          ctx.globalAlpha = 0.65;
          ctx.beginPath();
          ctx.arc(cx + E.t[i] * s, yy, 4.2, 0, 7);
          ctx.fill();
        });
        ctx.globalAlpha = 1;
        ctx.lineWidth = 2.5;
        [0, 1].forEach(k => {
          const x = cx + E.mm[k] * s;
          ctx.strokeStyle = C.cls[k];
          ctx.beginPath();
          ctx.moveTo(x, h / 2 + (k ? 3 : -23));
          ctx.lineTo(x, h / 2 + (k ? 23 : -3));
          ctx.stroke();
        });
        ctx.fillStyle = C.muted;
        ctx.textAlign = 'left';
        ctx.fillText('Proyección en 1D (media de cada clase marcada con barra)', 8, 15);
      });
      const ro = SIM.readout(el);
      const upd = () => {
        const E = evalAng(ang);
        ro.innerHTML = `<span>Ángulo <b>${Math.round(ang)}°</b></span> <span>Varianza capturada por este eje: <b>${(E.pct * 100).toFixed(1)}%</b></span> <span>Separación de clases (Fisher): <b>${E.J.toFixed(2)}</b></span>`;
        main.redraw();
        one.redraw();
      };
      const row = SIM.row(el);
      const sl = SIM.slider(row, {
        label: 'Ángulo del eje',
        min: 0,
        max: 180,
        step: 1,
        value: 45,
        fmt: v => v + '°'
      }, v => {
        cancelAnim();
        ang = v;
        upd();
      });
      const cancelAnim = () => {
        if (anim) {
          cancelAnimationFrame(anim);
          anim = 0;
        }
      };
      const setAng = a => {
        ang = mod180(a);
        sl.set(Math.round(ang) % 181);
        upd();
      };
      const goTo = target => {
        cancelAnim();
        const from = ang, diff = ((target - from + 90) % 180 + 180) % 180 - 90;
        if (reduce) {
          setAng(from + diff);
          return;
        }
        const t0 = performance.now(), D = 500;
        const step = now => {
          const k = Math.min(1, (now - t0) / D), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          setAng(from + diff * e);
          anim = k < 1 ? requestAnimationFrame(step) : 0;
        };
        anim = requestAnimationFrame(step);
      };
      const row2 = SIM.row(el);
      SIM.button(row2, 'Ir a PC1 (PCA)', () => goTo(st.pc), 'pri');
      SIM.button(row2, 'Ir a LDA', () => goTo(st.lda), 'sig');
      const bStd = SIM.button(row2, 'Estandarizado', () => {
        std = !std;
        bStd.textContent = std ? 'Estandarizado' : 'Sin estandarizar (x1 ×10)';
        cancelAnim();
        compute();
        upd();
      });
      let drag = false;
      const fromPtr = e => {
        const [px, py] = main.pos(e);
        const a = Math.atan2(main.h / 2 - py, px - main.w / 2) * 180 / Math.PI;
        cancelAnim();
        setAng(a);
      };
      main.cv.addEventListener('pointerdown', e => {
        drag = true;
        main.cv.setPointerCapture(e.pointerId);
        main.cv.style.cursor = 'grabbing';
        fromPtr(e);
      });
      main.cv.addEventListener('pointermove', e => {
        if (drag) fromPtr(e);
      });
      const end = () => {
        drag = false;
        main.cv.style.cursor = 'grab';
      };
      main.cv.addEventListener('pointerup', end);
      main.cv.addEventListener('pointercancel', end);
      SIM.note(el, 'Gira el eje (slider o arrastrando en el gráfico). Pulsa <b>Ir a PC1</b>: la varianza capturada es máxima, pero las dos clases se solapan en la banda 1D. Pulsa <b>Ir a LDA</b>: se pierde algo de varianza pero la separación (Fisher) se dispara y las clases quedan apartadas. Prueba también <b>Sin estandarizar</b>: PC1 se pega al eje x1 (el de mayor escala), mientras que LDA sigue encontrando la dirección que separa.');
      compute();
      upd();
    }
  });
})();


/* reduccion-extra.js */
(function () {
  addSims('reduccion', [{
    tab: 'Filtro: correlación',
    title: 'Filtrado por correlación (Boston Housing, target MEDV)',
    init(el, SIM) {
      const N = ['CRIM', 'RM', 'LSTAT', 'PTRATIO', 'INDUS', 'NOX', 'MEDV'];
      const U = {
        'CRIM,RM': -0.22,
        'CRIM,LSTAT': 0.46,
        'CRIM,PTRATIO': 0.29,
        'CRIM,INDUS': 0.41,
        'CRIM,NOX': 0.42,
        'CRIM,MEDV': -0.39,
        'RM,LSTAT': -0.61,
        'RM,PTRATIO': -0.36,
        'RM,INDUS': -0.39,
        'RM,NOX': -0.30,
        'RM,MEDV': 0.70,
        'LSTAT,PTRATIO': 0.37,
        'LSTAT,INDUS': 0.60,
        'LSTAT,NOX': 0.59,
        'LSTAT,MEDV': -0.74,
        'PTRATIO,INDUS': 0.38,
        'PTRATIO,NOX': 0.19,
        'PTRATIO,MEDV': -0.51,
        'INDUS,NOX': 0.76,
        'INDUS,MEDV': -0.48,
        'NOX,MEDV': -0.43
      };
      const R = (a, b) => a === b ? 1 : U[a + ',' + b] !== undefined ? U[a + ',' + b] : U[b + ',' + a];
      let tT = 0.5, tP = 0.5, res = null;
      const cv = SIM.canvas(el, 0.8, draw);
      const row = SIM.row(el);
      SIM.slider(row, {
        label: 'Umbral con MEDV',
        min: 0,
        max: 1,
        step: 0.05,
        value: 0.5,
        fmt: v => v.toFixed(2)
      }, v => {
        tT = v;
        upd();
      });
      SIM.slider(row, {
        label: 'Umbral entre predictores',
        min: 0.3,
        max: 0.9,
        step: 0.05,
        value: 0.5,
        fmt: v => v.toFixed(2)
      }, v => {
        tP = v;
        upd();
      });
      const ro = SIM.readout(el);
      const list = document.createElement('div');
      list.className = 'readout';
      el.appendChild(list);
      SIM.note(el, 'Mira cómo RM y LSTAT pasan el filtro del target pero chocan entre sí (|r| = 0.61): cae RM. <b>Pearson</b> mide relación <em>lineal</em>; <b>Spearman</b> relación <em>monótona</em> (aunque no sea recta). El signo no importa: se usa el valor absoluto.');
      function compute() {
        const P = N.slice(0, 6);
        const pass = P.filter(p => Math.abs(R(p, 'MEDV')) >= tT);
        const out = P.filter(p => !pass.includes(p)).map(p => ({
          v: p,
          why: 'no llega al umbral con MEDV (|r| = ' + Math.abs(R(p, 'MEDV')).toFixed(2) + ' &lt; ' + tT.toFixed(2) + ')'
        }));
        const keep = [];
        pass.slice().sort((a, b) => Math.abs(R(b, 'MEDV')) - Math.abs(R(a, 'MEDV'))).forEach(p => {
          const c = keep.find(k => Math.abs(R(p, k)) > tP);
          if (c) out.push({
            v: p,
            why: 'redundante con ' + c + ' (|r| = ' + Math.abs(R(p, c)).toFixed(2) + ' &gt; ' + tP.toFixed(2) + ') y correlaciona menos con MEDV (' + Math.abs(R(p, 'MEDV')).toFixed(2) + ' frente a ' + Math.abs(R(c, 'MEDV')).toFixed(2) + ')'
          }); else keep.push(p);
        });
        return {
          pass,
          keep,
          out
        };
      }
      function upd() {
        res = compute();
        ro.innerHTML = '<span>Pasan filtro target <b>' + res.pass.length + '</b></span><span>Se quedan <b>' + (res.keep.join(', ') || 'ninguna') + '</b></span>';
        list.innerHTML = res.out.length ? res.out.map(o => '<div><b>' + o.v + '</b> eliminada: ' + o.why + '</div>').join('') : '<div>No se elimina ninguna variable.</div>';
        cv.redraw();
      }
      function draw(ctx, w, h) {
        const C = SIM.col();
        if (!res) return;
        const n = N.length, L = Math.max(54, w * 0.16), T = 22, s = Math.min((w - L - 4) / n, (h - T - 4) / n);
        ctx.font = (w < 420 ? '11px' : '13px') + ' Inter, sans-serif';
        ctx.textBaseline = 'middle';
        N.forEach((a, i) => {
          ctx.fillStyle = C.ink;
          ctx.textAlign = 'right';
          ctx.fillText(a, L - 4, T + i * s + s / 2);
          ctx.textAlign = 'center';
          ctx.fillText(a, L + i * s + s / 2, T - 10);
          N.forEach((b, j) => {
            const r = R(a, b), x = L + j * s, y = T + i * s;
            ctx.globalAlpha = Math.min(1, Math.abs(r)) * 0.85;
            ctx.fillStyle = r >= 0 ? C.c1 : C.c2;
            ctx.fillRect(x, y, s - 1, s - 1);
            ctx.globalAlpha = 1;
            ctx.fillStyle = C.ink;
            ctx.fillText(r.toFixed(2), x + s / 2, y + s / 2);
            let hl = false;
            if (a !== b) {
              if (b === 'MEDV' || a === 'MEDV') hl = Math.abs(r) >= tT; else hl = Math.abs(r) > tP;
            }
            if (hl) {
              ctx.strokeStyle = a === 'MEDV' || b === 'MEDV' ? C.good : C.bad;
              ctx.lineWidth = 2;
              ctx.strokeRect(x + 1, y + 1, s - 3, s - 3);
            }
          });
        });
        ctx.textAlign = 'left';
        ctx.fillStyle = C.muted;
        ctx.font = '12px Inter, sans-serif';
        ctx.fillText('Verde: pasa umbral con MEDV. Rojo: par redundante (> umbral entre predictores).', 6, h - 6 > T + n * s ? T + n * s + 12 : h - 6);
      }
      upd();
    }
  }, {
    tab: 'Wrapper',
    title: 'Wrapper: backward elimination (p-valor) y RFE (ranking)',
    init(el, SIM) {
      const V = ['CRIM', 'INDUS', 'NOX', 'RM', 'AGE', 'DIS', 'TAX', 'LSTAT'];
      const STEPS = [{
        p: {
          CRIM: .003,
          INDUS: .71,
          NOX: .002,
          RM: 0,
          AGE: .86,
          DIS: 0,
          TAX: .09,
          LSTAT: 0
        },
        c: {
          CRIM: -.10,
          INDUS: .02,
          NOX: -.22,
          RM: .31,
          AGE: .01,
          DIS: -.33,
          TAX: -.12,
          LSTAT: -.52
        },
        r2: .7110
      }, {
        p: {
          CRIM: .003,
          INDUS: .70,
          NOX: .002,
          RM: 0,
          DIS: 0,
          TAX: .08,
          LSTAT: 0
        },
        c: {
          CRIM: -.10,
          INDUS: .02,
          NOX: -.22,
          RM: .31,
          DIS: -.33,
          TAX: -.12,
          LSTAT: -.52
        },
        r2: .7122
      }, {
        p: {
          CRIM: .002,
          NOX: .001,
          RM: 0,
          DIS: 0,
          TAX: .07,
          LSTAT: 0
        },
        c: {
          CRIM: -.10,
          NOX: -.23,
          RM: .31,
          DIS: -.33,
          TAX: -.12,
          LSTAT: -.52
        },
        r2: .7131
      }, {
        p: {
          CRIM: .003,
          NOX: .001,
          RM: 0,
          DIS: 0,
          LSTAT: 0
        },
        c: {
          CRIM: -.11,
          NOX: -.26,
          RM: .32,
          DIS: -.31,
          LSTAT: -.54
        },
        r2: .7102
      }];
      const ORDER = ['AGE', 'INDUS', 'TAX', 'CRIM', 'NOX', 'DIS', 'RM', 'LSTAT'];
      const COEF = {
        CRIM: .10,
        INDUS: .03,
        NOX: .21,
        RM: .31,
        AGE: .01,
        DIS: .30,
        TAX: .08,
        LSTAT: .52
      };
      const SC = [0, .545, .640, .680, .700, .716, .722, .724, .720];
      let mode = 'back', step = 0, nSel = 7;
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const row0 = SIM.row(el);
      SIM.select(row0, 'Modo', [['back', 'Backward (p-valor)'], ['rfe', 'RFE (ranking)']], v => {
        mode = v;
        setMode();
      });
      const body = document.createElement('div');
      el.appendChild(body);
      const rowB = SIM.row(el);
      const bNext = SIM.button(rowB, 'Siguiente paso', () => {
        if (step < STEPS.length - 1) {
          step++;
          upd();
        }
      }, 'pri');
      const bAll = SIM.button(rowB, 'Hasta el final', () => {
        step = STEPS.length - 1;
        upd();
      });
      SIM.button(rowB, 'Reiniciar', () => {
        step = 0;
        upd();
      });
      const sl = SIM.slider(rowB, {
        label: 'n_features_to_select',
        min: 1,
        max: 8,
        step: 1,
        value: 7
      }, v => {
        nSel = v;
        upd();
      });
      const tbl = document.createElement('div');
      tbl.className = 'tblw';
      el.appendChild(tbl);
      const ro = SIM.readout(el);
      const cv = SIM.canvas(el, 0.6, draw);
      SIM.note(el, 'Backward: en cada paso se reentrena y se quita la variable con mayor p-valor &gt; 0.05; para al estar todas &lt; 0.05. RFE: se ordena por |coef| (variables estandarizadas), se elimina la más débil y se repite; luego se busca el nº óptimo de columnas con el score.');
      function setMode() {
        rowB.querySelectorAll('button').forEach(b => b.style.display = mode === 'back' ? '' : 'none');
        sl.parentNode.style.display = mode === 'rfe' ? '' : 'none';
        upd();
      }
      function best() {
        let b = 1;
        for (let n = 1; n <= 8; n++) if (SC[n] > SC[b]) b = n;
        return b;
      }
      function upd() {
        if (mode === 'back') {
          const S = STEPS[step], vars = Object.keys(S.p);
          let worst = null;
          vars.forEach(v => {
            if (S.p[v] > .05 && (!worst || S.p[v] > S.p[worst])) worst = v;
          });
          const fin = !worst;
          bNext.disabled = fin;
          bAll.disabled = fin;
          tbl.innerHTML = '<table><thead><tr><th>Variable</th><th>Coef.</th><th>p-valor</th><th>Estado</th></tr></thead><tbody>' + V.map(v => {
            if (!((v in S.p))) return '<tr><td>' + v + '</td><td>–</td><td>–</td><td>eliminada</td></tr>';
            return '<tr><td>' + v + '</td><td>' + S.c[v].toFixed(2) + '</td><td>' + (S.p[v] < .0005 ? '&lt; 0.001' : S.p[v].toFixed(3)) + '</td><td>' + (v === worst ? '<b>a eliminar (mayor p &gt; 0.05)</b>' : S.p[v] > .05 ? 'p &gt; 0.05' : 'ok') + '</td></tr>';
          }).join('') + '</tbody></table>';
          ro.innerHTML = '<span>Paso <b>' + step + '</b></span><span>Variables <b>' + vars.length + '</b></span><span>R² ajustado <b>' + S.r2.toFixed(4) + '</b></span>' + (fin ? '<span><b>Fin: todas &lt; 0.05</b></span>' : '');
        } else {
          const rm = ORDER.slice(0, 8 - nSel), keep = ORDER.slice(8 - nSel), b = best();
          tbl.innerHTML = '<table><thead><tr><th>Variable</th><th>|coef| estand.</th><th>Ranking</th></tr></thead><tbody>' + V.slice().sort((x, y) => COEF[y] - COEF[x]).map(v => {
            const k = keep.includes(v);
            return '<tr><td>' + v + '</td><td>' + COEF[v].toFixed(2) + '</td><td>' + (k ? '<b>1 (se queda)</b>' : 9 - ORDER.indexOf(v) + ' (eliminada)') + '</td></tr>';
          }).join('') + '</tbody></table>';
          ro.innerHTML = '<span>Seleccionadas <b>' + nSel + '</b></span><span>Score <b>' + SC[nSel].toFixed(3) + '</b></span><span>Óptimo <b>' + b + ' variables</b></span><span>Eliminadas <b>' + (rm.join(', ') || 'ninguna') + '</b></span>';
        }
        cv.redraw();
      }
      function draw(ctx, w, h) {
        const C = SIM.col();
        ctx.font = '12px Inter, sans-serif';
        ctx.textBaseline = 'middle';
        const L = 42, R = 10, T = 18, B = 34, pw = w - L - R, ph = h - T - B;
        ctx.strokeStyle = C.line;
        ctx.fillStyle = C.muted;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(L, T);
        ctx.lineTo(L, T + ph);
        ctx.lineTo(L + pw, T + ph);
        ctx.stroke();
        if (mode === 'back') {
          const n = STEPS.length, bw = pw / n;
          ctx.textAlign = 'center';
          ctx.fillText('R² ajustado por paso (0 – 1)', L + pw / 2, 8);
          STEPS.forEach((S, i) => {
            const bh = S.r2 * ph, x = L + i * bw + bw * .15;
            ctx.fillStyle = i === step ? C.acc : C.c1;
            ctx.globalAlpha = i <= step ? 1 : .3;
            ctx.fillRect(x, T + ph - bh, bw * .7, bh);
            ctx.globalAlpha = 1;
            ctx.fillStyle = C.ink;
            ctx.fillText(S.r2.toFixed(3), x + bw * .35, T + ph - bh - 8 < T + 6 ? T + 8 : T + ph - bh + 12 > T + ph ? T + ph - 8 : T + ph - bh + 12);
            ctx.fillStyle = C.muted;
            ctx.fillText('paso ' + i + ' (' + Object.keys(S.p).length + ' var.)', x + bw * .35, T + ph + 14);
          });
          ctx.textAlign = 'right';
          ctx.fillStyle = C.muted;
          ctx.fillText('1', L - 4, T);
          ctx.fillText('0', L - 4, T + ph);
        } else {
          const lo = .5, hi = .75, X = n => L + (n - 1) / 7 * pw, Y = v => T + ph - (v - lo) / (hi - lo) * ph, b = best();
          ctx.textAlign = 'center';
          ctx.fillText('score (R²) vs nº de variables', L + pw / 2, 8);
          ctx.strokeStyle = C.c1;
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let n = 1; n <= 8; n++) n === 1 ? ctx.moveTo(X(n), Y(SC[n])) : ctx.lineTo(X(n), Y(SC[n]));
          ctx.stroke();
          for (let n = 1; n <= 8; n++) {
            ctx.fillStyle = n === b ? C.good : n === nSel ? C.acc : C.c1;
            ctx.beginPath();
            ctx.arc(X(n), Y(SC[n]), n === b || n === nSel ? 7 : 4, 0, 7);
            ctx.fill();
            ctx.fillStyle = C.muted;
            ctx.fillText(n, X(n), T + ph + 14);
          }
          ctx.fillStyle = C.good;
          ctx.textAlign = 'center';
          ctx.fillText('óptimo: ' + b, X(b), Y(SC[b]) - 14);
          if (nSel !== b) {
            ctx.fillStyle = C.acc;
            ctx.fillText('elegido: ' + nSel, X(nSel), Y(SC[nSel]) + 16);
          }
          ctx.fillStyle = C.muted;
          ctx.fillText('nº de variables', L + pw / 2, h - 6);
          ctx.textAlign = 'right';
          ctx.fillText(hi.toFixed(2), L - 4, T);
          ctx.fillText(lo.toFixed(2), L - 4, T + ph);
        }
      }
      setMode();
    }
  }, {
    tab: 'Varianza explicada',
    title: 'Scree plot y varianza acumulada (PCA sobre Vinos)',
    init(el, SIM) {
      const STD = [36.2, 19.2, 11.1, 7.1, 6.6, 4.9, 4.2, 2.7, 2.2, 1.9, 1.7, 1.3, 0.8];
      const RAW = [99.81, 0.17, 0.01, 0.006, 0.002, 0.001, 0.0006, 0.0004, 0.0003, 0.0002, 0.0001, 0.00006, 0.00003];
      let thr = 90, raw = false;
      const cv = SIM.canvas(el, 0.65, draw);
      const row = SIM.row(el);
      SIM.slider(row, {
        label: 'Umbral de varianza',
        min: 70,
        max: 99,
        step: 1,
        value: 90,
        fmt: v => v + ' %'
      }, v => {
        thr = v;
        upd();
      });
      const sel = SIM.select(row, 'Datos', [['std', 'Estandarizados'], ['raw', 'Sin estandarizar']], v => {
        raw = v === 'raw';
        upd();
      });
      const ro = SIM.readout(el);
      SIM.note(el, 'La línea punteada es el umbral. Se eligen las componentes necesarias para alcanzarlo (no las 13). Cambia a "Sin estandarizar": la prolina, de escala enorme, secuestra PC1 (~99 %) y el PCA deja de ser informativo.');
      const data = () => raw ? RAW : STD;
      function need() {
        let a = 0;
        const d = data();
        for (let i = 0; i < d.length; i++) {
          a += d[i];
          if (a >= thr - 1e-9) return i + 1;
        }
        return d.length;
      }
      function upd() {
        const d = data(), k = need();
        let a = 0;
        for (let i = 0; i < k; i++) a += d[i];
        ro.innerHTML = '<span>Componentes necesarias <b>' + k + ' de 13</b></span><span>Varianza acumulada <b>' + a.toFixed(1) + ' %</b></span><span>PC1 <b>' + d[0].toFixed(1) + ' %</b></span>';
        cv.redraw();
      }
      function draw(ctx, w, h) {
        const C = SIM.col(), d = data(), k = need();
        ctx.font = '12px Inter, sans-serif';
        ctx.textBaseline = 'middle';
        const L = 40, R = 10, T = 14, B = 34, pw = w - L - R, ph = h - T - B, n = d.length, bw = pw / n, Y = v => T + ph - v / 100 * ph;
        ctx.strokeStyle = C.line;
        ctx.lineWidth = 1;
        ctx.fillStyle = C.muted;
        ctx.textAlign = 'right';
        [0, 25, 50, 75, 100].forEach(v => {
          ctx.beginPath();
          ctx.moveTo(L, Y(v));
          ctx.lineTo(L + pw, Y(v));
          ctx.stroke();
          ctx.fillText(v + '%', L - 4, Y(v));
        });
        ctx.textAlign = 'center';
        d.forEach((v, i) => {
          const x = L + i * bw + bw * .15;
          ctx.fillStyle = i < k ? C.c1 : C.mist;
          ctx.fillRect(x, Y(v), bw * .7, T + ph - Y(v));
          ctx.fillStyle = C.muted;
          ctx.fillText('PC' + (i + 1), x + bw * .35, T + ph + 12);
          if (w > 520 || i % 2 === 0) {
            ctx.fillStyle = C.ink;
            if (v > 0.5) ctx.fillText(v.toFixed(v < 10 ? 1 : 0), x + bw * .35, Math.min(Y(v) - 8, T + ph - 8) < T + 6 ? T + 8 : Y(v) - 8);
          }
        });
        let a = 0;
        ctx.strokeStyle = C.acc;
        ctx.lineWidth = 2;
        ctx.beginPath();
        const pts = d.map((v, i) => {
          a += v;
          return [L + i * bw + bw / 2, Y(a)];
        });
        pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
        ctx.stroke();
        pts.forEach((p, i) => {
          ctx.fillStyle = i === k - 1 ? C.good : C.acc;
          ctx.beginPath();
          ctx.arc(p[0], p[1], i === k - 1 ? 6 : 3, 0, 7);
          ctx.fill();
        });
        ctx.strokeStyle = C.bad;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(L, Y(thr));
        ctx.lineTo(L + pw, Y(thr));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = C.bad;
        ctx.textAlign = 'right';
        ctx.fillText('umbral ' + thr + '%', L + pw, Y(thr) - 8);
        ctx.fillStyle = C.good;
        ctx.textAlign = 'center';
        ctx.fillText(k + ' comp.', pts[k - 1][0], Math.min(pts[k - 1][1] + 16, T + ph - 14));
      }
      upd();
    }
  }]);
})();

