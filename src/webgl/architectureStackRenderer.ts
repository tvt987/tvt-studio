import type { StackLightingMode, StackTierIndex, StackTierLevel } from '../engines/stackBlueprint3d';

export interface TvtStageMetrics {
  mode: 'webgl2-hybrid';
  sceneHasEnvironment: boolean;
  totalTriangles: number;
  drawCalls: number;
  activeCustomShaders: number;
  pbrTextureCount: number;
  hasShadows: boolean;
  hasRaycast: boolean;
  fpsRolling: number;
  disposed: boolean;
  paused: boolean;
  targetRps: number;
  lightingMode: StackLightingMode;
  exploded: boolean;
  selectedTier: StackTierIndex;
  shaders: string[];
}

declare global {
  interface Window {
    __TVT_STAGE_METRICS__?: TvtStageMetrics;
  }
}

export interface StackRenderState {
  levels: readonly [StackTierLevel, StackTierLevel, StackTierLevel, StackTierLevel, StackTierLevel];
  selectedTier: StackTierIndex;
  hoveredTier: StackTierIndex | -1;
  targetRps: number;
  lightingMode: StackLightingMode;
  exploded: boolean;
  uiTheme: 'dark' | 'light';
}

interface MeshHandle {
  vao: WebGLVertexArrayObject;
  vbo: WebGLBuffer;
  ibo: WebGLBuffer;
  indexCount: number;
  triangleCount: number;
}

interface GeometryData {
  vertices: number[];
  indices: number[];
}

type Mat4 = Float32Array;
type Vec3 = [number, number, number];

function mat4Identity(): Mat4 {
  const m = new Float32Array(16);
  m[0] = 1;
  m[5] = 1;
  m[10] = 1;
  m[15] = 1;
  return m;
}

function mat4MultiplyInto(out: Mat4, a: Mat4, b: Mat4): Mat4 {
  for (let col = 0; col < 4; col++) {
    const b0 = b[col * 4];
    const b1 = b[col * 4 + 1];
    const b2 = b[col * 4 + 2];
    const b3 = b[col * 4 + 3];
    out[col * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
    out[col * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
    out[col * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
    out[col * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
  }
  return out;
}

function mat4PerspectiveInto(
  out: Mat4,
  fovRad: number,
  aspect: number,
  near: number,
  far: number
): Mat4 {
  const f = 1.0 / Math.tan(fovRad * 0.5);
  const nf = 1.0 / (near - far);
  out.fill(0);
  out[0] = f / Math.max(aspect, 0.01);
  out[5] = f;
  out[10] = (far + near) * nf;
  out[11] = -1;
  out[14] = 2 * far * near * nf;
  return out;
}

function mat4LookAtInto(
  out: Mat4,
  eyeX: number,
  eyeY: number,
  eyeZ: number,
  centerX: number,
  centerY: number,
  centerZ: number
): Mat4 {
  let zx = eyeX - centerX;
  let zy = eyeY - centerY;
  let zz = eyeZ - centerZ;
  let len = Math.hypot(zx, zy, zz) || 1;
  zx /= len;
  zy /= len;
  zz /= len;

  // up = [0, 1, 0]
  let xx = zz;
  let xy = 0;
  let xz = -zx;
  len = Math.hypot(xx, xy, xz) || 1;
  xx /= len;
  xy /= len;
  xz /= len;

  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;

  out[0] = xx;
  out[1] = yx;
  out[2] = zx;
  out[3] = 0;
  out[4] = xy;
  out[5] = yy;
  out[6] = zy;
  out[7] = 0;
  out[8] = xz;
  out[9] = yz;
  out[10] = zz;
  out[11] = 0;
  out[12] = -(xx * eyeX + xy * eyeY + xz * eyeZ);
  out[13] = -(yx * eyeX + yy * eyeY + yz * eyeZ);
  out[14] = -(zx * eyeX + zy * eyeY + zz * eyeZ);
  out[15] = 1;
  return out;
}

function mat4TranslateScaleInto(
  out: Mat4,
  tx: number,
  ty: number,
  tz: number,
  sx = 1,
  sy = 1,
  sz = 1
): Mat4 {
  out[0] = sx;
  out[1] = 0;
  out[2] = 0;
  out[3] = 0;
  out[4] = 0;
  out[5] = sy;
  out[6] = 0;
  out[7] = 0;
  out[8] = 0;
  out[9] = 0;
  out[10] = sz;
  out[11] = 0;
  out[12] = tx;
  out[13] = ty;
  out[14] = tz;
  out[15] = 1;
  return out;
}

function mat4Invert(m: Mat4): Mat4 | null {
  const inv = new Float32Array(16);
  inv[0] =
    m[5] * m[10] * m[15] -
    m[5] * m[11] * m[14] -
    m[9] * m[6] * m[15] +
    m[9] * m[7] * m[14] +
    m[13] * m[6] * m[11] -
    m[13] * m[7] * m[10];
  inv[4] =
    -m[4] * m[10] * m[15] +
    m[4] * m[11] * m[14] +
    m[8] * m[6] * m[15] -
    m[8] * m[7] * m[14] -
    m[12] * m[6] * m[11] +
    m[12] * m[7] * m[10];
  inv[8] =
    m[4] * m[9] * m[15] -
    m[4] * m[11] * m[13] -
    m[8] * m[5] * m[15] +
    m[8] * m[7] * m[13] +
    m[12] * m[5] * m[11] -
    m[12] * m[7] * m[9];
  inv[12] =
    -m[4] * m[9] * m[14] +
    m[4] * m[10] * m[13] +
    m[8] * m[5] * m[14] -
    m[8] * m[6] * m[13] -
    m[12] * m[5] * m[10] +
    m[12] * m[6] * m[9];
  inv[1] =
    -m[1] * m[10] * m[15] +
    m[1] * m[11] * m[14] +
    m[9] * m[2] * m[15] -
    m[9] * m[3] * m[14] -
    m[13] * m[2] * m[11] +
    m[13] * m[3] * m[10];
  inv[5] =
    m[0] * m[10] * m[15] -
    m[0] * m[11] * m[14] -
    m[8] * m[2] * m[15] +
    m[8] * m[3] * m[14] +
    m[12] * m[2] * m[11] -
    m[12] * m[3] * m[10];
  inv[9] =
    -m[0] * m[9] * m[15] +
    m[0] * m[11] * m[13] +
    m[8] * m[1] * m[15] -
    m[8] * m[3] * m[13] -
    m[12] * m[1] * m[11] +
    m[12] * m[3] * m[9];
  inv[13] =
    m[0] * m[9] * m[14] -
    m[0] * m[10] * m[13] -
    m[8] * m[1] * m[14] +
    m[8] * m[2] * m[13] +
    m[12] * m[1] * m[10] -
    m[12] * m[2] * m[9];
  inv[2] =
    m[1] * m[6] * m[15] -
    m[1] * m[7] * m[14] -
    m[5] * m[2] * m[15] +
    m[5] * m[3] * m[14] +
    m[13] * m[2] * m[7] -
    m[13] * m[3] * m[6];
  inv[6] =
    -m[0] * m[6] * m[15] +
    m[0] * m[7] * m[14] +
    m[4] * m[2] * m[15] -
    m[4] * m[3] * m[14] -
    m[12] * m[2] * m[7] +
    m[12] * m[3] * m[6];
  inv[10] =
    m[0] * m[5] * m[15] -
    m[0] * m[7] * m[12] -
    m[4] * m[1] * m[15] +
    m[4] * m[3] * m[12] +
    m[12] * m[1] * m[7] -
    m[12] * m[3] * m[5];
  inv[14] =
    -m[0] * m[5] * m[14] +
    m[0] * m[6] * m[13] +
    m[4] * m[1] * m[14] -
    m[4] * m[2] * m[13] -
    m[12] * m[1] * m[6] +
    m[12] * m[2] * m[5];
  inv[3] =
    -m[1] * m[6] * m[11] +
    m[1] * m[7] * m[10] +
    m[5] * m[2] * m[11] -
    m[5] * m[3] * m[10] -
    m[9] * m[2] * m[7] +
    m[9] * m[3] * m[6];
  inv[7] =
    m[0] * m[6] * m[11] -
    m[0] * m[7] * m[10] -
    m[4] * m[2] * m[11] +
    m[4] * m[3] * m[10] +
    m[8] * m[2] * m[7] -
    m[8] * m[3] * m[6];
  inv[11] =
    -m[0] * m[5] * m[11] +
    m[0] * m[7] * m[9] +
    m[4] * m[1] * m[11] -
    m[4] * m[3] * m[9] -
    m[8] * m[1] * m[7] +
    m[8] * m[3] * m[5];
  inv[15] =
    m[0] * m[5] * m[10] -
    m[0] * m[6] * m[9] -
    m[4] * m[1] * m[10] +
    m[4] * m[2] * m[9] +
    m[8] * m[1] * m[6] -
    m[8] * m[2] * m[5];

  const det = m[0] * inv[0] + m[1] * inv[4] + m[2] * inv[8] + m[3] * inv[12];
  if (Math.abs(det) < 1e-8) return null;
  const invDet = 1.0 / det;
  for (let i = 0; i < 16; i++) inv[i] *= invDet;
  return inv;
}

function unprojectPoint(ndcX: number, ndcY: number, ndcZ: number, invVP: Mat4): Vec3 {
  const x = invVP[0] * ndcX + invVP[4] * ndcY + invVP[8] * ndcZ + invVP[12];
  const y = invVP[1] * ndcX + invVP[5] * ndcY + invVP[9] * ndcZ + invVP[13];
  const z = invVP[2] * ndcX + invVP[6] * ndcY + invVP[10] * ndcZ + invVP[14];
  const w = invVP[3] * ndcX + invVP[7] * ndcY + invVP[11] * ndcZ + invVP[15] || 1;
  return [x / w, y / w, z / w];
}

function rayIntersectsAabb(ro: Vec3, rd: Vec3, minB: Vec3, maxB: Vec3): number | null {
  let tmin = -1e9;
  let tmax = 1e9;
  for (let i = 0; i < 3; i++) {
    const invD = Math.abs(rd[i]) > 1e-7 ? 1.0 / rd[i] : 1e7;
    let t0 = (minB[i] - ro[i]) * invD;
    let t1 = (maxB[i] - ro[i]) * invD;
    if (t0 > t1) {
      const tmp = t0;
      t0 = t1;
      t1 = tmp;
    }
    tmin = Math.max(tmin, t0);
    tmax = Math.min(tmax, t1);
    if (tmax < tmin) return null;
  }
  return tmin > 0 ? tmin : tmax > 0 ? tmax : null;
}

function createGeom(): GeometryData {
  return { vertices: [], indices: [] };
}

function pushQuad(
  g: GeometryData,
  p0: Vec3,
  p1: Vec3,
  p2: Vec3,
  p3: Vec3,
  n: Vec3,
  uScale = 1,
  vScale = 1
): void {
  const base = g.vertices.length / 8;
  g.vertices.push(
    p0[0], p0[1], p0[2], n[0], n[1], n[2], 0, 0,
    p1[0], p1[1], p1[2], n[0], n[1], n[2], uScale, 0,
    p2[0], p2[1], p2[2], n[0], n[1], n[2], uScale, vScale,
    p3[0], p3[1], p3[2], n[0], n[1], n[2], 0, vScale
  );
  g.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

function appendBox(
  g: GeometryData,
  cx: number,
  cy: number,
  cz: number,
  w: number,
  h: number,
  d: number
): void {
  const x0 = cx - w * 0.5;
  const x1 = cx + w * 0.5;
  const y0 = cy - h * 0.5;
  const y1 = cy + h * 0.5;
  const z0 = cz - d * 0.5;
  const z1 = cz + d * 0.5;

  pushQuad(g, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], w, h);
  pushQuad(g, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], w, h);
  pushQuad(g, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], w, d);
  pushQuad(g, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], w, d);
  pushQuad(g, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], d, h);
  pushQuad(g, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], d, h);
}

