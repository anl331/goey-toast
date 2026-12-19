/*
 * Gooey theme switch: clip-path: path() keyframes for ::view-transition-new(root).
 *
 * The shape is an implicit "metaball" surface: a wobbly main body growing out
 * of the toggle plus four droplets flung ahead of it along the sweep (toward
 * the farthest viewport corner), combined with a smooth union of their
 * distance fields. A droplet stays tied to the body by a liquid neck that thins
 * and pinches off as it pulls away, then a bridge forms again as the body
 * catches up and swallows it.
 *
 * Why a smooth union and not Σ r²/d²: that falloff scales with each ball, so a
 * body as big as the viewport would blur every droplet into itself and no neck
 * could ever pinch. A fixed blend width keeps the neck size constant.
 *
 * The frames are built to INTERPOLATE, so the browser tweens between them at
 * full refresh rate instead of stepping:
 * - 90 frames; every frame has the same structure: one body subpath (BODY_PTS points)
 *   and one subpath per droplet (DROP_PTS points), all cubic béziers;
 * - the body subpath is the marching-squares contour of the whole union
 *   (necks included), resampled by arc length from the point facing the sweep
 *   direction, always in the same winding;
 * - each droplet subpath is its own circle (inside the union, so the nonzero
 *   fill hides the overlap); before it is born and after it is swallowed it is
 *   a tiny loop inside the body where it emerges, so it grows and shrinks
 *   instead of popping.
 *
 * Building the frames costs tens of milliseconds, so prepareGoo() runs it
 * ahead of time (idle callback after load and after resizes) and caches it.
 */

export const GOO_DURATION = 800
const FRAMES = 90
const CELLS = 80
const BODY_PTS = 96
const DROP_PTS = 32

interface Droplet {
  /** angle offset from the sweep direction (rad) */
  angle: number
  /** progress at which it is flung out, and how long until it is swallowed */
  start: number
  span: number
  /** radius and how far it gets ahead of the body, as fractions of min(w, h) */
  size: number
  lead: number
}

const DROPLETS: Droplet[] = [
  { angle: 0.02, start: 0.06, span: 0.5, size: 0.05, lead: 0.17 },
  { angle: -0.36, start: 0.12, span: 0.44, size: 0.04, lead: 0.14 },
  { angle: 0.34, start: 0.18, span: 0.42, size: 0.034, lead: 0.13 },
  { angle: 0.14, start: 0.3, span: 0.36, size: 0.026, lead: 0.1 },
]

type Pt = [number, number]

// Sine ease in-out: smooth start and settle (continuous velocity, zero at both
// ends) but a quicker take-off than a cubic, so the start doesn't feel laggy.
const ease = (t: number) => (1 - Math.cos(Math.PI * t)) / 2

/** Polynomial smooth minimum: blends two distance fields over width k. */
function smin(a: number, b: number, k: number) {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}

interface Ball {
  x: number
  y: number
  r: number
}

interface Scene {
  body: Ball
  wobble: number
  phase: number
  /** one per droplet slot; r = 0 while not alive */
  drops: Ball[]
  blend: number
}

function sceneAt(p: number, cx: number, cy: number, dir: number, rMax: number, unit: number): Scene {
  const R = rMax * ease(p)
  const drops = DROPLETS.map((d) => {
    const q = Math.min(1, Math.max(0, (p - d.start) / d.span))
    // Out along its angle, ahead of the body edge, then caught again. It
    // grows as it leaves and shrinks as it is swallowed, so it never pops.
    const lead = unit * d.lead * Math.sin(Math.PI * q) ** 0.8
    const r = unit * d.size * Math.min(1, q * 5, (1 - q) * 5)
    const a = dir + d.angle
    // Not alive: park it just inside the edge, where it will emerge.
    const dist = r > 0 ? R + lead : Math.max(0, R - 4)
    return { x: cx + Math.cos(a) * dist, y: cy + Math.sin(a) * dist, r }
  })
  return {
    body: { x: cx, y: cy, r: R },
    // Wobble is strong while the body is small and settles out.
    wobble: 0.07 * (1 - p) ** 1.5,
    phase: p * 9,
    drops,
    blend: unit * 0.2,
  }
}

