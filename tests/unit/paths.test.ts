import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withBase } from '../../src/lib/paths.ts';

test('withBase never doubles or drops a slash', () => {
  for (const base of ['/b', '/b/']) {
    assert.equal(withBase(base, '/work/softwell/'), '/b/work/softwell/');
    assert.equal(withBase(base, 'resume.pdf'), '/b/resume.pdf');
    assert.equal(withBase(base, '/'), '/b/');
  }
});
