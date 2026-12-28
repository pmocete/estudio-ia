const escapar = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Markdown en línea mínimo y seguro para enunciados: `código`, **negrita**, *cursiva*. */
export function inlineMd(s: string): string {
  return s
    .split(/(`[^`]*`)/g)
    .map((trozo) => {
      if (trozo.startsWith('`') && trozo.endsWith('`') && trozo.length >= 2) {
        return `<code>${escapar(trozo.slice(1, -1))}</code>`;
      }
      return escapar(trozo)
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.+?)\*/g, '<em>$1</em>');
    })
    .join('');
}
