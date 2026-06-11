import { EditorState } from "./types";

const TOOL_LABELS: Record<string, string> = {
  brush: "Pixel Brush",
  eraser: "Eraser",
  fill: "Fill",
  colorpicker: "Color Picker",
};

interface StatusBarProps {
  state: EditorState;
  onZoomChange: (zoom: number) => void;
}

function Chip({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md"
      style={{
        background: "rgba(10,30,70,0.5)",
        border: "1px solid rgba(40,100,200,0.15)",
      }}
    >
      <span className="font-mono" style={{ color: "rgba(80,140,220,0.4)", fontSize: 10 }}>{label}:</span>
      <span
        className="font-mono"
        style={{
          color: accent ? "#4ade80" : "rgba(140,200,255,0.7)",
          fontSize: 10,
        }}
      >
        {value}
      </span>
    </div>
  );
}

function Divider() {
  return (
    <div style={{ width: 1, height: 12, background: "rgba(60,120,200,0.2)" }} />
  );
}

export function StatusBar({ state, onZoomChange }: StatusBarProps) {
  const tileLabel = state.selectedTile
    ? `R${state.selectedTile.row + 1} / C${state.selectedTile.col + 1}`
    : "—";

  return (
    <div
      className="flex items-center gap-2 px-3 shrink-0 overflow-x-auto"
      style={{
        height: 32,
        background: "#050c1a",
        borderTop: "1px solid rgba(40,100,200,0.15)",
      }}
    >
      <Chip label="Tool" value={TOOL_LABELS[state.activeTool]} />
      <Divider />
      <Chip label="Face" value={state.selectedFace ?? "—"} />
      <Divider />
      <Chip label="Tile" value={tileLabel} />
      <Divider />
      <Chip label="Grid" value="6 × 6" />
      <Divider />

      {/* Zoom with +/- controls */}
      <div
        className="flex items-center gap-1 px-1.5 py-0.5 rounded-md"
        style={{ background: "rgba(10,30,70,0.5)", border: "1px solid rgba(40,100,200,0.15)" }}
      >
        <button
          onClick={() => onZoomChange(Math.max(25, state.zoomPercent - 25))}
          className="size-4 flex items-center justify-center rounded transition-colors hover:bg-white/10"
          style={{ color: "rgba(120,180,240,0.5)", fontSize: 14, lineHeight: 1 }}
        >
          −
        </button>
        <span style={{ color: "rgba(140,200,255,0.7)", fontSize: 10, minWidth: 40, textAlign: "center" }} className="font-mono">
          {state.zoomPercent}%
        </span>
        <button
          onClick={() => onZoomChange(Math.min(400, state.zoomPercent + 25))}
          className="size-4 flex items-center justify-center rounded transition-colors hover:bg-white/10"
          style={{ color: "rgba(120,180,240,0.5)", fontSize: 14, lineHeight: 1 }}
        >
          +
        </button>
      </div>

      <Divider />
      <Chip label="Edition" value={state.editionId} />
      <Divider />

      {/* Unsaved indicator */}
      <div className="flex items-center gap-1.5 ml-auto">
        <span
          className="size-1.5 rounded-full"
          style={{ background: state.hasUnsavedChanges ? "#d4a017" : "#4ade80" }}
        />
        <span style={{ color: state.hasUnsavedChanges ? "#d4a017" : "#4ade80", fontSize: 10 }} className="font-mono">
          {state.hasUnsavedChanges ? "Unsaved changes" : "All changes saved"}
        </span>
      </div>
    </div>
  );
}
