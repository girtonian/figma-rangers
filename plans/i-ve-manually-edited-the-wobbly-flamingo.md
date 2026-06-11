# Plan: Cube Editor UI Shell

## Context
The existing app is a Rubik's Cube viewer with a blueprint dark-theme UI (`#060e1a` background, cyan accents). The user wants an "Edit Cube" button that transitions into a full-screen editor shell — a Figma-style layout with top bar, left tool panel, right inspector, view switcher, 2D face grid, and a bottom status bar. **No functionality is wired yet — this is a UI-only shell** with all state driven by local React state so nothing is hardcoded.

---

## Architecture

### New editor state type (shared across all panels)
Create `src/app/components/editor/types.ts` with:
```ts
type ActiveTool = 'brush' | 'eraser' | 'fill' | 'colorpicker'
type LeftMode   = 'paint' | 'decorate'
type ActiveView = '3d' | '2d' | 'anatomy'
type InspectorTarget = 'tile' | 'face' | 'sticker' | 'cube' | null
type BrushSize  = 1 | 2 | 3
type FaceLabel  = 'Top' | 'Front' | 'Right' | 'Back' | 'Left' | 'Bottom'

interface EditorState {
  leftMode: LeftMode
  activeTool: ActiveTool
  activeView: ActiveView
  brushSize: BrushSize
  selectedColor: string
  selectedFace: FaceLabel | null
  selectedTile: { row: number; col: number } | null
  selectedSticker: string | null
  inspectorTarget: InspectorTarget
  zoomPercent: number
  projectName: string
  hasUnsavedChanges: boolean
  editionId: string
}
```

### New files (all in `src/app/components/editor/`)
| File | Responsibility |
|---|---|
| `types.ts` | Shared EditorState type |
| `CubeEditor.tsx` | Root editor shell — holds all state, lays out panels |
| `EditorTopBar.tsx` | Logo, product name, project dropdown, undo/redo, help, more, cancel, save, autosave, preview, share |
| `LeftToolPanel.tsx` | Paint Pixels / Decorate Faces tab switcher + tools for each mode |
| `RightInspector.tsx` | Context-sensitive inspector (tile / face / sticker / cube panels) |
| `ViewSwitcher.tsx` | 3D View / 2D Face Grid / Anatomy View toggle |
| `FaceGrid2D.tsx` | Unfolded cube net with 6 labeled face grids, paintable cells |
| `StatusBar.tsx` | Current tool, face, tile position, grid size, zoom %, edition ID, unsaved indicator |

### Modifications to existing files
- **`ViewerHUD.tsx`** — add `onEditCube` prop; add "Edit Cube" button in the bottom-left action group (alongside Scramble / Reset / Show Anatomy)
- **`App.tsx`** — add `editorMode` state; conditionally render `<CubeEditor>` as an absolute full-screen overlay when `editorMode === true`; pass `onClose` to editor which sets `editorMode = false`

---

## Layout Structure

```
┌─────────────────────────────────────────────────────────────┐
│ EditorTopBar (h-12, full width)                             │
│  [🎲 Logo] [Rubik's Cube] [Project ▾] [Undo][Redo] [Help] │
│  [···]                          [Cancel] [Autosave ✓] [Save]│
│                                 [Preview] [Share]           │
├──────────┬──────────────────────────────┬───────────────────┤
│ Left     │  ViewSwitcher (top-center)   │ Right             │
│ Tool     │  [3D View][2D Grid][Anatomy] │ Inspector         │
│ Panel    ├──────────────────────────────┤ Panel             │
│ (w-56)   │  Canvas Area                 │ (w-64)            │
│          │  (3D viewer OR 2D face grid) │                   │
│          │                              │                   │
├──────────┴──────────────────────────────┴───────────────────┤
│ StatusBar (h-8, full width)                                 │
│ Tool: Pixel Brush  Face: Front  Tile: R2/C4  Grid: 6×6 ... │
└─────────────────────────────────────────────────────────────┘
```

---

## Component Details

### EditorTopBar
- Left cluster: cube icon (Box from lucide-react), "Rubik's Cube" product label, project name dropdown (`ChevronDown`), separator, `UndoIcon` button, `RedoIcon` button, separator, `HelpCircle`, `MoreHorizontal`
- Right cluster: "Cancel" (ghost), autosave chip (green dot + "Saved" or amber + "Unsaved"), "Save" (primary), "Preview" (outlined), "Share" (outlined)
- All dark-theme: `#0a1628` bg, `rgba(60,140,220,0.15)` border-bottom

### LeftToolPanel
- Top: two tab pills — **Paint Pixels** / **Decorate Faces** (drives `leftMode` state)
- **Paint mode** tools:
  - Tool buttons in a grid (2-col): Brush (`Paintbrush`), Eraser (`Eraser`), Fill (`PaintBucket`), Color Picker (`Pipette`)
  - Brush size: 3 pill options (1 tile / 2 tiles / 3 tiles)
  - Face-only toggle + Mirror toggle (two labeled toggles)
  - Color palette section: 8 swatches (Cream `#F5F0E8`, Charcoal `#2D2D2D`, Vermillion `#E63946`, Indigo `#4361EE`, Matcha `#6A994E`, Muted Gold `#C9A84C`, White `#FFFFFF`, Black `#111111`) + custom color row + recent colors row (5 empty slots initially)