function field(s: Scene, x: number, y: number): number {
  const dx = x - s.body.x
  const dy = y - s.body.y
  const d = Math.hypot(dx, dy)
  const a = Math.atan2(dy, dx)
  const k = 1 + s.wobble * (Math.sin(3 * a + s.phase) * 0.6 + Math.sin(5 * a - s.phase * 1.3 + 1.3) * 0.3 + Math.sin(2 * a + s.phase * 0.7) * 0.4)
  let v = d - s.body.r * k
  for (const b of s.drops) if (b.r > 0) v = smin(v, Math.hypot(x - b.x, y - b.y) - b.r, s.blend)
  return v
}

/** Marching squares over the scene's box; returns closed loops of points. */
function contour(s: Scene, w: number, h: number): Pt[][] | 'full' {
  const pad = s.blend
  let x0 = s.body.x - s.body.r * 1.2 - pad
  let x1 = s.body.x + s.body.r * 1.2 + pad
  let y0 = s.body.y - s.body.r * 1.2 - pad
  let y1 = s.body.y + s.body.r * 1.2 + pad
  for (const b of s.drops) {
    if (b.r <= 0) continue
    x0 = Math.min(x0, b.x - b.r - pad)
    x1 = Math.max(x1, b.x + b.r + pad)
    y0 = Math.min(y0, b.y - b.r - pad)
    y1 = Math.max(y1, b.y + b.r + pad)
  }
  // Only the viewport matters (plus a margin so edges stay outside it).
  const m = 8
  x0 = Math.max(x0, -m)
  y0 = Math.max(y0, -m)
  x1 = Math.min(x1, w + m)
  y1 = Math.min(y1, h + m)
  const step = Math.max(x1 - x0, y1 - y0) / CELLS
  const cols = Math.ceil((x1 - x0) / step) + 2
  const rows = Math.ceil((y1 - y0) / step) + 2
  const ox = x0 - step
  const oy = y0 - step
  const W = cols + 1
  const v = new Float64Array(W * (rows + 1))
  let allIn = true
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      // The outer ring is forced outside so every contour closes.
      const edge = i === 0 || j === 0 || i === cols || j === rows
      const val = edge ? 1 : field(s, ox + i * step, oy + j * step)
      v[j * W + i] = val
      if (!edge && val > 0) allIn = false
    }
  }
  if (allIn && x0 <= -m && y0 <= -m && x1 >= w + m && y1 >= h + m) return 'full'

  // Edge ids: 2·idx for the horizontal edge right of a corner, 2·idx+1 for
  // the vertical edge below it.
  const pos = new Map<number, Pt>()
  const adj = new Map<number, number[]>()
  const point = (id: number) => {
    if (!pos.has(id)) {
      const idx = id >> 1
      const i = idx % W
      const j = (idx - i) / W
      const a = v[idx]
      const b = id & 1 ? v[idx + W] : v[idx + 1]
      const t = a / (a - b)
      pos.set(id, id & 1 ? [ox + i * step, oy + (j + t) * step] : [ox + (i + t) * step, oy + j * step])
    }
  }
  const link = (e1: number, e2: number) => {
    point(e1)
    point(e2)
    ;(adj.get(e1) ?? adj.set(e1, []).get(e1)!).push(e2)
    ;(adj.get(e2) ?? adj.set(e2, []).get(e2)!).push(e1)
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const tl = j * W + i
      const a = v[tl] <= 0
      const b = v[tl + 1] <= 0
      const c = v[tl + W + 1] <= 0
      const d = v[tl + W] <= 0
      const cs = (a ? 8 : 0) | (b ? 4 : 0) | (c ? 2 : 0) | (d ? 1 : 0)
      if (cs === 0 || cs === 15) continue
      const T = tl * 2
      const B = (tl + W) * 2
      const L = tl * 2 + 1
      const Rt = (tl + 1) * 2 + 1
      const centerIn = () => field(s, ox + (i + 0.5) * step, oy + (j + 0.5) * step) <= 0
      switch (cs) {
        case 1: case 14: link(L, B); break
        case 2: case 13: link(B, Rt); break
        case 3: case 12: link(L, Rt); break
        case 4: case 11: link(T, Rt); break
        case 6: case 9: link(T, B); break
        case 7: case 8: link(L, T); break
        case 5:
          if (centerIn()) { link(T, L); link(Rt, B) } else { link(T, Rt); link(L, B) }
          break
        case 10:
          if (centerIn()) { link(T, Rt); link(L, B) } else { link(L, T); link(Rt, B) }
          break
      }
    }
  }

  const loops: Pt[][] = []
  const seen = new Set<number>()
  for (const start of adj.keys()) {
    if (seen.has(start)) continue
    const loop: Pt[] = []
    let prev = -1
    let cur: number | undefined = start
    while (cur !== undefined && !seen.has(cur)) {
      seen.add(cur)
      loop.push(pos.get(cur)!)
      const nb: number[] = adj.get(cur)!
      const next: number | undefined = nb[0] !== prev ? nb[0] : nb[1]
      prev = cur
      cur = next
    }
    if (loop.length >= 3) loops.push(loop)
  }
  return loops
}

