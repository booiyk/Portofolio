import test from 'node:test';
import assert from 'node:assert/strict';
import { createKnot } from './geometry.js';

test('mesh has finite coordinates, unit normals, and valid triangle indices', () => {
  const mesh = createKnot(48, 12);
  assert.equal(mesh.positions.length, 49 * 13 * 3);
  assert.equal(mesh.normals.length, mesh.positions.length);
  assert.equal(mesh.indices.length, 48 * 12 * 6);
  assert.ok(mesh.positions.every(Number.isFinite));
  for (let i = 0; i < mesh.normals.length; i += 3) {
    assert.ok(Math.abs(Math.hypot(...mesh.normals.slice(i, i + 3)) - 1) < 0.00001);
  }
  assert.ok(mesh.indices.every(index => index < mesh.positions.length / 3));
});
test('mesh closes both the curve and tube without cracks', () => {
  const mesh = createKnot(48, 12);
  for (let j = 0; j <= 12; j++) {
    for (let axis = 0; axis < 3; axis++) {
      assert.ok(Math.abs(mesh.positions[j * 3 + axis] - mesh.positions[(48 * 13 + j) * 3 + axis]) < 0.00001);
    }
  }
  for (let i = 0; i <= 48; i++) {
    for (let axis = 0; axis < 3; axis++) {
      assert.ok(Math.abs(mesh.positions[(i * 13) * 3 + axis] - mesh.positions[(i * 13 + 12) * 3 + axis]) < 0.00001);
    }
  }
});
test('mesh rejects invalid or overflowing resolutions', () => {
  for (const args of [[0, 12], [48, 2], [48.5, 12], [1000, 1000], [NaN, 12]]) {
    assert.throws(() => createKnot(...args), RangeError);
  }
});
