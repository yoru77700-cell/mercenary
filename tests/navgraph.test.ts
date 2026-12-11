import test from 'node:test';
import assert from 'node:assert/strict';
import { generateArena } from '../sim/arena.js';

test('seeded rooftop arena connects every waypoint pair by a valid A* path', () => {
  const arena = generateArena(55, 8), graph = arena.graph;
  assert.equal(graph.points.length, 16);
  for (let a = 0; a < graph.points.length; a++) for (let b = 0; b < graph.points.length; b++) {
    const path = new Int32Array(graph.capacity);
    const length = graph.findPath(a, b, path);
    assert.ok(length > 0, `unreachable ${a} -> ${b}`);
    assert.equal(path[0], a); assert.equal(path[length - 1], b);
  }
});

test('flow field points all waypoints toward its goal and seed is reproducible', () => {
  const a = generateArena(9, 10).graph, b = generateArena(9, 10).graph;
  assert.deepEqual(a.points, b.points);
  const field = a.buildFlowField(0);
  for (let i = 1; i < a.points.length; i++) assert.notEqual(field[i], -1);
});
