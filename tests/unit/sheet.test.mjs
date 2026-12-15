import test from 'node:test';
import assert from 'node:assert/strict';
import { pickScale, SCALES } from '../../core/export/sheet.js';

test('pickScale: largest standard scale that fits, always a preferred scale', () => {
  assert.equal(pickScale([{ w: 900, h: 2100 }], 366, 200), 20); // 2100/20 = 105 mm fits; 1:10 would be 210 > 200
  assert.equal(pickScale([{ w: 380, h: 100 }], 366, 200), 2);
  assert.equal(pickScale([{ w: 5000, h: 3000 }, { w: 3000, h: 3000 }], 366, 200, 14), 25); // 8000/25 + 14 = 334
  assert.ok(SCALES.includes(pickScale([{ w: 1e9, h: 1e9 }], 366, 200)));
});