- **Decorate mode** tools:
  - Tool buttons: Sticker (`Sticker`), Image Upload (`ImagePlus`), Label (`Type`), Stamp (`Stamp`), Barcode (`Barcode`), Edition No (`Hash`), Signature (`PenLine`)
  - Sticker library: 10 sticker chips in a 2-col grid (Star, Heart, Arrow, Warning, Trophy, Smile, Stamp, Edition Badge, Pixel Icon, Location) — each is a bordered button with an emoji/icon and label
  - Image controls section: Upload Image button, then 8 transform pill-buttons (Fit Tile, Fit Face, Crop, Move, Scale, Rotate, Opacity, Delete)

### RightInspector
- Conditional sections driven by `inspectorTarget`:
  - **Tile selected**: Face Name, Tile Position (R/C), Current Color swatch, Applied Sticker/Image, Clear / Copy / Lock tile buttons
  - **Face selected**: Face Name, Grid Size, Background Color, Clear Face / Mirror Face / Apply Image / Export Face buttons
  - **Sticker/Image selected**: X/Y sliders, Scale, Rotation, Opacity (all as range inputs for now), Layer Order, Duplicate / Delete buttons
  - **Cube selected**: Cube Name input, Base Cube Size (3×3×3), Theme dropdown, Material Finish dropdown, Edition ID input, Creator Signature input, Preview Packaging button
- Default state: "Cube" selected → show Cube inspector
- Section header row above the conditional content: "Inspector" label + target chip showing current context

### ViewSwitcher
- Three segmented pills: "3D View" / "2D Face Grid" / "Anatomy View"
- Centered horizontally above the canvas, floating
- Active pill: cyan background + glow

### FaceGrid2D (shown when `activeView === '2d'`)
- Render the classic unfolded cube cross net:
  ```
        [Top]
  [Left][Front][Right][Back]
        [Bottom]
  ```
- Each face: a labeled header + a 6×6 grid of cells (6 rows × 6 columns = 36 cells per face)
- Cells: clickable, show hover state; selected cell gets cyan border glow
- Active face: slightly brighter border + label highlight
- Tools (Paint, Erase, Fill, Sticker) should display cursor change only (no logic)
- The 6 faces are derived from data: `['Top','Front','Right','Back','Left','Bottom']`

### StatusBar
- Pill-chips in a horizontal row: `Tool: {activeTool}` | `Face: {selectedFace ?? '—'}` | `Tile: {selectedTile ? Rx/Cy : '—'}` | `Grid: 6×6` | `Zoom: {zoomPercent}%` | `Edition: {editionId}` | `{hasUnsavedChanges ? '● Unsaved' : '✓ Saved'}`
- All driven from EditorState — not hardcoded

---

## State wiring in CubeEditor.tsx
- Single `useState<EditorState>` with a helper `setEditorState` spread-updater
- Pass down relevant slices as props to each panel (no context needed at this stage)
- Canvas area: conditionally render the Three.js `PixelCubeViewer` (passed as a child or via a ref prop from App) OR `FaceGrid2D` depending on `activeView`
- For the 3D/Anatomy views, the canvas behind the editor overlay continues rendering — editor panels float above it with backdrop blur and partial transparency on side panels

---

## Canvas area approach
The existing `PixelCubeViewer` renders to a `<div ref={mountRef} className="size-full" />`. Rather than re-mounting it inside the editor, the editor overlay **keeps the 3D canvas alive** beneath it. The editor panels (top bar, left, right, status) have solid/blurred dark backgrounds that frame the canvas without destroying it.

In `App.tsx`:
- The `PixelCubeViewer` div stays in the DOM always
- When `editorMode === true`, `CubeEditor` renders as `absolute inset-0 z-50` with pointer-events layered so panels capture events and the center canvas area passes them through to Three.js

---

## "Edit Cube" button placement
Add to `ViewerHUD`'s bottom-left button group alongside Scramble / Reset / Show Anatomy. The button should be styled as a slightly more prominent outlined button with a `Pencil` icon.

---

## Verification
1. Click "Edit Cube" → full editor chrome appears overlaid on the cube
2. Click "Cancel" (or press Esc) → editor closes, cube viewer resumes normally
3. Switch "Paint Pixels" ↔ "Decorate Faces" tabs → left panel content changes
4. Switch view to "2D Face Grid" → face net replaces center canvas area
5. Click a face cell in 2D grid → inspector updates to show tile context
6. Click different inspector target chips (Tile / Face / Sticker / Cube) → right panel sections swap
7. Bottom status bar reflects current tool, face, and tile selections dynamically
8. All 8 palette swatches are clickable and update `selectedColor` state
9. All 10 sticker chips in Decorate mode render with labels
10. Image control pills all render in Decorate mode