function area(l: Pt[]) {
  let a = 0
  for (let i = 0; i < l.length; i++) {
    const [x1, y1] = l[i]
    const [x2, y2] = l[(i + 1) % l.length]
    a += x1 * y2 - x2 * y1
  }
  return a / 2
}

/**
 * Resample a closed loop to n points evenly by arc length, in positive
 * winding, starting from the point closest in angle to `ref` around (cx, cy),
 * so point i faces roughly the same way in every frame.
 */
function resample(loop: Pt[], n: number, cx: number, cy: number, ref: number): Pt[] {
  const l = area(loop) < 0 ? loop.slice().reverse() : loop
  // Start exactly where the ray from (cx, cy) at angle `ref` leaves the loop
  // (outermost crossing), not at the nearest vertex: vertices jump between
  // frames, the crossing moves continuously.
  const rx = Math.cos(ref)
  const ry = Math.sin(ref)
  let start = -1
  let startPt: Pt = l[0]
  let far = -Infinity
  for (let i = 0; i < l.length; i++) {
    const [ax, ay] = l[i]
    const [bx, by] = l[(i + 1) % l.length]
    const ex = bx - ax
    const ey = by - ay
    const den = rx * ey - ry * ex
    if (Math.abs(den) < 1e-9) continue
    // Solve (cx, cy) + t·r = a + u·e
    const t = ((ax - cx) * ey - (ay - cy) * ex) / den
    const u = ((ax - cx) * ry - (ay - cy) * rx) / den
    if (t >= 0 && u >= 0 && u < 1 && t > far) {
      far = t
      start = i
      startPt = [ax + ex * u, ay + ey * u]
    }
  }
  if (start < 0) start = 0
  const pts: Pt[] = [startPt, ...l.slice(start + 1), ...l.slice(0, start + 1)]
  pts.push(startPt)
  const cum = [0]
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  const total = cum[cum.length - 1]
  const out: Pt[] = []
  let k = 0
  for (let i = 0; i < n; i++) {
    const target = (i / n) * total
    while (k < cum.length - 2 && cum[k + 1] < target) k++
    const seg = cum[k + 1] - cum[k] || 1
    const t = (target - cum[k]) / seg
    out.push([pts[k][0] + (pts[k + 1][0] - pts[k][0]) * t, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * t])
  }
  return out
}

/** n points on a circle, positive winding, starting at angle ref. */
function circle(x: number, y: number, r: number, n: number, ref: number): Pt[] {
  const out: Pt[] = []
  for (let i = 0; i < n; i++) {
    const a = ref + (i / n) * Math.PI * 2
    out.push([x + Math.cos(a) * r, y + Math.sin(a) * r])
  }
  return out
}

/** The viewport (plus margin) as a loop, same winding and start as the body. */
function rect(w: number, h: number, n: number, cx: number, cy: number, ref: number): Pt[] {
  const m = 8
  return resample([[-m, -m], [w + m, -m], [w + m, h + m], [-m, h + m]].flatMap(([x, y], i, all) => {
    // Subdivide each side so the start point can land anywhere on it.
    const [nx, ny] = all[(i + 1) % 4]
    return Array.from({ length: 16 }, (_, k) => [x + ((nx - x) * k) / 16, y + ((ny - y) * k) / 16] as Pt)
  }), n, cx, cy, ref)
}

