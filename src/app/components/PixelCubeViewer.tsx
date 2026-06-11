import { useRef, useEffect, useImperativeHandle, forwardRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

// ─── Per-face canvas texture — 3×3 sub-cells, each independently paintable ────

const TOTAL    = 18; // canvas px
const CELL     = 6;  // TOTAL / 3 — one sub-cell

// Redraw the full face canvas from its 9-cell colour array, then overlay the grid
function redrawFace(painter: FacePainter) {
  const ctx = painter.canvas.getContext("2d")!;

  // Fill each sub-cell
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      ctx.fillStyle = painter.cells[row * 3 + col];
      ctx.fillRect(col * CELL, row * CELL, CELL, CELL);
    }
  }

  // Sub-grid: faint cyan lines every 2px (skip the main grid positions)
  ctx.fillStyle = "rgba(160,220,255,0.18)";
  for (let i = 2; i < TOTAL; i += 2) {
    if (i === 6 || i === 12) continue;
    ctx.fillRect(i, 0, 1, TOTAL);
    ctx.fillRect(0, i, TOTAL, 1);
  }

  // Main 3×3 grid: crisp cyan lines
  ctx.fillStyle = "rgba(140,210,255,0.72)";
  ctx.fillRect(6, 0, 1, TOTAL);
  ctx.fillRect(12, 0, 1, TOTAL);
  ctx.fillRect(0, 6, TOTAL, 1);
  ctx.fillRect(0, 12, TOTAL, 1);

  painter.texture.needsUpdate = true;
}

function makeCanvasTexture(color: string): { canvas: HTMLCanvasElement; texture: THREE.CanvasTexture; cells: string[] } {
  const canvas = document.createElement("canvas");
  canvas.width  = TOTAL;
  canvas.height = TOTAL;
  const cells = Array<string>(9).fill(color);
  // draw initial state directly (painter doesn't exist yet)
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, TOTAL, TOTAL);
  ctx.fillStyle = "rgba(160,220,255,0.18)";
  for (let i = 2; i < TOTAL; i += 2) {
    if (i === 6 || i === 12) continue;
    ctx.fillRect(i, 0, 1, TOTAL);
    ctx.fillRect(0, i, TOTAL, 1);
  }
  ctx.fillStyle = "rgba(140,210,255,0.72)";
  ctx.fillRect(6, 0, 1, TOTAL);
  ctx.fillRect(12, 0, 1, TOTAL);
  ctx.fillRect(0, 6, TOTAL, 1);
  ctx.fillRect(0, 12, TOTAL, 1);
  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  return { canvas, texture, cells };
}

// ─── Blueprint face colors ─────────────────────────────────────────────────────
// BoxGeometry face order: +X (R), -X (L), +Y (U), -Y (D), +Z (F), -Z (B)
const COLORS = ["#0e4d7a", "#0a3a5e", "#1a6fa8", "#0c3f66", "#0d5c8a", "#082d52"];

// Local normals per material index (BoxGeometry face order)
const FACE_NORMALS_LOCAL = [
  new THREE.Vector3(1, 0, 0),
  new THREE.Vector3(-1, 0, 0),
  new THREE.Vector3(0, 1, 0),
  new THREE.Vector3(0, -1, 0),
  new THREE.Vector3(0, 0, 1),
  new THREE.Vector3(0, 0, -1),
];

// ─── Cubie ────────────────────────────────────────────────────────────────────

interface FacePainter {
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
  mat: THREE.MeshStandardMaterial;
  cells: string[];       // 9 sub-cell colours (row-major: row*3+col)
  originalColor: string; // blueprint colour, used by eraser
}

interface Cubie {
  mesh: THREE.Mesh;
  logicalPos: THREE.Vector3;
  painters: (FacePainter | null)[]; // index 0‑5; null = inner dark face
}

