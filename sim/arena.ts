import { mulberry32 } from '../core/rng.js';
import { LinkType, NavGraph } from '../core/navgraph.js';

export interface Arena { graph: NavGraph; roofs: number; seed: number }
/** Generate a deterministic chain of rooftops, each with two local waypoints and traversable links. */
export function generateArena(seed: number, roofs = 8): Arena {
  const random = mulberry32(seed);
  const graph = new NavGraph(Math.max(64, roofs * 3));
  let previous = -1;
  for (let roof = 0; roof < roofs; roof++) {
    const x = roof * 18 + random() * 2;
    const y = random() * 10;
    const left = graph.addWaypoint(x, y, roof);
    const right = graph.addWaypoint(x + 8, y + random() * 2, roof);
    graph.connect(left, right, LinkType.Walk);
    if (previous >= 0) graph.connect(previous, left, roof % 2 ? LinkType.Jump : LinkType.Drop, 12 + random() * 4);
    previous = right;
  }
  return { graph, roofs, seed };
}
