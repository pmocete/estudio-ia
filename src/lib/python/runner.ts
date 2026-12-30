import type { PyodideInterface } from 'pyodide';

export interface PeticionPython {
  codigo: string;
  comprobaciones?: string;
  paquetes?: string[];
  archivos?: { ruta: string; url: string }[];
}

export interface ResultadoPython {
  ok: boolean;
  stdout: string;
  stderr: string;
  imagenes: string[];
  error?: string;
  fallo?: 'codigo' | 'comprobacion' | 'carga';
}

/**
 * Código Python que ejecuta una celda en un espacio de nombres nuevo, captura la salida,
 * distingue errores del código de fallos de las comprobaciones y recoge las figuras.
 */
const DRIVER = `
import sys, io, json, base64, traceback, contextlib, warnings

# Avisos internos de Pyodide/threadpoolctl que no tienen nada que ver con el código del alumno
warnings.filterwarnings('ignore', message='.*JsProxy.*')
# plt.show() no puede abrir ventanas en el navegador: las figuras se recogen al terminar
warnings.filterwarnings('ignore', message='.*FigureCanvasAgg is non-interactive.*')

def _ei_tb(exc):
    tb = exc.__traceback__
    # Quita el marco del propio driver para que el alumno solo vea su código
    while tb is not None and tb.tb_frame.f_code.co_filename != '<celda>' and tb.tb_frame.f_code.co_filename != '<comprobaciones>':
        tb = tb.tb_next
    return ''.join(traceback.format_exception(type(exc), exc, tb))

def _ei_run(codigo, comprobaciones):
    out, err = io.StringIO(), io.StringIO()
    g = {'__name__': '__main__'}
    res = {'ok': True, 'fallo': None, 'error': None}
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
        try:
            exec(compile(codigo, '<celda>', 'exec'), g)
        except BaseException as e:
            res.update(ok=False, fallo='codigo', error=_ei_tb(e))
        else:
            if comprobaciones:
                try:
                    exec(compile(comprobaciones, '<comprobaciones>', 'exec'), g)
                except AssertionError as e:
                    res.update(ok=False, fallo='comprobacion', error=str(e) or 'Alguna comprobación no se cumple todavía.')
                except BaseException as e:
                    res.update(ok=False, fallo='comprobacion', error=_ei_tb(e))
    imagenes = []
    plt = sys.modules.get('matplotlib.pyplot')
    if plt is not None:
        try:
            for n in plt.get_fignums():
                buf = io.BytesIO()
                plt.figure(n).savefig(buf, format='png', dpi=110, bbox_inches='tight')
                imagenes.append('data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode())
        except Exception as e:
            # Algo de la figura no se puede dibujar (p. ej. LaTeX mal escrito en un título)
            msg = 'No se pudo dibujar la figura:\\n' + ''.join(traceback.format_exception_only(type(e), e))
            if res['ok']:
                res.update(ok=False, fallo='codigo', error=msg)
            else:
                res['error'] = (res['error'] or '') + '\\n' + msg
        finally:
            plt.close('all')
    res.update(stdout=out.getvalue(), stderr=err.getvalue(), imagenes=imagenes)
    return json.dumps(res)
`;

const preparadas = new WeakSet<PyodideInterface>();

function preparar(py: PyodideInterface) {
  if (preparadas.has(py)) return;
  py.runPython(`import os\nos.environ['MPLBACKEND'] = 'Agg'\n${DRIVER}`);
  preparadas.add(py);
}

const silencio = { messageCallback: () => {}, errorCallback: () => {} };

/** Ejecuta una petición en una instancia de Pyodide ya cargada. Sin dependencias del DOM. */
export async function ejecutar(
  py: PyodideInterface,
  req: PeticionPython,
  leer: (url: string) => Promise<Uint8Array>,
): Promise<ResultadoPython> {
  preparar(py);
  try {
    if (req.paquetes?.length) await py.loadPackage(req.paquetes, silencio);
    const fuente = `${req.codigo}\n${req.comprobaciones ?? ''}`;
    await py.loadPackagesFromImports(fuente, silencio);
    if (/parquet|pyarrow/i.test(fuente)) {
      // pandas usa pyarrow para Parquet sin importarlo. Si pandas se importó antes de que pyarrow estuviera
      // instalado (una celda anterior), cree que es una versión vieja y aplica un parche de seguridad que
      // con pyarrow ≥ 14.1 falla. La versión de Pyodide no lo necesita: se marca como ya aplicado.
      await py.loadPackage('pyarrow', silencio);
      py.runPython('import pyarrow\npyarrow._hotfix_installed = True');
    }
    for (const a of req.archivos ?? []) py.FS.writeFile(a.ruta, await leer(a.url));
  } catch (e) {
    return {
      ok: false, stdout: '', stderr: '', imagenes: [], fallo: 'carga',
      error: `No se pudieron preparar los paquetes o datos: ${e instanceof Error ? e.message : String(e)}`,
    };
  }
  const run = py.globals.get('_ei_run');
  try {
    const json: string = run(req.codigo, req.comprobaciones ?? '');
    const r = JSON.parse(json);
    return {
      ok: r.ok,
      stdout: r.stdout,
      stderr: r.stderr,
      imagenes: r.imagenes,
      ...(r.error ? { error: r.error } : {}),
      ...(r.fallo ? { fallo: r.fallo } : {}),
    };
  } finally {
    run.destroy?.();
  }
}
