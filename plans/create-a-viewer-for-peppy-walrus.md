# Plan: Interactive Rubik's Cube with Layer Twisting

## Context
The current viewer renders a single `THREE.Mesh` with a `BoxGeometry` — one monolithic cube. To support real Rubik's cube mechanics, the entire architecture must change: the cube must be built from **27 individual cubies** (3×3×3), and layer moves must rotate a group of 9 cubies around a shared axis. The user wants controls to twist and turn any of the 6 layers (U/D/L/R/F/B), like a real Rubik's cube.

---

## Core Architecture: 27 Cubies

Replace the single `BoxGeometry` mesh with 27 small cubie meshes positioned at a 3×3×3 grid. Each cubie is a `1×1×1` box with a gap (e.g. `0.95` size, `1.0` spacing) so the black seams show between pieces.

### Cubie faces
Each cubie has 6 faces. Only faces on the outer surface of the cube get a color; interior faces (not visible) get a dark/black material. This is exactly how a real Rubik's cube works.

Face color assignment per cubie position `(x, y, z)` where each ∈ {-1, 0, 1}:
- `+X` face → Red (only if `x === 1`)
- `-X` face → Orange (only if `x === -1`)
- `+Y` face → White (only if `y === 1`)
- `-Y` face → Yellow (only if `y === -1`)
- `+Z` face → Green (only if `z === 1`)
- `-Z` face → Blue (only if `z === -1`)
- Interior faces → `#111` (dark)

Each cubie gets an array of 6 `MeshStandardMaterial`s, so colors are per-face.

### Pixelated texture per color
Reuse the existing `makeFaceTexture(color)` function which draws on an 18×18 canvas with `NearestFilter` — this gives the low-fidelity pixelated grid look on every colored face.

---

## Layer Move System

### Pivot group approach
Three.js doesn't support partial mesh rotations, so layer moves use a **pivot `Group`**:

1. Identify the 9 cubies belonging to the layer being moved (e.g. all cubies with `x === 1` for the R face).
2. Create a temporary `pivotGroup = new THREE.Group()`, add it to the scene.
3. Re-parent those 9 cubies from the scene into `pivotGroup` (preserving world positions).
4. Animate `pivotGroup.rotation` by ±90° over ~300ms (smooth eased tween).
5. When animation completes: for each cubie, apply the world transform back to local, remove from pivotGroup, re-add to scene, destroy pivotGroup.
6. Update each cubie's logical grid position `(x,y,z)` to reflect the new location.

### Move types (6 faces × 2 directions = 12 moves)
| Move | Axis | Layer | Dir |
|------|------|-------|-----|
| U / U' | Y | y=+1 | ±90° |
| D / D' | Y | y=-1 | ∓90° |
| R / R' | X | x=+1 | ±90° |
| L / L' | X | x=-1 | ∓90° |
| F / F' | Z | z=+1 | ±90° |
| B / B' | Z | z=-1 | ∓90° |

Also support middle slices (M/E/S) as a stretch goal — skip for now.

### Move queue
Moves are queued so rapid button presses don't conflict. Only one animation runs at a time; the next move starts when the current one finishes.

---

## Animation

Use a simple easing function (e.g. `easeInOutQuad`) applied each frame inside the existing `requestAnimationFrame` loop. No extra tween library needed.

```ts
function easeInOutQuad(t: number) { return t < 0.5 ? 2*t*t : -1+(4-2*t)*t; }
```

Duration: 300ms per move. When animating, disable OrbitControls so drags don't conflict.

---

## Controls UI (ViewerHUD.tsx)

Replace the current auto-spin panel with two sections:

### Face buttons
A 3×2 grid of move buttons — one per face (U D L R F B), each with a CW and CCW variant. Layout mirrors standard Rubik's notation:

```
[ U ][ U' ]    [ R ][ R' ]    [ F ][ F' ]
[ D ][ D' ]    [ L ][ L' ]    [ B ][ B' ]
```

### Extra actions
- **Scramble** — applies 20 random moves in sequence through the queue
- **Reset** — snaps all cubies back to solved state (re-initialize the 27 cubies)
- **Camera reset** — existing button, kept

Keep the auto-spin toggle and speed slider — auto-spin rotates the whole scene group (not individual cubies) when no move is animating.

---

## Files to Modify

### `src/app/components/PixelCubeViewer.tsx`
- Replace single `BoxGeometry` mesh with 27 cubies built by a `buildCubies()` function
- Add `RubiksCube` class (or plain functions) managing: cubie array, move queue, pivot animation
- Expose a `moveRef` so `App.tsx` can push moves from button clicks
- Keep OrbitControls, lighting, resize logic unchanged

### `src/app/components/ViewerHUD.tsx`
- Replace auto-spin speed slider with the face-move button grid
- Keep auto-spin toggle (rotates whole scene)
- Add Scramble + Reset buttons

