import { MASK_B64, MASK_COLS, MASK_ROWS } from '../../data/land-mask';

/**
 * Shared geometry + rendering for the RouteGlobe.
 *
 * Coordinate convention is "pole-Y": a unit vector's y points at the north pole
 * and the sphere is rotated around that y axis by the yaw before being tilted
 * toward the viewer around the screen-x axis. Screen space grows x right,
 * y down, so the final projected y is `cy - y*r`.
 */

export type Vec3 = readonly [number, number, number];

const RAD = Math.PI / 180;

/** Latitude/longitude (degrees) to a unit vector. */
export function toVec(lon: number, lat: number): Vec3 {
  const p = lat * RAD;
  const l = lon * RAD;
  return [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)];
}

/** Rotate a vector by yaw around the pole (y) axis, then tilt toward the viewer. */
export function rotate([x, y, z]: Vec3, yaw: number, tilt: number): Vec3 {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const rx = x * cy + z * sy; // yaw around the pole
  const rz = -x * sy + z * cy;
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  const py = y * ct - rz * st; // tilt toward the viewer
  const pz = y * st + rz * ct;
  return [rx, py, pz];
}

/** Spherical interpolation of two unit vectors; u in [0, 1]. */
export function slerp(a: Vec3, b: Vec3, u: number): Vec3 {
  const dot = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  const angle = Math.acos(dot);
  const sin = Math.sin(angle);
  if (sin < 1e-6) return u < 0.5 ? a : b;
  const wa = Math.sin((1 - u) * angle) / sin;
  const wb = Math.sin(u * angle) / sin;
  return [a[0] * wa + b[0] * wb, a[1] * wa + b[1] * wb, a[2] * wa + b[2] * wb];
}

/** One land cell's centroid (degrees). */
type Cell = readonly [lon: number, lat: number];

const MASK = (() => {
  const bin = atob(MASK_B64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
})();

const isLand = (col: number, row: number) =>
  (MASK[(row * MASK_COLS + col) >> 3] >> ((row * MASK_COLS + col) & 7)) & 1;

/** All land centroids, row-major from 90°N. Computed once, reused every frame. */
const LAND_CELLS: Cell[] = (() => {
  const cells: Cell[] = [];
  for (let row = 0; row < MASK_ROWS; row++) {
    const lat = 90 - ((row + 0.5) * 180) / MASK_ROWS;
    for (let col = 0; col < MASK_COLS; col++) {
      if (!isLand(col, row)) continue;
      const lon = -180 + ((col + 0.5) * 360) / MASK_COLS;
      cells.push([lon, lat]);
    }
  }
  return cells;
})();

/**
 * `count` land centroids as pre-rotated vectors. Evenly sampled from the full
 * set (6094 cells) so the dot density stays uniform for any target count.
 */
export function landDots(count: number): Vec3[] {
  const n = Math.min(count, LAND_CELLS.length);
  const dots: Vec3[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const idx = Math.floor((i / n) * LAND_CELLS.length);
    const [lon, lat] = LAND_CELLS[idx];
    dots[i] = toVec(lon, lat);
  }
  return dots;
}

export type GlobeView = {
  cx: number;
  cy: number;
  r: number;
  yaw: number;
  tilt: number;
};

/**
 * Draw the dotted sphere: a radial glow, land dots alpha-ramped with depth,
 * and a soft limb ring. Dots are batched into four depth bands so the whole
 * field costs four fills instead of thousands of strokes.
 */
export function drawGlobe(
  ctx: CanvasRenderingContext2D,
  dots: Vec3[],
  view: GlobeView,
  landColor: string,
  dotSize: number,
  glow: string,
) {
  const { cx, cy, r, yaw, tilt } = view;

  const g = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r * 1.16);
  g.addColorStop(0, glow);
  g.addColorStop(1, 'transparent');
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.16, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();

  const cosy = Math.cos(yaw);
  const siny = Math.sin(yaw);
  const cost = Math.cos(tilt);
  const sint = Math.sin(tilt);

  const bands = 4;
  for (let b = 0; b < bands; b++) {
    const lo = b / bands;
    const hi = (b + 1) / bands;
    ctx.beginPath();
    for (let i = 0; i < dots.length; i++) {
      const [x, y, z] = dots[i];
      const rx = x * cosy + z * siny;
      const rz = -x * siny + z * cosy;
      const py = y * cost - rz * sint;
      const pz = y * sint + rz * cost;
      if (pz < 0.05) continue;
      const sx = cx + rx * r;
      const sy = cy - py * r;
      ctx.moveTo(sx + dotSize, sy);
      ctx.arc(sx, sy, dotSize, 0, Math.PI * 2);
    }
    ctx.fillStyle = landColor;
    ctx.globalAlpha = 0.18 + 0.55 * ((lo + hi) / 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.strokeStyle = landColor;
  ctx.globalAlpha = 0.16;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}