const f = (x: number) => Math.round(x * 10) / 10

/** Closed Catmull-Rom through the points, as cubic béziers. */
function smooth(pts: Pt[]): string {
  const len = pts.length
  const at = (i: number) => pts[(i + len) % len]
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`
  for (let i = 0; i < len; i++) {
    const p0 = at(i - 1)
    const p1 = at(i)
    const p2 = at(i + 1)
    const p3 = at(i + 2)
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`
  }
  return d + 'Z'
}

function build(cx: number, cy: number, w: number, h: number): string[] {
  const corners: Pt[] = [[0, 0], [w, 0], [0, h], [w, h]]
  let far = corners[0]
  let farD = 0
  for (const c of corners) {
    const d = Math.hypot(c[0] - cx, c[1] - cy)
    if (d > farD) {
      farD = d
      far = c
    }
  }
  const dir = Math.atan2(far[1] - cy, far[0] - cx)
  // Overshoot the far corner so the wobbly edge has fully left the screen.
  const rMax = farD * 1.12
  const unit = Math.min(w, h)
  // 1) Raw point sets: body + one circle per droplet, same layout every frame.
  const raw: Pt[][] = []
  for (let i = 0; i < FRAMES; i++) {
    const p = i / (FRAMES - 1)
    const s = sceneAt(p, cx, cy, dir, rMax, unit)
    let body: Pt[]
    const loops = i === FRAMES - 1 ? 'full' : contour(s, w, h)
    if (loops === 'full') body = rect(w, h, BODY_PTS, cx, cy, dir)
    else if (!loops.length) body = circle(cx, cy, Math.max(0.5, s.body.r), BODY_PTS, dir)
    else body = resample(loops.reduce((a, b) => (Math.abs(area(b)) > Math.abs(area(a)) ? b : a)), BODY_PTS, cx, cy, dir)
    const pts = body.slice()
    for (const d of s.drops) pts.push(...circle(d.x, d.y, Math.max(0.5, d.r), DROP_PTS, dir))
    raw.push(pts)
  }
  // 2) Smooth every point's trajectory over time (binomial 1-4-6-4-1, three
  // passes) so consecutive frames differ by small, even steps: this removes
  // the grid noise of the contour without moving the first or last frame.
  let cur = raw
  for (let pass = 0; pass < 3; pass++) {
    cur = cur.map((frame, i) => {
      if (i < 2 || i > FRAMES - 3) return frame
      return frame.map((_, k) => {
        const at = (j: number) => cur[j][k]
        const x = (at(i - 2)[0] + 4 * at(i - 1)[0] + 6 * at(i)[0] + 4 * at(i + 1)[0] + at(i + 2)[0]) / 16
        const y = (at(i - 2)[1] + 4 * at(i - 1)[1] + 6 * at(i)[1] + 4 * at(i + 1)[1] + at(i + 2)[1]) / 16
        return [x, y] as Pt
      })
    })
  }
  // 3) Serialize: body subpath, then one per droplet.
  const frames = cur.map((pts) => {
    const parts = [smooth(pts.slice(0, BODY_PTS))]
    for (let d = 0; d < DROPLETS.length; d++) {
      const o = BODY_PTS + d * DROP_PTS
      parts.push(smooth(pts.slice(o, o + DROP_PTS)))
    }
    return `path('${parts.join(' ')}')`
  })
  return frames
}

const cache = new Map<string, string[]>()

/** clip-path keyframes for a goo spread from (cx, cy) over a w × h viewport (cached). */
export function gooKeyframes(cx: number, cy: number, w: number, h: number): string[] {
  const key = `${Math.round(cx)},${Math.round(cy)},${w},${h}`
  let frames = cache.get(key)
  if (frames) {
    cache.delete(key) // keep most recent last
    cache.set(key, frames)
  }
  if (!frames) {
    frames = build(cx, cy, w, h)
    if (cache.size >= 4) cache.delete(cache.keys().next().value!) // ponytail: tiny LRU (theme toggle + playground box)
    cache.set(key, frames)
  }
  return frames
}

/** Build the frames ahead of time so a click starts the animation instantly. */
export function prepareGoo(cx: number, cy: number, w: number, h: number) {
  gooKeyframes(cx, cy, w, h)
}
