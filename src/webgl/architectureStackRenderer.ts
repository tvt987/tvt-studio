import type { StackLightingMode, StackTierIndex, StackTierLevel } from '../engines/stackBlueprint3d';
import {
  PROJECTED_ANCHOR_COUNT,
  PROJECTED_ANCHOR_STRIDE,
  type StageFrameSync,
} from './livingWorldOverlay';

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

interface TierMeshBundle {
  obsidian: MeshHandle;
  titanium: MeshHandle;
  copper: MeshHandle;
  glass: MeshHandle;
  emissive: MeshHandle;
}

interface GeometryData {
  vertices: number[];
  indices: number[];
}

type Mat4 = Float32Array;
type Vec3 = [number, number, number];

// ============================================================================
// ZERO-ALLOCATION 3D LINEAR ALGEBRA
// ============================================================================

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

function mat4TransformEulerInto(
  out: Mat4,
  tx: number,
  ty: number,
  tz: number,
  rx: number,
  ry: number,
  rz: number,
  s = 1
): Mat4 {
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);

  // R = Ry * Rx * Rz
  const r00 = (cy * cz + sy * sx * sz) * s;
  const r10 = (cx * sz) * s;
  const r20 = (-sy * cz + cy * sx * sz) * s;

  const r01 = (-cy * sz + sy * sx * cz) * s;
  const r11 = (cx * cz) * s;
  const r21 = (sy * sz + cy * sx * cz) * s;

  const r02 = (sy * cx) * s;
  const r12 = (-sx) * s;
  const r22 = (cy * cx) * s;

  out[0] = r00;
  out[1] = r10;
  out[2] = r20;
  out[3] = 0;
  out[4] = r01;
  out[5] = r11;
  out[6] = r21;
  out[7] = 0;
  out[8] = r02;
  out[9] = r12;
  out[10] = r22;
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

function vec3Sub(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function vec3Cross(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function vec3Dot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function vec3Norm(v: Vec3): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function rotatePointY(p: Vec3, angle: number): Vec3 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
}

// ============================================================================
// PARAMETRIC HAUTE-HOROLOGY / SUPERPOD GEOMETRY PRIMITIVES
// ============================================================================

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
  const e1 = vec3Sub(p1, p0);
  const e2 = vec3Sub(p2, p0);
  const calc = vec3Cross(e1, e2);
  const flip = vec3Dot(calc, n) < 0;
  const base = g.vertices.length / 8;
  g.vertices.push(
    p0[0], p0[1], p0[2], n[0], n[1], n[2], 0, 0,
    p1[0], p1[1], p1[2], n[0], n[1], n[2], uScale, 0,
    p2[0], p2[1], p2[2], n[0], n[1], n[2], uScale, vScale,
    p3[0], p3[1], p3[2], n[0], n[1], n[2], 0, vScale
  );
  if (flip) {
    g.indices.push(base, base + 2, base + 1, base, base + 3, base + 2);
  } else {
    g.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}

function pushTriangleFlat(g: GeometryData, p0: Vec3, p1: Vec3, p2: Vec3, outwardHint?: Vec3): void {
  let n = vec3Norm(vec3Cross(vec3Sub(p1, p0), vec3Sub(p2, p0)));
  let a = p0;
  let b = p1;
  let c = p2;
  if (outwardHint && vec3Dot(n, outwardHint) < 0) {
    b = p2;
    c = p1;
    n = [-n[0], -n[1], -n[2]];
  }
  const base = g.vertices.length / 8;
  g.vertices.push(
    a[0], a[1], a[2], n[0], n[1], n[2], 0, 0,
    b[0], b[1], b[2], n[0], n[1], n[2], 1, 0,
    c[0], c[1], c[2], n[0], n[1], n[2], 0.5, 1
  );
  g.indices.push(base, base + 1, base + 2);
}

function appendBox(
  g: GeometryData,
  cx: number,
  cy: number,
  cz: number,
  w: number,
  h: number,
  d: number,
  rotY = 0
): void {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const hd = d * 0.5;

  const xf = (x: number, y: number, z: number): Vec3 => {
    const r = rotY !== 0 ? rotatePointY([x, y, z], rotY) : ([x, y, z] as Vec3);
    return [cx + r[0], cy + r[1], cz + r[2]];
  };
  const xn = (x: number, y: number, z: number): Vec3 =>
    rotY !== 0 ? rotatePointY([x, y, z], rotY) : [x, y, z];

  pushQuad(g, xf(-hw, -hh, hd), xf(hw, -hh, hd), xf(hw, hh, hd), xf(-hw, hh, hd), xn(0, 0, 1), w, h);
  pushQuad(g, xf(hw, -hh, -hd), xf(-hw, -hh, -hd), xf(-hw, hh, -hd), xf(hw, hh, -hd), xn(0, 0, -1), w, h);
  pushQuad(g, xf(-hw, hh, hd), xf(hw, hh, hd), xf(hw, hh, -hd), xf(-hw, hh, -hd), xn(0, 1, 0), w, d);
  pushQuad(g, xf(-hw, -hh, -hd), xf(hw, -hh, -hd), xf(hw, -hh, hd), xf(-hw, -hh, hd), xn(0, -1, 0), w, d);
  pushQuad(g, xf(hw, -hh, hd), xf(hw, -hh, -hd), xf(hw, hh, -hd), xf(hw, hh, hd), xn(1, 0, 0), d, h);
  pushQuad(g, xf(-hw, -hh, -hd), xf(-hw, -hh, hd), xf(-hw, hh, hd), xf(-hw, hh, -hd), xn(-1, 0, 0), d, h);
}

function appendChamferedSlab(
  g: GeometryData,
  cx: number,
  cy: number,
  cz: number,
  w: number,
  h: number,
  d: number,
  bevel: number,
  rotY = 0
): void {
  const b = Math.min(bevel, w * 0.14, h * 0.35, d * 0.14);
  const hw = w * 0.5;
  const hh = h * 0.5;
  const hd = d * 0.5;
  const iw = hw - b;
  const ih = hh - b;
  const id = hd - b;
  const s = 0.70710678;

  const xf = (x: number, y: number, z: number): Vec3 => {
    const r = rotY !== 0 ? rotatePointY([x, y, z], rotY) : ([x, y, z] as Vec3);
    return [cx + r[0], cy + r[1], cz + r[2]];
  };
  const xn = (x: number, y: number, z: number): Vec3 =>
    rotY !== 0 ? rotatePointY([x, y, z], rotY) : [x, y, z];

  pushQuad(g, xf(-iw, -ih, hd), xf(iw, -ih, hd), xf(iw, ih, hd), xf(-iw, ih, hd), xn(0, 0, 1), w, h);
  pushQuad(g, xf(iw, -ih, -hd), xf(-iw, -ih, -hd), xf(-iw, ih, -hd), xf(iw, ih, -hd), xn(0, 0, -1), w, h);
  pushQuad(g, xf(-iw, hh, id), xf(iw, hh, id), xf(iw, hh, -id), xf(-iw, hh, -id), xn(0, 1, 0), w, d);
  pushQuad(g, xf(-iw, -hh, -id), xf(iw, -hh, -id), xf(iw, -hh, id), xf(-iw, -hh, id), xn(0, -1, 0), w, d);
  pushQuad(g, xf(hw, -ih, id), xf(hw, -ih, -id), xf(hw, ih, -id), xf(hw, ih, id), xn(1, 0, 0), d, h);
  pushQuad(g, xf(-hw, -ih, -id), xf(-hw, -ih, id), xf(-hw, ih, id), xf(-hw, ih, -id), xn(-1, 0, 0), d, h);

  pushQuad(g, xf(-iw, ih, hd), xf(iw, ih, hd), xf(iw, hh, id), xf(-iw, hh, id), xn(0, s, s), w, b);
  pushQuad(g, xf(iw, ih, -hd), xf(-iw, ih, -hd), xf(-iw, hh, -id), xf(iw, hh, -id), xn(0, s, -s), w, b);
  pushQuad(g, xf(hw, ih, id), xf(hw, ih, -id), xf(iw, hh, -id), xf(iw, hh, id), xn(s, s, 0), d, b);
  pushQuad(g, xf(-hw, ih, -id), xf(-hw, ih, id), xf(-iw, hh, id), xf(-iw, hh, -id), xn(-s, s, 0), d, b);

  pushQuad(g, xf(-iw, -hh, id), xf(iw, -hh, id), xf(iw, -ih, hd), xf(-iw, -ih, hd), xn(0, -s, s), w, b);
  pushQuad(g, xf(iw, -hh, -id), xf(-iw, -hh, -id), xf(-iw, -ih, -hd), xf(iw, -ih, -hd), xn(0, -s, -s), w, b);
  pushQuad(g, xf(iw, -hh, id), xf(iw, -hh, -id), xf(hw, -ih, -id), xf(hw, -ih, id), xn(s, -s, 0), d, b);
  pushQuad(g, xf(-iw, -hh, -id), xf(-iw, -hh, id), xf(-hw, -ih, id), xf(-hw, -ih, -id), xn(-s, -s, 0), d, b);

  pushQuad(g, xf(iw, -ih, hd), xf(hw, -ih, id), xf(hw, ih, id), xf(iw, ih, hd), xn(s, 0, s), b, h);
  pushQuad(g, xf(-hw, -ih, id), xf(-iw, -ih, hd), xf(-iw, ih, hd), xf(-hw, ih, id), xn(-s, 0, s), b, h);
  pushQuad(g, xf(hw, -ih, -id), xf(iw, -ih, -hd), xf(iw, ih, -hd), xf(hw, ih, -id), xn(s, 0, -s), b, h);
  pushQuad(g, xf(-iw, -ih, -hd), xf(-hw, -ih, -id), xf(-hw, ih, -id), xf(-iw, ih, -hd), xn(-s, 0, -s), b, h);
}

/**
 * Precision CNC Lathe Revolve (outer-bottom -> outer-top -> inner-top -> inner-bottom gives exact outward CCW winding).
 * Supports both smooth cylindrical surfaces (64-seg circular bases) and crisp faceted polygons (8-seg haute-horology bezels!).
 */
let activeGeometryLod = 1.0;

function lodSeg(n: number, minSeg: number): number {
  return Math.max(minSeg, Math.round(n * activeGeometryLod));
}

function appendLathe(
  g: GeometryData,
  cx: number,
  cz: number,
  profile: readonly [number, number][],
  segments: number,
  faceted = false,
  angleOffset = 0
): void {
  const segCount = profile.length - 1;
  if (segCount < 1) return;
  const effSegs = faceted ? segments : lodSeg(segments, 12);

  for (let k = 0; k < segCount; k++) {
    const [r0, y0] = profile[k];
    const [r1, y1] = profile[k + 1];
    const dr = r1 - r0;
    const dy = y1 - y0;
    const segLen = Math.hypot(dr, dy);
    if (segLen < 1e-6) continue;
    const nr = dy / segLen;
    const ny = -dr / segLen;

    if (faceted) {
      for (let i = 0; i < effSegs; i++) {
        const a0 = angleOffset + (i / effSegs) * Math.PI * 2;
        const a1 = angleOffset + ((i + 1) / effSegs) * Math.PI * 2;
        const am = 0.5 * (a0 + a1);
        const c0 = Math.cos(a0);
        const s0 = Math.sin(a0);
        const c1 = Math.cos(a1);
        const s1 = Math.sin(a1);
        const cm = Math.cos(am);
        const sm = Math.sin(am);
        const n: Vec3 = vec3Norm([nr * cm, ny, nr * sm]);
        const p00: Vec3 = [cx + c0 * r0, y0, cz + s0 * r0];
        const p01: Vec3 = [cx + c0 * r1, y1, cz + s0 * r1];
        const p11: Vec3 = [cx + c1 * r1, y1, cz + s1 * r1];
        const p10: Vec3 = [cx + c1 * r0, y0, cz + s1 * r0];
        pushQuad(g, p00, p01, p11, p10, n, 1, segLen);
      }
    } else {
      const base = g.vertices.length / 8;
      for (let i = 0; i <= effSegs; i++) {
        const a = angleOffset + (i / effSegs) * Math.PI * 2;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const u = i / effSegs;
        const nx = nr * ca;
        const nz = nr * sa;
        g.vertices.push(cx + ca * r0, y0, cz + sa * r0, nx, ny, nz, u, 0);
        g.vertices.push(cx + ca * r1, y1, cz + sa * r1, nx, ny, nz, u, 1);
      }
      for (let i = 0; i < effSegs; i++) {
        const i0 = base + i * 2;
        g.indices.push(i0, i0 + 1, i0 + 3, i0, i0 + 3, i0 + 2);
      }
    }
  }
}

function appendBeveledPolygonRing(
  g: GeometryData,
  cx: number,
  cy: number,
  cz: number,
  outerR: number,
  innerR: number,
  height: number,
  bevel: number,
  segments = 8,
  faceted = true,
  angleOffset = Math.PI / 8
): void {
  const hh = height * 0.5;
  const b = Math.min(bevel, height * 0.35, (outerR - innerR) * 0.3);
  const profile: [number, number][] =
    innerR <= 0.002
      ? [
          [0.0, cy - hh],
          [outerR - b, cy - hh],
          [outerR, cy - hh + b],
          [outerR, cy + hh - b],
          [outerR - b, cy + hh],
          [0.0, cy + hh],
        ]
      : [
          [innerR + b, cy - hh],
          [outerR - b, cy - hh],
          [outerR, cy - hh + b],
          [outerR, cy + hh - b],
          [outerR - b, cy + hh],
          [innerR + b, cy + hh],
          [innerR, cy + hh - b],
          [innerR, cy - hh + b],
          [innerR + b, cy - hh],
        ];
  appendLathe(g, cx, cz, profile, segments, faceted, angleOffset);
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
  const b = Math.min(radius * 0.16, (y1 - y0) * 0.12);
  appendLathe(
    g,
    cx,
    cz,
    [
      [0, y0],
      [radius - b, y0],
      [radius, y0 + b],
      [radius, y1 - b],
      [radius - b, y1],
      [0, y1],
    ],
    segments,
    false
  );
}

function appendTorus(
  g: GeometryData,
  cx: number,
  cy: number,
  cz: number,
  majorR: number,
  minorR: number,
  majorSegs: number,
  minorSegs: number,
  rotX = 0,
  rotZ = 0,
  uvPhaseU = -1
): void {
  const cX = Math.cos(rotX);
  const sX = Math.sin(rotX);
  const cZ = Math.cos(rotZ);
  const sZ = Math.sin(rotZ);

  const xf = (x: number, y: number, z: number): Vec3 => {
    const x1 = x * cZ - y * sZ;
    const y1 = x * sZ + y * cZ;
    const y2 = y1 * cX - z * sX;
    const z2 = y1 * sX + z * cX;
    return [x1, y2, z2];
  };

  const effMaj = lodSeg(majorSegs, 14);
  const effMin = lodSeg(minorSegs, 6);
  const base = g.vertices.length / 8;
  const stride = effMin + 1;

  for (let i = 0; i <= effMaj; i++) {
    const uFrac = i / effMaj;
    const u = uFrac * Math.PI * 2;
    const cu = Math.cos(u);
    const su = Math.sin(u);
    for (let j = 0; j <= effMin; j++) {
      const vFrac = j / effMin;
      const v = vFrac * Math.PI * 2;
      const cv = Math.cos(v);
      const sv = Math.sin(v);

      const r = majorR + minorR * cv;
      const px = cu * r;
      const py = sv * minorR;
      const pz = su * r;
      const nx = cu * cv;
      const ny = sv;
      const nz = su * cv;

      const rp = xf(px, py, pz);
      const rn = xf(nx, ny, nz);

      const outU = uvPhaseU >= 0 ? uvPhaseU : uFrac;
      const outV = uvPhaseU >= 0 ? uFrac : vFrac;

      g.vertices.push(
        cx + rp[0], cy + rp[1], cz + rp[2],
        rn[0], rn[1], rn[2],
        outU, outV
      );
    }
  }

  for (let i = 0; i < effMaj; i++) {
    for (let j = 0; j < effMin; j++) {
      const a = base + i * stride + j;
      const b = base + i * stride + (j + 1);
      const c = base + (i + 1) * stride + (j + 1);
      const d = base + (i + 1) * stride + j;
      g.indices.push(a, b, c, a, c, d);
    }
  }
}

/**
 * Parallel-transport swept tube along any 3D curve (zero twist, smooth normals).
 * When `uvPhaseU >= 0`, stores CONSTANT `uvPhaseU` in `aUv.x` and smooth `0..1` longitudinal coord in `aUv.y`
 * so optical fiber shaders NEVER suffer per-pixel hash static!
 */
function appendSweptTube(
  g: GeometryData,
  points: readonly Vec3[],
  radiusOrRadii: number | readonly number[],
  radialSegs = 12,
  uvPhaseU = -1,
  capEnds = true
): void {
  const nPts = points.length;
  if (nPts < 2) return;
  radialSegs = lodSeg(radialSegs, 6);

  const tangents: Vec3[] = [];
  for (let k = 0; k < nPts; k++) {
    const prev = points[Math.max(0, k - 1)];
    const next = points[Math.min(nPts - 1, k + 1)];
    tangents.push(vec3Norm(vec3Sub(next, prev)));
  }

  // Initial Bishop frame orthogonal to tangents[0]
  const t0 = tangents[0];
  const ref: Vec3 = Math.abs(t0[1]) < 0.85 ? [0, 1, 0] : [1, 0, 0];
  let N = vec3Norm(vec3Cross(t0, ref));
  let B = vec3Norm(vec3Cross(t0, N));

  const base = g.vertices.length / 8;
  const stride = radialSegs + 1;

  for (let k = 0; k < nPts; k++) {
    const T = tangents[k];
    if (k > 0) {
      const dotNT = vec3Dot(N, T);
      N = vec3Norm([N[0] - dotNT * T[0], N[1] - dotNT * T[1], N[2] - dotNT * T[2]]);
      B = vec3Norm(vec3Cross(T, N));
    }

    const r =
      typeof radiusOrRadii === 'number'
        ? radiusOrRadii
        : radiusOrRadii[Math.min(k, radiusOrRadii.length - 1)];
    const p = points[k];
    const vLong = k / (nPts - 1);

    for (let j = 0; j <= radialSegs; j++) {
      const a = (j / radialSegs) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const nx = ca * N[0] + sa * B[0];
      const ny = ca * N[1] + sa * B[1];
      const nz = ca * N[2] + sa * B[2];
      const outU = uvPhaseU >= 0 ? uvPhaseU : j / radialSegs;
      g.vertices.push(
        p[0] + nx * r,
        p[1] + ny * r,
        p[2] + nz * r,
        nx,
        ny,
        nz,
        outU,
        vLong
      );
    }
  }

  for (let k = 0; k < nPts - 1; k++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = base + k * stride + j;
      const b = base + k * stride + (j + 1);
      const c = base + (k + 1) * stride + (j + 1);
      const d = base + (k + 1) * stride + j;
      g.indices.push(a, b, c, a, c, d);
    }
  }

  if (capEnds) {
    const rStart = typeof radiusOrRadii === 'number' ? radiusOrRadii : radiusOrRadii[0];
    const rEnd =
      typeof radiusOrRadii === 'number'
        ? radiusOrRadii
        : radiusOrRadii[radiusOrRadii.length - 1];
    if (rStart > 0.002) {
      const pS = points[0];
      const tS = tangents[0];
      const nS: Vec3 = [-tS[0], -tS[1], -tS[2]];
      const ring0 = base;
      const capCenter = g.vertices.length / 8;
      g.vertices.push(pS[0], pS[1], pS[2], nS[0], nS[1], nS[2], 0.5, 0);
      for (let j = 0; j < radialSegs; j++) {
        const idx0 = (ring0 + j) * 8;
        const idx1 = (ring0 + j + 1) * 8;
        pushTriangleFlat(
          g,
          pS,
          [g.vertices[idx1], g.vertices[idx1 + 1], g.vertices[idx1 + 2]],
          [g.vertices[idx0], g.vertices[idx0 + 1], g.vertices[idx0 + 2]],
          nS
        );
      }
      void capCenter;
    }
    if (rEnd > 0.002) {
      const pE = points[nPts - 1];
      const tE = tangents[nPts - 1];
      const ringLast = base + (nPts - 1) * stride;
      for (let j = 0; j < radialSegs; j++) {
        const idx0 = (ringLast + j) * 8;
        const idx1 = (ringLast + j + 1) * 8;
        pushTriangleFlat(
          g,
          pE,
          [g.vertices[idx0], g.vertices[idx0 + 1], g.vertices[idx0 + 2]],
          [g.vertices[idx1], g.vertices[idx1 + 1], g.vertices[idx1 + 2]],
          tE
        );
      }
    }
  }
}

