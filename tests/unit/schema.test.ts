import assert from 'node:assert/strict';
import { test } from 'node:test';
import { projectSchema } from '../../src/lib/schema.ts';

const valid = { title: 'T', summary: 'S', type: 'Web', tools: ['PHP'], order: 1 };
const badField = (data: object) => projectSchema.safeParse(data).error?.issues[0];

test('a minimal project is accepted and gets safe defaults', () => {
  const result = projectSchema.parse(valid);
  assert.equal(result.featured, false);
  assert.equal(result.team, 'unknown');
});

test('mistakes are rejected and name the field', () => {
  assert.deepEqual(badField({ ...valid, type: 'Wbe' })?.path, ['type']);
  assert.deepEqual(badField({ ...valid, summary: undefined })?.path, ['summary']);
  assert.deepEqual(badField({ ...valid, tools: [] })?.path, ['tools']);
  assert.deepEqual(badField({ ...valid, demo: 'not a link' })?.path, ['demo']);
  assert.match(badField({ ...valid, featurd: true })?.message ?? '', /featurd/);
});
