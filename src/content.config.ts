import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { projectSchema, workSchema } from './lib/schema.ts';

export const collections = {
  projects: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/projects' }),
    schema: projectSchema,
  }),
  work: defineCollection({
    loader: glob({ pattern: '*.md', base: './src/content/work' }),
    schema: workSchema,
  }),
};
