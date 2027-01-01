// Simuladores del tema 5 de BDA: los tres modos de Hadoop y un arranque de HDFS que falla cuando falta un paso.
import { registerTopic, addSims } from './registro.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const MODOS = {
  local: {
    nombre: 'Local (standalone)',
    maquinas: [{ nombre: 'portátil', procesos: ['java (todo el trabajo en un proceso)'], disco: 'ficheros normales: /tmp/input, /tmp/output' }],
    nota: 'Sin configurar nada. No hay NameNode ni DataNode ni YARN: <code>hadoop jar</code> ejecuta el trabajo en un único proceso Java que lee y escribe en el disco local. <code>fs.defaultFS</code> vale <code>file:///</code> y <code>mapreduce.framework.name</code>, <code>local</code>.',
  },
  pseudo: {
    nombre: 'Pseudodistribuido',
    maquinas: [{ nombre: 'nodo1', procesos: ['NameNode', 'SecondaryNameNode', 'DataNode', 'ResourceManager', 'NodeManager'], disco: 'HDFS: /datos/namenode (metadatos) y /datos/datanode (bloques)' }],
    nota: 'Cada pieza es un proceso Java distinto, como en un clúster, pero todos en la misma máquina. <code>fs.defaultFS</code> apunta a <code>hdfs://nodo1:9000</code>, la replicación es 1 y los trabajos van sobre YARN.',
  },
  dist: {
    nombre: 'Completamente distribuido',
    maquinas: [
      { nombre: 'maestro1', procesos: ['NameNode', 'ResourceManager'], disco: 'metadatos del NameNode' },
      { nombre: 'maestro2', procesos: ['SecondaryNameNode'], disco: 'checkpoints' },
      { nombre: 'nodo1', procesos: ['DataNode', 'NodeManager'], disco: 'bloques' },
      { nombre: 'nodo2', procesos: ['DataNode', 'NodeManager'], disco: 'bloques' },
      { nombre: 'nodo3', procesos: ['DataNode', 'NodeManager'], disco: 'bloques' },
    ],
    nota: 'Los maestros (NameNode, ResourceManager) van en sus propias máquinas, y cada trabajador ejecuta un DataNode y un NodeManager: guarda bloques y ejecuta contenedores, así que los datos están donde se calcula. Replicación 3.',
  },
};

const COLOR_PROC = { NameNode: 'c1', SecondaryNameNode: 'c1', DataNode: 'c2', ResourceManager: 'c3', NodeManager: 'c4' };

