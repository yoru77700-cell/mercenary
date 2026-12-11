export const enum LinkType { Walk = 0, Jump = 1, Drop = 2 }
export interface NavLink { to: number; cost: number; type: LinkType }
export interface Waypoint { x: number; y: number; roof: number }

/** Graph topology is built once; path queries reuse typed-array scratch buffers. */
export class NavGraph {
  readonly points: Waypoint[] = [];
  readonly links: NavLink[][] = [];
  private g: Float64Array;
  private parent: Int32Array;
  private closed: Uint8Array;
  private dist: Float64Array;
  private flowNext: Int32Array;

  constructor(readonly capacity = 2048) {
    this.g = new Float64Array(capacity); this.parent = new Int32Array(capacity);
    this.closed = new Uint8Array(capacity); this.dist = new Float64Array(capacity);
    this.flowNext = new Int32Array(capacity);
  }
  addWaypoint(x: number, y: number, roof = 0): number {
    if (this.points.length >= this.capacity) throw new RangeError('nav capacity exceeded');
    const id = this.points.length; this.points.push({ x, y, roof }); this.links.push([]); return id;
  }
  connect(a: number, b: number, type = LinkType.Walk, cost?: number, bidirectional = true): void {
    const p = this.points[a], q = this.points[b];
    if (!p || !q) throw new RangeError('invalid waypoint');
    const edgeCost = cost ?? Math.hypot(q.x - p.x, q.y - p.y);
    this.links[a].push({ to: b, cost: edgeCost, type });
    if (bidirectional) this.links[b].push({ to: a, cost: edgeCost, type });
  }
  findPath(start: number, goal: number, output = new Int32Array(this.capacity)): number {
    const n = this.points.length;
    if (start < 0 || goal < 0 || start >= n || goal >= n) return 0;
    this.g.fill(Infinity, 0, n); this.parent.fill(-1, 0, n); this.closed.fill(0, 0, n);
    this.g[start] = 0;
    // Small binary heap implemented in reusable fixed buffers is unnecessary for tiny rooftop graphs;
    // scan-based open selection has predictable, allocation-free query behavior.
    for (let iteration = 0; iteration < n; iteration++) {
      let current = -1, best = Infinity;
      for (let i = 0; i < n; i++) {
        if (!this.closed[i] && this.g[i] < Infinity) {
          const p = this.points[i], q = this.points[goal];
          const score = this.g[i] + Math.hypot(q.x - p.x, q.y - p.y);
          if (score < best) { best = score; current = i; }
        }
      }
      if (current < 0) return 0;
      if (current === goal) break;
      this.closed[current] = 1;
      const edges = this.links[current];
      for (let e = 0; e < edges.length; e++) {
        const edge = edges[e], candidate = this.g[current] + edge.cost;
        if (candidate < this.g[edge.to]) { this.g[edge.to] = candidate; this.parent[edge.to] = current; }
      }
    }
    if (start !== goal && this.parent[goal] < 0) return 0;
    let length = 0, node = goal;
    while (node >= 0 && length < output.length) { output[length++] = node; if (node === start) break; node = this.parent[node]; }
    if (length === 0 || output[length - 1] !== start) return 0;
    for (let left = 0, right = length - 1; left < right; left++, right--) { const t = output[left]; output[left] = output[right]; output[right] = t; }
    return length;
  }
  /** Reverse Dijkstra from goal; flowNext[id] is the next waypoint toward the goal. */
  buildFlowField(goal: number): Int32Array {
    const n = this.points.length;
    this.dist.fill(Infinity, 0, n); this.flowNext.fill(-1, 0, n); this.closed.fill(0, 0, n);
    if (goal < 0 || goal >= n) return this.flowNext;
    this.dist[goal] = 0;
    for (let iteration = 0; iteration < n; iteration++) {
      let u = -1, best = Infinity;
      for (let i = 0; i < n; i++) if (!this.closed[i] && this.dist[i] < best) { best = this.dist[i]; u = i; }
      if (u < 0) break;
      this.closed[u] = 1;
      // Edges are treated as traversable in their declared direction.
      for (let from = 0; from < n; from++) {
        const edges = this.links[from];
        for (let e = 0; e < edges.length; e++) if (edges[e].to === u) {
          const candidate = best + edges[e].cost;
          if (candidate < this.dist[from]) { this.dist[from] = candidate; this.flowNext[from] = u; }
        }
      }
    }
    return this.flowNext;
  }
}