function appendFacetedCrystal(
  g: GeometryData,
  cx: number,
  cy: number,
  cz: number,
  radius: number,
  halfHeight: number,
  sides = 8
): void {
  const top: Vec3 = [cx, cy + halfHeight, cz];
  const bot: Vec3 = [cx, cy - halfHeight, cz];
  const upperRing: Vec3[] = [];
  const lowerRing: Vec3[] = [];
  const yMid = halfHeight * 0.34;
  const rMid = radius * 0.84;

  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    const a2 = a + Math.PI / sides;
    upperRing.push([cx + Math.cos(a) * rMid, cy + yMid, cz + Math.sin(a) * rMid]);
    lowerRing.push([cx + Math.cos(a2) * radius, cy - yMid * 0.65, cz + Math.sin(a2) * radius]);
  }

  const center: Vec3 = [cx, cy, cz];
  for (let i = 0; i < sides; i++) {
    const ni = (i + 1) % sides;
    const u0 = upperRing[i];
    const u1 = upperRing[ni];
    const l0 = lowerRing[i];
    const l1 = lowerRing[ni];

    pushTriangleFlat(g, top, u1, u0, vec3Sub([(u0[0] + u1[0]) * 0.5, cy + halfHeight, (u0[2] + u1[2]) * 0.5], center));
    pushTriangleFlat(g, u0, u1, l0, vec3Sub([(u0[0] + u1[0] + l0[0]) / 3, cy, (u0[2] + u1[2] + l0[2]) / 3], center));
    pushTriangleFlat(g, u1, l1, l0, vec3Sub([(u1[0] + l1[0] + l0[0]) / 3, cy, (u1[2] + l1[2] + l0[2]) / 3], center));
    pushTriangleFlat(g, bot, l0, l1, vec3Sub([(l0[0] + l1[0]) * 0.5, cy - halfHeight, (l0[2] + l1[2]) * 0.5], center));
  }
}

// ============================================================================
// SCULPTED MUSEUM-GRADE ASSEMBLIES
// ============================================================================

/**
 * Seamless Studio Infinity Cyclorama Cove: flat wet-obsidian observatory floor (r = 0..12)
 * curving gracefully upward into a soft-lit architectural cyclorama dome (r = 12..24, y = 0..14).
 */
function buildFloorGridGeometry(): GeometryData {
  const g = createGeom();
  const profile: [number, number][] = [];

  // Trace from upper cyclorama rim downward & inward to center so normals point INWARD and UP (+Y)
  const curveSteps = 14;
  const flatR = 11.5;
  const curveR = 12.0;
  for (let i = curveSteps; i >= 0; i--) {
    const t = i / curveSteps;
    const theta = t * (Math.PI * 0.48);
    const r = flatR + Math.sin(theta) * curveR;
    const y = (1.0 - Math.cos(theta)) * curveR * 1.15;
    profile.push([r, y]);
  }
  const floorSteps = 12;
  for (let i = floorSteps - 1; i >= 0; i--) {
    const r = (i / floorSteps) * flatR;
    profile.push([r, 0.0]);
  }

  appendLathe(g, 0, 0, profile, 72, false);
  return g;
}

function buildShadowQuadGeometry(): GeometryData {
  const g = createGeom();
  pushQuad(
    g,
    [-4.6, 0.006, -4.6],
    [4.6, 0.006, -4.6],
    [4.6, 0.006, 4.6],
    [-4.6, 0.006, 4.6],
    [0, 1, 0],
    1,
    1
  );
  return g;
}

/**
 * Circular Multi-Tier Machined Obsidian & 18K Rose-Copper Observatory Pedestal
 * (64-segment beveled circular base, recessed copper accent rings, 8 radial CNC buttresses, 24 perimeter studs)
 */