function buildCubie(x: number, y: number, z: number): Cubie {
  const outerFlags = [x === 1, x === -1, y === 1, y === -1, z === 1, z === -1];

  const painters: (FacePainter | null)[] = outerFlags.map((isOuter, i) => {
    if (!isOuter) return null;
    const color = COLORS[i];
    const { canvas, texture, cells } = makeCanvasTexture(color);
    const mat = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.6, metalness: 0.1 });
    return { canvas, texture, mat, cells, originalColor: color };
  });

  const mats: THREE.MeshStandardMaterial[] = painters.map(
    (p) => p?.mat ?? new THREE.MeshStandardMaterial({ color: "#040d1a", roughness: 0.9 })
  );

  const geo = new THREE.BoxGeometry(0.93, 0.93, 0.93);
  const mesh = new THREE.Mesh(geo, mats);
  mesh.position.set(x, y, z);

  return { mesh, logicalPos: new THREE.Vector3(x, y, z), painters };
}

function spawnCubies(parent: THREE.Group): Cubie[] {
  const cubies: Cubie[] = [];
  for (let x = -1; x <= 1; x++)
    for (let y = -1; y <= 1; y++)
      for (let z = -1; z <= 1; z++) {
        const c = buildCubie(x, y, z);
        parent.add(c.mesh);
        cubies.push(c);
      }
  return cubies;
}

// Paint a single sub-cell (0-8) and refresh the texture
function paintCell(painter: FacePainter, cellIdx: number, color: string) {
  painter.cells[cellIdx] = color;
  redrawFace(painter);
}

// Paint every sub-cell of a face (used by Fill and whole-face erase)
function fillFace(painter: FacePainter, color: string) {
  painter.cells.fill(color);
  redrawFace(painter);
}

// UV → sub-cell index (row-major).  Three.js UVs: u=left→right, v=bottom→top.
function uvToCellIdx(uv: THREE.Vector2): number {
  const col = Math.min(2, Math.floor(uv.x * 3));
  const row = Math.min(2, Math.floor((1 - uv.y) * 3));
  return row * 3 + col;
}

// Find which material index of a cubie faces closest to a given world-space direction
function getFacingMaterialIndex(cubie: Cubie, worldNormal: THREE.Vector3): number {
  let best = -Infinity;
  let bestIdx = 0;
  FACE_NORMALS_LOCAL.forEach((local, i) => {
    const w = local.clone().transformDirection(cubie.mesh.matrixWorld);
    const dot = w.dot(worldNormal);
    if (dot > best) { best = dot; bestIdx = i; }
  });
  return bestIdx;
}

// ─── Internal core anatomy ────────────────────────────────────────────────────

function buildCore(): THREE.Group {
  const group = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: "#2a2a3a", roughness: 0.25, metalness: 0.85 });
  const capMat   = new THREE.MeshStandardMaterial({ color: "#3a4060", roughness: 0.3,  metalness: 0.8  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: "#1a8aaa", roughness: 0.4, metalness: 0.6,
    emissive: new THREE.Color("#0a4a5a"), emissiveIntensity: 0.4,
  });

  group.add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 20), metalMat));

  const axes: ("x" | "y" | "z")[] = ["x", "y", "z"];
  axes.forEach((axis) => {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.5, 12), accentMat);
    if (axis === "x") rod.rotation.z = Math.PI / 2;
    if (axis === "z") rod.rotation.x = Math.PI / 2;
    group.add(rod);
  });

  const dirs: [number, number, number][] = [
    [1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],
  ];
  dirs.forEach(([dx, dy, dz]) => {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.25, 10), metalMat);
    arm.position.set(dx * 0.625, dy * 0.625, dz * 0.625);
    if (dx !== 0) arm.rotation.z = Math.PI / 2;
    if (dz !== 0) arm.rotation.x = Math.PI / 2;
    group.add(arm);

    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 12), capMat);
    knob.position.set(dx * 0.78, dy * 0.78, dz * 0.78);
    group.add(knob);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.022, 8, 16), metalMat);
    collar.position.set(dx * 0.69, dy * 0.69, dz * 0.69);
    if (dx !== 0) collar.rotation.y = Math.PI / 2;
    if (dz !== 0) collar.rotation.x = Math.PI / 2;
    group.add(collar);
  });

  const corners: [number, number, number][] = [
    [1,1,1],[-1,1,1],[1,-1,1],[-1,-1,1],
    [1,1,-1],[-1,1,-1],[1,-1,-1],[-1,-1,-1],
  ];
  corners.forEach(([cx, cy, cz]) => {
    const bracket = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), metalMat);
    bracket.position.set(cx * 0.35, cy * 0.35, cz * 0.35);
    group.add(bracket);

    [[cx,0,0],[0,cy,0],[0,0,cz]].forEach(([ex, ey, ez]) => {
      const from = new THREE.Vector3(cx * 0.35, cy * 0.35, cz * 0.35);
      const to   = new THREE.Vector3(ex * 0.55, ey * 0.55, ez * 0.55);
      const len  = from.distanceTo(to);
      const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, len, 6), metalMat);
      twig.position.copy(from.clone().add(to).multiplyScalar(0.5));
      twig.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
      group.add(twig);
    });
  });

  group.visible = false;
  return group;
}

