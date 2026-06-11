export type ActiveTool = "brush" | "eraser" | "fill" | "colorpicker";
export type LeftMode = "paint" | "decorate";
export type ActiveView = "3d" | "2d" | "anatomy";
export type InspectorTarget = "tile" | "face" | "sticker" | "cube";
export type BrushSize = 1 | 2 | 3;
export type FaceLabel = "Top" | "Front" | "Right" | "Back" | "Left" | "Bottom";

export interface SelectedTile {
  face: FaceLabel;
  row: number;
  col: number;
}

export interface EditorState {
  leftMode: LeftMode;
  activeTool: ActiveTool;
  activeView: ActiveView;
  brushSize: BrushSize;
  selectedColor: string;
  faceOnlyPaint: boolean;
  mirrorPaint: boolean;
  selectedFace: FaceLabel | null;
  selectedTile: SelectedTile | null;
  selectedSticker: string | null;
  inspectorTarget: InspectorTarget;
  zoomPercent: number;
  projectName: string;
  hasUnsavedChanges: boolean;
  editionId: string;
  cubeName: string;
  creatorSignature: string;
  theme: string;
  materialFinish: string;
}

export const DEFAULT_EDITOR_STATE: EditorState = {
  leftMode: "paint",
  activeTool: "brush",
  activeView: "3d",
  brushSize: 1,
  selectedColor: "#F5F0E8",
  faceOnlyPaint: false,
  mirrorPaint: false,
  selectedFace: null,
  selectedTile: null,
  selectedSticker: null,
  inspectorTarget: "cube",
  zoomPercent: 100,
  projectName: "My Rubik's Cube",
  hasUnsavedChanges: false,
  editionId: "ED-001",
  cubeName: "Untitled Cube",
  creatorSignature: "",
  theme: "Blueprint",
  materialFinish: "Matte",
};

export const PALETTE_COLORS: { name: string; hex: string }[] = [
  { name: "Cream", hex: "#F5F0E8" },
  { name: "Charcoal", hex: "#2D2D2D" },
  { name: "Vermillion", hex: "#E63946" },
  { name: "Indigo", hex: "#4361EE" },
  { name: "Matcha", hex: "#6A994E" },
  { name: "Muted Gold", hex: "#C9A84C" },
  { name: "White", hex: "#FFFFFF" },
  { name: "Black", hex: "#111111" },
];

export const FACE_LABELS: FaceLabel[] = ["Top", "Front", "Right", "Back", "Left", "Bottom"];

export const STICKERS = [
  { id: "star", label: "Star", emoji: "★" },
  { id: "heart", label: "Heart", emoji: "♥" },
  { id: "arrow", label: "Arrow", emoji: "➤" },
  { id: "warning", label: "Warning", emoji: "⚠" },
  { id: "trophy", label: "Trophy", emoji: "🏆" },
  { id: "smile", label: "Smile", emoji: "☺" },
  { id: "stamp", label: "Stamp", emoji: "✦" },
  { id: "edition", label: "Edition", emoji: "⬡" },
  { id: "pixel", label: "Pixel", emoji: "⬛" },
  { id: "location", label: "Location", emoji: "◈" },
];