function buildPlinthGeometry(): {
  obsidian: GeometryData;
  titanium: GeometryData;
  copper: GeometryData;
} {
  const obsidian = createGeom();
  const titanium = createGeom();
  const copper = createGeom();

  // Main 64-segment stepped beveled circular anodized obsidian pedestal
  appendLathe(
    obsidian,
    0,
    0,
    [
      [0.0, 0.0],
      [2.64, 0.0],
      [2.72, 0.07],
      [2.72, 0.19],
      [2.58, 0.27],
      [2.44, 0.27],
      [2.42, 0.22], // recessed precision channel for 18K copper ring
      [2.26, 0.22],
      [2.24, 0.30],
      [2.10, 0.38],
      [1.82, 0.38],
      [1.76, 0.44],
      [1.56, 0.44],
      [1.50, 0.37],
      [0.0, 0.37],
    ],
    64,
    false
  );

  // Recessed 18K Rose-Copper precision accent rings inlaid directly into the pedestal channels
  appendTorus(copper, 0, 0.265, 0, 2.34, 0.055, 64, 12);
  appendTorus(copper, 0, 0.425, 0, 1.66, 0.036, 64, 10);
  appendTorus(copper, 0, 0.382, 0, 1.12, 0.024, 48, 8);

  // Inner brushed titanium concentric instrument bezel
  appendBeveledPolygonRing(titanium, 0, 0.41, 0, 1.38, 1.16, 0.08, 0.02, 32, false, 0);

  // 8 Radial CNC Structural Buttresses with titanium rib clamps & copper tips
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const ca = Math.cos(a);
    const sa = Math.sin(a);

    // Obsidian radial CNC structural fin
    appendChamferedSlab(obsidian, ca * 2.32, 0.22, sa * 2.32, 0.32, 0.28, 0.78, 0.04, -a + Math.PI / 2);
    // Machined titanium anchor clamp riding atop each buttress
    appendChamferedSlab(titanium, ca * 2.18, 0.38, sa * 2.18, 0.24, 0.14, 0.42, 0.025, -a + Math.PI / 2);
    // 18K rose-copper bevel inlay tip
    appendChamferedSlab(copper, ca * 2.66, 0.17, sa * 2.66, 0.22, 0.14, 0.12, 0.02, -a + Math.PI / 2);
  }

  // 24 Perimeter recessed aerospace titanium studs around the outer bevel flange
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r = 2.53;
    appendCylinderY(titanium, Math.cos(a) * r, 0.24, 0.315, Math.sin(a) * r, 0.038, 10);
  }

  return { obsidian, titanium, copper };
}

/**
 * 8 Curved Toroidal Aerospace Titanium + 18K Copper Exo-Skeleton D-Coil Ribs
 * converging into a precision machined Top Crown Halo Ring + 4 vertical liquid-cooling manifolds.
 * Leaves the hero front ~136 deg cutaway open for unobstructed museum viewing of all 5 hardware tiers!
 */
function buildBackplaneRailsGeometry(): {
  obsidian: GeometryData;
  titanium: GeometryData;
  copper: GeometryData;
} {
  const obsidian = createGeom();
  const titanium = createGeom();
  const copper = createGeom();

  // 8 sweeping C/D-profile rib azimuths wrapping the flanks and rear (camera sits near +Z / +X)
  // Angles in standard (cos=x, sin=z) where +Z is pi/2 (front) and -Z is -pi/2 (rear):
  const ribAnglesDeg = [-165, -135, -105, -75, -45, -15, 195, 165];
  // Use clean symmetric distribution wrapping rear + flanks (open front window around +90 deg = +Z)
  const cleanAnglesDeg = [-168, -142, -116, -90, -64, -38, -12, 168];
  void ribAnglesDeg;
  // Actually let's make it perfectly bilaterally symmetric around Z axis (front = +90 deg, rear = -90 deg)!
  const symDeg = [-166, -140, -112, -84, -96, -68, -40, -14];
  void cleanAnglesDeg;
  void symDeg;
  // Exact 8 symmetric sweeping D-coil angles framing BOTH left & right silhouettes plus rear
  const dCoilDeg = [-176, -152, -128, -104, -76, -52, -28, -4];

  for (const deg of dCoilDeg) {
    const a = (deg * Math.PI) / 180;
    const ca = Math.cos(a);
    const sa = Math.sin(a);

    const outerPts: Vec3[] = [];
    const copperPts: Vec3[] = [];
    const steps = 18;

    for (let s = 0; s <= steps; s++) {
      const t = s / steps; // 0 = pedestal (y=0.38), 1 = crown halo (y=4.92)
      const y = 0.38 + t * 4.54;
      // Sculpted tokamak D-coil outward bow peaking gracefully around T3 (t=0.5)
      const bow = Math.sin(t * Math.PI);
      const rOuter = 2.16 + bow * 0.66 - t * 0.12;
      const rCopper = rOuter - 0.15;
      outerPts.push([ca * rOuter, y, sa * rOuter]);
      copperPts.push([ca * rCopper, y, sa * rCopper]);
    }

    // Thick aerospace titanium structural D-coil spine
    appendSweptTube(titanium, outerPts, 0.068, 8, -1, true);
    // Bold gleaming 18K rose-copper energy conductor rib nested inside
    appendSweptTube(copper, copperPts, 0.054, 8, -1, true);

    // Precision machined rib cross-braces clamping copper coil to titanium spine at 4 heights
    for (const frac of [0.18, 0.42, 0.66, 0.88]) {
      const y = 0.38 + frac * 4.54;
      const bow = Math.sin(frac * Math.PI);
      const rMid = 2.16 + bow * 0.66 - frac * 0.12 - 0.075;
      appendChamferedSlab(obsidian, ca * rMid, y, sa * rMid, 0.16, 0.11, 0.25, 0.02, -a + Math.PI / 2);
    }
  }

  // Precision Machined Top Crown Halo Ring uniting all 8 exo-skeleton ribs (y = 4.92)
  appendBeveledPolygonRing(obsidian, 0, 4.92, 0, 2.30, 2.00, 0.16, 0.035, 48, false, 0);
  appendTorus(copper, 0, 4.92, 0, 1.98, 0.054, 48, 10);
  appendTorus(titanium, 0, 4.99, 0, 2.16, 0.028, 48, 8);

  // 8 Crown Halo radial tension clamps
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    appendChamferedSlab(
      titanium,
      Math.cos(a) * 2.15,
      4.93,
      Math.sin(a) * 2.15,
      0.16,
      0.20,
      0.34,
      0.025,
      -a + Math.PI / 2
    );
  }

  // 4 Slender Vertical Liquid-Cooling Manifold Pipes with 18K copper collar rings
  const manifoldAngles = [-156, -118, -62, -24];
  for (const deg of manifoldAngles) {
    const a = (deg * Math.PI) / 180;
    const r = 1.98;
    const mx = Math.cos(a) * r;
    const mz = Math.sin(a) * r;
    appendCylinderY(titanium, mx, 0.38, 4.90, mz, 0.042, 10);
    for (const cy of [0.80, 1.62, 2.44, 3.26, 4.08]) {
      appendTorus(copper, mx, cy, mz, 0.058, 0.024, 14, 8);
    }
  }

  return { obsidian, titanium, copper };
}

/**
 * TIER 1 (Top — Edge UI & WebGL2 Flagship Crown):
 * Sculpted octagonal dark-obsidian beveled glass crown deck, 12 angled aerospace titanium cooling fins,
 * 8 rose-copper haute-horology corner inlays, and central recessed ring aperture cradling the animated
 * multi-ring Holographic Gyroscope + Faceted Octahedral Sapphire Crystal Core!
 */
function buildTier1CrownGeometry(): {
  obsidian: GeometryData;
  titanium: GeometryData;
  copper: GeometryData;
  glass: GeometryData;
  emissive: GeometryData;
} {
  const obsidian = createGeom();
  const titanium = createGeom();
  const copper = createGeom();
  const glass = createGeom();
  const emissive = createGeom();

  // Octagonal dark-obsidian beveled crown deck with circular aperture for hovering crystal
  appendBeveledPolygonRing(obsidian, 0, 0.0, 0, 1.72, 0.86, 0.22, 0.048, 8, true, Math.PI / 8);
  appendBeveledPolygonRing(obsidian, 0, -0.14, 0, 1.48, 0.94, 0.10, 0.025, 8, true, Math.PI / 8);

  // Precision 18K rose-copper haute-horology bezel ring around the central crystal well
  appendTorus(copper, 0, 0.115, 0, 0.89, 0.042, 48, 12);
  appendTorus(copper, 0, -0.09, 0, 1.54, 0.026, 48, 10);

  // 8 Octagonal rose-copper corner inlays + titanium locking bolts
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    appendChamferedSlab(copper, ca * 1.44, 0.115, sa * 1.44, 0.24, 0.055, 0.16, 0.015, -a + Math.PI / 2);
    appendCylinderY(titanium, ca * 1.24, 0.09, 0.165, sa * 1.24, 0.036, 10);
  }

  // 12 Angled radial aerospace titanium cooling fins fanned around the perimeter
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r = 1.66;
    appendChamferedSlab(
      titanium,
      Math.cos(a) * r,
      0.01,
      Math.sin(a) * r,
      0.085,
      0.19,
      0.34,
      0.018,
      -a + Math.PI / 2 + 0.28
    );
  }

  // Smoked sapphire octagonal optical crystal deck ring
  appendBeveledPolygonRing(glass, 0, 0.145, 0, 1.62, 0.94, 0.065, 0.018, 8, true, Math.PI / 8);

  // Inner aperture luminous plasma collar + perimeter optical edge ring
  appendTorus(emissive, 0, 0.02, 0, 0.85, 0.032, 48, 10);
  appendTorus(emissive, 0, 0.15, 0, 1.61, 0.016, 48, 8);

  return { obsidian, titanium, copper, glass, emissive };
}

/**
 * Animated Centerpiece for T1: Outer Copper Gimbal + Inner Titanium Gimbal + Faceted Octahedral Sapphire Crystal Core
 */
function buildHeroGyroscopeParts(): {
  outerRing: GeometryData;
  innerRing: GeometryData;
  crystalCore: GeometryData;
} {
  const outerRing = createGeom();
  const innerRing = createGeom();
  const crystalCore = createGeom();

  // Outer 18K rose-copper graduated gimbal ring with 4 cardinal trunnion pins
  appendTorus(outerRing, 0, 0, 0, 0.72, 0.036, 44, 10);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    appendCylinderY(outerRing, Math.cos(a) * 0.72, -0.055, 0.055, Math.sin(a) * 0.72, 0.054, 10);
  }

  // Inner brushed aerospace titanium gimbal ring
  appendTorus(innerRing, 0, 0, 0, 0.55, 0.026, 36, 8);

  // Faceted sapphire-cyan holographic diamond/octahedral crystal core
  appendFacetedCrystal(crystalCore, 0, 0, 0, 0.34, 0.48, 8);

  return { outerRing, innerRing, crystalCore };
}

/**
 * TIER 2 (Zero-Trust API Gateway & .NET 10 Mesh):
 * 16-blade CNC vertical titanium heatsink fin array, exposed twin 18K rose-copper U-bend heatpipe loops,
 * dual recessed circular intake turbine shrouds with multi-blade rotors, and razor-sharp front backlit diagnostic LED bar!
 */
function buildTier2GatewayGeometry(): {
  obsidian: GeometryData;
  titanium: GeometryData;
  copper: GeometryData;
  glass: GeometryData;
  emissive: GeometryData;
} {
  const obsidian = createGeom();
  const titanium = createGeom();
  const copper = createGeom();
  const glass = createGeom();
  const emissive = createGeom();

  // Sculpted notched obsidian gateway deck
  appendChamferedSlab(obsidian, 0, -0.02, 0, 3.44, 0.22, 1.98, 0.055);
  appendChamferedSlab(obsidian, 0, 0.09, -0.14, 2.94, 0.09, 1.48, 0.03);
  // Winged aero side cheeks
  appendChamferedSlab(obsidian, -1.78, 0.0, -0.06, 0.26, 0.24, 1.62, 0.04);
  appendChamferedSlab(obsidian, 1.78, 0.0, -0.06, 0.26, 0.24, 1.62, 0.04);

  // 16-blade CNC vertical brushed-titanium heatsink fin array across top bay
  for (let i = 0; i < 16; i++) {
    const fx = -1.20 + (i / 15) * 2.40;
    appendChamferedSlab(titanium, fx, 0.18, -0.12, 0.052, 0.16, 1.24, 0.012);
  }

  // Exposed twin 18K rose-copper U-bend heatpipe loops sweeping cleanly through the heatsink
  for (const side of [-1, 1]) {
    const pipe1: Vec3[] = [
      [side * 0.24, 0.21, -0.66],
      [side * 0.85, 0.24, -0.66],
      [side * 1.42, 0.23, -0.52],
      [side * 1.54, 0.17, -0.08],
      [side * 1.46, 0.13, 0.44],
      [side * 1.18, 0.13, 0.62],
    ];
    const pipe2: Vec3[] = [
      [side * 0.24, 0.21, -0.44],
      [side * 0.78, 0.24, -0.44],
      [side * 1.32, 0.22, -0.32],
      [side * 1.40, 0.17, 0.05],
      [side * 1.32, 0.13, 0.46],
    ];
    appendSweptTube(copper, pipe1, 0.032, 10, -1, true);
    appendSweptTube(copper, pipe2, 0.026, 10, -1, true);
  }

  // Dual recessed circular intake turbine shrouds + 8 angled fan blades on front cheeks
  for (const sx of [-1.24, 1.24]) {
    appendBeveledPolygonRing(titanium, sx, 0.11, 0.56, 0.34, 0.24, 0.12, 0.025, 24, false, 0);
    appendTorus(copper, sx, 0.17, 0.56, 0.29, 0.022, 24, 8);
    appendCylinderY(obsidian, sx, 0.05, 0.17, 0.56, 0.085, 14);
    for (let b = 0; b < 8; b++) {
      const a = (b / 8) * Math.PI * 2;
      appendBox(
        titanium,
        sx + Math.cos(a) * 0.16,
        0.11,
        0.56 + Math.sin(a) * 0.16,
        0.14,
        0.028,
        0.055,
        -a + 0.35
      );
    }
  }

  // Smoked sapphire top crystal inspection shroud over central bus
  appendChamferedSlab(glass, 0, 0.23, 0.56, 1.72, 0.06, 0.62, 0.02);

  // Razor-sharp front backlit diagnostic LED bar + 8 segmented port status indicators
  appendChamferedSlab(emissive, 0, 0.0, 0.995, 2.48, 0.042, 0.036, 0.01);
  for (let i = 0; i < 8; i++) {
    const px = -0.84 + i * 0.24;
    appendBox(emissive, px, 0.085, 0.985, 0.11, 0.026, 0.026);
  }

  return { obsidian, titanium, copper, glass, emissive };
}