// ─── Face selection ───────────────────────────────────────────────────────────

export type FaceName = "U" | "E" | "D" | "L" | "M" | "R" | "F" | "S" | "B";

export const FACE_INFO: Record<FaceName, { axis: "x"|"y"|"z"; layer: number; color: string; label: string; key: number }> = {
  U: { axis: "y", layer:  1, color: "#7dd4fc", label: "Up",             key: 1 },
  E: { axis: "y", layer:  0, color: "#38bdf8", label: "Middle Horiz.",  key: 2 },
  D: { axis: "y", layer: -1, color: "#0ea5e9", label: "Down",           key: 3 },
  L: { axis: "x", layer: -1, color: "#67e8f9", label: "Left",           key: 4 },
  M: { axis: "x", layer:  0, color: "#22d3ee", label: "Middle Vert.",   key: 5 },
  R: { axis: "x", layer:  1, color: "#06b6d4", label: "Right",          key: 6 },
  F: { axis: "z", layer:  1, color: "#93c5fd", label: "Front",          key: 7 },
  S: { axis: "z", layer:  0, color: "#60a5fa", label: "Middle Standing",key: 8 },
  B: { axis: "z", layer: -1, color: "#3b82f6", label: "Back",           key: 9 },
};

export const FACE_GROUPS: { title: string; faces: FaceName[] }[] = [
  { title: "Horizontal",   faces: ["U", "E", "D"] },
  { title: "Left · Right", faces: ["L", "M", "R"] },
  { title: "Front · Back", faces: ["F", "S", "B"] },
];

export const FACE_ORDER: FaceName[] = ["U", "E", "D", "L", "M", "R", "F", "S", "B"];

function hitToFace(n: THREE.Vector3, logicalPos: THREE.Vector3): FaceName {
  const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
  if (ay >= ax && ay >= az) {
    const l = Math.round(logicalPos.y);
    return l === 1 ? "U" : l === -1 ? "D" : "E";
  }
  if (az >= ax && az >= ay) {
    const l = Math.round(logicalPos.z);
    return l === 1 ? "F" : l === -1 ? "B" : "S";
  }
  const l = Math.round(logicalPos.x);
  return l === 1 ? "R" : l === -1 ? "L" : "M";
}

function setLayerEmissive(cubies: Cubie[], axis: "x"|"y"|"z", layer: number, emissive: THREE.Color | null) {
  cubies.forEach((c) => {
    if (Math.abs(c.logicalPos[axis] - layer) > 0.4) return;
    (c.mesh.material as THREE.MeshStandardMaterial[]).forEach((m) => {
      m.emissive = emissive ?? new THREE.Color(0x000000);
      m.emissiveIntensity = emissive ? 0.25 : 0;
    });
  });
}

// ─── Move system ──────────────────────────────────────────────────────────────

type Axis = "x" | "y" | "z";
interface Move { axis: Axis; layer: number; dir: 1 | -1 }

