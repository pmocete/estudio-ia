import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Concepto, Pregunta } from '../lib/schemas';
import { corregir, conceptosFlojos } from '../lib/quiz';
import { cargarProgreso, guardarProgreso, podar, registrar, resumenTema } from '../lib/progress';
import './quiz.css';

type Respuesta = number | number[] | boolean | string | undefined;

interface Props {
  tema: string;
  /** Con enunciado, opciones y explicación ya en HTML (ver `preguntaHtml`). */
  preguntas: Pregunta[];
  conceptos: Concepto[];
}

const respondida = (p: Pregunta, r: Respuesta) => {
  if (r === undefined) return false;
  if (p.tipo === 'multiple') return Array.isArray(r) && r.length > 0;
  if (p.tipo === 'numerica') return typeof r === 'string' && r.trim() !== '';
  return true;
};

const TIPO: Record<Pregunta['tipo'], string> = {
  unica: 'Una respuesta',
  multiple: 'Varias respuestas',
  vf: 'Verdadero o falso',
  numerica: 'Respuesta numérica',
};

export default function Quiz({ tema, preguntas, conceptos }: Props) {
  const [resp, setResp] = useState<Record<string, Respuesta>>({});
  const [corregido, setCorregido] = useState(false);
  const [ultimo, setUltimo] = useState<ReturnType<typeof resumenTema> | null>(null);

  const nombre = useMemo(() => Object.fromEntries(conceptos.map((c) => [c.id, c.nombre])), [conceptos]);

  useEffect(() => {
    const r = resumenTema(cargarProgreso(), tema, conceptos.map((c) => c.id));
    setUltimo(r.evaluados > 0 ? r : null);
  }, [tema, conceptos, corregido]);

  const aciertos = useMemo(
    () => (corregido ? Object.fromEntries(preguntas.map((p) => [p.id, corregir(p, resp[p.id])])) : {}),
    [corregido, preguntas, resp],
  );
  const nRespondidas = preguntas.filter((p) => respondida(p, resp[p.id])).length;
  const todas = nRespondidas === preguntas.length;
  const nAciertos = Object.values(aciertos).filter(Boolean).length;
  const flojos = corregido ? conceptosFlojos(preguntas, aciertos) : [];

  const set = (id: string, v: Respuesta) => !corregido && setResp((r) => ({ ...r, [id]: v }));

  function onCorregir() {
    const resultados = preguntas.map((p) => ({ itemId: `q:${p.id}`, concepto: p.concepto, ok: corregir(p, resp[p.id]) }));
    const actual = podar(cargarProgreso(), tema, 'q:', preguntas.map((p) => p.id));
    guardarProgreso(registrar(actual, tema, resultados, new Date()));
    setCorregido(true);
    requestAnimationFrame(() =>
      document.getElementById(`quiz-resultado-${tema}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
    );
  }

  function onRepetir() {
    setResp({});
    setCorregido(false);
  }

  return (
    <section class="ei-quiz not-content" aria-label="Cuestionario de diagnóstico">
      <header class="ei-quiz__head">
        <div>
          <p class="ei-eyebrow">Cuestionario de diagnóstico</p>
          <p class="ei-quiz__intro">
            {preguntas.length} preguntas. Al corregir verás qué conceptos tienes que repasar.
          </p>
        </div>
        {ultimo && !corregido && (
          <span class="ei-chip" title="Media de tus últimos resultados en este tema">
            <span class="ei-dot" data-color={ultimo.color} /> Último resultado: {Math.round((ultimo.score ?? 0) * 100)} %
          </span>
        )}
      </header>

      <div class="ei-quiz__bar" aria-hidden="true">
        <span style={{ width: `${(nRespondidas / preguntas.length) * 100}%` }} />
      </div>

      <ol class="ei-quiz__list">
        {preguntas.map((p, i) => {
          const r = resp[p.id];
          const estado = corregido ? (aciertos[p.id] ? 'ok' : 'ko') : undefined;
          return (
            <li class="ei-q ei-card" data-pregunta={p.id} data-estado={estado} key={p.id}>
              <div class="ei-q__meta">
                <span class="ei-q__num">{i + 1}</span>
                <span class="ei-eyebrow">{TIPO[p.tipo]}</span>
                <a class="ei-chip ei-q__concepto" href={`#${p.concepto}`}>{nombre[p.concepto] ?? p.concepto}</a>
                {estado && <span class={`ei-q__veredicto ei-q__veredicto--${estado}`}>{estado === 'ok' ? '✓ Correcta' : '✗ Incorrecta'}</span>}
              </div>
              <p class="ei-q__enunciado" dangerouslySetInnerHTML={{ __html: p.enunciado }} />

              {(p.tipo === 'unica' || p.tipo === 'multiple') && (
                <div class="ei-q__opciones" role={p.tipo === 'unica' ? 'radiogroup' : 'group'}>
                  {p.opciones.map((op, j) => {
                    const marcada = p.tipo === 'unica' ? r === j : Array.isArray(r) && r.includes(j);
                    const esCorrecta = p.tipo === 'unica' ? p.correcta === j : p.correcta.includes(j);
                    return (
                      <label
                        class="ei-op"
                        data-marcada={marcada || undefined}
                        data-correcta={corregido && esCorrecta ? '' : undefined}
                        data-erronea={corregido && marcada && !esCorrecta ? '' : undefined}
                        key={j}
                      >
                        <input
                          type={p.tipo === 'unica' ? 'radio' : 'checkbox'}
                          name={`${tema}-${p.id}`}
                          checked={marcada}
                          disabled={corregido}
                          onChange={(e) => {
                            if (p.tipo === 'unica') set(p.id, j);
                            else {
                              const prev = Array.isArray(r) ? r : [];
                              set(p.id, (e.target as HTMLInputElement).checked ? [...prev, j] : prev.filter((x) => x !== j));
                            }
                          }}
                        />
                        <span class="ei-op__marca" aria-hidden="true" />
                        <span dangerouslySetInnerHTML={{ __html: op }} />
                      </label>
                    );
                  })}
                </div>
              )}

              {p.tipo === 'vf' && (
                <div class="ei-q__opciones ei-q__opciones--vf" role="radiogroup">
                  {[true, false].map((v) => (
                    <label
                      class="ei-op"
                      data-marcada={r === v || undefined}
                      data-correcta={corregido && p.correcta === v ? '' : undefined}
                      data-erronea={corregido && r === v && p.correcta !== v ? '' : undefined}
                      key={String(v)}
                    >
                      <input type="radio" name={`${tema}-${p.id}`} value={String(v)} checked={r === v} disabled={corregido} onChange={() => set(p.id, v)} />
                      <span class="ei-op__marca" aria-hidden="true" />
                      {v ? 'Verdadero' : 'Falso'}
                    </label>
                  ))}
                </div>
              )}

              {p.tipo === 'numerica' && (
                <div class="ei-q__numerica">
                  <input
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    aria-label="Tu respuesta"
                    placeholder="Escribe un número"
                    value={typeof r === 'string' ? r : ''}
                    disabled={corregido}
                    onInput={(e) => set(p.id, (e.target as HTMLInputElement).value)}
                  />
                  {corregido && !aciertos[p.id] && (
                    <span class="ei-q__solucion">Respuesta: {p.correcta}{p.tolerancia > 0 ? ` (± ${p.tolerancia})` : ''}</span>
                  )}
                </div>
              )}

              {corregido && (
                <div class="ei-q__explicacion" data-explicacion>
                  <strong>{aciertos[p.id] ? 'Por qué: ' : 'Explicación: '}</strong>
                  <span dangerouslySetInnerHTML={{ __html: p.explicacion }} />
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {!corregido ? (
        <div class="ei-quiz__acciones">
          <span class="ei-quiz__contador">{nRespondidas}/{preguntas.length} respondidas</span>
          <button type="button" class="ei-btn" disabled={!todas} onClick={onCorregir}>Corregir</button>
        </div>
      ) : (
        <div class="ei-quiz__resultado ei-card" id={`quiz-resultado-${tema}`} data-resultado>
          <div class="ei-quiz__nota">
            <span class="ei-quiz__nota-num">{nAciertos}/{preguntas.length}</span>
            <span class="ei-quiz__nota-txt">
              {nAciertos === preguntas.length
                ? 'Perfecto. Dominas este tema.'
                : nAciertos / preguntas.length >= 0.8
                  ? 'Muy bien. Quedan pocos flecos.'
                  : nAciertos / preguntas.length >= 0.5
                    ? 'Vas bien, pero hay conceptos que repasar.'
                    : 'Toca repasar con calma. Empieza por los conceptos de abajo.'}
            </span>
          </div>
          {flojos.length > 0 && (
            <div class="ei-quiz__flojo" data-flojo>
              <p class="ei-eyebrow">Flojo en</p>
              <ul>
                {flojos.map((c) => (
                  <li key={c}>
                    <a class="ei-chip ei-chip--flojo" href={`#${c}`}>{nombre[c] ?? c} →</a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div class="ei-quiz__acciones">
            <button type="button" class="ei-btn ei-btn--ghost" onClick={onRepetir}>Repetir</button>
          </div>
        </div>
      )}
    </section>
  );
}
