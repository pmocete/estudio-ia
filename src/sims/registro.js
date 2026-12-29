// Núcleo de los simuladores: registro por tema y la pequeña librería SIM (canvas, sliders, botones…).
// Adaptado del artefacto «Repaso de Machine Learning».

/** @type {Record<string, {title: string, tab?: string, init: (el: HTMLElement, sim: typeof SIM) => void}[]>} */
export const SIMULADORES = {};

const PESTANA_PRINCIPAL = {
  regresion: 'Descenso del gradiente', preparacion: 'Limpia la tabla', reduccion: 'PCA a mano',
  clustering: 'K-means vs DBSCAN', supervisado: 'Frontera de decisión', metricas: 'Umbral',
};

export function registerTopic(t) {
  (SIMULADORES[t.id] ??= []).unshift({ title: t.simTitle || 'Simulador', tab: t.simTab || PESTANA_PRINCIPAL[t.id], init: t.initSim });
}

export function addSims(id, lista) {
  (SIMULADORES[id] ??= []).push(...lista);
}

export const SIM = {
  col(){const s=getComputedStyle(document.body);const g=n=>s.getPropertyValue(n).trim();
    const probe=document.createElement('i');document.body.appendChild(probe);
    const r=n=>{probe.style.color=`var(${n})`;return getComputedStyle(probe).color};
    const o={bg:r('--card'),ink:r('--ink'),muted:r('--muted'),line:r('--line'),mist:r('--mist'),
      c1:r('--c1'),c2:r('--c2'),c3:r('--c3'),c4:r('--c4'),c5:r('--c5'),acc:r('--sig'),bad:r('--bad'),good:r('--good'),mid:r('--mid')};
    probe.remove();o.cls=[o.c1,o.c2,o.c3,o.c4,o.c5];return o},
  /* Canvas con DPR y redibujado al cambiar tamaño. draw(ctx,w,h) */
  canvas(parent,ratio,draw){const cv=document.createElement('canvas');parent.appendChild(cv);
    const o={cv,ctx:cv.getContext('2d'),w:0,h:0,draw,redraw(){const d=devicePixelRatio||1;const w=cv.clientWidth||300,h=Math.round(Math.min(w*ratio,520));
      if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d);cv.style.height=h+'px'}
      o.w=w;o.h=h;o.ctx.setTransform(d,0,0,d,0,0);o.ctx.clearRect(0,0,w,h);o.draw(o.ctx,w,h)}};
    const ro=new ResizeObserver(()=>o.redraw());ro.observe(cv);
    /* posición del puntero en px CSS */
    o.pos=e=>{const b=cv.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
    return o},
  row(parent){const d=document.createElement('div');d.className='ctrls';parent.appendChild(d);return d},
  slider(parent,{label,min,max,step=1,value,fmt=v=>v},onInput){const w=document.createElement('div');w.className='ctrl';
    const id='s'+Math.random().toString(36).slice(2,8);
    w.innerHTML=`<label for="${id}"><span>${label}</span><b></b></label><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${value}">`;
    parent.appendChild(w);const inp=w.querySelector('input'),out=w.querySelector('b');
    const up=()=>{out.textContent=fmt(+inp.value)};up();
    inp.addEventListener('input',()=>{up();onInput&&onInput(+inp.value)});
    inp.set=v=>{inp.value=v;up()};return inp},
  button(parent,label,onClick,cls=''){const b=document.createElement('button');b.type='button';b.textContent=label;if(cls)b.className=cls;
    b.addEventListener('click',onClick);parent.appendChild(b);return b},
  select(parent,label,options,onChange){const w=document.createElement('div');w.className='ctrl';const id='q'+Math.random().toString(36).slice(2,8);
    w.innerHTML=`<label for="${id}"><span>${label}</span></label><select id="${id}">${options.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select>`;
    parent.appendChild(w);const s=w.querySelector('select');s.addEventListener('change',()=>onChange(s.value));return s},
  readout(parent){const d=document.createElement('div');d.className='readout';parent.appendChild(d);return d},
  note(parent,html){const p=document.createElement('p');p.className='note';p.innerHTML=html;parent.appendChild(p);return p},
  /* RNG reproducible */
  rng(seed=1){let s=seed>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296}},
  gauss(r){let u=0,v=0;while(!u)u=r();while(!v)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
};