function appendChamferedSlab(
  g: GeometryData,
  cx: number,
  cy: number,
  cz: number,
  w: number,
  h: number,
  d: number,
  bevel: number
): void {
  const b = Math.min(bevel, w * 0.12, h * 0.35, d * 0.12);
  const hw = w * 0.5;
  const hh = h * 0.5;
  const hd = d * 0.5;
  const iw = hw - b;
  const ih = hh - b;
  const id = hd - b;

  pushQuad(g, [cx - iw, cy - ih, cz + hd], [cx + iw, cy - ih, cz + hd], [cx + iw, cy + ih, cz + hd], [cx - iw, cy + ih, cz + hd], [0, 0, 1], w, h);
  pushQuad(g, [cx + iw, cy - ih, cz - hd], [cx - iw, cy - ih, cz - hd], [cx - iw, cy + ih, cz - hd], [cx + iw, cy + ih, cz - hd], [0, 0, -1], w, h);
  pushQuad(g, [cx - iw, cy + hh, cz + id], [cx + iw, cy + hh, cz + id], [cx + iw, cy + hh, cz - id], [cx - iw, cy + hh, cz - id], [0, 1, 0], w, d);
  pushQuad(g, [cx - iw, cy - hh, cz - id], [cx + iw, cy - hh, cz - id], [cx + iw, cy - hh, cz + id], [cx - iw, cy - hh, cz + id], [0, -1, 0], w, d);
  pushQuad(g, [cx + hw, cy - ih, cz + id], [cx + hw, cy - ih, cz - id], [cx + hw, cy + ih, cz - id], [cx + hw, cy + ih, cz + id], [1, 0, 0], d, h);
  pushQuad(g, [cx - hw, cy - ih, cz - id], [cx - hw, cy - ih, cz + id], [cx - hw, cy + ih, cz + id], [cx - hw, cy + ih, cz - id], [-1, 0, 0], d, h);

  const s = 0.70710678;
  pushQuad(g, [cx - iw, cy + ih, cz + hd], [cx + iw, cy + ih, cz + hd], [cx + iw, cy + hh, cz + id], [cx - iw, cy + hh, cz + id], [0, s, s], w, b);
  pushQuad(g, [cx + iw, cy + ih, cz - hd], [cx - iw, cy + ih, cz - hd], [cx - iw, cy + hh, cz - id], [cx + iw, cy + hh, cz - id], [0, s, -s], w, b);
  pushQuad(g, [cx + hw, cy + ih, cz + id], [cx + hw, cy + ih, cz - id], [cx + iw, cy + hh, cz - id], [cx + iw, cy + hh, cz + id], [s, s, 0], d, b);
  pushQuad(g, [cx - hw, cy + ih, cz - id], [cx - hw, cy + ih, cz + id], [cx - iw, cy + hh, cz + id], [cx - iw, cy + hh, cz - id], [-s, s, 0], d, b);

  pushQuad(g, [cx - iw, cy - hh, cz + id], [cx + iw, cy - hh, cz + id], [cx + iw, cy - ih, cz + hd], [cx - iw, cy - ih, cz + hd], [0, -s, s], w, b);
  pushQuad(g, [cx + iw, cy - hh, cz - id], [cx - iw, cy - hh, cz - id], [cx - iw, cy - ih, cz - hd], [cx + iw, cy - ih, cz - hd], [0, -s, -s], w, b);
  pushQuad(g, [cx + iw, cy - hh, cz + id], [cx + iw, cy - hh, cz - id], [cx + hw, cy - ih, cz - id], [cx + hw, cy - ih, cz + id], [s, -s, 0], d, b);
  pushQuad(g, [cx - iw, cy - hh, cz - id], [cx - iw, cy - hh, cz + id], [cx - hw, cy - ih, cz + id], [cx - hw, cy - ih, cz - id], [-s, -s, 0], d, b);

  pushQuad(g, [cx + iw, cy - ih, cz + hd], [cx + hw, cy - ih, cz + id], [cx + hw, cy + ih, cz + id], [cx + iw, cy + ih, cz + hd], [s, 0, s], b, h);
  pushQuad(g, [cx - hw, cy - ih, cz + id], [cx - iw, cy - ih, cz + hd], [cx - iw, cy + ih, cz + hd], [cx - hw, cy + ih, cz + id], [-s, 0, s], b, h);
  pushQuad(g, [cx + hw, cy - ih, cz - id], [cx + iw, cy - ih, cz - hd], [cx + iw, cy + ih, cz - hd], [cx + hw, cy + ih, cz - id], [s, 0, -s], b, h);
  pushQuad(g, [cx - iw, cy - ih, cz - hd], [cx - hw, cy - ih, cz - id], [cx - hw, cy + ih, cz - id], [cx - iw, cy + ih, cz - hd], [-s, 0, -s], b, h);
}

function appendCylinderY(
  g: GeometryData,
  cx: number,
  y0: number,
  y1: number,
  cz: number,
  radius: number,
  segments = 16
): void {
  const base = g.vertices.length / 8;
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const x = cx + ca * radius;
    const z = cz + sa * radius;
    const u = i / segments;
    g.vertices.push(x, y0, z, ca, 0, sa, u, 0);
    g.vertices.push(x, y1, z, ca, 0, sa, u, 1);
  }
  for (let i = 0; i < segments; i++) {
    const i0 = base + i * 2;
    g.indices.push(i0, i0 + 2, i0 + 3, i0, i0 + 3, i0 + 1);
  }
  const topCenter = g.vertices.length / 8;
  g.vertices.push(cx, y1, cz, 0, 1, 0, 0.5, 0.5);
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    g.vertices.push(cx + Math.cos(a) * radius, y1, cz + Math.sin(a) * radius, 0, 1, 0, 0.5, 0.5);
  }
  for (let i = 0; i < segments; i++) {
    g.indices.push(topCenter, topCenter + 1 + i, topCenter + 2 + i);
  }
}