### `src/app/App.tsx`
- Pass a `onMove(move: string)` callback down to `ViewerHUD`
- Wire it to a ref exposed by `PixelCubeViewer` so moves are pushed into the queue

---

## Verification
1. Cube renders as 27 visible cubies with correct face colors and pixelated textures
2. Clicking U/U' rotates the top layer 90° CW/CCW with smooth animation
3. Same for all 6 faces
4. Scramble queues 20 random moves and plays them out
5. Reset returns cube to solved state
6. OrbitControls still works between moves
7. Auto-spin rotates the whole cube when enabled


## Context
The user wants an interactive 3D viewer for a pixelated cube rendered with Three.js. The attached image is a pixel-art isometric cube depicting a Japanese scene (Mt. Fuji top, izakaya street front-left, tatami room front-right). The goal is to render an actual rotating 3D cube using this image as face textures, with smooth orbit controls (rotate + zoom), in a clean dark modern UI.

## Approach

### Libraries to Install
- `three` — core Three.js renderer
- `@react-three/fiber` — React renderer for Three.js
- `@react-three/drei` — helpers including `OrbitControls`, `Environment`

### Image Face Extraction Strategy
The provided image (`src/imports/Gym_Conversation_Scene_...png`) depicts a cube from an isometric perspective. Its three visible faces correspond to:
- **Top face**: The Mt. Fuji / night sky region (upper center of the image)
- **Left face**: The izakaya street scene (lower left of the image)
- **Right face**: The tatami room scene (lower right of the image)

We'll use a `<canvas>` element to crop and extract each face region from the source image, then create three separate `THREE.CanvasTexture` objects with `THREE.NearestFilter` for the pixelated look. The remaining three hidden faces (bottom, back-left, back-right) can reuse the same textures or use a dark fallback.

The crop coordinates (rough proportions for a 600×600 image):
- **Top**: roughly the top 40% of the image, full width, perspective-warped to a flat square
- **Left**: roughly the bottom-left 50%
- **Right**: roughly the bottom-right 50%

Since perspective-correcting an isometric crop is complex, a simpler approach: use the **full image as a flat texture** on one face + generate complementary solid pixel-art color panels for other faces using canvas drawings with pixel-grid patterns. This makes the cube "themed" without needing perspective unwrapping.

### Final Texture Plan (simplified, visually strong)
1. **Front face** — full pixel-art image scaled to a square canvas
2. **Top face** — cropped upper section of the image
3. **Right face** — cropped right section of the image
4. **Back, Left, Bottom faces** — dark pixel-grid canvas texture (complementary theme)

All textures use `THREE.NearestFilter` for pixelated rendering.

### Component Architecture

```
src/app/App.tsx                         — root, renders PixelCubeViewer
src/app/components/PixelCubeViewer.tsx  — Three.js Canvas, scene, lighting, cube mesh
src/app/components/ViewerHUD.tsx        — overlay UI (controls legend, reset button, auto-spin toggle)
```

### PixelCubeViewer Details
- **Canvas**: `@react-three/fiber` `<Canvas>` fills the full viewport with a dark background
- **Cube**: `<mesh>` with `boxGeometry(3, 3, 3)` and `meshStandardMaterial` × 6 (one per face)
- **Lighting**: `ambientLight` + `directionalLight` (soft, from top-front) + subtle `pointLight` for warmth
- **OrbitControls**: from `@react-three/drei` — enables drag-to-rotate, scroll-to-zoom, touch support. Config: `enableDamping={true}`, `dampingFactor={0.05}`, min/max zoom distance
- **Auto-spin**: optional `useFrame` animation applying slow Y-axis rotation when toggled
- **Post-processing (optional)**: pixelation shader via `@react-three/postprocessing` — add only if package is available without conflicts

### ViewerHUD Details
- Fixed overlay using Tailwind (dark glass-morphism card)
- Controls: auto-spin toggle button, speed slider, reset orientation button
- Keyboard hints: drag, scroll, pinch
- Displays cube face label based on which face is most forward (stretch goal — skip if complex)

### UI Style
- Full-viewport dark background (`#0d0d12`)
- HUD panel: `bg-black/60 backdrop-blur-md` rounded card, bottom-right corner
- Subtle pixel-art grid in the background (CSS `repeating-linear-gradient`)
- Font: system sans-serif, muted text colors

## Files Modified
- `src/app/App.tsx` — replace with viewer layout
- `src/app/components/PixelCubeViewer.tsx` — new (Three.js canvas component)
- `src/app/components/ViewerHUD.tsx` — new (UI overlay)

## Verification
1. Observe the Three.js canvas renders a cube with textures visible
2. Click-drag on the cube → it rotates smoothly with damping
3. Scroll wheel → zooms in/out within min/max bounds
4. Auto-spin toggle → cube rotates automatically
5. Reset button → returns camera to default position
6. Textures should look pixelated (sharp pixel edges, not blurry)
