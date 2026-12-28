import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';
import { quizSchema, ejerciciosSchema, temaFrontmatter } from './lib/schemas';
import { z } from 'astro/zod';

export const collections = {
  docs: defineCollection({
    loader: docsLoader(),
    schema: docsSchema({ extend: z.object(temaFrontmatter) }),
  }),
  quizzes: defineCollection({
    loader: glob({ pattern: '**/*.json', base: './src/content/quizzes' }),
    schema: quizSchema,
  }),
  exercises: defineCollection({
    loader: glob({ pattern: '**/*.yaml', base: './src/content/exercises' }),
    schema: ejerciciosSchema,
  }),
};