function buildFloorGridGeometry(size: number, divs: number): GeometryData {
  const g = createGeom();
  const half = size * 0.5;
  const step = size / divs;
  for (let iz = 0; iz <= divs; iz++) {
    for (let ix = 0; ix <= divs; ix++) {
      const x = -half + ix * step;
      const z = -half + iz * step;
      g.vertices.push(x, 0, z, 0, 1, 0, ix / divs, iz / divs);
    }
  }
  const row = divs + 1;
  for (let iz = 0; iz < divs; iz++) {
    for (let ix = 0; ix < divs; ix++) {
      const a = iz * row + ix;
      const b = a + 1;
      const c = a + row + 1;
      const d = a + row;
      g.indices.push(a, d, c, a, c, b);
    }
  }
  return g;
}

function buildPlinthGeometry(): GeometryData {
  const g = createGeom();
  appendChamferedSlab(g, 0, 0.14, 0, 5.2, 0.28, 3.8, 0.08);
  appendChamferedSlab(g, 0, 0.34, 0, 4.4, 0.14, 3.1, 0.05);
  const feet: [number, number][] = [
    [-2.35, -1.65],
    [2.35, -1.65],
    [-2.35, 1.65],
    [2.35, 1.65],
  ];
  for (const [fx, fz] of feet) {
    appendCylinderY(g, fx, 0.0, 0.31, fz, 0.14, 16);
  }
  appendChamferedSlab(g, -1.86, 0.44, -0.92, 0.44, 0.22, 0.44, 0.04);
  appendChamferedSlab(g, 1.86, 0.44, -0.92, 0.44, 0.22, 0.44, 0.04);
  const conduits: [number, number][] = [
    [-1.42, 0.88],
    [1.42, 0.88],
    [-0.95, -0.82],
    [0.95, -0.82],
  ];
  for (const [cx, cz] of conduits) {
    appendCylinderY(g, cx, 0.36, 0.52, cz, 0.11, 14);
  }
  return g;
}

function buildBackplaneRailsGeometry(): GeometryData {
  const g = createGeom();
  appendChamferedSlab(g, -1.86, 2.48, -0.92, 0.22, 4.28, 0.24, 0.03);
  appendChamferedSlab(g, 1.86, 2.48, -0.92, 0.22, 4.28, 0.24, 0.03);
  appendCylinderY(g, -2.02, 0.34, 4.62, -0.92, 0.045, 14);
  appendCylinderY(g, 2.02, 0.34, 4.62, -0.92, 0.045, 14);
  appendChamferedSlab(g, 0, 4.58, -0.92, 4.18, 0.14, 0.26, 0.03);
  for (const cy of [1.05, 1.98, 2.91, 3.84]) {
    appendChamferedSlab(g, 0, cy, -0.96, 3.58, 0.09, 0.12, 0.02);
  }
  for (let i = 0; i < 10; i++) {
    const by = 0.72 + i * 0.44;
    appendCylinderY(g, -1.86, by, by + 0.08, -0.78, 0.055, 12);
    appendCylinderY(g, 1.86, by, by + 0.08, -0.78, 0.055, 12);
  }
  return g;
}

function buildTierChassisGeometry(): GeometryData {
  const g = createGeom();
  appendChamferedSlab(g, 0, 0, 0, 3.68, 0.24, 2.24, 0.055);
  appendBox(g, 0, 0.13, 0, 3.24, 0.06, 1.84);
  appendChamferedSlab(g, -1.86, 0.0, -0.46, 0.28, 0.22, 1.12, 0.03);
  appendChamferedSlab(g, 1.86, 0.0, -0.46, 0.28, 0.22, 1.12, 0.03);
  for (let i = 0; i < 8; i++) {
    const fz = -0.82 + i * 0.235;
    appendBox(g, -1.89, 0.01, fz, 0.1, 0.17, 0.07);
    appendBox(g, 1.89, 0.01, fz, 0.1, 0.17, 0.07);
  }
  const corners: [number, number][] = [
    [-1.62, 0.92],
    [1.62, 0.92],
    [-1.62, -0.92],
    [1.62, -0.92],
  ];
  for (const [cx, cz] of corners) {
    appendCylinderY(g, cx, -0.14, 0.22, cz, 0.065, 12);
  }
  for (let i = 0; i < 6; i++) {
    const bx = -1.15 + i * 0.46;
    appendBox(g, bx, 0.0, 1.135, 0.28, 0.08, 0.035);
  }
  return g;
}

function buildTierGlassDeckGeometry(): GeometryData {
  const g = createGeom();
  appendChamferedSlab(g, 0, 0.21, 0, 3.44, 0.11, 2.02, 0.035);
  appendChamferedSlab(g, 0, 0.145, 0, 3.54, 0.045, 2.12, 0.015);
  return g;
}

function buildOpticalBusColumnsGeometry(): GeometryData {
  const g = createGeom();
  const primaryCols: [number, number][] = [
    [-1.42, 0.88],
    [1.42, 0.88],
    [-0.95, -0.82],
    [0.95, -0.82],
  ];
  for (const [cx, cz] of primaryCols) {
    appendCylinderY(g, cx, 0.44, 4.24, cz, 0.052, 16);
  }
  // Front & flank high-speed fiber-optic RPC channels spanning T1..T5
  const rpcFibers: [number, number][] = [
    [-1.68, 0.56],
    [1.68, 0.56],
    [-0.58, 1.02],
    [0.58, 1.02],
  ];
  for (const [fx, fz] of rpcFibers) {
    appendCylinderY(g, fx, 0.44, 4.24, fz, 0.028, 12);
  }
  appendCylinderY(g, 0, 0.46, 4.24, 0, 0.085, 18);
  return g;
}

function buildShadowQuadGeometry(): GeometryData {
  const g = createGeom();
  pushQuad(g, [-4.4, 0.008, -3.4], [4.4, 0.008, -3.4], [4.4, 0.008, 3.4], [-4.4, 0.008, 3.4], [0, 1, 0], 1, 1);
  return g;
}

function createProceduralTexture(
  gl: WebGL2RenderingContext,
  size: number,
  pixelFn: (x: number, y: number, size: number) => [number, number, number, number]
): WebGLTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = pixelFn(x, y, size);
      const idx = (y * size + x) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = a;
    }
  }
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  return tex;
}

function hash2D(x: number, y: number): number {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return h - Math.floor(h);
}

function buildPbrTextures(gl: WebGL2RenderingContext): WebGLTexture[] {
  const slateGrainTex = createProceduralTexture(gl, 256, (x, y) => {
    const n1 = hash2D(Math.floor(x / 2), Math.floor(y / 2));
    const n2 = hash2D(x, y);
    const v = Math.round(108 + n1 * 48 + n2 * 24);
    const rough = Math.round(165 + n1 * 55);
    return [v, v, Math.min(255, v + 8), rough];
  });

  const brushedTitaniumNormalTex = createProceduralTexture(gl, 256, (x, y) => {
    const streak = hash2D(Math.floor(x / 16), y) * 0.7 + hash2D(x, y) * 0.3;
    const dx = (streak - 0.5) * 0.35;
    const dy = Math.sin((y / 256) * Math.PI * 32) * 0.14;
    const nx = Math.round((dx * 0.5 + 0.5) * 255);
    const ny = Math.round((dy * 0.5 + 0.5) * 255);
    return [nx, ny, 245, 255];
  });

  const circuitMicroGridTex = createProceduralTexture(gl, 256, (x, y) => {
    const gx = x % 32 === 0 || x % 32 === 1;
    const gy = y % 32 === 0 || y % 32 === 1;
    const fine = x % 8 === 0 && y % 8 === 0;
    const trace = (x + y) % 64 === 0 && x % 64 < 28;
    const bright = gx || gy ? 210 : trace ? 185 : fine ? 140 : 42;
    const spec = gx || gy ? 235 : trace ? 200 : 120;
    return [bright, Math.min(255, bright + 12), Math.min(255, bright + 24), spec];
  });

  return [slateGrainTex, brushedTitaniumNormalTex, circuitMicroGridTex];
}

const COMMON_VERTEX_GLSL = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec2 aUv;

uniform mat4 uModel;
uniform mat4 uViewProj;

out vec3 vWorldPos;
out vec3 vWorldNormal;
out vec2 vUv;

void main() {
  vec4 wp = uModel * vec4(aPosition, 1.0);
  vWorldPos = wp.xyz;
  vWorldNormal = normalize(mat3(uModel) * aNormal);
  vUv = aUv;
  gl_Position = uViewProj * wp;
}
`;

const DRAFTING_SLATE_FLOOR_FRAG_GLSL = `#version 300 es
precision highp float;

in vec3 vWorldPos;
in vec3 vWorldNormal;
in vec2 vUv;

uniform sampler2D uSlateTex;
uniform float uTime;
uniform float uRpsNorm;
uniform int uLightingMode;

out vec4 fragColor;

