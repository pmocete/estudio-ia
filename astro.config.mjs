// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import preact from '@astrojs/preact';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { unified } from '@astrojs/markdown-remark';
import { readdirSync } from 'node:fs';

// Temas de cada evaluación, por número de tema (el NN del nombre del fichero).
// Un tema que no esté en ninguna evaluación cae en la última.
// Cuando empiece la 2ª evaluación, añade aquí su rango: { label: '2ª evaluación', desde: 9 }.
const EVALUACIONES = {
  saa: [{ label: '1ª evaluación', desde: 1 }],
  mia: [{ label: '1ª evaluación', desde: 1 }],
  'pia-a': [{ label: '1ª evaluación', desde: 1 }],
};

/** Grupo del sidebar de una asignatura: inicio, una subcarpeta por evaluación y Mi progreso. */
function asignatura(label, dir) {
  const temas = readdirSync(new URL(`./src/content/docs/${dir}/`, import.meta.url))
    .filter((f) => /^\d\d-.*\.mdx?$/.test(f))
    .sort()
    .map((f) => ({ n: Number(f.slice(0, 2)), slug: `${dir}/${f.replace(/\.mdx?$/, '')}` }));
  const evals = EVALUACIONES[dir];
  const grupos = evals.map((e, i) => ({
    label: e.label,
    items: temas
      .filter((t) => t.n >= e.desde && (i === evals.length - 1 || t.n < evals[i + 1].desde))
      .map((t) => ({ slug: t.slug })),
  }));
  return {
    label,
    items: [{ slug: dir }, ...grupos.filter((g) => g.items.length > 0), { slug: `${dir}/progreso` }],
  };
}

export default defineConfig({
  site: 'https://pmocete.github.io',
  base: '/estudio-ia',
  markdown: {
    processor: unified({ remarkPlugins: [remarkMath], rehypePlugins: [rehypeKatex] }),
  },
  integrations: [
    starlight({
      title: 'Estudio IA',
      description: 'Temario sintetizado, visualizadores y cuestionarios del curso de IA y Big Data.',
      locales: { root: { label: 'Español', lang: 'es' } },
      components: { SocialIcons: './src/components/starlight/SocialIcons.astro' },
      customCss: ['katex/dist/katex.min.css', './src/styles/theme.css'],
      sidebar: [
        asignatura('Sistemas de Aprendizaje Automático', 'saa'),
        asignatura('Modelos de Inteligencia Artificial', 'mia'),
        asignatura('Programación de IA (A)', 'pia-a'),
      ],
    }),
    preact(),
  ],
});