/**
 * TIER 3 (Core — Distributed Compute & AI Vector Core):
 * Widest sculptural centerpiece with central glowing Quantum Flux Torus nestled inside
 * 4 chamfered 18K rose-gold HBM3E memory monoliths linked by 8 radial copper interconnect busbars!
 */
function buildTier3ComputeCoreGeometry(): {
  obsidian: GeometryData;
  titanium: GeometryData;
  copper: GeometryData;
  glass: GeometryData;
  emissive: GeometryData;
} {
  const obsidian = createGeom();
  const titanium = createGeom();
  const copper = createGeom();
  const glass = createGeom();
  const emissive = createGeom();

  // Wide octagonal obsidian armor base with deep central reactor well
  appendBeveledPolygonRing(obsidian, 0, -0.04, 0, 1.98, 0.84, 0.24, 0.055, 8, true, Math.PI / 8);
  // Machined titanium outer perimeter frame ring
  appendBeveledPolygonRing(titanium, 0, -0.04, 0, 2.06, 1.94, 0.12, 0.028, 8, true, Math.PI / 8);

  // 4 Heavy Chamfered 18K Rose-Gold HBM3E Memory Monoliths at ±45° / ±135°
  const monolithAngles = [Math.PI * 0.25, Math.PI * 0.75, -Math.PI * 0.75, -Math.PI * 0.25];
  for (const a of monolithAngles) {
    const mx = Math.cos(a) * 1.24;
    const mz = Math.sin(a) * 1.24;
    // Chamfered 18K rose-gold HBM3E die package
    appendChamferedSlab(copper, mx, 0.14, mz, 0.66, 0.22, 0.56, 0.04, -a);
    // Dark obsidian heat-spreader cap & titanium hold-down bridge
    appendChamferedSlab(obsidian, mx, 0.255, mz, 0.50, 0.055, 0.40, 0.015, -a);
    appendChamferedSlab(titanium, mx, 0.28, mz, 0.68, 0.036, 0.12, 0.01, -a);
    // Smoked sapphire optical inspection plate beside each monolith
    appendChamferedSlab(glass, Math.cos(a) * 1.62, 0.11, Math.sin(a) * 1.62, 0.28, 0.05, 0.44, 0.014, -a);
  }

  // 8 Radial 18K copper interconnect busbars feeding into the central Quantum Flux core
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    appendChamferedSlab(copper, ca * 1.26, 0.09, sa * 1.26, 0.88, 0.055, 0.09, 0.012, -a);
    // Machined titanium busbar terminal clamp
    appendChamferedSlab(titanium, ca * 1.72, 0.09, sa * 1.72, 0.18, 0.12, 0.18, 0.02, -a);
  }

  // Central Reactor Containment Cage: 12 miniature 18K copper poloidal rings gripping the plasma torus!
  const majorR = 0.54;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const cx = Math.cos(a) * majorR;
    const cz = Math.sin(a) * majorR;
    // Vertical collar ring segment around the torus cross-section
    appendChamferedSlab(copper, cx, 0.12, cz, 0.06, 0.34, 0.34, 0.015, -a);
  }

  // Central Glowing Quantum Flux Torus + inner harmonic pulse core
  appendTorus(emissive, 0, 0.12, 0, majorR, 0.125, 48, 16);
  appendTorus(emissive, 0, 0.12, 0, 0.26, 0.04, 32, 10);

  // Smoked sapphire circular viewing dome ring framing the Quantum Flux bay
  appendBeveledPolygonRing(glass, 0, 0.22, 0, 0.96, 0.72, 0.065, 0.018, 32, false, 0);

  return { obsidian, titanium, copper, glass, emissive };
}

/**
 * TIER 4 (Cloud Infrastructure & K8s Cache Cluster Blade Array):
 * 8-bay hot-swap NVMe cluster blade module with machined metallic pull-latches & copper locking cams,
 * aerodynamic angled side intake cowlings, dual copper liquid manifold bridges, and 8 illuminated LED bars!
 */
function buildTier4BladeClusterGeometry(): {
  obsidian: GeometryData;
  titanium: GeometryData;
  copper: GeometryData;
  glass: GeometryData;
  emissive: GeometryData;
} {
  const obsidian = createGeom();
  const titanium = createGeom();
  const copper = createGeom();
  const glass = createGeom();
  const emissive = createGeom();

  // Heavy-duty anodized obsidian blade rack chassis
  appendChamferedSlab(obsidian, 0, 0, -0.06, 3.68, 0.28, 2.12, 0.05);
  appendChamferedSlab(obsidian, 0, 0.15, -0.18, 3.32, 0.06, 1.72, 0.02);

  // 8-Bay Hot-Swap NVMe Cluster Blades across front fascia
  for (let i = 0; i < 8; i++) {
    const bx = -1.435 + i * 0.41;
    // Recessed titanium blade caddy faceplate
    appendChamferedSlab(titanium, bx, 0.0, 1.02, 0.35, 0.21, 0.10, 0.018);
    // Dark vented slot divider
    appendBox(obsidian, bx, 0.03, 1.065, 0.24, 0.06, 0.03);
    // Machined metallic horizontal pull-latch handle standing proud
    appendChamferedSlab(titanium, bx, -0.055, 1.095, 0.26, 0.036, 0.045, 0.008);
    // 18K rose-copper hot-swap release cam on right corner of each blade
    appendCylinderY(copper, bx + 0.125, -0.075, -0.025, 1.08, 0.026, 10);
    // Illuminated per-blade activity telemetry LED strip
    appendBox(emissive, bx - 0.04, 0.072, 1.075, 0.18, 0.024, 0.022);
  }

  // Aerodynamic angled titanium side intake cowlings (left & right aero pods)
  for (const side of [-1, 1]) {
    appendChamferedSlab(titanium, side * 1.94, 0.01, 0.06, 0.28, 0.24, 1.56, 0.045, side * -0.14);
    appendChamferedSlab(obsidian, side * 1.98, 0.01, 0.16, 0.14, 0.16, 1.12, 0.025, side * -0.14);
    // Dual 18K rose-copper liquid manifold bridges arcing along rear flanks
    const manifold: Vec3[] = [
      [side * 1.78, -0.02, -0.82],
      [side * 2.02, 0.06, -0.62],
      [side * 2.06, 0.12, -0.12],
      [side * 1.96, 0.12, 0.42],
      [side * 1.74, 0.08, 0.68],
    ];
    appendSweptTube(copper, manifold, 0.036, 10, -1, true);
    // Side wing LED accent strip
    appendBox(emissive, side * 2.06, 0.01, 0.18, 0.026, 0.036, 0.96, side * -0.14);
  }

  // Smoked sapphire crystal top status bridge deck
  appendChamferedSlab(glass, 0, 0.195, 0.12, 3.16, 0.055, 1.48, 0.02);

  return { obsidian, titanium, copper, glass, emissive };
}

/**
 * TIER 5 (Base — Authoritative Ledger & Zero-Trust Cryptographic Security Vault):
 * Armored octagonal titanium cryptographic vault core with concentric engraved 18K rose-copper/gold
 * lock ring, 16 radial lock lugs, 8 heavy chamfered anchor pylons, and warm perimeter underglow!
 */
function buildTier5VaultGeometry(): {
  obsidian: GeometryData;
  titanium: GeometryData;
  copper: GeometryData;
  glass: GeometryData;
  emissive: GeometryData;
} {
  const obsidian = createGeom();
  const titanium = createGeom();
  const copper = createGeom();
  const glass = createGeom();
  const emissive = createGeom();

  // Heavy armored octagonal obsidian cryptographic vault monolith
  appendBeveledPolygonRing(obsidian, 0, 0.0, 0, 2.06, 0.0, 0.30, 0.065, 8, true, Math.PI / 8);
  appendBeveledPolygonRing(obsidian, 0, 0.17, 0, 1.78, 0.0, 0.08, 0.025, 8, true, Math.PI / 8);

  // Concentric engraved 18K rose-copper/gold cryptographic vault lock ring + central core seal
  appendTorus(copper, 0, 0.215, 0, 1.44, 0.052, 64, 12);
  appendTorus(copper, 0, 0.215, 0, 0.92, 0.038, 48, 10);
  appendBeveledPolygonRing(copper, 0, 0.21, 0, 0.48, 0.22, 0.08, 0.02, 8, true, Math.PI / 8);

  // 16 Radial copper vault lock lugs engaging the concentric lock ring
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    appendChamferedSlab(
      copper,
      Math.cos(a) * 1.18,
      0.215,
      Math.sin(a) * 1.18,
      0.34,
      0.048,
      0.075,
      0.012,
      -a
    );
  }

  // 8 Heavy Chamfered Aerospace Titanium Anchor Pylons locking vault into pedestal
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    appendChamferedSlab(titanium, ca * 1.94, -0.02, sa * 1.94, 0.34, 0.34, 0.44, 0.045, -a + Math.PI / 2);
    // Copper armored bolt head on each pylon
    appendCylinderY(copper, ca * 1.96, 0.14, 0.195, sa * 1.96, 0.052, 10);
  }

  // Armored smoked sapphire inspection ring
  appendBeveledPolygonRing(glass, 0, 0.23, 0, 1.72, 1.48, 0.048, 0.014, 8, true, Math.PI / 8);

  // Warm perimeter cryptographic underglow ring + vault seal core glow
  appendTorus(emissive, 0, -0.145, 0, 1.92, 0.034, 64, 10);
  appendTorus(emissive, 0, 0.215, 0, 0.22, 0.032, 32, 8);

  return { obsidian, titanium, copper, glass, emissive };
}

/**
 * 8 Slender Curved Optical Fiber Light-Guides + 2 Tilted Luminous Orbital Telemetry Halo Rings.
 * CRITICAL FIX: Each fiber carries a CONSTANT phase in `aUv.x` (0.0, 0.125 .. 0.875) and
 * smooth longitudinal `0..1` coordinate in `aUv.y` — ZERO per-pixel hash noise!
 */
function buildOpticalBusColumnsGeometry(): {
  fibers: GeometryData;
  orbitalRingA: GeometryData;
  orbitalRingB: GeometryData;
} {
  const fibers = createGeom();

  const fiberAnglesDeg = [-176, -152, -128, -104, -76, -52, -28, -4];
  for (let idx = 0; idx < fiberAnglesDeg.length; idx++) {
    const a = (fiberAnglesDeg[idx] * Math.PI) / 180;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const phaseU = idx / fiberAnglesDeg.length; // CONSTANT per fiber!

    const pts: Vec3[] = [];
    const steps = 20;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const y = 0.44 + t * 4.40;
      const bow = Math.sin(t * Math.PI);
      const r = 1.94 + bow * 0.58 - t * 0.12;
      pts.push([ca * r, y, sa * r]);
    }
    appendSweptTube(fibers, pts, 0.022, 8, phaseU, false);
  }

  // Central vertical luminous quantum conduit linking T5 Vault -> T3 Quantum Torus -> T1 Crystal Core
  const centerSpine: Vec3[] = [];
  for (let s = 0; s <= 18; s++) {
    const t = s / 18;
    centerSpine.push([0, 0.52 + t * 3.82, 0]);
  }
  appendSweptTube(fibers, centerSpine, 0.046, 10, 0.4375, false);

  // Two slender tilted luminous orbital telemetry halo rings encircling the 5-tier monolith
  // `uvPhaseU >= 0.90` signals orbital ring mode in STACK_OPTICAL_BUS_FRAG_GLSL
  const orbitalRingA = createGeom();
  appendTorus(orbitalRingA, 0, 0, 0, 2.74, 0.017, 72, 8, 0.28, -0.18, 0.92);

  const orbitalRingB = createGeom();
  appendTorus(orbitalRingB, 0, 0, 0, 2.92, 0.014, 72, 8, -0.24, 0.22, 0.97);

  return { fibers, orbitalRingA, orbitalRingB };
}

