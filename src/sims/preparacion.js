// Simuladores del tema «preparacion», adaptados del artefacto «Repaso de Machine Learning» (sin las preguntas).
// Generado por script: edítalo a mano solo si hace falta.
import { registerTopic, addSims } from './registro.js';

/* preparacion.js */
(function () {
  registerTopic({
    id: 'preparacion',
    title: 'Preparación de datos',
    simTitle: 'Limpia la tabla',
    initSim(el, SIM) {
      const NAN = null;
      const COLS0 = ['age', 'sex', 'race', 'education', 'workclass', 'hours-per-week'];
      const RAW = [[39, 'Male', 'White', 'Bachelors', 'Private', 40], [50, 'Male', 'Black', 'HS-grad', 'Self-emp', 13], [38, 'Female', 'White', 'HS-grad', 'Private', 40], [NAN, 'Male', 'Asian', 'Masters', 'Private', NAN], [28, 'Female', 'Black', 'Bachelors', '?', 40], [37, 'Female', 'White', 'Masters', 'Private', 99], [49, 'Female', 'Other', 'HS-grad', 'Gov', 16], [52, 'Male', 'White', 'Bachelors', 'Private', 45], [31, 'Male', 'Asian', 'Masters', 'Private', 30]];
      const initial = () => ({
        cols: COLS0.slice(),
        rows: RAW.map((r, i) => ({
          id: i,
          v: Object.fromEntries(COLS0.map((c, j) => [c, r[j]]))
        })),
        f: {},
        scaler: null,
        code: '# Tabla original (estilo adult census)\ndf = pd.read_csv("adult.csv")\ndf.head(9)',
        note: 'Estado inicial: hay un NaN en age, un NaN en hours-per-week, un \'?\' en workclass y un 99 extremo.'
      });
      const clone = s => JSON.parse(JSON.stringify(s));
      let hist = [initial()];
      let changed = new Set();
      const cur = () => hist[hist.length - 1];
      const isNum = x => typeof x === 'number';
      const numVals = (s, c) => s.rows.map(r => r.v[c]).filter(isNum);
      const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
      const std = a => {
        const m = mean(a);
        return Math.sqrt(mean(a.map(x => (x - m) * (x - m))));
      };
      const pct = (a, p) => {
        const b = a.slice().sort((x, y) => x - y);
        const k = (b.length - 1) * p, lo = Math.floor(k), hi = Math.ceil(k);
        return b[lo] + (b[hi] - b[lo]) * (k - lo);
      };
      const fmt = x => x === null ? 'NaN' : isNum(x) ? Number.isInteger(x) ? String(x) : x.toFixed(3) : String(x);
      const fix = x => (Math.round(x * 100) / 100).toString();
      const scCols = s => ['age', 'hours-per-week'].filter(c => s.cols.includes(c) && numVals(s, c).length && s.rows.every(r => r.v[c] === null || isNum(r.v[c])));
      const ops = {
        sex(s) {
          s.rows.forEach(r => {
            r.v.sex = r.v.sex === 'Male' ? 1 : 0;
          });
          s.code = "df['sex'] = df['sex'].map({'Male': 1, 'Female': 0})";
          s.note = 'sex pasa a 0/1 (Male=1, Female=0): mapeo binario por sustitución.';
        },
        edu(s) {
          const o = {
            'HS-grad': 0,
            'Bachelors': 1,
            'Masters': 2
          };
          s.rows.forEach(r => {
            r.v.education = o[r.v.education];
          });
          s.code = "from sklearn.preprocessing import OrdinalEncoder\noe = OrdinalEncoder(categories=[['HS-grad', 'Bachelors', 'Masters']])\ndf[['education']] = oe.fit_transform(df[['education']])";
          s.note = 'education tiene orden real (HS-grad < Bachelors < Masters), por eso OrdinalEncoder tiene sentido.';
        },
        race(s) {
          const vals = [...new Set(s.rows.map(r => r.v.race))].sort();
          s.rows.forEach(r => {
            vals.forEach(v => {
              r.v['race_' + v] = r.v.race === v ? 1 : 0;
            });
            delete r.v.race;
          });
          const i = s.cols.indexOf('race');
          s.cols.splice(i, 1, ...vals.map(v => 'race_' + v));
          s.code = "df = pd.get_dummies(df, columns=['race'], dtype=int)\n# " + vals.length + " valores -> " + vals.length + " columnas 0/1 (sin orden falso)";
          s.note = 'race no tiene orden: one-hot crea ' + vals.length + ' columnas nuevas.';
        },
        drop(s) {
          const n = s.rows.length;
          s.rows = s.rows.filter(r => r.v.workclass !== '?');
          s.code = "df = df[df['workclass'] != '?']\n# o: df = df.replace('?', np.nan).dropna(subset=['workclass'])";
          s.note = 'Se eliminan ' + (n - s.rows.length) + ' fila(s) con \'?\' en workclass (en el dataset real son ~5%).';
        },
        imp(s, how) {
          const f = how === 'median' ? a => pct(a, 0.5) : mean;
          const done = [];
          ['age', 'hours-per-week'].forEach(c => {
            if (!s.cols.includes(c)) return;
            const nv = numVals(s, c);
            if (!nv.length || !s.rows.some(r => r.v[c] === null)) return;
            if (s.rows.some(r => typeof r.v[c] === 'string')) return;
            const m = f(nv);
            s.rows.forEach(r => {
              if (r.v[c] === null) r.v[c] = m;
            });
            done.push(c + ' = ' + fix(m));
          });
          s.code = how === 'median' ? "num = ['age', 'hours-per-week']\ndf[num] = df[num].fillna(df[num].median())" : "num = ['age', 'hours-per-week']\ndf[num] = df[num].fillna(df[num].mean())";
          s.note = 'Imputación con ' + (how === 'median' ? 'la mediana' : 'la media') + ' (' + done.join(', ') + '). En numéricas aproxima; en categóricas sería inventar un valor.';
        },
        bins(s) {
          const lab = h => h === null ? null : h < 20 ? 'inferior a media' : h < 35 ? 'media jornada' : h <= 45 ? 'jornada completa' : 'superior a completa';
          s.rows.forEach(r => {
            r.v['hours-per-week'] = lab(r.v['hours-per-week']);
          });
          s.code = "df['hours-per-week'] = pd.cut(df['hours-per-week'],\n    bins=[0, 20, 35, 45, 100],\n    labels=['inferior a media', 'media jornada', 'jornada completa', 'superior a completa'])";
          s.note = 'Las horas pasan a 4 categorías. Un NaN sigue siendo NaN tras el binning (imputar antes si quieres evitarlo).';
        },
        scale(s, kind) {
          const cs = scCols(s);
          const info = ({
            std: ['StandardScaler', 'StandardScaler', 'z-score: media 0, desviación 1'],
            mm: ['MinMaxScaler', 'MinMaxScaler', 'escalado a [0, 1]'],
            rob: ['RobustScaler', 'RobustScaler', '(x - mediana) / IQR, poco sensible a outliers']
          })[kind];
          cs.forEach(c => {
            const nv = numVals(s, c);
            let g;
            if (kind === 'std') {
              const m = mean(nv), d = std(nv) || 1;
              g = x => (x - m) / d;
            } else if (kind === 'mm') {
              const lo = Math.min(...nv), hi = Math.max(...nv);
              g = x => (x - lo) / (hi - lo || 1);
            } else {
              const md = pct(nv, 0.5), q = pct(nv, 0.75) - pct(nv, 0.25) || 1;
              g = x => (x - md) / q;
            }
            s.rows.forEach(r => {
              if (isNum(r.v[c])) r.v[c] = g(r.v[c]);
            });
          });
          s.scaler = kind;
          s.code = 'from sklearn.preprocessing import ' + info[0] + '\nsc = ' + info[0] + '()\nnum = ' + JSON.stringify(cs).replace(/"/g, "'") + '\n# Con split real: fit SOLO con train\ndf[num] = sc.fit_transform(df[num])   # X_train\n# X_test[num] = sc.transform(X_test[num])';
          s.note = info[0] + ' (' + info[2] + ') aplicado a ' + cs.join(' y ') + '. Los NaN se ignoran al calcular los parámetros.';
        }
      };
      function disabledReason(s, key, how) {
        const nanLeft = ['age', 'hours-per-week'].some(c => s.cols.includes(c) && s.rows.some(r => r.v[c] === null) && !s.rows.some(r => typeof r.v[c] === 'string'));
        if (key === 'sex') return s.f.sex;
        if (key === 'edu') return s.f.edu;
        if (key === 'race') return s.f.race;
        if (key === 'drop') return s.f.drop || !s.rows.some(r => r.v.workclass === '?');
        if (key === 'imp') return !nanLeft;
        if (key === 'bins') return s.f.bins || !!s.scaler;
        if (key === 'scale') return !!s.scaler || how === 'none' || !scCols(s).length;
        return false;
      }
      function apply(key, how) {
        const s = clone(cur());
        const before = cur();
        if (disabledReason(s, key, how)) return;
        ops[key](s, how);
        s.f[key] = true;
        changed = new Set();
        const prev = new Map(before.rows.map(r => [r.id, r.v]));
        s.rows.forEach(r => s.cols.forEach(c => {
          const p = prev.get(r.id);
          if (!p || !before.cols.includes(c) || p[c] !== r.v[c]) changed.add(r.id + '|' + c);
        }));
        hist.push(s);
        render();
      }
      const r1 = SIM.row(el), r2 = SIM.row(el);
      const btn = {};
      btn.sex = SIM.button(r1, 'Mapear sex a 0/1', () => apply('sex'));
      btn.edu = SIM.button(r1, 'OrdinalEncoder en education', () => apply('edu'));
      btn.race = SIM.button(r1, 'One-hot en race', () => apply('race'));
      btn.drop = SIM.button(r1, "Filas con '?' → eliminar", () => apply('drop'));
      btn.bins = SIM.button(r1, 'Bins en hours-per-week', () => apply('bins'));
      let how = 'mean', sk = 'none';
      SIM.select(r2, 'Imputar con', [['mean', 'Media'], ['median', 'Mediana']], v => {
        how = v;
      });
      btn.imp = SIM.button(r2, 'Imputar NaN', () => apply('imp', how));
      SIM.select(r2, 'Escalado (age y hours)', [['none', 'Ninguno'], ['std', 'StandardScaler'], ['mm', 'MinMaxScaler'], ['rob', 'RobustScaler']], v => {
        sk = v;
        render(true);
      });
      btn.scale = SIM.button(r2, 'Aplicar escalado', () => apply('scale', sk), 'sig');
      btn.undo = SIM.button(r2, 'Deshacer', () => {
        if (hist.length > 1) {
          hist.pop();
          changed = new Set();
          render();
        }
      });
      btn.reset = SIM.button(r2, 'Reiniciar', () => {
        hist = [initial()];
        changed = new Set();
        render();
      }, 'pri');
      const tblHost = document.createElement('div');
      tblHost.className = 'tblw';
      el.appendChild(tblHost);
      const note = SIM.note(el, '');
      const pre = document.createElement('pre');
      const code = document.createElement('code');
      pre.appendChild(code);
      el.appendChild(pre);
      const ro = SIM.readout(el);
      SIM.note(el, 'Qué mirar: aplica "One-hot en race" y cuenta las columnas nuevas; aplica MinMaxScaler a hours-per-week y comprueba cómo el 99 aplasta al resto; prueba RobustScaler y compara. Las celdas resaltadas son las que cambió la última operación.');
      function render(onlyCtrls) {
        const s = cur();
        Object.keys(btn).forEach(k => {
          if (k === 'undo') btn.undo.disabled = hist.length < 2; else if (k === 'reset') btn.reset.disabled = hist.length < 2; else btn[k].disabled = !!disabledReason(s, k, k === 'scale' ? sk : how);
        });
        if (onlyCtrls) return;
        const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
        const th = 'padding:5px 6px;border-bottom:1px solid var(--line);text-align:left;white-space:nowrap;';
        const td = 'padding:5px 6px;border-bottom:1px solid var(--line);white-space:nowrap;';
        let h = '<table style="border-collapse:collapse;font-size:14px;width:100%"><thead><tr>';
        s.cols.forEach(c => {
          h += '<th style="' + th + '">' + esc(c) + '</th>';
        });
        h += '</tr></thead><tbody>';
        s.rows.forEach(r => {
          h += '<tr>';
          s.cols.forEach(c => {
            const v = r.v[c];
            const bad = v === null || v === '?';
            const ch = changed.has(r.id + '|' + c);
            let st = td;
            if (ch) st += 'background: color-mix(in srgb, var(--sig) 18%, transparent);';
            if (bad) st += 'color:var(--bad);font-weight:600;';
            h += '<td style="' + st + '">' + esc(fmt(v)) + '</td>';
          });
          h += '</tr>';
        });
        h += '</tbody></table>';
        tblHost.innerHTML = h;
        note.textContent = s.note;
        code.textContent = s.code;
        const parts = ['age', 'hours-per-week'].filter(c => s.cols.includes(c)).map(c => {
          const nv = numVals(s, c);
          if (!nv.length) return '';
          return '<span>' + c + (s.scaler ? ' (escalada)' : ' (original)') + ': media <b>' + fix(mean(nv)) + '</b> · desv <b>' + fix(std(nv)) + '</b> · min <b>' + fix(Math.min(...nv)) + '</b> · max <b>' + fix(Math.max(...nv)) + '</b></span>';
        }).filter(Boolean);
        ro.innerHTML = parts.join('<br>') || '<span>Sin columnas numéricas para resumir</span>';
      }
      render();
    }
  });
})();


/* preparacion-extra.js */
(function () {
  const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
  const std = a => {
    const m = mean(a);
    return Math.sqrt(mean(a.map(x => (x - m) * (x - m))));
  };
  const quant = (a, p) => {
    const s = [...a].sort((x, y) => x - y), k = (s.length - 1) * p, i = Math.floor(k), f = k - i;
    return i + 1 < s.length ? s[i] * (1 - f) + s[i + 1] * f : s[i];
  };
  const f2 = v => (Math.abs(v) < 0.005 ? 0 : v).toFixed(2);
  const f1 = v => (Math.abs(v) < 0.05 ? 0 : v).toFixed(1);
  function stack(px, gap) {
    const idx = px.map((_, i) => i).sort((a, b) => px[a] - px[b]), last = [], lv = [];
    for (const i of idx) {
      let k = 0;
      while (k < last.length && px[i] - last[k] < gap) k++;
      last[k] = px[i];
      lv[i] = k;
    }
    return lv;
  }
  function initEsc(el, SIM) {
    const r = SIM.rng(11), base = [];
    for (let i = 0; i < 30; i++) base.push(Math.max(18, Math.min(60, Math.round(40 + 6 * SIM.gauss(r)))));
    const st = {
      out: true,
      val: 99
    };
    const row = SIM.row(el);
    const tg = SIM.button(row, '', () => {
      st.out = !st.out;
      upd();
    }, 'sig');
    SIM.slider(row, {
      label: 'Valor del outlier (h/semana)',
      min: 60,
      max: 99,
      step: 1,
      value: 99,
      fmt: v => v
    }, v => {
      st.val = v;
      st.out = true;
      upd();
    });
    const cv = SIM.canvas(el, 1.15, (ctx, w, h) => draw(ctx, w, h));
    const ro = SIM.readout(el);
    SIM.note(el, 'Mira el ancho de la nube principal en cada tira. Con outlier, MinMax la aplasta (min y max dependen de un solo punto) y Standard la encoge a la mitad; Robust usa mediana e IQR (sklearn), que casi no se mueven, y conserva el grueso. Las líneas discontinuas marcan el 0 (y el 1 en MinMax).');
    function data() {
      return st.out ? base.concat([st.val]) : base;
    }
    function scalers(d) {
      const m = mean(d), s = std(d), mn = Math.min(...d), mx = Math.max(...d), med = quant(d, .5), iqr = quant(d, .75) - quant(d, .25) || 1;
      return [{
        name: 'Original (horas/semana)',
        v: d,
        orig: 1
      }, {
        name: 'StandardScaler  (x-media)/desv',
        v: d.map(x => (x - m) / s),
        lo: -3,
        hi: 8,
        ticks: [-2, 0, 2, 4, 6, 8],
        marks: [0]
      }, {
        name: 'MinMaxScaler  (x-min)/(max-min)',
        v: d.map(x => (x - mn) / (mx - mn)),
        lo: -.1,
        hi: 1.1,
        ticks: [0, .25, .5, .75, 1],
        marks: [0, 1]
      }, {
        name: 'RobustScaler  (x-mediana)/IQR',
        v: d.map(x => (x - med) / iqr),
        lo: -3,
        hi: 8,
        ticks: [-2, 0, 2, 4, 6, 8],
        marks: [0]
      }];
    }
    function upd() {
      tg.textContent = st.out ? 'Quitar outlier' : 'Añadir outlier';
      cv.redraw();
      const S = scalers(data());
      ro.innerHTML = S.map(s => {
        const q = quant(s.v, .75) - quant(s.v, .25);
        return `<span>${s.name.split('  ')[0]}: media <b>${f2(mean(s.v))}</b> · desv <b>${f2(std(s.v))}</b> · min <b>${f2(Math.min(...s.v))}</b> · max <b>${f2(Math.max(...s.v))}</b> · ancho Q1-Q3 <b>${f2(q)}</b></span>`;
      }).join('');
    }
    function draw(ctx, w, h) {
      const c = SIM.col(), d = data(), S = scalers(d), sh = (h - 4) / 4, pad = 16;
      ctx.font = '13px Inter, sans-serif';
      S.forEach((s, i) => {
        let lo = s.lo, hi = s.hi, ticks = s.ticks;
        if (s.orig) {
          lo = Math.floor(Math.min(...d) / 10) * 10 - 5;
          hi = Math.ceil(Math.max(...d) / 10) * 10 + 5;
          const step = hi - lo > 60 ? 20 : 10;
          ticks = [];
          for (let t = Math.ceil(lo / step) * step; t <= hi; t += step) ticks.push(t);
        }
        const X = v => pad + (v - lo) / (hi - lo) * (w - 2 * pad), y0 = i * sh, ay = y0 + sh - 24;
        ctx.fillStyle = c.ink;
        ctx.textAlign = 'left';
        ctx.fillText(s.name, pad - 4, y0 + 16);
        if (s.marks) {
          ctx.strokeStyle = c.muted;
          ctx.setLineDash([4, 3]);
          s.marks.forEach(m => {
            ctx.beginPath();
            ctx.moveTo(X(m), y0 + 24);
            ctx.lineTo(X(m), ay);
            ctx.stroke();
          });
          ctx.setLineDash([]);
        }
        ctx.strokeStyle = c.line;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pad, ay);
        ctx.lineTo(w - pad, ay);
        ctx.stroke();
        ctx.textAlign = 'center';
        ticks.forEach(t => {
          const mk = s.marks && s.marks.indexOf(t) >= 0;
          ctx.strokeStyle = mk ? c.ink : c.line;
          ctx.beginPath();
          ctx.moveTo(X(t), ay);
          ctx.lineTo(X(t), ay + 4);
          ctx.stroke();
          ctx.fillStyle = mk ? c.ink : c.muted;
          ctx.fillText(Math.abs(t) < 1 && t !== 0 ? String(t).replace('0.', '.') : String(t), X(t), ay + 17);
        });
        const px = s.v.map(X), lv = stack(px, 7.5);
        s.v.forEach((v, k) => {
          const isOut = st.out && k === d.length - 1;
          ctx.fillStyle = isOut ? c.bad : c.c1;
          ctx.globalAlpha = .85;
          ctx.beginPath();
          ctx.arc(px[k], ay - 5 - lv[k] * 7, 3, 0, 6.283);
          ctx.fill();
          ctx.globalAlpha = 1;
        });
      });
    }
    upd();
  }
  const ROWS = [['Male', 'HS-grad', 'White', '<=50K'], ['Female', 'Bachelors', 'Black', '<=50K'], ['Male', 'Masters', 'Asian-Pac-Islander', '>50K'], ['Female', 'Doctorate', 'Amer-Indian-Eskimo', '>50K'], ['Male', 'Bachelors', 'Other', '<=50K'], ['Female', 'HS-grad', 'White', '<=50K'], ['Male', 'Doctorate', 'White', '>50K']];
  const CD = {
    sex: {
      i: 0,
      vals: ['Female', 'Male'],
      txt: 'sex (2 valores)'
    },
    education: {
      i: 1,
      vals: ['HS-grad', 'Bachelors', 'Masters', 'Doctorate'],
      txt: 'education (4 valores con orden: HS-grad < Bachelors < Masters < Doctorate)'
    },
    race: {
      i: 2,
      vals: ['White', 'Black', 'Asian-Pac-Islander', 'Amer-Indian-Eskimo', 'Other'],
      txt: 'race (5 valores SIN orden)'
    },
    income: {
      i: 3,
      vals: ['<=50K', '>50K'],
      txt: 'income (target, 2 valores)'
    }
  };
  const VER = {
    sex: {
      bin: ['good', 'Adecuado: con 2 valores un 0/1 basta y no inventa ningún orden (es la "sustitución" del notebook).'],
      ord: ['good', 'Adecuado: con solo 2 categorías el resultado es igual que el mapeo binario. Ojo: el orden por defecto es alfabético (Female=0, Male=1), no significa que uno "valga más".'],
      lab: ['mid', 'Cuidado: funciona, pero LabelEncoder está pensado para la variable objetivo, no para features. Para una feature usa OrdinalEncoder o mapeo.'],
      oh: ['mid', 'Cuidado: salen 2 columnas redundantes (Female = 1 - Male). Bastaría una (drop="first"); si no, hay colinealidad.']
    },
    education: {
      bin: ['bad', 'Mal: el mapeo binario solo sirve con 2 valores. Con 4 niveles tendrías que inventar los números a mano.'],
      ord: ['good', 'Adecuado: education sí tiene orden, y OrdinalEncoder(categories=[[HS-grad, Bachelors, Masters, Doctorate]]) lo respeta. Sin pasar categories ordenaría alfabéticamente y rompería el orden.'],
      lab: ['bad', 'Mal: LabelEncoder ordena alfabéticamente (Bachelors=0, Doctorate=1, HS-grad=2, Masters=3), lo que rompe el orden real, y además no es para features.'],
      oh: ['mid', 'Cuidado: es válido (4 columnas) pero tira el orden que sí existe: el modelo no sabe que Doctorate > Masters. Ordinal es mejor aquí.']
    },
    race: {
      bin: ['bad', 'Mal: hay 5 valores y el mapeo binario solo codifica 2. Forzarlo obligaría a agrupar o a inventar números.'],
      ord: ['bad', 'Mal: OrdinalEncoder asigna 0..4 y el modelo interpreta que unas razas "valen más" o están más cerca de otras. Inventa un orden que no existe.'],
      lab: ['bad', 'Mal: igual que el ordinal, impone un orden alfabético sin sentido, y LabelEncoder es para el target.'],
      oh: ['good', 'Adecuado: one-hot de 5 valores = 5 columnas 0/1, sin orden ni distancias inventadas. Es lo que se hace con race en el notebook.']
    },
    income: {
      bin: ['good', 'Adecuado: con 2 clases un 0/1 es suficiente (0 = <=50K, 1 = >50K).'],
      ord: ['mid', 'Cuidado: da el mismo resultado numérico, pero OrdinalEncoder es para features; para el target existe LabelEncoder.'],
      lab: ['good', 'Adecuado: LabelEncoder es el codificador pensado para la variable target (<=50K = 0, >50K = 1).'],
      oh: ['bad', 'Mal: el target no se pasa a one-hot (dos columnas redundantes y el modelo espera un vector y de etiquetas).']
    }
  };
  const METH = [['bin', 'Mapeo binario'], ['ord', 'OrdinalEncoder'], ['lab', 'LabelEncoder'], ['oh', 'One-hot']];
  function initCod(el, SIM) {
    const st = {
      col: 'race',
      m: 'oh'
    };
    const row = SIM.row(el);
    SIM.select(row, 'Columna', [['sex', 'sex'], ['education', 'education'], ['race', 'race'], ['income', 'income (target)']], v => {
      st.col = v;
      upd();
    }).value = 'race';
    const row2 = SIM.row(el), bs = {};
    METH.forEach(([k, t]) => {
      bs[k] = SIM.button(row2, t, () => {
        st.m = k;
        upd();
      });
    });
    const info = document.createElement('p');
    info.className = 'note';
    el.appendChild(info);
    const tb = document.createElement('div');
    tb.className = 'tblw';
    el.appendChild(tb);
    const ver = document.createElement('div');
    ver.style.cssText = 'margin:10px 0;line-height:1.5';
    el.appendChild(ver);
    SIM.note(el, 'Prueba cada botón con cada columna y fíjate en el veredicto. Reglas del notebook: binaria con 2 valores = mapeo; con orden = OrdinalEncoder; sin orden = one-hot; target = LabelEncoder.');
    function codes(c, m) {
      const d = CD[c], alpha = [...d.vals].sort(), v = ROWS.map(r => r[d.i]);
      if (m === 'bin') return d.vals.length === 2 ? {
        h: ['binario'],
        r: v.map(x => [String(d.vals.indexOf(x))])
      } : {
        h: ['binario'],
        r: v.map(() => ['no aplicable'])
      };
      if (m === 'ord') {
        const o = c === 'education' ? d.vals : alpha;
        return {
          h: ['ordinal'],
          r: v.map(x => [String(o.indexOf(x))])
        };
      }
      if (m === 'lab') return {
        h: ['label'],
        r: v.map(x => [String(alpha.indexOf(x))])
      };
      return {
        h: d.vals.map(x => c + '_' + x),
        r: v.map(x => d.vals.map(y => x === y ? '1' : '0'))
      };
    }
    function upd() {
      const d = CD[st.col], e = codes(st.col, st.m), v = VER[st.col][st.m];
      METH.forEach(([k]) => {
        bs[k].className = k === st.m ? 'sig' : '';
      });
      info.textContent = 'Columna: ' + d.txt + '. Método: ' + METH.find(x => x[0] === st.m)[1] + '.';
      tb.innerHTML = '<table><thead><tr><th>fila</th><th>' + st.col + '</th>' + e.h.map(x => '<th>' + x + '</th>').join('') + '</tr></thead><tbody>' + ROWS.map((r, i) => '<tr><td>' + (i + 1) + '</td><td>' + r[d.i] + '</td>' + e.r[i].map(x => '<td>' + x + '</td>').join('') + '</tr>').join('') + '</tbody></table>';
      const lab = ({
        good: 'Adecuado',
        mid: 'Cuidado',
        bad: 'Mal'
      })[v[0]];
      ver.innerHTML = '<b style="color:var(--' + v[0] + ')">' + lab + '.</b> ' + v[1];
    }
    upd();
  }
  function initFal(el, SIM) {
    const n = 200, r = SIM.rng(21), x = [], hh = [];
    for (let i = 0; i < n; i++) {
      const a = Math.max(17, Math.min(75, Math.round(37 + 12 * SIM.gauss(r))));
      x.push(a);
      hh.push(0.8 * a + 6 * SIM.gauss(r));
    }
    const perm = x.map((_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [perm[i], perm[j]] = [perm[j], perm[i]];
    }
    const lo = 15, bw = 5, nb = 13;
    const st = {
      s: 'mean',
      pct: 20
    };
    const rowA = SIM.row(el);
    SIM.select(rowA, 'Estrategia', [['drop', 'Eliminar filas'], ['mean', 'Media'], ['median', 'Mediana'], ['model', 'Modelo (otra variable)']], v => {
      st.s = v;
      cA.redraw();
      stat();
    }).value = 'mean';
    SIM.slider(rowA, {
      label: '% de NaN en age',
      min: 5,
      max: 40,
      step: 5,
      value: 20,
      fmt: v => v + '%'
    }, v => {
      st.pct = v;
      cA.redraw();
      stat();
    });
    const cA = SIM.canvas(el, 0.62, (ctx, w, h) => drawH(ctx, w, h));
    const roA = SIM.readout(el);
    SIM.note(el, 'Con media o mediana aparece un pico enorme en un solo valor y la desviación baja. El modelo (regresión sobre una variable correlacionada) reparte los valores y conserva mejor la forma. Eliminar filas no distorsiona, pero pierdes datos.');
    function build(s) {
      const k = Math.round(n * st.pct / 100), miss = new Set(perm.slice(0, k)), oi = [], mi = [];
      for (let i = 0; i < n; i++) (miss.has(i) ? mi : oi).push(i);
      const ov = oi.map(i => x[i]);
      let imp = [];
      if (s === 'mean') {
        const m = mean(ov);
        imp = mi.map(() => m);
      } else if (s === 'median') {
        const m = quant(ov, .5);
        imp = mi.map(() => m);
      } else if (s === 'model') {
        const mh = mean(oi.map(i => hh[i])), mx = mean(ov);
        let sxy = 0, sxx = 0;
        oi.forEach(i => {
          sxy += (hh[i] - mh) * (x[i] - mx);
          sxx += (hh[i] - mh) * (hh[i] - mh);
        });
        const b = sxy / sxx, a = mx - b * mh;
        imp = mi.map(i => a + b * hh[i]);
      }
      const cnt = v => {
        const c = new Array(nb).fill(0);
        v.forEach(t => {
          c[Math.max(0, Math.min(nb - 1, Math.floor((t - lo) / bw)))]++;
        });
        return c;
      };
      const all = ov.concat(imp);
      return {
        oc: cnt(ov),
        ic: cnt(imp),
        rows: all.length,
        m: mean(all),
        sd: std(all),
        k
      };
    }
    function stat() {
      const b = build(st.s), tr = build('drop');
      roA.innerHTML = `<span>Filas restantes <b>${b.rows} / ${n}</b></span><span>NaN <b>${b.k}</b></span><span>Media <b>${f1(b.m)}</b></span><span>Desv <b>${f1(b.sd)}</b> (real ${f1(std(x))})</span>`;
    }
    function drawH(ctx, w, h) {
      const c = SIM.col(), b = build(st.s), tc = new Array(nb).fill(0);
      x.forEach(t => tc[Math.max(0, Math.min(nb - 1, Math.floor((t - lo) / bw)))]++);
      let ym = 0;
      ['drop', 'mean', 'median', 'model'].forEach(s => {
        const q = build(s);
        q.oc.forEach((v, i) => {
          ym = Math.max(ym, v + q.ic[i]);
        });
      });
      ym = Math.ceil(ym / 10) * 10;
      const L = 34, R = 10, T = 26, B = 28, pw = w - L - R, ph = h - T - B, Y = v => T + ph - v / ym * ph, bwp = pw / nb;
      ctx.font = '13px Inter, sans-serif';
      ctx.textAlign = 'right';
      [0, ym / 2, ym].forEach(v => {
        ctx.strokeStyle = c.line;
        ctx.beginPath();
        ctx.moveTo(L, Y(v));
        ctx.lineTo(w - R, Y(v));
        ctx.stroke();
        ctx.fillStyle = c.muted;
        ctx.fillText(String(v), L - 5, Y(v) + 4);
      });
      for (let i = 0; i < nb; i++) {
        const xx = L + i * bwp;
        ctx.fillStyle = c.c1;
        ctx.fillRect(xx + 1, Y(b.oc[i]), bwp - 2, b.oc[i] / ym * ph);
        ctx.fillStyle = c.c3;
        ctx.fillRect(xx + 1, Y(b.oc[i] + b.ic[i]), bwp - 2, b.ic[i] / ym * ph);
        ctx.strokeStyle = c.ink;
        ctx.setLineDash([3, 3]);
        ctx.strokeRect(xx + 1, Y(tc[i]), bwp - 2, tc[i] / ym * ph);
        ctx.setLineDash([]);
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = c.muted;
      for (let v = lo; v <= lo + nb * bw; v += 10) {
        ctx.fillText(String(v), L + (v - lo) / bw * bwp, h - 10);
      }
      ctx.textAlign = 'left';
      ctx.fillStyle = c.c1;
      ctx.fillRect(L, 8, 10, 10);
      ctx.fillStyle = c.ink;
      ctx.fillText('observados', L + 14, 17);
      ctx.fillStyle = c.c3;
      ctx.fillRect(L + 100, 8, 10, 10);
      ctx.fillStyle = c.ink;
      ctx.fillText('imputados', L + 114, 17);
      ctx.strokeStyle = c.ink;
      ctx.setLineDash([3, 3]);
      ctx.strokeRect(L + 192, 8, 10, 10);
      ctx.setLineDash([]);
      ctx.fillStyle = c.ink;
      ctx.fillText('real', L + 206, 17);
    }
    const sep = document.createElement('p');
    sep.innerHTML = '<b>Parte 2. Fuga al escalar</b>: el test tiene valores algo mayores que el train (como pasa en la vida real).';
    sep.style.marginTop = '18px';
    el.appendChild(sep);
    const r2 = SIM.rng(5), tr = [], te = [];
    for (let i = 0; i < 16; i++) tr.push(Math.round(40 + 5 * SIM.gauss(r2)));
    for (let i = 0; i < 8; i++) te.push(Math.round(51 + 5 * SIM.gauss(r2)));
    const all2 = tr.concat(te), leak = {
      on: true
    };
    const rowB = SIM.row(el);
    const tg = SIM.button(rowB, '', () => {
      leak.on = !leak.on;
      upd();
    }, 'sig');
    const flow = document.createElement('p');
    flow.style.cssText = 'margin:8px 0;font-weight:600';
    el.appendChild(flow);
    const cB = SIM.canvas(el, 0.5, (ctx, w, h) => drawL(ctx, w, h));
    const roB = SIM.readout(el);
    const code = document.createElement('div');
    el.appendChild(code);
    const FR = [['Mal: escalar antes de dividir (fuga)', 'sc = StandardScaler()\nX_std = sc.fit_transform(X)     # fit con TODO, test incluido\nX_train, X_test = train_test_split(X_std)', true], ['Bien: fit solo en train', 'X_train, X_test = train_test_split(X)\nsc = StandardScaler()\nX_train_std = sc.fit_transform(X_train)\nX_test_std = sc.transform(X_test)', false]];
    const pres = FR.map(f => {
      const d = document.createElement('div');
      d.style.cssText = 'margin:8px 0;padding:6px 10px;border-left:3px solid transparent';
      const t = document.createElement('b');
      t.textContent = f[0];
      const p = document.createElement('pre');
      p.style.cssText = 'margin:4px 0 0;overflow-x:auto;font-size:12px;line-height:1.45';
      const cd = document.createElement('code');
      cd.textContent = f[1];
      p.appendChild(cd);
      d.appendChild(t);
      d.appendChild(p);
      code.appendChild(d);
      return d;
    });
    SIM.note(el, 'La línea vertical es la media que usa el escalador. Con fuga, esa media se mueve hacia el test (el modelo ya "vio" el test) y el desplazamiento real del test se ve más pequeño de lo que es. Sin fuga, el test se escala solo con lo que el modelo conocía.');
    function stats() {
      const ref = leak.on ? all2 : tr;
      return {
        mu: mean(ref),
        sd: std(ref),
        zt: mean(te.map(v => (v - mean(ref)) / std(ref)))
      };
    }
    function upd() {
      tg.textContent = leak.on ? 'Escalar antes de dividir (fuga)' : 'Fit solo en train (correcto)';
      flow.textContent = leak.on ? '1) fit en TODO  ->  2) dividir  ->  3) entrenar y evaluar' : '1) dividir  ->  2) fit en train  ->  3) transform en train y test';
      pres.forEach((d, i) => {
        const act = FR[i][2] === leak.on;
        d.style.opacity = act ? 1 : .45;
        d.style.borderLeftColor = act ? leak.on ? 'var(--bad)' : 'var(--good)' : 'transparent';
      });
      const s = stats();
      roB.innerHTML = `<span>Media del escalador <b>${f1(s.mu)}</b></span><span>Desv del escalador <b>${f1(s.sd)}</b></span><span>Media del test escalada <b>${f2(s.zt)}</b></span><span>Info del test en el fit <b style="color:var(--${leak.on ? 'bad' : 'good'})">${leak.on ? 'SÍ (fuga)' : 'NO'}</b></span>`;
      cB.redraw();
    }
    function drawL(ctx, w, h) {
      const c = SIM.col(), s = stats(), pad = 16, lo2 = Math.floor(Math.min(...all2) / 5) * 5 - 5, hi2 = Math.ceil(Math.max(...all2) / 5) * 5 + 5, X = v => pad + (v - lo2) / (hi2 - lo2) * (w - 2 * pad), ay = h - 26;
      ctx.font = '13px Inter, sans-serif';
      ctx.fillStyle = c.mist;
      ctx.fillRect(X(s.mu - s.sd), 22, X(s.mu + s.sd) - X(s.mu - s.sd), ay - 22);
      ctx.strokeStyle = c.line;
      ctx.beginPath();
      ctx.moveTo(pad, ay);
      ctx.lineTo(w - pad, ay);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = c.muted;
      for (let v = Math.ceil(lo2 / 10) * 10; v <= hi2; v += 10) {
        ctx.fillText(String(v), X(v), ay + 17);
      }
      const px = all2.map(X), lv = stack(px, 7.5);
      all2.forEach((v, i) => {
        ctx.fillStyle = i < tr.length ? c.c1 : c.c3;
        ctx.beginPath();
        ctx.arc(px[i], ay - 6 - lv[i] * 7, 3.2, 0, 6.283);
        ctx.fill();
      });
      ctx.strokeStyle = leak.on ? c.bad : c.good;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(X(s.mu), 22);
      ctx.lineTo(X(s.mu), ay);
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.textAlign = 'left';
      ctx.fillStyle = c.ink;
      ctx.fillText('media del fit ' + f1(s.mu) + ' (banda = ±1 desv)', pad, 14);
      ctx.fillStyle = c.c1;
      ctx.fillText('train', w - 110, 40);
      ctx.fillStyle = c.c3;
      ctx.fillText('test', w - 60, 40);
    }
    upd();
    stat();
  }
  addSims('preparacion', [{
    tab: 'Escaladores',
    title: 'Standard, MinMax y Robust frente a un outlier',
    init: initEsc
  }, {
    tab: 'Codificación',
    title: 'Qué codificador usar con cada columna',
    init: initCod
  }, {
    tab: 'Faltantes y fuga',
    title: 'Imputar faltantes y no filtrar el test',
    init: initFal
  }]);
})();

