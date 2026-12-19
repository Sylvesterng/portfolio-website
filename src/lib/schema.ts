import { z } from 'astro/zod';
import { PROJECT_TYPES } from './projects.ts';

// strictObject: a misspelled field name stops the build instead of being ignored.
export const projectSchema = z.strictObject({
  title: z.string().min(1),
  summary: z.string().min(1),
  type: z.enum(PROJECT_TYPES),
  tools: z.array(z.string()).min(1),
  order: z.number(),
  featured: z.boolean().default(false),
  team: z.enum(['solo', 'team', 'unknown']).default('unknown'),
  role: z.string().optional(),
  demo: z.url().optional(),
  code: z.url().optional(),
});

export const workSchema = z.strictObject({
  title: z.string().min(1),
  summary: z.string().min(1),
  company: z.string().min(1),
  period: z.string().min(1),
  tools: z.array(z.string()).min(1),
});
