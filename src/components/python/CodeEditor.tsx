import { useEffect, useRef } from 'preact/hooks';
import type { MutableRef } from 'preact/hooks';
import { EditorView, keymap, lineNumbers, highlightActiveLine, drawSelection } from '@codemirror/view';
import { EditorState } from '@codemirror/state';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { bracketMatching, indentOnInput, syntaxHighlighting, HighlightStyle, indentUnit } from '@codemirror/language';
import { python } from '@codemirror/lang-python';
import { tags as t } from '@lezer/highlight';

export interface EditorApi {
  get(): string;
  set(codigo: string): void;
}

interface Props {
  codigo: string;
  api: MutableRef<EditorApi | null>;
  onEjecutar?: () => void;
  etiqueta?: string;
}

const resaltado = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.definitionKeyword, t.moduleKeyword], color: 'var(--ei-code-kw)', fontWeight: '600' },
  { tag: [t.string, t.special(t.string)], color: 'var(--ei-code-str)' },
  { tag: [t.number, t.bool, t.null], color: 'var(--ei-code-num)' },
  { tag: t.comment, color: 'var(--ei-code-com)', fontStyle: 'italic' },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: 'var(--ei-code-fn)' },
  { tag: [t.className, t.typeName], color: 'var(--ei-code-cls)' },
  { tag: t.operator, color: 'var(--ei-code-op)' },
  { tag: t.self, color: 'var(--ei-code-kw)' },
]);

const tema = EditorView.theme({
  '&': { fontSize: '0.88rem', backgroundColor: 'transparent' },
  '.cm-content': { fontFamily: 'var(--sl-font-mono)', caretColor: 'var(--sl-color-accent)', padding: '0.7rem 0' },
  '.cm-gutters': { backgroundColor: 'transparent', border: 'none', color: 'var(--sl-color-gray-4)', fontFamily: 'var(--sl-font-mono)' },
  '.cm-activeLine': { backgroundColor: 'color-mix(in srgb, var(--sl-color-accent) 6%, transparent)' },
  '.cm-activeLineGutter': { backgroundColor: 'transparent', color: 'var(--sl-color-gray-2)' },
  '&.cm-focused': { outline: 'none' },
  '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': {
    backgroundColor: 'color-mix(in srgb, var(--sl-color-accent) 28%, transparent) !important',
  },
  '.cm-matchingBracket': { backgroundColor: 'color-mix(in srgb, var(--sl-color-accent) 22%, transparent)', outline: 'none' },
  '.cm-scroller': { lineHeight: '1.6' },
});

/** Editor de Python (CodeMirror). En el HTML del servidor se ve el código como texto plano. */
export default function CodeEditor({ codigo, api, onEjecutar, etiqueta = 'Editor de código Python' }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const onRun = useRef(onEjecutar);
  onRun.current = onEjecutar;

  useEffect(() => {
    if (!host.current) return;
    const view = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: codigo.replace(/\n$/, ''),
        extensions: [
          lineNumbers(),
          history(),
          drawSelection(),
          indentOnInput(),
          bracketMatching(),
          highlightActiveLine(),
          indentUnit.of('    '),
          EditorState.tabSize.of(4),
          python(),
          syntaxHighlighting(resaltado),
          tema,
          EditorView.contentAttributes.of({ 'aria-label': etiqueta }),
          keymap.of([
            { key: 'Mod-Enter', run: () => (onRun.current?.(), true) },
            { key: 'Shift-Enter', run: () => (onRun.current?.(), true) },
            indentWithTab,
            ...defaultKeymap,
            ...historyKeymap,
          ]),
        ],
      }),
    });
    host.current.dataset.listo = '';
    api.current = {
      get: () => view.state.doc.toString(),
      set: (c) => view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: c.replace(/\n$/, '') } }),
    };
    return () => {
      view.destroy();
      api.current = null;
    };
  }, []);

  return (
    <div class="ei-editor" ref={host}>
      <pre class="ei-editor__ssr"><code>{codigo}</code></pre>
    </div>
  );
}
