import type { Estado } from './usePython';

export default function EstadoPython({ estado }: { estado: Estado }) {
  if (estado === 'inactivo') return null;
  return (
    <p class="ei-estado" role="status">
      <span class="ei-spinner" aria-hidden="true" />
      {estado === 'cargando' ? 'Cargando Python (solo la primera vez, ~20–30 MB)…' : 'Ejecutando…'}
    </p>
  );
}
