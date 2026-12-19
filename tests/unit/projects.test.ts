import assert from 'node:assert/strict';
import { test } from 'node:test';
import { demoLabel, listLink, splitProjects, typeCounts } from '../../src/lib/projects.ts';
import type { ProjectData, ProjectEntry } from '../../src/lib/projects.ts';

const p = (id: string, over: Partial<ProjectData> = {}): ProjectEntry => ({
  id,
  data: {
    title: id,
    summary: 'Summary.',
    type: 'Web',
    tools: ['PHP'],
    order: 10,
    featured: false,
    team: 'unknown',
    ...over,
  },
});
const ids = (list: ProjectEntry[]) => list.map((x) => x.id);

test('featured are the top three by order, the rest go to more', () => {
  const all = [10, 40, 20, 30]
    .map((o) => p(`f${o}`, { order: o, featured: true }))
    .concat(p('plain', { order: 99 }));
  const before = ids(all);
  const { featured, more } = splitProjects(all);
  assert.deepEqual(ids(featured), ['f40', 'f30', 'f20']);
  assert.deepEqual(ids(more), ['plain', 'f10']);
  assert.deepEqual(ids(all), before, 'input is not reordered');
});

test('one featured project gives one, and equal orders sort by id', () => {
  const { featured, more } = splitProjects([p('b'), p('a'), p('x', { featured: true })]);
  assert.deepEqual(ids(featured), ['x']);
  assert.deepEqual(ids(more), ['a', 'b']);
});

test('counts follow type order and skip empty types', () => {
  assert.deepEqual(typeCounts([p('a', { type: 'Desktop' }), p('b'), p('c')]), [
    { type: 'Web', count: 2 },
    { type: 'Desktop', count: 1 },
  ]);
});

test('list link prefers own page, then demo, then code, then none', () => {
  const demo = 'https://www.youtube.com/watch?v=x';
  const code = 'https://github.com/x/y';
  assert.deepEqual(listLink(p('a', { featured: true, demo }), '/b'), {
    href: '/b/projects/a/',
    label: 'View project',
  });
  assert.deepEqual(listLink(p('a', { demo, code }), '/b'), { href: demo, label: 'Watch demo' });
  assert.deepEqual(listLink(p('a', { code }), '/b'), { href: code, label: 'Read the code' });
  assert.equal(listLink(p('a'), '/b'), null);
});

test('demo label depends on whether it is a video', () => {
  assert.equal(demoLabel('https://www.youtube.com/watch?v=x'), 'Watch demo');
  assert.equal(demoLabel('https://youtu.be/x'), 'Watch demo');
  assert.equal(demoLabel('https://cdn.botpress.cloud/webchat'), 'Try the demo');
});