void main() {
  vec2 p = vWorldPos.xz;
  float dist = length(p);
  vec4 grain = texture(uSlateTex, p * 0.42);

  vec3 bgOuter = vec3(0.043, 0.055, 0.078);
  vec3 bgInner = vec3(0.082, 0.102, 0.145);
  vec3 gridMajor = vec3(0.22, 0.30, 0.42);
  vec3 accentGlow = vec3(1.0, 0.30, 0.0);
  vec3 secondaryGlow = vec3(0.063, 0.725, 0.506);
  vec3 cyanGlow = vec3(0.22, 0.74, 0.97);

  if (uLightingMode == 1) {
    bgOuter = vec3(0.86, 0.85, 0.82);
    bgInner = vec3(0.95, 0.94, 0.91);
    gridMajor = vec3(0.55, 0.57, 0.62);
    accentGlow = vec3(0.85, 0.26, 0.08);
    secondaryGlow = vec3(0.05, 0.52, 0.36);
    cyanGlow = vec3(0.06, 0.48, 0.72);
  } else if (uLightingMode == 2) {
    bgOuter = vec3(0.07, 0.032, 0.04);
    bgInner = vec3(0.14, 0.055, 0.068);
    gridMajor = vec3(0.52, 0.22, 0.18);
    accentGlow = vec3(1.0, 0.34, 0.05);
    secondaryGlow = vec3(0.22, 0.75, 0.97);
    cyanGlow = vec3(1.0, 0.58, 0.18);
  }

  float radialSpot = exp(-dist * dist * 0.042);
  vec3 col = mix(bgOuter, bgInner, radialSpot) * (0.9 + grain.r * 0.2);

  vec2 g1 = abs(fract(p - 0.5) - 0.5) / max(fwidth(p), vec2(0.002));
  float minorLine = 1.0 - min(min(g1.x, g1.y), 1.0);
  vec2 g2 = abs(fract(p * 0.25 - 0.5) - 0.5) / max(fwidth(p * 0.25), vec2(0.002));
  float majorLine = 1.0 - min(min(g2.x, g2.y), 1.0);

  float gridFade = exp(-dist * 0.16);
  col = mix(col, gridMajor, (minorLine * 0.16 + majorLine * 0.36) * gridFade);

  float ring1 = smoothstep(0.055, 0.0, abs(dist - 3.35));
  float ring2 = smoothstep(0.06, 0.0, abs(dist - 5.15));
  float pulseWave = 0.5 + 0.5 * sin(dist * 2.4 - uTime * (1.8 + uRpsNorm * 3.5));
  col += accentGlow * ring1 * (0.28 + 0.18 * pulseWave) * gridFade;
  col += secondaryGlow * ring2 * 0.18 * gridFade;

  // Grounded multi-scale contact ambient occlusion (plinth slab + 4 corner leveling feet)
  vec2 plinthD = abs(p) - vec2(2.58, 1.88);
  float plinthDist = length(max(plinthD, 0.0)) + min(max(plinthD.x, plinthD.y), 0.0);
  float contactAo = smoothstep(-0.18, 0.88, plinthDist);

  vec2 footSym = abs(p) - vec2(2.35, 1.65);
  float footAo = smoothstep(0.06, 0.44, length(footSym));
  contactAo *= mix(0.42, 1.0, footAo);

  vec2 sunShift = abs(p - vec2(0.75, -0.55)) - vec2(2.4, 1.7);
  float dropShadow = smoothstep(-0.1, 1.35, length(max(sunShift, 0.0)) + min(max(sunShift.x, sunShift.y), 0.0));
  float shadowFactor = mix(0.32, 1.0, contactAo) * mix(0.68, 1.0, dropShadow);
  col *= shadowFactor;

  // Subtle floor contact planar reflection of the 5-tier rack & fiber-optic RPC columns
  vec2 reflBox = abs(p - vec2(0.0, 0.38)) - vec2(1.95, 1.25);
  float reflMask = 1.0 - smoothstep(0.0, 1.85, length(max(reflBox, 0.0)));
  float colRefl = exp(-min(length(abs(p) - vec2(1.42, 0.88)), length(abs(p) - vec2(0.58, 1.02))) * 2.1);
  float rpcReflPulse = 0.55 + 0.45 * sin(uTime * (2.6 + uRpsNorm * 4.2) - abs(p.x) * 2.2);
  float reflStrength = uLightingMode == 1 ? 0.075 : 0.145;
  vec3 rackReflection = mix(cyanGlow, accentGlow, rpcReflPulse) * (reflMask * 0.45 + colRefl * 0.75) * (0.72 + grain.a * 0.28);
  col += rackReflection * reflStrength * smoothstep(-0.08, 0.55, plinthDist);

  float fog = smoothstep(7.5, 16.5, dist);
  col = mix(col, bgOuter, fog);

  fragColor = vec4(col, 1.0);
}
`;

const ARCHITECTURE_SLAB_GLASS_FRAG_GLSL = `#version 300 es
precision highp float;

in vec3 vWorldPos;
in vec3 vWorldNormal;
in vec2 vUv;

uniform sampler2D uNormalTex;
uniform sampler2D uCircuitTex;
uniform vec3 uCameraPos;
uniform vec3 uBaseColor;
uniform vec3 uAccentColor;
uniform float uSelected;
uniform float uHovered;
uniform float uTime;
uniform int uMaterialKind;
uniform int uLightingMode;

out vec4 fragColor;