const MOVES: Record<string, Move> = {
  "U":  { axis: "y", layer:  1, dir:  1 }, "U'": { axis: "y", layer:  1, dir: -1 },
  "E":  { axis: "y", layer:  0, dir: -1 }, "E'": { axis: "y", layer:  0, dir:  1 },
  "D":  { axis: "y", layer: -1, dir: -1 }, "D'": { axis: "y", layer: -1, dir:  1 },
  "L":  { axis: "x", layer: -1, dir: -1 }, "L'": { axis: "x", layer: -1, dir:  1 },
  "M":  { axis: "x", layer:  0, dir: -1 }, "M'": { axis: "x", layer:  0, dir:  1 },
  "R":  { axis: "x", layer:  1, dir:  1 }, "R'": { axis: "x", layer:  1, dir: -1 },
  "F":  { axis: "z", layer:  1, dir:  1 }, "F'": { axis: "z", layer:  1, dir: -1 },
  "S":  { axis: "z", layer:  0, dir:  1 }, "S'": { axis: "z", layer:  0, dir: -1 },
  "B":  { axis: "z", layer: -1, dir: -1 }, "B'": { axis: "z", layer: -1, dir:  1 },
};
const ALL_MOVE_KEYS = Object.keys(MOVES);
const DURATION = 280;

function ease(t: number) { return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t; }
function easeInOut(t: number) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

// ─── Engine ───────────────────────────────────────────────────────────────────

class RubiksEngine {
  cubies: Cubie[];
  private root: THREE.Group;
  private queue: Move[] = [];
  private pivot: THREE.Group | null = null;
  private active: Cubie[] = [];
  private currentMove: Move | null = null;
  private startTime = 0;
  isAnimating = false;

  constructor(root: THREE.Group) {
    this.root = root;
    this.cubies = spawnCubies(root);
  }

  reset() {
    this.cubies.forEach((c) => this.root.remove(c.mesh));
    if (this.pivot) { this.root.remove(this.pivot); this.pivot = null; }
    this.queue = [];
    this.currentMove = null;
    this.active = [];
    this.isAnimating = false;
    this.cubies = spawnCubies(this.root);
  }

  push(name: string) { const m = MOVES[name]; if (m) this.queue.push(m); }

  scramble() {
    for (let i = 0; i < 20; i++)
      this.queue.push(MOVES[ALL_MOVE_KEYS[Math.floor(Math.random() * ALL_MOVE_KEYS.length)]]);
  }

  tick() {
    if (!this.currentMove) {
      if (this.queue.length === 0) { this.isAnimating = false; return; }
      this.isAnimating = true;
      this.currentMove = this.queue.shift()!;
      this.startTime = performance.now();
      const { axis, layer } = this.currentMove;
      this.active = this.cubies.filter((c) => Math.abs(c.logicalPos[axis] - layer) < 0.4);
      this.pivot = new THREE.Group();
      this.root.add(this.pivot);
      this.active.forEach((c) => { this.root.remove(c.mesh); this.pivot!.add(c.mesh); });
      return;
    }
    const t = Math.min((performance.now() - this.startTime) / DURATION, 1);
    const angle = (Math.PI / 2) * this.currentMove.dir * ease(t);
    if (this.pivot) {
      this.pivot.rotation.set(0, 0, 0);
      this.pivot.rotation[this.currentMove.axis] = angle;
    }
    if (t >= 1) this.finish();
  }