registerTopic({
  id: 'instalacion',
  simTab: 'Los tres modos',
  simTitle: 'Qué procesos hay en cada máquina según el modo',
  initSim(el, SIM) {
    const C = SIM.col();
    const S = { modo: 'pseudo' };
    const sel = SIM.select(SIM.row(el), 'Modo', Object.entries(MODOS).map(([k, m]) => [k, m.nombre]), (v) => { S.modo = v; pintar(); });
    sel.value = S.modo;
    const cv = SIM.canvas(el, 0.36, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Máquinas del modo elegido con sus procesos Java');
    const nota = SIM.note(el, '');
    function pintar() { nota.innerHTML = MODOS[S.modo].nota + ' Colores: <b>HDFS maestro</b>, <b>DataNode</b>, <b>ResourceManager</b>, <b>NodeManager</b>.'; cv.redraw(); }
    function dibujar(ctx, w, h) {
      const ms = MODOS[S.modo].maquinas, mw = Math.min(220, (w - 20) / ms.length - 10);
      const x0 = (w - ms.length * (mw + 10) + 10) / 2;
      ctx.font = '12px system-ui, sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
      ms.forEach((m, i) => {
        const x = x0 + i * (mw + 10);
        ctx.strokeStyle = C.line; ctx.lineWidth = 1.5; ctx.strokeRect(x, 8, mw, h - 16);
        ctx.fillStyle = C.ink; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.fillText(m.nombre, x + mw / 2, 22); ctx.font = '12px system-ui, sans-serif';
        m.procesos.forEach((p, j) => {
          const y = 36 + j * 26;
          ctx.fillStyle = C[COLOR_PROC[p] ?? 'muted']; ctx.globalAlpha = 0.85; ctx.fillRect(x + 6, y, mw - 12, 22); ctx.globalAlpha = 1;
          ctx.fillStyle = C.bg; ctx.fillText(p.length > 28 && mw < 200 ? 'java (todo en uno)' : p, x + mw / 2, y + 11);
        });
        ctx.fillStyle = C.muted; ctx.font = '10px system-ui, sans-serif';
        const palabras = m.disco.split(' '); let linea = '', y = h - 38;
        const lineas = [];
        for (const p of palabras) { if (ctx.measureText(`${linea} ${p}`).width > mw - 10) { lineas.push(linea); linea = p; } else linea = linea ? `${linea} ${p}` : p; }
        lineas.push(linea);
        lineas.slice(-3).forEach((l, k) => ctx.fillText(l, x + mw / 2, y + k * 12));
        ctx.font = '12px system-ui, sans-serif';
      });
    }
    pintar();
  },
});

/** Resultado de `start-dfs.sh` según el estado de la instalación. */
export function arrancar(st) {
  const salida = ['$ start-dfs.sh'];
  const vivos = [];
  if (!st.ssh) {
    salida.push('Starting namenodes on [nodo1]', 'nodo1: hadoop@nodo1: Permission denied (publickey,password).', 'Starting datanodes', 'localhost: hadoop@localhost: Permission denied (publickey,password).');
    return { salida, vivos, pista: 'Sin SSH con clave, el script no puede entrar en nodo1 (ni siquiera siendo la misma máquina): no arranca nada.' };
  }
  if (!st.java) {
    salida.push('Starting namenodes on [nodo1]', 'nodo1: ERROR: JAVA_HOME is not set and could not be found.', 'Starting datanodes', 'localhost: ERROR: JAVA_HOME is not set and could not be found.');
    return { salida, vivos, pista: 'JAVA_HOME solo estaba en .bashrc, y la sesión SSH del script no lo ha leído. Ponlo también en etc/hadoop/hadoop-env.sh.' };
  }
  salida.push('Starting namenodes on [nodo1]', 'Starting datanodes', 'Starting secondary namenodes [nodo1]');
  const logs = [];
  if (!st.defaultfs) {
    logs.push('NameNode: java.lang.IllegalArgumentException: Invalid URI for NameNode address (check fs.defaultFS): file:/// has no authority.');
    logs.push('DataNode: Incorrect configuration: namenode address dfs.namenode.servicerpc-address or dfs.namenode.rpc-address is not configured.');
    return { salida, vivos, logs, pista: 'Sin fs.defaultFS, Hadoop sigue en modo local (file:///): los procesos de HDFS no tienen NameNode al que referirse.' };
  }
  if (!st.permisos) {
    logs.push('NameNode: InconsistentFSStateException: Directory /datos/namenode is in an inconsistent state: storage directory does not exist or is not accessible.');
    logs.push('DataNode: All directories in dfs.datanode.data.dir are invalid: "/datos/datanode"');
    vivos.push('SecondaryNameNode');
    return { salida, vivos, logs, pista: '/datos es de root: el usuario hadoop no puede crear ni escribir las carpetas de HDFS. chown -R hadoop:hadoop /datos.' };
  }
  if (st.formatos === 0) {
    logs.push('NameNode: java.io.IOException: NameNode is not formatted.');
    logs.push('DataNode: Retrying connect to server: nodo1/127.0.1.1:9000 (reintenta sin parar)');
    vivos.push('DataNode', 'SecondaryNameNode');
    return { salida, vivos, logs, pista: 'Falta hdfs namenode -format: no hay un HDFS vacío que abrir. El DataNode sigue vivo, esperando a un NameNode que no llega.' };
  }
  vivos.push('NameNode');
  if (st.dnCluster && st.dnCluster !== st.nnCluster) {
    logs.push(`DataNode: java.io.IOException: Incompatible clusterIDs in /datos/datanode: namenode clusterID = ${st.nnCluster}; datanode clusterID = ${st.dnCluster}`);
    vivos.push('SecondaryNameNode');
    return { salida, vivos, logs, pista: 'Has formateado otra vez: el NameNode tiene un clusterID nuevo y el DataNode guarda el antiguo. En prácticas se arregla vaciando /datos/datanode.' };
  }
  vivos.push('DataNode', 'SecondaryNameNode');
  return { salida, vivos, logs, pista: 'Todo en marcha. La web del NameNode está en http://nodo1:9870.', ok: true };
}

addSims('instalacion', [{
  tab: 'Arrancar HDFS',
  title: 'Qué pasa al lanzar start-dfs.sh si falta algún paso',
  init(el, SIM) {
    const S = { java: false, ssh: false, defaultfs: false, permisos: false, formatos: 0, nnCluster: null, dnCluster: null, resultado: null, ids: 0 };
    const nuevoId = () => `CID-${['7f3a9c2e', '0b51d4e8', 'a92c6f13', '5e07b2d9'][S.ids++ % 4]}`;
    const row = SIM.row(el);
    const caja = (clave, texto) => {
      const l = document.createElement('label'); l.className = 'ctrl ei-sim__check';
      l.innerHTML = `<input type="checkbox"><span>${texto}</span>`;
      l.querySelector('input').addEventListener('change', (e) => { S[clave] = e.target.checked; S.resultado = null; pintar(); });
      row.appendChild(l);
    };
    caja('java', 'JAVA_HOME en hadoop-env.sh');
    caja('ssh', 'SSH sin contraseña a nodo1');
    caja('defaultfs', 'fs.defaultFS en core-site.xml');
    caja('permisos', '/datos es del usuario hadoop');
    const row2 = SIM.row(el);
    SIM.button(row2, 'hdfs namenode -format', () => {
      if (!S.permisos) {
        S.resultado = { salida: ['$ hdfs namenode -format', 'ERROR namenode.NameNode: Failed to start namenode.', 'java.io.IOException: Cannot create directory /datos/namenode/current'], vivos: [], pista: '/datos es de root: el usuario hadoop no puede crear la carpeta del NameNode. chown -R hadoop:hadoop /datos y vuelve a formatear.' };
        pintar(); return;
      }
      S.formatos++; S.nnCluster = nuevoId();
      S.resultado = { salida: ['$ hdfs namenode -format', `INFO common.Storage: Storage directory /datos/namenode has been successfully formatted.`, `(clusterID = ${S.nnCluster})`], vivos: [], pista: S.formatos > 1 ? 'Formateado otra vez: HDFS vuelve a estar vacío y el clusterID ha cambiado.' : 'HDFS vacío creado. Ahora, start-dfs.sh.' };
      pintar();
    });
    SIM.button(row2, 'start-dfs.sh', () => {
      S.resultado = arrancar(S);
      if (S.resultado.ok && !S.dnCluster) S.dnCluster = S.nnCluster;
      pintar();
    });
    SIM.button(row2, 'Vaciar /datos/datanode', () => { S.dnCluster = null; S.resultado = { salida: ['$ rm -rf /datos/datanode/*'], vivos: [], pista: 'El DataNode empezará de cero y copiará el clusterID del NameNode al arrancar. Sus bloques antiguos se han perdido.' }; pintar(); });
    const ro = SIM.readout(el);
    const term = document.createElement('pre'); term.className = 'ei-codigo'; term.style.whiteSpace = 'pre-wrap'; el.appendChild(term);
    const nota = SIM.note(el, '');
    function pintar() {
      ro.innerHTML = `<span>Formateos <b>${S.formatos}</b></span><span>clusterID del NameNode <b>${S.nnCluster ?? '—'}</b></span><span>clusterID del DataNode <b>${S.dnCluster ?? '—'}</b></span>`;
      const r = S.resultado;
      if (!r) { term.textContent = 'Marca los pasos hechos y pulsa un botón.'; nota.innerHTML = 'Prueba primero con todo marcado (formatear y arrancar) y después a quitar pasos, o a formatear otra vez cuando ya funciona.'; return; }
      const jps = r.salida[0] === '$ start-dfs.sh' ? ['', '$ jps', ...r.vivos.map((p, i) => `${4821 + i * 173} ${p}`), `${5390} Jps`] : [];
      const logs = r.logs && r.logs.length ? ['', '# en $HADOOP_HOME/logs:', ...r.logs] : [];
      term.textContent = [...r.salida, ...jps, ...logs].join('\n');
      nota.innerHTML = `<span data-estado="${r.ok ? 'ok' : 'error'}" style="color:var(${r.ok ? '--good' : '--mid'})"><b>${r.ok ? 'Funciona' : 'Qué ha pasado'}:</b></span> ${esc(r.pista)}`;
    }
    pintar();
  },
}]);