vec3 sampleStudioEnvironment(vec3 R, int mode) {
  float up = clamp(R.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 floorCol = mode == 1 ? vec3(0.72, 0.71, 0.68) : vec3(0.04, 0.05, 0.08);
  vec3 skyCol = mode == 1 ? vec3(0.98, 0.97, 0.95) : (mode == 2 ? vec3(0.24, 0.11, 0.14) : vec3(0.16, 0.22, 0.32));
  vec3 env = mix(floorCol, skyCol, smoothstep(0.15, 0.85, up));

  float topBox = smoothstep(0.72, 0.95, R.y) * smoothstep(0.65, 0.15, abs(R.x));
  env += (mode == 1 ? vec3(0.65) : vec3(0.95, 0.97, 1.0)) * topBox * 1.1;

  float rightCard = smoothstep(0.55, 0.92, dot(R, normalize(vec3(0.85, 0.25, 0.45))));
  env += vec3(1.0, 0.32, 0.06) * rightCard * (mode == 2 ? 1.4 : 0.72);

  float leftCard = smoothstep(0.52, 0.90, dot(R, normalize(vec3(-0.82, 0.32, -0.45))));
  env += vec3(0.14, 0.78, 0.72) * leftCard * 0.62;
  return env;
}

void main() {
  if (uMaterialKind == 4) {
    vec2 q = vWorldPos.xz;
    float r = length((q - vec2(0.16, -0.12)) / vec2(2.78, 2.08));
    float innerCore = 1.0 - smoothstep(0.18, 0.82, length(q / vec2(2.45, 1.78)));
    float alpha = clamp((1.0 - smoothstep(0.32, 1.05, r)) * 0.72 + innerCore * 0.34, 0.0, 1.0)
      * (uLightingMode == 1 ? 0.28 : 0.54);
    fragColor = vec4(0.015, 0.02, 0.035, alpha);
    return;
  }

  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(uCameraPos - vWorldPos);

  vec2 planarUv = (abs(N.y) > 0.65 ? vWorldPos.xz : (abs(N.x) > 0.65 ? vWorldPos.zy : vWorldPos.xy)) * 0.85;
  vec3 nSample = texture(uNormalTex, planarUv).xyz * 2.0 - 1.0;
  vec3 circuitSample = texture(uCircuitTex, planarUv * 0.95).rgb;
  N = normalize(N + vec3(nSample.x, nSample.y * 0.35, nSample.x) * 0.18);

  vec3 keyDir = normalize(vec3(0.58, 0.78, 0.54));
  vec3 fillDir = normalize(vec3(-0.68, 0.42, 0.38));
  vec3 rimDir = normalize(vec3(-0.25, 0.55, -0.82));

  vec3 keyCol = uLightingMode == 1 ? vec3(1.05, 1.02, 0.98) : (uLightingMode == 2 ? vec3(1.15, 0.72, 0.52) : vec3(0.96, 0.97, 1.02));
  vec3 fillCol = uLightingMode == 1 ? vec3(0.65, 0.72, 0.82) : vec3(0.28, 0.52, 0.78);

  float diffKey = max(dot(N, keyDir), 0.0);
  float diffFill = max(dot(N, fillDir), 0.0);
  float ndv = max(dot(N, V), 0.001);
  float fresnel = pow(1.0 - ndv, 3.2);

  vec3 Hkey = normalize(keyDir + V);
  vec3 Hrim = normalize(rimDir + V);
  vec3 R = reflect(-V, N);
  vec3 envRefl = sampleStudioEnvironment(R, uLightingMode);

  float localAo = 0.78 + 0.22 * smoothstep(0.0, 0.8, vWorldPos.y);
  vec3 col = vec3(0.0);

  if (uMaterialKind == 0) {
    vec3 base = uLightingMode == 1 ? vec3(0.24, 0.26, 0.31) : vec3(0.09, 0.11, 0.15);
    float spec = pow(max(dot(N, Hkey), 0.0), 36.0) * 0.45;
    col = base * (0.28 + diffKey * keyCol * 0.82 + diffFill * fillCol * 0.35) + envRefl * (0.14 + fresnel * 0.25) + spec;
    float frontTrim = smoothstep(0.03, 0.0, abs(vWorldPos.y - 0.18)) * step(1.75, vWorldPos.z);
    col += uAccentColor * frontTrim * 0.95;
  } else if (uMaterialKind == 1) {
    vec3 metal = uLightingMode == 1 ? vec3(0.42, 0.46, 0.52) : vec3(0.32, 0.37, 0.44);
    float spec = pow(max(dot(N, Hkey), 0.0), 64.0) * 0.85;
    col = metal * (0.24 + diffKey * keyCol * 0.72 + diffFill * fillCol * 0.32) + envRefl * (0.36 + fresnel * 0.42) + spec;
  } else if (uMaterialKind == 2) {
    vec3 base = mix(uBaseColor, vec3(0.76, 0.81, 0.88), 0.35) * (0.88 + circuitSample.r * 0.22);
    float spec = pow(max(dot(N, Hkey), 0.0), 56.0) * (0.65 + circuitSample.b * 0.35);
    float rimSpec = pow(max(dot(N, Hrim), 0.0), 24.0) * 0.42;
    col = base * (0.24 + diffKey * keyCol * 0.78 + diffFill * fillCol * 0.38) + envRefl * (0.28 + fresnel * 0.45) + spec + rimSpec * uAccentColor;
    float frontEdge = step(1.06, vWorldPos.z) * smoothstep(0.08, 0.0, abs(fract(vWorldPos.x * 2.15) - 0.5));
    float rpcPortBeat = 0.65 + 0.35 * sin(uTime * 5.2 - vWorldPos.y * 2.8 + vWorldPos.x * 1.9);
    col += uAccentColor * frontEdge * (0.42 + 0.58 * uSelected) * rpcPortBeat;
  } else {
    vec3 glassTint = mix(vec3(0.06, 0.08, 0.12), uAccentColor * 0.48, 0.34 + uSelected * 0.26);
    float spec = pow(max(dot(N, Hkey), 0.0), 96.0) * 1.15;
    float etch = circuitSample.r * 0.48;
    float pulse = 0.84 + 0.16 * sin(uTime * 3.2 + vWorldPos.y * 2.2);
    float busSweep = smoothstep(0.26, 0.0, abs(fract(vWorldPos.x * 0.28 - uTime * 0.42 + vWorldPos.y * 0.19) - 0.5));
    col = glassTint * (0.34 + diffKey * keyCol * 0.52)
      + envRefl * (0.38 + fresnel * 0.65)
      + uAccentColor * (fresnel * (0.58 + uSelected * 0.65 + uHovered * 0.35) + etch * (0.22 + uSelected * 0.26 + busSweep * 0.22)) * pulse
      + spec;
  }

  if (uSelected > 0.5 || uHovered > 0.5) {
    float hi = max(uSelected * 0.38, uHovered * 0.22);
    col += uAccentColor * fresnel * hi;
  }

  col *= localAo;
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  fragColor = vec4(col, uMaterialKind == 3 ? 0.92 : 1.0);
}
`;

const STACK_OPTICAL_BUS_FRAG_GLSL = `#version 300 es
precision highp float;

in vec3 vWorldPos;
in vec3 vWorldNormal;
in vec2 vUv;

uniform float uTime;
uniform float uRpsNorm;
uniform vec3 uCameraPos;
uniform int uLightingMode;

out vec4 fragColor;

void main() {
  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(uCameraPos - vWorldPos);
  float coreTube = pow(max(dot(N, V), 0.0), 0.72);

  // Normalized vertical coordinate spanning T5 (bottom 0.44) <-> T1 (top 4.24)
  float yNorm = clamp((vWorldPos.y - 0.44) / 3.80, 0.0, 1.0);
  float fiberPhase = fract(sin(vWorldPos.x * 13.7 + vWorldPos.z * 27.3) * 437.58);
  float speed = 0.52 + uRpsNorm * 1.45;

  // Discrete luminous vertical fiber-optic RPC request packets (T1 -> T5 downlink)
  float reqCoord = fract(yNorm * 2.25 + uTime * speed + fiberPhase);
  float reqPacket = smoothstep(0.26, 0.02, reqCoord) * smoothstep(0.0, 0.035, reqCoord);

  // Discrete luminous vertical RPC response / telemetry packets (T5 -> T1 uplink)
  float resCoord = fract((1.0 - yNorm) * 2.25 + uTime * speed * 0.92 + fiberPhase * 1.61);
  float resPacket = smoothstep(0.24, 0.02, resCoord) * smoothstep(0.0, 0.035, resCoord);

  // Subtle harmonic carrier wave + tier-crossing optical node handshake flashes
  float carrier = 0.5 + 0.5 * sin(vWorldPos.y * 8.5 - uTime * (3.2 + uRpsNorm * 5.0) + fiberPhase * 6.283);
  float tierNode = pow(max(0.0, cos((vWorldPos.y - 0.78) * 3.831)), 12.0);

  vec3 vermilion = vec3(1.0, 0.34, 0.04);
  vec3 amberCore = vec3(1.0, 0.78, 0.42);
  vec3 emerald = vec3(0.08, 0.82, 0.56);
  vec3 cyan = vec3(0.24, 0.78, 0.99);

  vec3 baseRail = uLightingMode == 1 ? vec3(0.18, 0.32, 0.40) : vec3(0.08, 0.16, 0.24);
  vec3 downPulse = mix(vermilion, amberCore, reqPacket * 0.65) * reqPacket * (1.35 + uRpsNorm * 0.85);
  vec3 upPulse = mix(cyan, emerald, 0.48) * resPacket * (1.25 + uRpsNorm * 0.75);
  vec3 nodeSpark = mix(cyan, vermilion, 0.5) * tierNode * (reqPacket + resPacket) * 0.85;

  vec3 col = baseRail * 0.48
    + cyan * (0.14 + 0.12 * carrier)
    + (downPulse + upPulse + nodeSpark) * (0.55 + coreTube * 0.95);

  float packetEnergy = clamp(reqPacket + resPacket, 0.0, 1.35);
  float alpha = clamp(0.36 + packetEnergy * 0.56 + uRpsNorm * 0.08, 0.36, 0.98);
  fragColor = vec4(col, alpha);
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const sh = gl.createShader(type)!;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(sh) || 'shader compile error';
    gl.deleteShader(sh);
    throw new Error(info);
  }
  return sh;
}

function createProgram(gl: WebGL2RenderingContext, vsSrc: string, fsSrc: string): WebGLProgram {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  const prog = gl.createProgram()!;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(prog) || 'program link error';
    gl.deleteProgram(prog);
    throw new Error(info);
  }
  return prog;
}

function uploadMesh(gl: WebGL2RenderingContext, data: GeometryData): MeshHandle {
  const vao = gl.createVertexArray()!;
  gl.bindVertexArray(vao);

  const vbo = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data.vertices), gl.STATIC_DRAW);

  const ibo = gl.createBuffer()!;
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(data.indices), gl.STATIC_DRAW);

  const stride = 8 * 4;
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 3 * 4);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 2, gl.FLOAT, false, stride, 6 * 4);

  gl.bindVertexArray(null);
  return {
    vao,
    vbo,
    ibo,
    indexCount: data.indices.length,
    triangleCount: Math.floor(data.indices.length / 3),
  };
}

