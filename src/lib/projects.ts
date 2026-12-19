import { withBase } from './paths.ts';

export const PROJECT_TYPES = ['Web', 'AI and data', 'Desktop'] as const;
export type ProjectType = (typeof PROJECT_TYPES)[number];

export interface ProjectData {
  title: string;
  summary: string;
  type: ProjectType;
  tools: string[];
  order: number;
  featured: boolean;
  team: 'solo' | 'team' | 'unknown';
  role?: string;
  demo?: string;
  code?: string;
}

export interface ProjectEntry {
  id: string;
  data: ProjectData;
}

/** Highest order first. Equal orders sort by file name, so every build matches. */
function byOrder(a: ProjectEntry, b: ProjectEntry): number {
  return b.data.order - a.data.order || (a.id < b.id ? -1 : 1);
}

/** The top three featured projects, and everything else. */
export function splitProjects<T extends ProjectEntry>(all: T[]): { featured: T[]; more: T[] } {
  const sorted = [...all].sort(byOrder);
  const featured = sorted.filter((p) => p.data.featured).slice(0, 3);
  return { featured, more: sorted.filter((p) => !featured.includes(p)) };
}

export function typeCounts(list: ProjectEntry[]): { type: ProjectType; count: number }[] {
  return PROJECT_TYPES.map((type) => ({
    type,
    count: list.filter((p) => p.data.type === type).length,
  })).filter((t) => t.count > 0);
}

export function demoLabel(url: string): 'Watch demo' | 'Try the demo' {
  return /(^|\.)(youtube\.com|youtu\.be)$/.test(new URL(url).hostname)
    ? 'Watch demo'
    : 'Try the demo';
}

/** The single most useful link for a row in the project list. */
export function listLink(p: ProjectEntry, base: string): { href: string; label: string } | null {
  const { featured, demo, code } = p.data;
  if (featured) return { href: withBase(base, `/projects/${p.id}/`), label: 'View project' };
  if (demo) return { href: demo, label: demoLabel(demo) };
  if (code) return { href: code, label: 'Read the code' };
  return null;
}
