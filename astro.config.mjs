// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import preact from '@astrojs/preact';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { unified } from '@astrojs/markdown-remark';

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
      customCss: ['katex/dist/katex.min.css', './src/styles/theme.css'],
      sidebar: [
        {
          label: 'Sistemas de Aprendizaje Automático',
          items: [{ autogenerate: { directory: 'saa' } }],
        },
        {
          label: 'Modelos de Inteligencia Artificial',
          items: [{ autogenerate: { directory: 'mia' } }],
        },
        {
          label: 'Programación de IA (A)',
          items: [{ autogenerate: { directory: 'pia-a' } }],
        },
      ],
    }),
    preact(),
  ],
});