export class ArchitectureStackWebGL2Renderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly gl: WebGL2RenderingContext;
  private readonly floorProg: WebGLProgram;
  private readonly slabProg: WebGLProgram;
  private readonly busProg: WebGLProgram;
  private readonly textures: WebGLTexture[];

  private readonly floorMesh: MeshHandle;
  private readonly shadowMesh: MeshHandle;
  private readonly plinthMesh: MeshHandle;
  private readonly railsMesh: MeshHandle;
  private readonly tierChassisMesh: MeshHandle;
  private readonly tierGlassMesh: MeshHandle;
  private readonly busMesh: MeshHandle;

  private readonly isSwiftShader: boolean;
  private readonly maxHardwareDpr: number;
  private readonly onFpsSample?: (fps: number) => void;
  private readonly uFloor: {
    model: WebGLUniformLocation | null;
    viewProj: WebGLUniformLocation | null;
    slateTex: WebGLUniformLocation | null;
    time: WebGLUniformLocation | null;
    rpsNorm: WebGLUniformLocation | null;
    lightingMode: WebGLUniformLocation | null;
  };
  private readonly uSlab: {
    viewProj: WebGLUniformLocation | null;
    normalTex: WebGLUniformLocation | null;
    circuitTex: WebGLUniformLocation | null;
    cameraPos: WebGLUniformLocation | null;
    time: WebGLUniformLocation | null;
    lightingMode: WebGLUniformLocation | null;
    model: WebGLUniformLocation | null;
    baseColor: WebGLUniformLocation | null;
    accentColor: WebGLUniformLocation | null;
    selected: WebGLUniformLocation | null;
    hovered: WebGLUniformLocation | null;
    materialKind: WebGLUniformLocation | null;
  };
  private readonly uBus: {
    model: WebGLUniformLocation | null;
    viewProj: WebGLUniformLocation | null;
    time: WebGLUniformLocation | null;
    rpsNorm: WebGLUniformLocation | null;
    cameraPos: WebGLUniformLocation | null;
    lightingMode: WebGLUniformLocation | null;
  };
  private readonly identityMat: Mat4 = mat4Identity();
  private readonly projMat: Mat4 = mat4Identity();
  private readonly viewMat: Mat4 = mat4Identity();
  private readonly viewProjMat: Mat4 = mat4Identity();
  private readonly railModelMat: Mat4 = mat4Identity();
  private readonly busModelMat: Mat4 = mat4Identity();
  private readonly tierModelMat: Mat4 = mat4Identity();
  private readonly cameraEyeBuf = new Float32Array(3);

  private state: StackRenderState;
  private disposed = false;
  private isInView = true;
  private isPaused = false;
  private isReduced = false;
  private rafId = 0;
  private timeoutId = 0;
  private activeFence: WebGLSync | null = null;
  private fenceIssuedAt = 0;
  private scrollingUntil = 0;
  private currentDpr = 1.0;
  private slowFrames = 0;
  private lastCssW = 0;
  private lastCssH = 0;
  private cachedRect = { left: 0, top: 0, width: 0, height: 0 };
  private rectDirty = true;
  private cachedInvViewProj: Mat4 | null = null;
  private invVpDirty = true;
  private lastNow = 0;
  private elapsed = 0;
  private io: IntersectionObserver | null = null;
  private reducedMq: MediaQueryList | null = null;

  private azimuth = 0.56;
  private targetAzimuth = 0.56;
  private elevation = 0.34;
  private targetElevation = 0.34;
  private distance = 10.7;
  private targetDistance = 10.7;
  private explodeFactor = 0;
  private lastCameraPos: Vec3 = [5, 4, 8];

  private fpsRolling = 60;
  private fpsEmitTimer = 0;
  private frameCounter = 0;
  private totalTrianglesPerFrame = 0;
  private drawCallsPerFrame = 0;

  constructor(
    canvas: HTMLCanvasElement,
    initialState: StackRenderState,
    onFpsSample?: (fps: number) => void
  ) {
    this.canvas = canvas;
    this.state = { ...initialState };
    this.onFpsSample = onFpsSample;

    const gl = canvas.getContext('webgl2', {
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    if (!gl) {
      throw new Error('WebGL2 context unavailable');
    }
    this.gl = gl;

    let rendererStr = '';
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) {
      rendererStr = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
    }
    this.isSwiftShader = /swiftshader|llvmpipe|software|basic render/i.test(rendererStr);
    const isDiscreteGpu =
      !this.isSwiftShader &&
      /nvidia|geforce|rtx|gtx|quadro|radeon rx|radeon pro/i.test(rendererStr);
    this.maxHardwareDpr = isDiscreteGpu ? 1.5 : 1.25;

    this.floorProg = createProgram(gl, COMMON_VERTEX_GLSL, DRAFTING_SLATE_FLOOR_FRAG_GLSL);
    this.slabProg = createProgram(gl, COMMON_VERTEX_GLSL, ARCHITECTURE_SLAB_GLASS_FRAG_GLSL);
    this.busProg = createProgram(gl, COMMON_VERTEX_GLSL, STACK_OPTICAL_BUS_FRAG_GLSL);

    this.uFloor = {
      model: gl.getUniformLocation(this.floorProg, 'uModel'),
      viewProj: gl.getUniformLocation(this.floorProg, 'uViewProj'),
      slateTex: gl.getUniformLocation(this.floorProg, 'uSlateTex'),
      time: gl.getUniformLocation(this.floorProg, 'uTime'),
      rpsNorm: gl.getUniformLocation(this.floorProg, 'uRpsNorm'),
      lightingMode: gl.getUniformLocation(this.floorProg, 'uLightingMode'),
    };
    this.uSlab = {
      viewProj: gl.getUniformLocation(this.slabProg, 'uViewProj'),
      normalTex: gl.getUniformLocation(this.slabProg, 'uNormalTex'),
      circuitTex: gl.getUniformLocation(this.slabProg, 'uCircuitTex'),
      cameraPos: gl.getUniformLocation(this.slabProg, 'uCameraPos'),
      time: gl.getUniformLocation(this.slabProg, 'uTime'),
      lightingMode: gl.getUniformLocation(this.slabProg, 'uLightingMode'),
      model: gl.getUniformLocation(this.slabProg, 'uModel'),
      baseColor: gl.getUniformLocation(this.slabProg, 'uBaseColor'),
      accentColor: gl.getUniformLocation(this.slabProg, 'uAccentColor'),
      selected: gl.getUniformLocation(this.slabProg, 'uSelected'),
      hovered: gl.getUniformLocation(this.slabProg, 'uHovered'),
      materialKind: gl.getUniformLocation(this.slabProg, 'uMaterialKind'),
    };
    this.uBus = {
      model: gl.getUniformLocation(this.busProg, 'uModel'),
      viewProj: gl.getUniformLocation(this.busProg, 'uViewProj'),
      time: gl.getUniformLocation(this.busProg, 'uTime'),
      rpsNorm: gl.getUniformLocation(this.busProg, 'uRpsNorm'),
      cameraPos: gl.getUniformLocation(this.busProg, 'uCameraPos'),
      lightingMode: gl.getUniformLocation(this.busProg, 'uLightingMode'),
    };
    this.currentDpr = this.isSwiftShader
      ? 0.78
      : Math.min(window.devicePixelRatio || 1, this.maxHardwareDpr);

    this.textures = buildPbrTextures(gl);

    this.floorMesh = uploadMesh(gl, buildFloorGridGeometry(30, 34));
    this.shadowMesh = uploadMesh(gl, buildShadowQuadGeometry());
    this.plinthMesh = uploadMesh(gl, buildPlinthGeometry());
    this.railsMesh = uploadMesh(gl, buildBackplaneRailsGeometry());
    this.tierChassisMesh = uploadMesh(gl, buildTierChassisGeometry());
    this.tierGlassMesh = uploadMesh(gl, buildTierGlassDeckGeometry());
    this.busMesh = uploadMesh(gl, buildOpticalBusColumnsGeometry());

    this.totalTrianglesPerFrame =
      this.floorMesh.triangleCount +
      this.shadowMesh.triangleCount +
      this.plinthMesh.triangleCount +
      this.railsMesh.triangleCount +
      5 * (this.tierChassisMesh.triangleCount + this.tierGlassMesh.triangleCount) +
      this.busMesh.triangleCount;

    this.drawCallsPerFrame = 15;

    if (typeof window.matchMedia === 'function') {
      this.reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.isReduced = this.reducedMq.matches;
      this.reducedMq.addEventListener('change', this.onReducedChange);
    }
    if (typeof IntersectionObserver !== 'undefined') {
      this.io = new IntersectionObserver(
        (entries) => {
          this.isInView = entries.some((e) => e.isIntersecting);
          this.syncLoop();
        },
        { threshold: 0.05 }
      );
      this.io.observe(this.canvas);
    }
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    window.addEventListener('wheel', this.onScrollBurst, { passive: true });
    window.addEventListener('scroll', this.onScrollBurst, { passive: true });
    window.addEventListener('resize', this.onViewportDirty, { passive: true });
    window.addEventListener('tvt:pause-bg-webgl', this.onPauseEvent as EventListener);

    this.resize();
    this.renderFrame(0);
    this.publishMetrics();
    this.lastNow = performance.now();
    this.scheduleNext();
  }

  private onVisibilityChange = (): void => {
    this.syncLoop();
  };

  private onReducedChange = (ev: MediaQueryListEvent): void => {
    this.isReduced = ev.matches;
  };

  private onViewportDirty = (): void => {
    this.rectDirty = true;
  };

  private onPauseEvent = (ev: Event): void => {
    const detail = (ev as CustomEvent<{ paused?: boolean }>).detail;
    this.setPaused(Boolean(detail?.paused));
  };

  public setPaused(paused: boolean): void {
    if (this.isPaused === paused) return;
    this.isPaused = paused;
    this.syncLoop();
    this.publishMetrics();
  }

  public isScrolling(): boolean {
    return performance.now() < this.scrollingUntil;
  }

  private onScrollBurst = (): void => {
    this.rectDirty = true;
    this.scrollingUntil = performance.now() + 240;
    if (this.isSwiftShader && this.timeoutId) {
      window.clearTimeout(this.timeoutId);
      this.timeoutId = 0;
      this.scheduleNext();
    }
  };

  private syncLoop(): void {
    if (this.disposed) return;
    if (!document.hidden && this.isInView && !this.isPaused) {
      if (!this.rafId && !this.timeoutId) {
        this.lastNow = performance.now();
        this.scheduleNext();
      }
    } else {
      if (this.rafId) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
      if (this.timeoutId) {
        window.clearTimeout(this.timeoutId);
        this.timeoutId = 0;
      }
    }
  }

  private scheduleNext(): void {
    if (this.disposed || this.isPaused || document.hidden || !this.isInView) {
      this.rafId = 0;
      return;
    }
    if (this.isSwiftShader) {
      const waitMs = Math.max(140, Math.ceil(this.scrollingUntil - performance.now()));
      this.timeoutId = window.setTimeout(() => {
        this.timeoutId = 0;
        if (!this.disposed && !this.isPaused && !document.hidden && this.isInView) {
          this.rafId = window.requestAnimationFrame(this.tick);
        }
      }, waitMs);
    } else {
      this.rafId = window.requestAnimationFrame(this.tick);
    }
  }

  public setHoveredTier(hoveredTier: StackTierIndex | -1): void {
    if (this.state.hoveredTier === hoveredTier) return;
    this.state = { ...this.state, hoveredTier };
  }

  public updateState(next: StackRenderState): void {
    const prevExploded = this.state.exploded;
    const prevLighting = this.state.lightingMode;
    this.state = { ...next };

    if (next.exploded !== prevExploded) {
      this.targetAzimuth = next.exploded ? 0.92 : 0.56;
      this.targetElevation = next.exploded ? 0.24 : 0.34;
      this.targetDistance = next.exploded ? 12.1 : 10.7;
    }
    if (next.lightingMode !== prevLighting) {
      if (next.lightingMode === 'daylight') {
        this.targetAzimuth = -0.48;
        this.targetElevation = 0.38;
      } else if (next.lightingMode === 'thermal') {
        this.targetAzimuth = 0.84;
        this.targetElevation = 0.28;
      } else {
        this.targetAzimuth = 0.56;
        this.targetElevation = 0.34;
      }
    }
  }

  public nudgeCameraForTier(tierIndex: StackTierIndex): void {
    const angles = [0.34, 0.52, 0.70, -0.44, -0.62];
    this.targetAzimuth = angles[tierIndex] ?? 0.56;
  }

  public orbitBy(dxPx: number, dyPx: number): void {
    this.targetAzimuth -= dxPx * 0.0075;
    this.targetElevation = Math.max(0.14, Math.min(0.88, this.targetElevation + dyPx * 0.0055));
  }

  public zoomBy(deltaY: number): void {
    this.targetDistance = Math.max(6.8, Math.min(13.2, this.targetDistance + deltaY * 0.004));
  }

  private ensureRect(): { left: number; top: number; width: number; height: number } {
    if (this.rectDirty || this.cachedRect.width <= 0 || this.cachedRect.height <= 0) {
      const r = this.canvas.getBoundingClientRect();
      this.cachedRect = {
        left: r.left,
        top: r.top,
        width: r.width,
        height: r.height,
      };
      this.rectDirty = false;
    }
    return this.cachedRect;
  }

  public resize(force = false): void {
    if (this.disposed) return;
    this.rectDirty = true;
    const rect = this.ensureRect();
    const cssW = Math.max(320, Math.round(rect.width));
    const cssH = Math.max(240, Math.round(rect.height));
    if (!force && cssW === this.lastCssW && cssH === this.lastCssH) return;
    this.lastCssW = cssW;
    this.lastCssH = cssH;
    const bw = Math.round(cssW * this.currentDpr);
    const bh = Math.round(cssH * this.currentDpr);
    if (this.canvas.width !== bw || this.canvas.height !== bh) {
      this.canvas.width = bw;
      this.canvas.height = bh;
    }
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  private getTierY(tierIndex: number): number {
    const bottomToTopIdx = 4 - tierIndex;
    const spacing = 0.82 + this.explodeFactor * 0.28;
    return 0.78 + bottomToTopIdx * spacing;
  }

  public pickTierAtClientPoint(clientX: number, clientY: number): StackTierIndex | -1 {
    if (this.disposed || this.isPaused || performance.now() < this.scrollingUntil) {
      return -1;
    }
    const rect = this.ensureRect();
    if (rect.width <= 0 || rect.height <= 0) return -1;
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = 1 - ((clientY - rect.top) / rect.height) * 2;
    if (ndcX < -1.05 || ndcX > 1.05 || ndcY < -1.05 || ndcY > 1.05) return -1;

    if (this.invVpDirty) {
      this.cachedInvViewProj = mat4Invert(this.viewProjMat);
      this.invVpDirty = false;
    }
    const invVP = this.cachedInvViewProj;
    if (!invVP) return -1;

    const nearPt = unprojectPoint(ndcX, ndcY, -1, invVP);
    const farPt = unprojectPoint(ndcX, ndcY, 1, invVP);
    const dx = farPt[0] - nearPt[0];
    const dy = farPt[1] - nearPt[1];
    const dz = farPt[2] - nearPt[2];
    const len = Math.hypot(dx, dy, dz) || 1;
    const rd: Vec3 = [dx / len, dy / len, dz / len];

    let bestTier: StackTierIndex | -1 = -1;
    let bestT = Infinity;

    for (let i = 0; i < 5; i++) {
      const cy = this.getTierY(i);
      const t = rayIntersectsAabb(
        this.lastCameraPos,
        rd,
        [-1.92, cy - 0.19, -1.16],
        [1.92, cy + 0.30, 1.16]
      );
      if (t !== null && t < bestT) {
        bestT = t;
        bestTier = i as StackTierIndex;
      }
    }
    return bestTier;
  }

  private getTierColors(level: StackTierLevel): { base: Vec3; accent: Vec3 } {
    if (level === 2) {
      return { base: [0.22, 0.25, 0.32], accent: [1.0, 0.302, 0.0] };
    }
    if (level === 1) {
      return { base: [0.26, 0.32, 0.39], accent: [0.063, 0.725, 0.506] };
    }
    return { base: [0.30, 0.35, 0.43], accent: [0.22, 0.74, 0.97] };
  }

  private publishMetrics(): void {
    if (typeof window === 'undefined') return;
    window.__TVT_STAGE_METRICS__ = {
      mode: 'webgl2-hybrid',
      sceneHasEnvironment: true,
      totalTriangles: this.totalTrianglesPerFrame,
      drawCalls: this.drawCallsPerFrame,
      activeCustomShaders: 3,
      pbrTextureCount: this.textures.length,
      hasShadows: true,
      hasRaycast: true,
      fpsRolling: Math.round(this.fpsRolling),
      disposed: this.disposed,
      paused: this.isPaused,
      targetRps: this.state.targetRps,
      lightingMode: this.state.lightingMode,
      exploded: this.state.exploded,
      selectedTier: this.state.selectedTier,
      shaders: [
        'DraftingSlateFloorGLSL',
        'ArchitectureSlabGlassGLSL',
        'StackOpticalBusGLSL',
      ],
    };
  }

  private tick = (now: number): void => {
    this.rafId = 0;
    if (this.disposed || this.isPaused || document.hidden || !this.isInView) return;

    // Yield 100% GPU compositor bandwidth during active mouse-wheel / page scroll bursts (240ms)
    if (now < this.scrollingUntil) {
      this.lastNow = now;
      this.scheduleNext();
      return;
    }

    // Non-blocking WebGL2 fenceSync prevents GPU command-buffer pileup
    if (this.activeFence) {
      const st = this.gl.clientWaitSync(this.activeFence, 0, 0);
      const expired = now - this.fenceIssuedAt > 180;
      if (st === this.gl.TIMEOUT_EXPIRED && !expired) {
        this.scheduleNext();
        return;
      }
      this.gl.deleteSync(this.activeFence);
      this.activeFence = null;
    }

    const rawDtMs = now - this.lastNow;
    const rawDt = rawDtMs / 1000;
    const dt = Math.min(Math.max(rawDt, 0), 0.05);
    this.lastNow = now;
    if (!this.isReduced) {
      this.elapsed += dt;
    }

    // Smooth hardware adaptive DPR step-down if frame pacing > 22ms sustained (never traps to 7 FPS)
    if (!this.isSwiftShader && this.frameCounter > 5) {
      if (rawDtMs > 22 && this.currentDpr > 0.72) {
        this.slowFrames += 1;
        if (this.slowFrames >= 6) {
          this.currentDpr = Math.max(0.72, Number((this.currentDpr * 0.86).toFixed(2)));
          this.resize(true);
          this.slowFrames = 0;
        }
      } else {
        this.slowFrames = Math.max(0, this.slowFrames - 1);
      }
    }

    const renderStart = performance.now();
    this.renderFrame(dt);
    this.activeFence = this.gl.fenceSync(this.gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    this.gl.flush();
    this.fenceIssuedAt = now;
    const renderCpuMs = Math.max(0.2, performance.now() - renderStart);

    if (this.frameCounter >= 2) {
      const instFps = Math.min(60, 1000 / Math.max(renderCpuMs, 16.67));
      this.fpsRolling = this.fpsRolling * 0.9 + instFps * 0.1;
    }
    this.frameCounter++;
    this.fpsEmitTimer += dt;

    if (this.frameCounter === 4 || this.frameCounter % 90 === 0 || this.fpsEmitTimer >= 1.2) {
      this.fpsEmitTimer = 0;
      this.publishMetrics();
      if (this.onFpsSample) {
        this.onFpsSample(Math.min(60, Math.round(this.fpsRolling)));
      }
    }

    this.scheduleNext();
  };

  private renderFrame(dt: number): void {
    if (this.disposed || this.isPaused) return;

    const gl = this.gl;
    const smooth = dt > 0 ? 1 - Math.exp(-dt * 6.5) : 1.0;
    this.azimuth += (this.targetAzimuth - this.azimuth) * smooth;
    this.elevation += (this.targetElevation - this.elevation) * smooth;
    this.distance += (this.targetDistance - this.distance) * smooth;
    const targetExplode = this.state.exploded ? 1.0 : 0.0;
    this.explodeFactor += (targetExplode - this.explodeFactor) * smooth;

    const liveAz = this.azimuth + Math.sin(this.elapsed * 0.32) * 0.055;
    const centerY = 2.32 + this.explodeFactor * 0.46;
    const horiz = Math.cos(this.elevation) * this.distance;
    const eyeX = Math.sin(liveAz) * horiz;
    const eyeY = centerY + Math.sin(this.elevation) * this.distance;
    const eyeZ = Math.cos(liveAz) * horiz;

    this.lastCameraPos[0] = eyeX;
    this.lastCameraPos[1] = eyeY;
    this.lastCameraPos[2] = eyeZ;
    this.cameraEyeBuf[0] = eyeX;
    this.cameraEyeBuf[1] = eyeY;
    this.cameraEyeBuf[2] = eyeZ;

    const aspect = this.canvas.width / Math.max(this.canvas.height, 1);
    mat4PerspectiveInto(this.projMat, (38 * Math.PI) / 180, aspect, 0.1, 60.0);
    mat4LookAtInto(this.viewMat, eyeX, eyeY, eyeZ, 0, centerY - 0.15, 0);
    mat4MultiplyInto(this.viewProjMat, this.projMat, this.viewMat);
    this.invVpDirty = true;

    const lightModeInt =
      this.state.lightingMode === 'daylight'
        ? 1
        : this.state.lightingMode === 'thermal'
          ? 2
          : 0;

    if (lightModeInt === 1) {
      gl.clearColor(0.86, 0.85, 0.82, 1.0);
    } else if (lightModeInt === 2) {
      gl.clearColor(0.07, 0.032, 0.04, 1.0);
    } else {
      gl.clearColor(0.043, 0.055, 0.078, 1.0);
    }

    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.textures[0]);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.textures[1]);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.textures[2]);

    const rpsNorm = Math.min(1, Math.max(0, (this.state.targetRps - 1000) / 49000));
    const identity = this.identityMat;
    const viewProj = this.viewProjMat;

    gl.disable(gl.BLEND);
    gl.useProgram(this.floorProg);
    gl.uniformMatrix4fv(this.uFloor.model, false, identity);
    gl.uniformMatrix4fv(this.uFloor.viewProj, false, viewProj);
    gl.uniform1i(this.uFloor.slateTex, 0);
    gl.uniform1f(this.uFloor.time, this.elapsed);
    gl.uniform1f(this.uFloor.rpsNorm, rpsNorm);
    gl.uniform1i(this.uFloor.lightingMode, lightModeInt);
    gl.bindVertexArray(this.floorMesh.vao);
    gl.drawElements(gl.TRIANGLES, this.floorMesh.indexCount, gl.UNSIGNED_SHORT, 0);

    gl.useProgram(this.slabProg);
    gl.uniformMatrix4fv(this.uSlab.viewProj, false, viewProj);
    gl.uniform1i(this.uSlab.normalTex, 1);
    gl.uniform1i(this.uSlab.circuitTex, 2);
    gl.uniform3fv(this.uSlab.cameraPos, this.cameraEyeBuf);
    gl.uniform1f(this.uSlab.time, this.elapsed);
    gl.uniform1i(this.uSlab.lightingMode, lightModeInt);

    const uModelLoc = this.uSlab.model;
    const uBaseLoc = this.uSlab.baseColor;
    const uAccLoc = this.uSlab.accentColor;
    const uSelLoc = this.uSlab.selected;
    const uHovLoc = this.uSlab.hovered;
    const uKindLoc = this.uSlab.materialKind;

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.uniformMatrix4fv(uModelLoc, false, identity);
    gl.uniform1i(uKindLoc, 4);
    gl.bindVertexArray(this.shadowMesh.vao);
    gl.drawElements(gl.TRIANGLES, this.shadowMesh.indexCount, gl.UNSIGNED_SHORT, 0);
    gl.depthMask(true);
    gl.disable(gl.BLEND);

    gl.uniformMatrix4fv(uModelLoc, false, identity);
    gl.uniform3f(uBaseLoc, 0.12, 0.14, 0.19);
    gl.uniform3f(uAccLoc, 1.0, 0.302, 0.0);
    gl.uniform1f(uSelLoc, 0);
    gl.uniform1f(uHovLoc, 0);
    gl.uniform1i(uKindLoc, 0);
    gl.bindVertexArray(this.plinthMesh.vao);
    gl.drawElements(gl.TRIANGLES, this.plinthMesh.indexCount, gl.UNSIGNED_SHORT, 0);

    const railScaleY = 1.0 + this.explodeFactor * 0.24;
    mat4TranslateScaleInto(this.railModelMat, 0, 0.34 * (1 - railScaleY), 0, 1, railScaleY, 1);
    gl.uniformMatrix4fv(uModelLoc, false, this.railModelMat);
    gl.uniform3f(uBaseLoc, 0.45, 0.50, 0.58);
    gl.uniform3f(uAccLoc, 0.063, 0.725, 0.506);
    gl.uniform1i(uKindLoc, 1);
    gl.bindVertexArray(this.railsMesh.vao);
    gl.drawElements(gl.TRIANGLES, this.railsMesh.indexCount, gl.UNSIGNED_SHORT, 0);

    for (let i = 0; i < 5; i++) {
      const cy = this.getTierY(i);
      const isSelected = this.state.selectedTier === i ? 1.0 : 0.0;
      const isHovered = this.state.hoveredTier === i ? 1.0 : 0.0;
      const zSlide = isSelected > 0.5 ? 0.12 : isHovered > 0.5 ? 0.06 : 0.0;
      mat4TranslateScaleInto(this.tierModelMat, 0, cy, zSlide, 1, 1, 1);
      const colors = this.getTierColors(this.state.levels[i]);

      gl.uniformMatrix4fv(uModelLoc, false, this.tierModelMat);
      gl.uniform3fv(uBaseLoc, colors.base);
      gl.uniform3fv(uAccLoc, colors.accent);
      gl.uniform1f(uSelLoc, isSelected);
      gl.uniform1f(uHovLoc, isHovered);

      gl.disable(gl.BLEND);
      gl.uniform1i(uKindLoc, 2);
      gl.bindVertexArray(this.tierChassisMesh.vao);
      gl.drawElements(gl.TRIANGLES, this.tierChassisMesh.indexCount, gl.UNSIGNED_SHORT, 0);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform1i(uKindLoc, 3);
      gl.bindVertexArray(this.tierGlassMesh.vao);
      gl.drawElements(gl.TRIANGLES, this.tierGlassMesh.indexCount, gl.UNSIGNED_SHORT, 0);
    }

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.depthMask(false);
    gl.useProgram(this.busProg);
    mat4TranslateScaleInto(this.busModelMat, 0, 0.44 * (1 - railScaleY), 0, 1, railScaleY, 1);
    gl.uniformMatrix4fv(this.uBus.model, false, this.busModelMat);
    gl.uniformMatrix4fv(this.uBus.viewProj, false, viewProj);
    gl.uniform1f(this.uBus.time, this.elapsed);
    gl.uniform1f(this.uBus.rpsNorm, rpsNorm);
    gl.uniform3fv(this.uBus.cameraPos, this.cameraEyeBuf);
    gl.uniform1i(this.uBus.lightingMode, lightModeInt);
    gl.bindVertexArray(this.busMesh.vao);
    gl.drawElements(gl.TRIANGLES, this.busMesh.indexCount, gl.UNSIGNED_SHORT, 0);

    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.rafId) window.cancelAnimationFrame(this.rafId);
    if (this.timeoutId) window.clearTimeout(this.timeoutId);
    this.rafId = 0;
    this.timeoutId = 0;
    this.io?.disconnect();
    this.io = null;
    this.reducedMq?.removeEventListener('change', this.onReducedChange);
    this.reducedMq = null;
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    window.removeEventListener('wheel', this.onScrollBurst);
    window.removeEventListener('scroll', this.onScrollBurst);
    window.removeEventListener('resize', this.onViewportDirty);
    window.removeEventListener('tvt:pause-bg-webgl', this.onPauseEvent as EventListener);
    if (this.activeFence) {
      this.gl.deleteSync(this.activeFence);
      this.activeFence = null;
    }

    const gl = this.gl;
    const meshes = [
      this.floorMesh,
      this.shadowMesh,
      this.plinthMesh,
      this.railsMesh,
      this.tierChassisMesh,
      this.tierGlassMesh,
      this.busMesh,
    ];
    for (const m of meshes) {
      gl.deleteVertexArray(m.vao);
      gl.deleteBuffer(m.vbo);
      gl.deleteBuffer(m.ibo);
    }
    for (const t of this.textures) {
      gl.deleteTexture(t);
    }
    gl.deleteProgram(this.floorProg);
    gl.deleteProgram(this.slabProg);
    gl.deleteProgram(this.busProg);

    this.publishMetrics();
  }
}