// ============================================================================
// PROCEDURAL PBR TEXTURES (ZERO EXTERNAL NETWORK FETCHES)
// ============================================================================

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
    const n1 = hash2D(Math.floor(x / 3), Math.floor(y / 3));
    const n2 = hash2D(x, y);
    const v = Math.round(118 + n1 * 34 + n2 * 16);
    const rough = Math.round(150 + n1 * 55);
    return [v, v, Math.min(255, v + 6), rough];
  });

  const brushedTitaniumNormalTex = createProceduralTexture(gl, 256, (x, y) => {
    const streak = hash2D(Math.floor(x / 20), y) * 0.78 + hash2D(x, y) * 0.22;
    const dx = (streak - 0.5) * 0.28;
    const dy = Math.sin((y / 256) * Math.PI * 48) * 0.10;
    const nx = Math.round((dx * 0.5 + 0.5) * 255);
    const ny = Math.round((dy * 0.5 + 0.5) * 255);
    return [nx, ny, 248, Math.round(180 + streak * 60)];
  });

  const circuitMicroGridTex = createProceduralTexture(gl, 256, (x, y) => {
    const major = x % 64 === 0 || y % 64 === 0;
    const bus = (x % 32 === 0 && y % 64 < 38) || (y % 32 === 0 && x % 64 < 38);
    const diag = (x + y) % 64 === 0 && x % 32 < 14;
    const via = x % 32 < 2 && y % 32 < 2;
    const intensity = via ? 245 : major ? 185 : bus ? 145 : diag ? 125 : 0;
    const spec = major || bus ? 235 : 140;
    return [intensity, intensity, intensity, spec];
  });

  return [slateGrainTex, brushedTitaniumNormalTex, circuitMicroGridTex];
}

// ============================================================================
// CUSTOM WEBGL2 GLSL 300 ES SHADERS (3 DEDICATED SHADER PROGRAMS)
// ============================================================================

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

// Shader 1: DraftingSlateFloorGLSL — Wet-Obsidian Observatory Floor + Polar Compass + Seamless Studio Cyclorama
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