  private finish() {
    if (!this.pivot || !this.currentMove) return;
    const angle = (Math.PI / 2) * this.currentMove.dir;
    this.pivot.rotation.set(0, 0, 0);
    this.pivot.rotation[this.currentMove.axis] = angle;
    this.pivot.updateMatrixWorld(true);

    this.active.forEach((c) => {
      c.mesh.applyMatrix4(this.pivot!.matrixWorld);
      this.pivot!.remove(c.mesh);
      this.root.add(c.mesh);
      const p = c.mesh.position;
      p.set(Math.round(p.x), Math.round(p.y), Math.round(p.z));
      c.logicalPos.copy(p);
      const snap = Math.PI / 2;
      const e = new THREE.Euler().setFromQuaternion(c.mesh.quaternion, "XYZ");
      e.x = Math.round(e.x / snap) * snap;
      e.y = Math.round(e.y / snap) * snap;
      e.z = Math.round(e.z / snap) * snap;
      c.mesh.quaternion.setFromEuler(e);
    });

    this.root.remove(this.pivot);
    this.pivot = null;
    this.currentMove = null;
    this.active = [];
  }
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface PaintMode {
  tool: "brush" | "eraser" | "fill" | "colorpicker";
  color: string;
}

const TOOL_CURSORS: Record<string, string> = {
  brush: "crosshair",
  eraser: "cell",
  fill: "copy",
  colorpicker: "zoom-in",
};

export interface PixelCubeHandle {
  pushMove(name: string): void;
  scramble(): void;
  reset(): void;
  highlightFace(face: FaceName | null): void;
  showAnatomy(show: boolean): void;
  setPaintMode(mode: PaintMode | null): void;
  setOnColorPick(cb: ((color: string) => void) | null): void;
}

interface Props {
  autoSpin: boolean;
  spinSpeed: number;
  resetCamera: number;
  onFaceSelect: (face: FaceName | null) => void;
}

// ─── Component ────────────────────────────────────────────────────────────────

export const PixelCubeViewer = forwardRef<PixelCubeHandle, Props>(
  function PixelCubeViewer({ autoSpin, spinSpeed, resetCamera, onFaceSelect }, ref) {
    const mountRef      = useRef<HTMLDivElement>(null);
    const autoSpinRef   = useRef(autoSpin);
    const spinSpeedRef  = useRef(spinSpeed);
    const controlsRef   = useRef<OrbitControls | null>(null);
    const engineRef     = useRef<RubiksEngine | null>(null);
    const cubeGroupRef  = useRef<THREE.Group | null>(null);
    const selectedFaceRef = useRef<FaceName | null>(null);
    const onFaceSelectRef = useRef(onFaceSelect);
    const applyHighlightRef = useRef<((face: FaceName | null) => void) | null>(null);

    // Paint mode
    const paintModeRef    = useRef<PaintMode | null>(null);
    const onColorPickRef  = useRef<((color: string) => void) | null>(null);

    // Anatomy
    const anatomyProgressRef = useRef(0);
    const anatomyTargetRef   = useRef(0);
    const anatomyActiveRef   = useRef(false);
    const coreGroupRef       = useRef<THREE.Group | null>(null);

    useEffect(() => { autoSpinRef.current = autoSpin; }, [autoSpin]);
    useEffect(() => { spinSpeedRef.current = spinSpeed; }, [spinSpeed]);
    useEffect(() => { onFaceSelectRef.current = onFaceSelect; }, [onFaceSelect]);
    useEffect(() => { controlsRef.current?.reset(); }, [resetCamera]);

    const applyHighlight = (face: FaceName | null) => {
      const engine = engineRef.current;
      if (!engine) return;
      if (selectedFaceRef.current) {
        const prev = FACE_INFO[selectedFaceRef.current];
        setLayerEmissive(engine.cubies, prev.axis, prev.layer, null);
      }
      selectedFaceRef.current = face;
      if (face) {
        const info = FACE_INFO[face];
        setLayerEmissive(engine.cubies, info.axis, info.layer, new THREE.Color(info.color));
      }
    };
    applyHighlightRef.current = applyHighlight;

    useImperativeHandle(ref, () => ({
      pushMove: (name) => { if (!anatomyActiveRef.current) engineRef.current?.push(name); },
      scramble: () => { if (!anatomyActiveRef.current) engineRef.current?.scramble(); },
      highlightFace: applyHighlight,
      reset: () => {
        applyHighlight(null);
        onFaceSelectRef.current(null);
        engineRef.current?.reset();
      },
      showAnatomy: (show) => {
        anatomyActiveRef.current = show;
        anatomyTargetRef.current = show ? 1 : 0;
        if (show) {
          applyHighlightRef.current?.(null);
          onFaceSelectRef.current(null);
          engineRef.current?.reset();
        }
      },
      setPaintMode: (mode) => {
        paintModeRef.current = mode;
        const mount = mountRef.current;
        if (mount) {
          mount.style.cursor = mode ? (TOOL_CURSORS[mode.tool] ?? "crosshair") : "grab";
        }
      },
      setOnColorPick: (cb) => { onColorPickRef.current = cb; },
    }));

    useEffect(() => {
      const mount = mountRef.current;
      if (!mount) return;

      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(mount.clientWidth, mount.clientHeight);
      renderer.setClearColor(0x060e1a, 1);
      mount.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x060e1a);

      const camera = new THREE.PerspectiveCamera(45, mount.clientWidth / mount.clientHeight, 0.1, 100);
      camera.position.set(5, 4, 5);
      camera.lookAt(0, 0, 0);

      scene.add(new THREE.AmbientLight(0x8ec8f0, 0.7));
      const dir = new THREE.DirectionalLight(0xd0eeff, 1.4);
      dir.position.set(5, 8, 5);
      scene.add(dir);
      const rim = new THREE.PointLight(0x4aa8e0, 0.6); rim.position.set(-4, 2, -4); scene.add(rim);
      const fill = new THREE.PointLight(0xaaddff, 0.3); fill.position.set(4, -4, 4); scene.add(fill);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.minDistance = 4;
      controls.maxDistance = 16;
      controls.saveState();
      controlsRef.current = controls;

      const cubeGroup = new THREE.Group();
      scene.add(cubeGroup);
      cubeGroupRef.current = cubeGroup;

      const engine = new RubiksEngine(cubeGroup);
      engineRef.current = engine;

      const core = buildCore();
      cubeGroup.add(core);
      coreGroupRef.current = core;

      // ── Raycasting helpers ─────────────────────────────────────────────────
      const raycaster    = new THREE.Raycaster();
      const pointer      = new THREE.Vector2();
      const pointerDownPos = new THREE.Vector2();
      let isPainting  = false;
      let lastPaintKey = ""; // dedupe: skip re-painting the same sub-cell within one stroke

      const getHit = (e: PointerEvent) => {
        const rect = mount.getBoundingClientRect();
        pointer.set(
          ((e.clientX - rect.left) / rect.width)  * 2 - 1,
          -((e.clientY - rect.top)  / rect.height) * 2 + 1
        );
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(engine.cubies.map((c) => c.mesh), false);
        return hits[0] ?? null;
      };

      const paintAtEvent = (e: PointerEvent) => {
        const mode = paintModeRef.current;
        if (!mode) return;
        const hit = getHit(e);
        if (!hit || !hit.face || !hit.uv) return;

        const matIdx   = hit.face.materialIndex;
        const hitCubie = engine.cubies.find((c) => c.mesh === hit.object);
        if (!hitCubie) return;
        const painter  = hitCubie.painters[matIdx];
        if (!painter) return; // inner dark face

        const cellIdx = uvToCellIdx(hit.uv);

        if (mode.tool === "brush") {
          // Deduplicate: skip if we already painted this exact sub-cell this stroke
          const key = `${hit.object.uuid}_${matIdx}_${cellIdx}`;
          if (key === lastPaintKey) return;
          lastPaintKey = key;
          paintCell(painter, cellIdx, mode.color);

        } else if (mode.tool === "eraser") {
          const key = `${hit.object.uuid}_${matIdx}_${cellIdx}`;
          if (key === lastPaintKey) return;
          lastPaintKey = key;
          paintCell(painter, cellIdx, painter.originalColor);

        } else if (mode.tool === "fill") {
          // Flood-fill the entire Rubik's face (all 9 cubies × all 9 sub-cells)
          const worldNormal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
          const lp = hitCubie.logicalPos;
          const ax = Math.abs(worldNormal.x), ay = Math.abs(worldNormal.y), az = Math.abs(worldNormal.z);
          let targetAxis: "x" | "y" | "z";
          let targetLayer: number;
          if (ax >= ay && ax >= az)      { targetAxis = "x"; targetLayer = Math.round(lp.x); }
          else if (ay >= ax && ay >= az) { targetAxis = "y"; targetLayer = Math.round(lp.y); }
          else                           { targetAxis = "z"; targetLayer = Math.round(lp.z); }
          engine.cubies.forEach((c) => {
            if (Math.abs(c.logicalPos[targetAxis] - targetLayer) > 0.4) return;
            const fi = getFacingMaterialIndex(c, worldNormal);
            const p  = c.painters[fi];
            if (p) fillFace(p, mode.color);
          });

        } else if (mode.tool === "colorpicker") {
          onColorPickRef.current?.(painter.cells[cellIdx]);
        }
      };

      // Capture phase — fires before OrbitControls' listener on the canvas
      const onPointerDown = (e: PointerEvent) => {
        pointerDownPos.set(e.clientX, e.clientY);
        if (paintModeRef.current && e.button === 0) {
          // Prevent OrbitControls from starting a drag
          e.stopPropagation();
          isPainting = true;
          lastPaintKey = "";
          mount.setPointerCapture(e.pointerId);
          paintAtEvent(e);
        }
      };

      const onPointerMove = (e: PointerEvent) => {
        if (!isPainting) return;
        paintAtEvent(e);
      };

      const onPointerUp = (e: PointerEvent) => {
        if (isPainting) {
          isPainting = false;
          lastPaintKey = "";
          return;
        }

        // ── Normal click: face selection (non-paint mode) ───────────────────
        if (anatomyActiveRef.current || paintModeRef.current) return;

        const dx = e.clientX - pointerDownPos.x;
        const dy = e.clientY - pointerDownPos.y;
        if (Math.sqrt(dx * dx + dy * dy) > 5) return;

        const hit = getHit(e);
        if (!hit || !hit.face) {
          applyHighlightRef.current?.(null);
          onFaceSelectRef.current(null);
          return;
        }
        const worldNormal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
        const groupInv    = new THREE.Matrix4().copy(cubeGroup.matrixWorld).invert();
        const localNormal = worldNormal.transformDirection(groupInv);
        const hitCubie    = engine.cubies.find((c) => c.mesh === hit.object);
        if (!hitCubie) return;
        const faceName = hitToFace(localNormal, hitCubie.logicalPos);
        const next     = selectedFaceRef.current === faceName ? null : faceName;
        applyHighlightRef.current?.(next);
        onFaceSelectRef.current(next);
      };

      // Use capture:true so we intercept before OrbitControls
      mount.addEventListener("pointerdown", onPointerDown, { capture: true });
      mount.addEventListener("pointermove", onPointerMove);
      mount.addEventListener("pointerup",   onPointerUp);

      // ── Animation loop ─────────────────────────────────────────────────────
      let animId: number;
      const timer = new THREE.Timer();
      const EXPLODE_DIST = 1.6;
      const ANIM_SPEED   = 0.04;

      const animate = () => {
        animId = requestAnimationFrame(animate);
        timer.update();
        const delta = timer.getDelta();

        if (!anatomyActiveRef.current) engine.tick();

        if (autoSpinRef.current && !engine.isAnimating) {
          cubeGroup.rotation.y += delta * spinSpeedRef.current;
        }

        // Anatomy progress
        const target = anatomyTargetRef.current;
        const prev   = anatomyProgressRef.current;
        let progress = prev;
        if (Math.abs(target - prev) > 0.0005) {
          progress = prev + (target - prev) * ANIM_SPEED;
          anatomyProgressRef.current = progress;
        } else {
          progress = target;
          anatomyProgressRef.current = target;
        }
        const ep = easeInOut(Math.max(0, Math.min(1, progress)));

        engine.cubies.forEach((c) => {
          const lp  = c.logicalPos;
          const len = lp.length();
          if (len < 0.1) { c.mesh.position.copy(lp); return; }
          const offset = lp.clone().normalize().multiplyScalar(ep * EXPLODE_DIST);
          c.mesh.position.copy(lp).add(offset);
          c.mesh.scale.setScalar(1 - ep * 0.08);
        });

        if (coreGroupRef.current) {
          const vis = ep > 0.05;
          coreGroupRef.current.visible = vis;
          if (vis) {
            coreGroupRef.current.scale.setScalar(Math.min(1, ep * 1.5));
            const pulse = 0.3 + Math.sin(performance.now() * 0.002) * 0.15;
            coreGroupRef.current.children.forEach((child) => {
              const m = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
              if (m?.emissive?.r > 0) m.emissiveIntensity = pulse * ep;
            });
          }
        }

        controls.update();
        renderer.render(scene, camera);
      };
      animate();

      const ro = new ResizeObserver(() => {
        const w = mount.clientWidth, h = mount.clientHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      });
      ro.observe(mount);

      return () => {
        cancelAnimationFrame(animId);
        ro.disconnect();
        mount.removeEventListener("pointerdown", onPointerDown, { capture: true });
        mount.removeEventListener("pointermove", onPointerMove);
        mount.removeEventListener("pointerup",   onPointerUp);
        controls.dispose();
        renderer.dispose();
        mount.removeChild(renderer.domElement);
      };
    }, []);

    return <div ref={mountRef} className="size-full" style={{ cursor: "grab" }} />;
  }
);