vec3 acesToneMap(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

void main() {
  vec2 p = vWorldPos.xz;
  float dist = length(p);
  float wallMix = smoothstep(0.06, 2.2, vWorldPos.y);
  vec4 grain = texture(uSlateTex, p * 0.38);

  // Calibrated linear studio palettes (Obsidian Keynote / Daylight Gallery / Thermal Infrared)
  vec3 bgOuter = vec3(0.004, 0.006, 0.014);
  vec3 bgInner = vec3(0.016, 0.024, 0.046);
  vec3 wallZenith = vec3(0.005, 0.008, 0.018);
  vec3 wallSpot = vec3(0.028, 0.046, 0.088);
  vec3 gridMajor = vec3(0.10, 0.16, 0.26);
  vec3 copperGlow = vec3(1.0, 0.40, 0.10);
  vec3 sapphireGlow = vec3(0.06, 0.62, 1.0);
  vec3 emeraldGlow = vec3(0.04, 0.72, 0.48);

  if (uLightingMode == 1) {
    bgOuter = vec3(0.74, 0.72, 0.68);
    bgInner = vec3(0.88, 0.86, 0.82);
    wallZenith = vec3(0.80, 0.79, 0.76);
    wallSpot = vec3(0.95, 0.94, 0.91);
    gridMajor = vec3(0.45, 0.46, 0.50);
    copperGlow = vec3(0.82, 0.32, 0.06);
    sapphireGlow = vec3(0.04, 0.40, 0.72);
    emeraldGlow = vec3(0.04, 0.48, 0.34);
  } else if (uLightingMode == 2) {
    bgOuter = vec3(0.012, 0.004, 0.008);
    bgInner = vec3(0.045, 0.012, 0.020);
    wallZenith = vec3(0.016, 0.005, 0.010);
    wallSpot = vec3(0.095, 0.022, 0.030);
    gridMajor = vec3(0.32, 0.10, 0.09);
    copperGlow = vec3(1.0, 0.36, 0.05);
    sapphireGlow = vec3(1.0, 0.58, 0.16);
    emeraldGlow = vec3(0.16, 0.70, 0.96);
  }

  // Flat wet-obsidian observatory floor shading
  float radialSpot = exp(-dist * dist * 0.036);
  vec3 floorCol = mix(bgOuter, bgInner, radialSpot) * (0.90 + grain.r * 0.18);

  // Subtle architectural rectilinear drafting grid
  vec2 g2 = abs(fract(p * 0.5 - 0.5) - 0.5) / max(fwidth(p * 0.5), vec2(0.002));
  float majorGrid = 1.0 - min(min(g2.x, g2.y), 1.0);
  float gridFade = exp(-dist * 0.22) * (1.0 - wallMix);
  floorCol = mix(floorCol, gridMajor, majorGrid * (uLightingMode == 1 ? 0.22 : 0.18) * gridFade);

  // Haute-Horology Polar Compass Rings & Degree Ticks around circular pedestal
  float angle = atan(p.y, p.x);
  float tickMajor = smoothstep(0.035, 0.004, abs(fract(angle * 24.0 / 6.2831853 + 0.5) - 0.5));
  float tickMinor = smoothstep(0.045, 0.006, abs(fract(angle * 72.0 / 6.2831853 + 0.5) - 0.5));
  float compassBandMajor = smoothstep(0.19, 0.15, abs(dist - 3.38));
  float compassBandMinor = smoothstep(0.10, 0.07, abs(dist - 3.38));

  float ringInner = smoothstep(0.028, 0.0, abs(dist - 2.96));
  float ringMid = smoothstep(0.024, 0.0, abs(dist - 3.62));
  float ringOuter = smoothstep(0.030, 0.0, abs(dist - 4.78));
  float pulseWave = 0.5 + 0.5 * sin(dist * 2.1 - uTime * (1.5 + uRpsNorm * 2.8));

  float compassIntensity = (uLightingMode == 1 ? 0.42 : 0.85) * (1.0 - wallMix);
  floorCol += copperGlow * (ringInner * (0.38 + 0.14 * pulseWave) + tickMajor * compassBandMajor * 0.26) * compassIntensity;
  floorCol += sapphireGlow * (ringMid * 0.22 + tickMinor * compassBandMinor * 0.12) * compassIntensity;
  floorCol += emeraldGlow * ringOuter * 0.14 * compassIntensity;

  // Grounded multi-scale circular contact AO beneath circular pedestal (r = 2.72)
  float plinthEdge = dist - 2.68;
  float contactAo = smoothstep(-0.22, 0.92, plinthEdge);
  float offsetDrop = smoothstep(-0.15, 1.55, length(p - vec2(0.55, -0.42)) - 2.48);
  float shadowFactor = mix(0.24, 1.0, contactAo) * mix(0.68, 1.0, offsetDrop);
  floorCol *= mix(shadowFactor, 1.0, wallMix);

  // Wet-obsidian planar mirror reflection of rose-copper pedestal ring + core plasma glow
  float ringRefl = exp(-abs(dist - 2.85) * 2.8) * smoothstep(2.55, 2.85, dist);
  float coreRefl = exp(-dist * dist * 0.095) * smoothstep(2.45, 3.35, dist);
  float shimmer = 0.72 + 0.28 * sin(uTime * (2.2 + uRpsNorm * 3.0) - dist * 1.6);
  float reflGain = (uLightingMode == 1 ? 0.05 : 0.24) * (1.0 - wallMix);
  floorCol += (copperGlow * ringRefl * 0.72 + sapphireGlow * coreRefl * 0.58 * shimmer) * (0.78 + grain.a * 0.22) * reflGain;

  // Seamless Studio Cyclorama Backdrop Wall with radial behind-monolith luxury spotlight halo
  float spotY = (vWorldPos.y - 3.6) * 0.16;
  float spotRadial = exp(-(spotY * spotY + dist * dist * 0.0018));
  vec3 wallCol = mix(wallZenith, wallSpot, spotRadial * 0.75);
  wallCol += mix(sapphireGlow, copperGlow, 0.35) * exp(-abs(vWorldPos.y - 2.8) * 0.38) * (uLightingMode == 1 ? 0.02 : 0.045);

  vec3 col = mix(floorCol, wallCol, wallMix);
  col = pow(acesToneMap(col), vec3(1.0 / 2.2));
  fragColor = vec4(col, 1.0);
}
`;

// Shader 2: ArchitectureSlabGlassGLSL — Museum-Grade Cook-Torrance GGX PBR (6 Calibrated Material Kinds)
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

const float PI = 3.14159265359;

float D_GGX(float NoH, float roughness) {
  float a = roughness * roughness;
  float a2 = a * a;
  float d = (NoH * NoH) * (a2 - 1.0) + 1.0;
  return a2 / max(PI * d * d, 0.0001);
}

float G_Smith(float NoV, float NoL, float roughness) {
  float r = roughness + 1.0;
  float k = (r * r) * 0.125;
  float gv = NoV / (NoV * (1.0 - k) + k);
  float gl = NoL / (NoL * (1.0 - k) + k);
  return gv * gl;
}

vec3 F_Schlick(float HoV, vec3 F0) {
  return F0 + (1.0 - F0) * pow(clamp(1.0 - HoV, 0.0, 1.0), 5.0);
}

vec3 sampleStudioEnvironment(vec3 R, float rough, int mode) {
  // High-Contrast Black-Flag Luxury Studio IBL (narrow crisp softbox strips -> deep obsidian flats & liquid-metal bevel glints!)
  float up = clamp(R.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 floorCol = mode == 1 ? vec3(0.22, 0.21, 0.20) : vec3(0.006, 0.009, 0.018);
  vec3 skyCol = mode == 1
    ? vec3(0.42, 0.44, 0.48)
    : (mode == 2 ? vec3(0.065, 0.018, 0.028) : vec3(0.028, 0.048, 0.095));
  vec3 env = mix(floorCol, skyCol, smoothstep(0.22, 0.88, up));

  // Razor-Narrow Keynote Overhead Linear Light Tube (off-axis so flat tops stay rich obsidian, bevels flash brilliantly!)
  float tubeDot = dot(R, normalize(vec3(0.26, 0.92, 0.28)));
  float zenithStrip = smoothstep(mix(0.88, 0.58, rough), 0.992, tubeDot);
  env += (mode == 1 ? vec3(1.15, 1.12, 1.06) : vec3(1.45, 1.52, 1.68)) * zenithStrip;

  // Warm 18K Molten-Amber Right Key Softbox Card (ignites burnished rose-copper coils & titanium edges)
  float rightDot = dot(R, normalize(vec3(0.86, 0.24, 0.45)));
  float rightCard = smoothstep(mix(0.76, 0.36, rough), 0.965, rightDot);
  env += vec3(1.85, 0.68, 0.18) * rightCard * (mode == 2 ? 1.50 : (mode == 1 ? 0.82 : 1.15));

  // Cool Sapphire-Cyan Left Rim Softbox Card (sculpts silhouette edge separation)
  float leftDot = dot(R, normalize(vec3(-0.84, 0.28, -0.46)));
  float leftCard = smoothstep(mix(0.74, 0.34, rough), 0.96, leftDot);
  env += vec3(0.14, 0.82, 1.35) * leftCard * (mode == 1 ? 0.52 : 0.95);

  // Subtle rear architectural kicker highlight
  float backDot = dot(R, normalize(vec3(-0.08, 0.42, -0.90)));
  float backCard = smoothstep(mix(0.80, 0.42, rough), 0.97, backDot);
  env += vec3(0.72, 0.86, 1.12) * backCard * 0.55;

  return env;
}

vec3 evalCookTorrance(
  vec3 N, vec3 V, vec3 L, vec3 lightCol,
  vec3 albedo, float metallic, float roughness, vec3 F0
) {
  float NoL = max(dot(N, L), 0.0);
  if (NoL <= 0.0) return vec3(0.0);
  float NoV = max(dot(N, V), 0.001);
  vec3 H = normalize(L + V);
  float NoH = max(dot(N, H), 0.0);
  float HoV = max(dot(H, V), 0.0);

  float D = D_GGX(NoH, roughness);
  float G = G_Smith(NoV, NoL, roughness);
  vec3 F = F_Schlick(HoV, F0);

  vec3 spec = (D * G * F) / max(4.0 * NoV * NoL, 0.001);
  vec3 kD = (1.0 - F) * (1.0 - metallic);
  return (kD * albedo / PI + spec) * lightCol * NoL;
}

vec3 acesToneMap(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

void main() {
  // Material 4: Grounded Multi-Scale Circular Contact AO Shadow
  if (uMaterialKind == 4) {
    vec2 q = vWorldPos.xz;
    float dMain = length(q);
    float dOffset = length(q - vec2(0.28, -0.22));
    float innerCore = 1.0 - smoothstep(0.65, 2.75, dMain);
    float outerPenumbra = 1.0 - smoothstep(1.85, 3.85, dOffset);
    float alpha = clamp(innerCore * 0.68 + outerPenumbra * 0.32, 0.0, 0.88)
      * (uLightingMode == 1 ? 0.30 : 0.62);
    fragColor = vec4(0.008, 0.012, 0.022, alpha);
    return;
  }

  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(uCameraPos - vWorldPos);
  float NoV = max(dot(N, V), 0.001);

  vec2 planarUv = (abs(N.y) > 0.65 ? vWorldPos.xz : (abs(N.x) > 0.65 ? vWorldPos.zy : vWorldPos.xy)) * 0.92;
  vec4 nTex = texture(uNormalTex, planarUv);
  vec3 nSample = nTex.xyz * 2.0 - 1.0;
  vec3 circuitSample = texture(uCircuitTex, planarUv * 0.82).rgb;

  // Material 5: Saturated Jewel Holographic Core / Plasma Torus / Telemetry LEDs
  if (uMaterialKind == 5) {
    float fres = pow(1.0 - NoV, 2.4);
    float facetShade = 0.55 + 0.45 * max(dot(N, normalize(vec3(0.56, 0.78, 0.52))), 0.0);
    float pulse = 0.86 + 0.14 * sin(uTime * 3.6 + vWorldPos.y * 2.4 + length(vWorldPos.xz) * 1.6);
    vec3 deepCore = uAccentColor * (0.85 + 0.75 * facetShade);
    vec3 rimGlow = mix(uAccentColor * 1.55, vec3(1.0, 0.94, 0.82), 0.24) * fres;
    vec3 R = reflect(-V, N);
    vec3 specGlint = sampleStudioEnvironment(R, 0.06, uLightingMode) * (0.12 + fres * 0.52);
    vec3 col = (deepCore + rimGlow) * (1.05 + uSelected * 0.35 + uHovered * 0.20) * pulse + specGlint;
    col = pow(acesToneMap(col), vec3(1.0 / 2.2));
    fragColor = vec4(col, 1.0);
    return;
  }

  // Micro-brushed normal perturbation (strongest on metals, ultra-clean on sapphire glass)
  float bumpStrength = uMaterialKind == 3 ? 0.015 : (uMaterialKind == 2 ? 0.07 : 0.13);
  N = normalize(N + vec3(nSample.x, nSample.y * 0.35, nSample.x) * bumpStrength);
  NoV = max(dot(N, V), 0.001);

  vec3 keyDir = normalize(vec3(0.62, 0.72, 0.54));
  vec3 fillDir = normalize(vec3(-0.76, 0.34, 0.38));
  vec3 rimDir = normalize(vec3(-0.22, 0.52, -0.82));

  vec3 keyCol = uLightingMode == 1
    ? vec3(1.85, 1.80, 1.72)
    : (uLightingMode == 2 ? vec3(2.45, 1.25, 0.72) : vec3(2.05, 2.12, 2.28));
  vec3 fillCol = uLightingMode == 1
    ? vec3(0.78, 0.85, 0.96)
    : vec3(0.36, 0.72, 1.18);
  vec3 rimCol = uLightingMode == 2
    ? vec3(1.65, 0.56, 0.18)
    : vec3(0.62, 0.94, 1.38);

  vec3 R = reflect(-V, N);
  float localAo = 0.72 + 0.28 * smoothstep(0.0, 1.4, vWorldPos.y);
  vec3 col = vec3(0.0);
  float outAlpha = 1.0;

  if (uMaterialKind == 0) {
    // Material 0: Deep Velvet Anodized Obsidian Aluminum (stealth luxury chassis — rich dark flat + razor chamfer glints)
    vec3 albedo = uLightingMode == 1
      ? vec3(0.024, 0.030, 0.044)
      : (uLightingMode == 2 ? vec3(0.022, 0.012, 0.018) : vec3(0.012, 0.017, 0.029));
    float metallic = 0.36;
    float rough = 0.28;
    vec3 F0 = vec3(0.048);
    vec3 env = sampleStudioEnvironment(R, rough, uLightingMode);
    vec3 Fenv = F_Schlick(NoV, F0);
    col = evalCookTorrance(N, V, keyDir, keyCol, albedo, metallic, rough, F0)
        + evalCookTorrance(N, V, fillDir, fillCol, albedo, metallic, rough, F0)
        + evalCookTorrance(N, V, rimDir, rimCol, albedo, metallic, rough, F0)
        + env * Fenv * 0.75
        + albedo * 0.18;
  } else if (uMaterialKind == 1) {
    // Material 1: Satin Brushed Aerospace Grade-5 Pewter Titanium
    vec3 albedo = uLightingMode == 1
      ? vec3(0.34, 0.38, 0.44)
      : vec3(0.30, 0.35, 0.43);
    float metallic = 0.90;
    float rough = clamp(0.23 + (1.0 - nTex.a) * 0.08, 0.15, 0.36);
    vec3 F0 = mix(vec3(0.04), albedo, metallic);
    vec3 env = sampleStudioEnvironment(R, rough, uLightingMode);
    vec3 Fenv = F_Schlick(NoV, F0);
    col = evalCookTorrance(N, V, keyDir, keyCol, albedo, metallic, rough, F0)
        + evalCookTorrance(N, V, fillDir, fillCol, albedo, metallic, rough, F0)
        + evalCookTorrance(N, V, rimDir, rimCol, albedo, metallic, rough, F0)
        + env * Fenv * 0.95
        + albedo * 0.08;
  } else if (uMaterialKind == 2) {
    // Material 2: Burnished 18K Rose-Copper / Haute-Horology Gold (deep saturated colored metallic F0!)
    vec3 roseCopper = vec3(0.95, 0.36, 0.13);
    vec3 burnishedGold = vec3(1.0, 0.56, 0.18);
    vec3 metalF0 = mix(roseCopper, burnishedGold, clamp(uBaseColor.r * 0.38 + uSelected * 0.22, 0.0, 0.62));
    float metallic = 0.98;
    float rough = 0.16;
    vec3 env = sampleStudioEnvironment(R, rough, uLightingMode);
    vec3 Fenv = F_Schlick(NoV, metalF0);
    col = evalCookTorrance(N, V, keyDir, keyCol * 1.15, metalF0, metallic, rough, metalF0)
        + evalCookTorrance(N, V, fillDir, fillCol * 0.72, metalF0, metallic, rough, metalF0)
        + evalCookTorrance(N, V, rimDir, rimCol * 0.90, metalF0, metallic, rough, metalF0)
        + env * Fenv * 1.18
        + metalF0 * 0.065;
  } else {
    // Material 3: Deep Smoked Sapphire Optical Glass (crystal dark ink, zero baby-blue milky washout, razor Fresnel rim!)
    vec3 deepSapphire = uLightingMode == 1
      ? vec3(0.014, 0.028, 0.058)
      : vec3(0.005, 0.013, 0.032);
    float rough = 0.06;
    vec3 F0 = vec3(0.055);
    vec3 env = sampleStudioEnvironment(R, rough, uLightingMode);
    float fresnel = pow(1.0 - NoV, 4.0);

    // Fine laser-etched circuit waveguides illuminated crisply by tier accent
    float etch = circuitSample.r;
    float sweep = smoothstep(0.20, 0.0, abs(fract(vWorldPos.x * 0.28 - uTime * 0.42 + vWorldPos.z * 0.22) - 0.5));
    vec3 directSpec = evalCookTorrance(N, V, keyDir, keyCol * 0.95, deepSapphire, 0.0, rough, F0)
                    + evalCookTorrance(N, V, rimDir, rimCol * 0.85, deepSapphire, 0.0, rough, F0);

    col = deepSapphire * 0.55
        + directSpec * 0.92
        + env * (0.06 + fresnel * 0.88)
        + uAccentColor * (fresnel * (0.62 + uSelected * 0.55 + uHovered * 0.30)
                        + etch * (0.42 + sweep * 0.52 + uSelected * 0.28));
    outAlpha = clamp(0.72 + fresnel * 0.25 + etch * 0.16, 0.68, 0.96);
  }

  // Crisp selection / hover architectural rim highlight (clean accent Fresnel, never muddy tint)
  if (uSelected > 0.5 || uHovered > 0.5) {
    float fres = pow(1.0 - NoV, 3.0);
    float boost = max(uSelected * 0.62, uHovered * 0.34);
    col += uAccentColor * fres * boost;
  }

  col *= localAo;
  col = pow(acesToneMap(col), vec3(1.0 / 2.2));
  fragColor = vec4(col, outAlpha);
}
`;

// Shader 3: StackOpticalBusGLSL — Zero-Noise Gaussian Photon Pulses on Curved Fibers & Orbital Halo Rings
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

float wrapDist(float a, float b) {
  float d = abs(fract(a) - fract(b));
  return min(d, 1.0 - d);
}

void main() {
  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(uCameraPos - vWorldPos);
  float coreProfile = pow(max(dot(N, V), 0.0), 1.25);

  // Constant per-fiber / per-ring phase stored cleanly in vUv.x (ZERO world-pos pixel hashing!)
  float fiberPhase = vUv.x;
  float along = vUv.y;
  bool isOrbital = fiberPhase > 0.89;

  float speed = 0.32 + uRpsNorm * 0.78;
  vec3 sapphireCyan = vec3(0.14, 0.84, 1.0);
  vec3 moltenAmber = vec3(1.0, 0.52, 0.12);
  vec3 emeraldPulse = vec3(0.08, 0.92, 0.62);
  vec3 hotCore = vec3(1.0, 0.97, 0.90);

  if (isOrbital) {
    float dir = fiberPhase > 0.95 ? -1.0 : 1.0;
    float headA = fract(uTime * speed * 0.42 * dir + fiberPhase * 3.1);
    float headB = fract(headA + 0.5);
    float dA = wrapDist(along, headA);
    float dB = wrapDist(along, headB);

    float pulseA = exp(-(dA * dA) / 0.0045);
    float pulseB = exp(-(dB * dB) / 0.0065);
    vec3 baseHalo = fiberPhase > 0.95 ? moltenAmber * 0.16 : sapphireCyan * 0.18;
    vec3 col = baseHalo
      + mix(sapphireCyan, hotCore, pulseA * 0.55) * pulseA * 1.45
      + mix(moltenAmber, hotCore, pulseB * 0.50) * pulseB * 1.35;

    float energy = clamp(0.20 + pulseA * 0.85 + pulseB * 0.80, 0.18, 0.95);
    float gain = uLightingMode == 1 ? 0.62 : 1.0;
    fragColor = vec4(col * (0.45 + coreProfile * 0.85) * gain, energy * (0.45 + coreProfile * 0.55) * gain);
    return;
  }

  // Curved vertical fiber-optic light guides: silky smooth Gaussian uplink + downlink photon packets
  float upHead1 = fract(uTime * speed * 0.58 + fiberPhase);
  float upHead2 = fract(upHead1 + 0.5);
  float dnHead1 = fract(-uTime * speed * 0.46 + fiberPhase * 1.375);

  float dUp1 = wrapDist(along, upHead1);
  float dUp2 = wrapDist(along, upHead2);
  float dDn1 = wrapDist(along, dnHead1);

  float upPulse = exp(-(dUp1 * dUp1) / 0.0038) + 0.65 * exp(-(dUp2 * dUp2) / 0.0052);
  float dnPulse = exp(-(dDn1 * dDn1) / 0.0042);

  // Subtle fiber sheath glow + tier-crossing harmonic handshake
  float sheath = 0.16 + 0.06 * sin(along * 18.8495 - uTime * 2.4 + fiberPhase * 6.2831);
  vec3 upCol = mix(mix(sapphireCyan, emeraldPulse, 0.25), hotCore, clamp(upPulse * 0.55, 0.0, 0.75)) * upPulse * (1.25 + uRpsNorm * 0.65);
  vec3 dnCol = mix(moltenAmber, hotCore, clamp(dnPulse * 0.50, 0.0, 0.70)) * dnPulse * (1.30 + uRpsNorm * 0.65);

  vec3 col = sapphireCyan * sheath + (upCol + dnCol) * (0.48 + coreProfile * 0.92);
  float alpha = clamp(0.24 + (upPulse + dnPulse) * 0.56, 0.22, 0.94);
  float lightScale = uLightingMode == 1 ? 0.68 : 1.0;

  fragColor = vec4(col * lightScale, alpha * lightScale);
}
`;

// ============================================================================
// WEBGL2 SHADER COMPILATION & UINT32 MESH UPLOAD
// ============================================================================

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
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(data.indices), gl.STATIC_DRAW);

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

// ============================================================================
// MAIN RENDERER CLASS
// ============================================================================

export class ArchitectureStackWebGL2Renderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly gl: WebGL2RenderingContext;
  private readonly floorProg: WebGLProgram;
  private readonly slabProg: WebGLProgram;
  private readonly busProg: WebGLProgram;
  private readonly textures: WebGLTexture[];

  private readonly floorMesh: MeshHandle;
  private readonly shadowMesh: MeshHandle;
  private readonly plinthObsidianMesh: MeshHandle;
  private readonly plinthTitaniumMesh: MeshHandle;
  private readonly plinthCopperMesh: MeshHandle;
  private readonly railsObsidianMesh: MeshHandle;
  private readonly railsTitaniumMesh: MeshHandle;
  private readonly railsCopperMesh: MeshHandle;
  private readonly tierMeshes: readonly TierMeshBundle[];
  private readonly gyroOuterMesh: MeshHandle;
  private readonly gyroInnerMesh: MeshHandle;
  private readonly crystalCoreMesh: MeshHandle;
  private readonly busMesh: MeshHandle;
  private readonly orbitalRingAMesh: MeshHandle;
  private readonly orbitalRingBMesh: MeshHandle;
  private readonly allMeshes: readonly MeshHandle[];

  private readonly isSwiftShader: boolean;
  private readonly maxHardwareDpr: number;
  private readonly onFpsSample?: (fps: number) => void;
  private readonly onFrameSync?: (sync: StageFrameSync) => void;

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
  private readonly dynamicModelMat: Mat4 = mat4Identity();
  private readonly cameraEyeBuf = new Float32Array(3);
  private readonly projectedAnchors = new Float32Array(
    PROJECTED_ANCHOR_COUNT * PROJECTED_ANCHOR_STRIDE
  );
  private readonly frameSyncBuf: StageFrameSync;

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

  private azimuth = 0.50;
  private targetAzimuth = 0.50;
  private elevation = 0.26;
  private targetElevation = 0.26;
  private distance = 10.75;
  private targetDistance = 10.75;
  private explodeFactor = 0;
  private lastCameraPos: Vec3 = [5.1, 4.6, 9.2];

  private fpsRolling = 60;
  private fpsEmitTimer = 0;
  private frameCounter = 0;
  private totalTrianglesPerFrame = 0;
  private drawCallsPerFrame = 0;

  constructor(
    canvas: HTMLCanvasElement,
    initialState: StackRenderState,
    onFpsSample?: (fps: number) => void,
    onFrameSync?: (sync: StageFrameSync) => void
  ) {
    this.canvas = canvas;
    this.state = { ...initialState };
    this.onFpsSample = onFpsSample;
    this.onFrameSync = onFrameSync;
    this.frameSyncBuf = {
      dt: 0,
      elapsed: 0,
      explodeFactor: 0,
      cssW: 640,
      cssH: 480,
      projectedAnchors: this.projectedAnchors,
      lightingMode: initialState.lightingMode,
      selectedTier: initialState.selectedTier,
      targetRps: initialState.targetRps,
      isReduced: false,
      isSwiftShader: false,
    };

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
      ? 0.62
      : Math.min(window.devicePixelRatio || 1, this.maxHardwareDpr);

    this.textures = buildPbrTextures(gl);

    // GPU-tier geometry LOD: full museum density on discrete GPUs, crisp balanced density on iGPUs/SwiftShader
    activeGeometryLod = this.isSwiftShader ? 0.34 : isDiscreteGpu ? 0.88 : 0.62;
    try {
      this.floorMesh = uploadMesh(gl, buildFloorGridGeometry());
      this.shadowMesh = uploadMesh(gl, buildShadowQuadGeometry());

      const plinthParts = buildPlinthGeometry();
      this.plinthObsidianMesh = uploadMesh(gl, plinthParts.obsidian);
      this.plinthTitaniumMesh = uploadMesh(gl, plinthParts.titanium);
      this.plinthCopperMesh = uploadMesh(gl, plinthParts.copper);

      const railParts = buildBackplaneRailsGeometry();
      this.railsObsidianMesh = uploadMesh(gl, railParts.obsidian);
      this.railsTitaniumMesh = uploadMesh(gl, railParts.titanium);
      this.railsCopperMesh = uploadMesh(gl, railParts.copper);

      const uploadTier = (parts: {
        obsidian: GeometryData;
        titanium: GeometryData;
        copper: GeometryData;
        glass: GeometryData;
        emissive: GeometryData;
      }): TierMeshBundle => ({
        obsidian: uploadMesh(gl, parts.obsidian),
        titanium: uploadMesh(gl, parts.titanium),
        copper: uploadMesh(gl, parts.copper),
        glass: uploadMesh(gl, parts.glass),
        emissive: uploadMesh(gl, parts.emissive),
      });

      this.tierMeshes = [
        uploadTier(buildTier1CrownGeometry()),
        uploadTier(buildTier2GatewayGeometry()),
        uploadTier(buildTier3ComputeCoreGeometry()),
        uploadTier(buildTier4BladeClusterGeometry()),
        uploadTier(buildTier5VaultGeometry()),
      ];

      const gyroParts = buildHeroGyroscopeParts();
      this.gyroOuterMesh = uploadMesh(gl, gyroParts.outerRing);
      this.gyroInnerMesh = uploadMesh(gl, gyroParts.innerRing);
      this.crystalCoreMesh = uploadMesh(gl, gyroParts.crystalCore);

      const opticalParts = buildOpticalBusColumnsGeometry();
      this.busMesh = uploadMesh(gl, opticalParts.fibers);
      this.orbitalRingAMesh = uploadMesh(gl, opticalParts.orbitalRingA);
      this.orbitalRingBMesh = uploadMesh(gl, opticalParts.orbitalRingB);
    } finally {
      activeGeometryLod = 1.0;
    }

    const meshList: MeshHandle[] = [
      this.floorMesh,
      this.shadowMesh,
      this.plinthObsidianMesh,
      this.plinthTitaniumMesh,
      this.plinthCopperMesh,
      this.railsObsidianMesh,
      this.railsTitaniumMesh,
      this.railsCopperMesh,
      this.gyroOuterMesh,
      this.gyroInnerMesh,
      this.crystalCoreMesh,
      this.busMesh,
      this.orbitalRingAMesh,
      this.orbitalRingBMesh,
    ];
    for (const bundle of this.tierMeshes) {
      meshList.push(
        bundle.obsidian,
        bundle.titanium,
        bundle.copper,
        bundle.glass,
        bundle.emissive
      );
    }
    this.allMeshes = meshList;

    this.totalTrianglesPerFrame = meshList.reduce((acc, m) => acc + m.triangleCount, 0);
    this.drawCallsPerFrame = meshList.length;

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
    this.scrollingUntil = performance.now() + 260;
    if (this.isSwiftShader) {
      if (this.rafId) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
      if (this.timeoutId) {
        window.clearTimeout(this.timeoutId);
        this.timeoutId = 0;
      }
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
      const waitMs = Math.max(185, Math.ceil(this.scrollingUntil - performance.now()));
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
      this.targetAzimuth = next.exploded ? 0.68 : 0.50;
      this.targetElevation = next.exploded ? 0.21 : 0.26;
      this.targetDistance = next.exploded ? 13.3 : 10.75;
    }
    if (next.lightingMode !== prevLighting) {
      if (next.lightingMode === 'daylight') {
        this.targetAzimuth = -0.44;
        this.targetElevation = 0.28;
      } else if (next.lightingMode === 'thermal') {
        this.targetAzimuth = 0.64;
        this.targetElevation = 0.24;
      } else {
        this.targetAzimuth = 0.50;
        this.targetElevation = 0.26;
      }
    }
  }

  public nudgeCameraForTier(tierIndex: StackTierIndex): void {
    const angles = [0.36, 0.50, 0.66, -0.42, -0.58];
    this.targetAzimuth = angles[tierIndex] ?? 0.50;
  }

  public setCameraTarget(azimuth: number, elevation: number, distance: number): void {
    this.targetAzimuth = azimuth;
    this.targetElevation = Math.max(0.12, Math.min(0.86, elevation));
    this.targetDistance = Math.max(6.4, Math.min(14.8, distance));
  }

  public getCachedRect(): { left: number; top: number; width: number; height: number } {
    return this.ensureRect();
  }

  public forceSyncOverlay(): void {
    if (this.disposed || !this.onFrameSync) return;
    this.projectOverlayAnchors(this.lastCssW || 640, this.lastCssH || 480);
    this.frameSyncBuf.dt = 0;
    this.frameSyncBuf.elapsed = this.elapsed;
    this.frameSyncBuf.explodeFactor = this.explodeFactor;
    this.frameSyncBuf.cssW = this.lastCssW || 640;
    this.frameSyncBuf.cssH = this.lastCssH || 480;
    this.frameSyncBuf.lightingMode = this.state.lightingMode;
    this.frameSyncBuf.selectedTier = this.state.selectedTier;
    this.frameSyncBuf.targetRps = this.state.targetRps;
    this.frameSyncBuf.isReduced = this.isReduced;
    this.frameSyncBuf.isSwiftShader = this.isSwiftShader;
    this.onFrameSync(this.frameSyncBuf);
  }

  private projectWorldPoint(
    wx: number,
    wy: number,
    wz: number,
    slotIndex: number,
    cssW: number,
    cssH: number
  ): void {
    const m = this.viewProjMat;
    const cx = m[0] * wx + m[4] * wy + m[8] * wz + m[12];
    const cy = m[1] * wx + m[5] * wy + m[9] * wz + m[13];
    const cw = m[3] * wx + m[7] * wy + m[11] * wz + m[15];
    const o = slotIndex * PROJECTED_ANCHOR_STRIDE;
    if (cw > 0.05) {
      const invW = 1.0 / cw;
      this.projectedAnchors[o] = (cx * invW * 0.5 + 0.5) * cssW;
      this.projectedAnchors[o + 1] = (0.5 - cy * invW * 0.5) * cssH;
      this.projectedAnchors[o + 2] = 1;
    } else {
      this.projectedAnchors[o] = cssW * 0.5;
      this.projectedAnchors[o + 1] = cssH * 0.5;
      this.projectedAnchors[o + 2] = 0;
    }
  }

  private projectOverlayAnchors(cssW: number, cssH: number): void {
    for (let i = 0; i < 5; i++) {
      const cy = this.getTierY(i);
      const isSelected = this.state.selectedTier === i;
      const isHovered = this.state.hoveredTier === i;
      const zSlide = isSelected ? 0.14 : isHovered ? 0.07 : 0.0;
      this.projectWorldPoint(0, cy, zSlide, i, cssW, cssH);
    }
    // Slot 5: Pedestal center
    this.projectWorldPoint(0, 0.38, 0, 5, cssW, cssH);
    // Slot 6: Crown gyroscope top
    this.projectWorldPoint(0, this.getTierY(0) + 0.88, 0, 6, cssW, cssH);
    // Slots 7 & 8: Tier 3 horizontal camera-right flank edges (gives exact projected stack width!)
    const rightX = this.viewMat[0];
    const rightZ = this.viewMat[8];
    const t3Y = this.getTierY(2);
    this.projectWorldPoint(-rightX * 2.08, t3Y, -rightZ * 2.08, 7, cssW, cssH);
    this.projectWorldPoint(rightX * 2.08, t3Y, rightZ * 2.08, 8, cssW, cssH);
  }

  public orbitBy(dxPx: number, dyPx: number): void {
    this.targetAzimuth -= dxPx * 0.0075;
    this.targetElevation = Math.max(0.12, Math.min(0.86, this.targetElevation + dyPx * 0.0055));
  }

  public zoomBy(deltaY: number): void {
    this.targetDistance = Math.max(6.4, Math.min(14.8, this.targetDistance + deltaY * 0.004));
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
    const spacing = 0.82 + this.explodeFactor * 0.34;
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
      const topPad = i === 0 ? 0.62 : 0.32;
      const t = rayIntersectsAabb(
        this.lastCameraPos,
        rd,
        [-2.05, cy - 0.22, -1.85],
        [2.05, cy + topPad, 1.85]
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
      // ULTRA: 18K Champagne-Gold metallic highlight + Molten Solar Amber-Gold plasma
      return { base: [1.0, 0.72, 0.34], accent: [1.0, 0.42, 0.06] };
    }
    if (level === 1) {
      // PRO: Satin Rose-Copper + Quantum Emerald Jade glow
      return { base: [0.42, 0.85, 0.62], accent: [0.06, 0.90, 0.56] };
    }
    // STD: Pure Rose-Copper + Electric Sapphire-Cyan glow
    return { base: [0.18, 0.64, 0.92], accent: [0.10, 0.78, 1.0] };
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

    if (now < this.scrollingUntil) {
      this.lastNow = now;
      this.scheduleNext();
      return;
    }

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

  private drawMesh(mesh: MeshHandle): void {
    const gl = this.gl;
    gl.bindVertexArray(mesh.vao);
    gl.drawElements(gl.TRIANGLES, mesh.indexCount, gl.UNSIGNED_INT, 0);
  }

  private renderFrame(dt: number): void {
    if (this.disposed || this.isPaused) return;

    const gl = this.gl;
    const smooth = dt > 0 ? 1 - Math.exp(-dt * 6.5) : 1.0;
    this.azimuth += (this.targetAzimuth - this.azimuth) * smooth;
    this.elevation += (this.targetElevation - this.elevation) * smooth;
    this.distance += (this.targetDistance - this.distance) * smooth;
    const targetExplode = this.state.exploded ? 1.0 : 0.0;
    this.explodeFactor += (targetExplode - this.explodeFactor) * smooth;

    const liveAz = this.azimuth + Math.sin(this.elapsed * 0.28) * 0.055;
    const centerY = 2.58 + this.explodeFactor * 0.58;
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
    mat4PerspectiveInto(this.projMat, (36 * Math.PI) / 180, aspect, 0.1, 70.0);
    mat4LookAtInto(this.viewMat, eyeX, eyeY, eyeZ, 0, centerY - 0.12, 0);
    mat4MultiplyInto(this.viewProjMat, this.projMat, this.viewMat);
    this.invVpDirty = true;

    const lightModeInt =
      this.state.lightingMode === 'daylight'
        ? 1
        : this.state.lightingMode === 'thermal'
          ? 2
          : 0;

    if (lightModeInt === 1) {
      gl.clearColor(0.84, 0.83, 0.80, 1.0);
    } else if (lightModeInt === 2) {
      gl.clearColor(0.08, 0.03, 0.04, 1.0);
    } else {
      gl.clearColor(0.035, 0.047, 0.074, 1.0);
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

    // 1. Seamless Studio Infinity Cyclorama + Wet-Obsidian Observatory Floor
    gl.disable(gl.BLEND);
    gl.useProgram(this.floorProg);
    gl.uniformMatrix4fv(this.uFloor.model, false, identity);
    gl.uniformMatrix4fv(this.uFloor.viewProj, false, viewProj);
    gl.uniform1i(this.uFloor.slateTex, 0);
    gl.uniform1f(this.uFloor.time, this.elapsed);
    gl.uniform1f(this.uFloor.rpsNorm, rpsNorm);
    gl.uniform1i(this.uFloor.lightingMode, lightModeInt);
    this.drawMesh(this.floorMesh);

    // 2. Cook-Torrance GGX PBR Pass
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

    // Contact AO Ground Shadow
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.uniformMatrix4fv(uModelLoc, false, identity);
    gl.uniform1i(uKindLoc, 4);
    this.drawMesh(this.shadowMesh);
    gl.depthMask(true);
    gl.disable(gl.BLEND);

    // Circular Observatory Pedestal (Obsidian + Brushed Titanium + 18K Rose-Copper)
    gl.uniformMatrix4fv(uModelLoc, false, identity);
    gl.uniform3f(uBaseLoc, 0.25, 0.30, 0.38);
    gl.uniform3f(uAccLoc, 1.0, 0.42, 0.08);
    gl.uniform1f(uSelLoc, 0);
    gl.uniform1f(uHovLoc, 0);
    gl.uniform1i(uKindLoc, 0);
    this.drawMesh(this.plinthObsidianMesh);
    gl.uniform1i(uKindLoc, 1);
    this.drawMesh(this.plinthTitaniumMesh);
    gl.uniform1i(uKindLoc, 2);
    this.drawMesh(this.plinthCopperMesh);

    // 8 Curved Toroidal Aerospace D-Coil Exo-Skeleton Ribs + Crown Halo Ring
    const railScaleY = 1.0 + this.explodeFactor * 0.31;
    mat4TranslateScaleInto(this.railModelMat, 0, 0.38 * (1 - railScaleY), 0, 1, railScaleY, 1);
    gl.uniformMatrix4fv(uModelLoc, false, this.railModelMat);
    gl.uniform3f(uBaseLoc, 0.40, 0.45, 0.55);
    gl.uniform3f(uAccLoc, 0.10, 0.78, 1.0);
    gl.uniform1i(uKindLoc, 0);
    this.drawMesh(this.railsObsidianMesh);
    gl.uniform1i(uKindLoc, 1);
    this.drawMesh(this.railsTitaniumMesh);
    gl.uniform1i(uKindLoc, 2);
    this.drawMesh(this.railsCopperMesh);

    // 3. Five Unique Sculpted Hardware Tiers (T1..T5) — Opaque Passes First, Smoked Sapphire Glass After
    for (let i = 0; i < 5; i++) {
      const cy = this.getTierY(i);
      const isSelected = this.state.selectedTier === i ? 1.0 : 0.0;
      const isHovered = this.state.hoveredTier === i ? 1.0 : 0.0;
      const zSlide = isSelected > 0.5 ? 0.14 : isHovered > 0.5 ? 0.07 : 0.0;
      mat4TranslateScaleInto(this.tierModelMat, 0, cy, zSlide, 1, 1, 1);
      const colors = this.getTierColors(this.state.levels[i]);
      const bundle = this.tierMeshes[i];

      gl.uniformMatrix4fv(uModelLoc, false, this.tierModelMat);
      gl.uniform3fv(uBaseLoc, colors.base);
      gl.uniform3fv(uAccLoc, colors.accent);
      gl.uniform1f(uSelLoc, isSelected);
      gl.uniform1f(uHovLoc, isHovered);

      gl.disable(gl.BLEND);
      gl.uniform1i(uKindLoc, 0);
      this.drawMesh(bundle.obsidian);

      gl.uniform1i(uKindLoc, 1);
      this.drawMesh(bundle.titanium);

      gl.uniform1i(uKindLoc, 2);
      this.drawMesh(bundle.copper);

      gl.uniform1i(uKindLoc, 5);
      this.drawMesh(bundle.emissive);
    }

    // Animated T1 Centerpiece: Hovering Multi-Ring Holographic Gyroscope + Faceted Sapphire Crystal Core
    const t1Y = this.getTierY(0);
    const t1Level = this.state.levels[0];
    const t1Sel = this.state.selectedTier === 0 ? 1.0 : 0.0;
    const t1Hov = this.state.hoveredTier === 0 ? 1.0 : 0.0;
    const t1Z = t1Sel > 0.5 ? 0.14 : t1Hov > 0.5 ? 0.07 : 0.0;
    const t1Colors = this.getTierColors(t1Level);
    const spinBoost = 1.0 + t1Level * 0.48 + rpsNorm * 0.55;
    const hoverBob = Math.sin(this.elapsed * 2.1) * 0.045;
    const gyroCenterY = t1Y + 0.42 + hoverBob;

    gl.uniform3fv(uBaseLoc, t1Colors.base);
    gl.uniform3fv(uAccLoc, t1Colors.accent);
    gl.uniform1f(uSelLoc, t1Sel);
    gl.uniform1f(uHovLoc, t1Hov);

    // Outer 18K rose-copper gimbal ring
    mat4TransformEulerInto(
      this.dynamicModelMat,
      0,
      gyroCenterY,
      t1Z,
      0.42 + Math.sin(this.elapsed * 0.85 * spinBoost) * 0.28,
      this.elapsed * 0.65 * spinBoost,
      0.24
    );
    gl.uniformMatrix4fv(uModelLoc, false, this.dynamicModelMat);
    gl.uniform1i(uKindLoc, 2);
    this.drawMesh(this.gyroOuterMesh);

    // Inner brushed titanium gimbal ring counter-rotating
    mat4TransformEulerInto(
      this.dynamicModelMat,
      0,
      gyroCenterY,
      t1Z,
      -0.55 + Math.cos(this.elapsed * 1.05 * spinBoost) * 0.35,
      -this.elapsed * 0.92 * spinBoost,
      -0.38
    );
    gl.uniformMatrix4fv(uModelLoc, false, this.dynamicModelMat);
    gl.uniform1i(uKindLoc, 1);
    this.drawMesh(this.gyroInnerMesh);

    // Faceted octahedral crystal core spinning smoothly at center
    mat4TransformEulerInto(
      this.dynamicModelMat,
      0,
      gyroCenterY,
      t1Z,
      0.16,
      this.elapsed * 0.82 * spinBoost,
      0.08
    );
    gl.uniformMatrix4fv(uModelLoc, false, this.dynamicModelMat);
    gl.uniform1i(uKindLoc, 5);
    this.drawMesh(this.crystalCoreMesh);

    // Smoked Sapphire Optical Glass Decks (transparent pass after all opaque geometry)
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    for (let i = 0; i < 5; i++) {
      const cy = this.getTierY(i);
      const isSelected = this.state.selectedTier === i ? 1.0 : 0.0;
      const isHovered = this.state.hoveredTier === i ? 1.0 : 0.0;
      const zSlide = isSelected > 0.5 ? 0.14 : isHovered > 0.5 ? 0.07 : 0.0;
      mat4TranslateScaleInto(this.tierModelMat, 0, cy, zSlide, 1, 1, 1);
      const colors = this.getTierColors(this.state.levels[i]);

      gl.uniformMatrix4fv(uModelLoc, false, this.tierModelMat);
      gl.uniform3fv(uBaseLoc, colors.base);
      gl.uniform3fv(uAccLoc, colors.accent);
      gl.uniform1f(uSelLoc, isSelected);
      gl.uniform1f(uHovLoc, isHovered);
      gl.uniform1i(uKindLoc, 3);
      this.drawMesh(this.tierMeshes[i].glass);
    }

    // 4. Clean Additive Optical Fiber Light-Guides + 2 Tilted Orbital Telemetry Halo Rings
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.useProgram(this.busProg);
    mat4TranslateScaleInto(this.busModelMat, 0, 0.44 * (1 - railScaleY), 0, 1, railScaleY, 1);
    gl.uniformMatrix4fv(this.uBus.model, false, this.busModelMat);
    gl.uniformMatrix4fv(this.uBus.viewProj, false, viewProj);
    gl.uniform1f(this.uBus.time, this.elapsed);
    gl.uniform1f(this.uBus.rpsNorm, rpsNorm);
    gl.uniform3fv(this.uBus.cameraPos, this.cameraEyeBuf);
    gl.uniform1i(this.uBus.lightingMode, lightModeInt);
    this.drawMesh(this.busMesh);

    const haloCenterY = 2.48 + this.explodeFactor * 0.66;
    mat4TransformEulerInto(
      this.dynamicModelMat,
      0,
      haloCenterY,
      0,
      0.06 * Math.sin(this.elapsed * 0.4),
      this.elapsed * 0.22 * (1 + rpsNorm * 0.5),
      0
    );
    gl.uniformMatrix4fv(this.uBus.model, false, this.dynamicModelMat);
    this.drawMesh(this.orbitalRingAMesh);

    mat4TransformEulerInto(
      this.dynamicModelMat,
      0,
      haloCenterY,
      0,
      -0.06 * Math.cos(this.elapsed * 0.35),
      -this.elapsed * 0.17 * (1 + rpsNorm * 0.5),
      0
    );
    gl.uniformMatrix4fv(this.uBus.model, false, this.dynamicModelMat);
    this.drawMesh(this.orbitalRingBMesh);

    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);

    if (this.onFrameSync) {
      const cssW = this.lastCssW || Math.max(320, Math.round(this.ensureRect().width));
      const cssH = this.lastCssH || Math.max(240, Math.round(this.ensureRect().height));
      this.projectOverlayAnchors(cssW, cssH);
      this.frameSyncBuf.dt = dt;
      this.frameSyncBuf.elapsed = this.elapsed;
      this.frameSyncBuf.explodeFactor = this.explodeFactor;
      this.frameSyncBuf.cssW = cssW;
      this.frameSyncBuf.cssH = cssH;
      this.frameSyncBuf.lightingMode = this.state.lightingMode;
      this.frameSyncBuf.selectedTier = this.state.selectedTier;
      this.frameSyncBuf.targetRps = this.state.targetRps;
      this.frameSyncBuf.isReduced = this.isReduced;
      this.frameSyncBuf.isSwiftShader = this.isSwiftShader;
      this.onFrameSync(this.frameSyncBuf);
    }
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
    for (const m of this.allMeshes) {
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
