import {
  Paintbrush,
  Eraser,
  PaintBucket,
  Pipette,
  ImagePlus,
  Type,
  Stamp,
  Barcode,
  Hash,
  PenLine,
  Sticker,
  Upload,
  Maximize2,
  Maximize,
  Crop,
  Move,
  ZoomIn,
  RotateCw,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { EditorState, LeftMode, ActiveTool, BrushSize, PALETTE_COLORS, STICKERS } from "./types";

const PANEL_BG = "#080f1e";
const BORDER = "rgba(60,140,220,0.14)";
const TEXT_DIM = "rgba(100,170,240,0.4)";
const TEXT_MID = "rgba(160,210,255,0.7)";

interface LeftToolPanelProps {
  state: EditorState;
  onLeftModeChange: (mode: LeftMode) => void;
  onToolChange: (tool: ActiveTool) => void;
  onBrushSizeChange: (size: BrushSize) => void;
  onColorSelect: (hex: string) => void;
  onToggleFaceOnly: () => void;
  onToggleMirror: () => void;
  onStickerSelect: (id: string) => void;
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs font-mono uppercase tracking-widest px-3 mb-1.5 mt-3" style={{ color: TEXT_DIM }}>
      {children}
    </p>
  );
}

function Divider() {
  return <div className="mx-3 my-2" style={{ height: 1, background: BORDER }} />;
}

function Toggle({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex items-center justify-between px-3 py-1.5 mx-2 rounded-lg transition-colors"
      style={{
        background: active ? "rgba(30,100,200,0.18)" : "transparent",
        border: `1px solid ${active ? "rgba(80,160,255,0.3)" : BORDER}`,
      }}
    >
      <span className="text-xs" style={{ color: active ? "#7dd4fc" : TEXT_MID }}>
        {label}
      </span>
      <div
        className="relative w-8 h-4 rounded-full transition-colors shrink-0"
        style={{ background: active ? "#1a6fa8" : "rgba(30,60,100,0.5)", border: `1px solid ${active ? "#7dd4fc55" : BORDER}` }}
      >
        <div
          className="absolute top-0.5 size-3 rounded-full transition-all"
          style={{
            background: active ? "#d0eeff" : "rgba(100,160,220,0.4)",
            left: active ? "calc(100% - 14px)" : 2,
          }}
        />
      </div>
    </button>
  );
}

export function LeftToolPanel({
  state,
  onLeftModeChange,
  onToolChange,
  onBrushSizeChange,
  onColorSelect,
  onToggleFaceOnly,
  onToggleMirror,
  onStickerSelect,
}: LeftToolPanelProps) {
  return (
    <div
      className="flex flex-col overflow-y-auto shrink-0"
      style={{
        width: 220,
        background: PANEL_BG,
        borderRight: `1px solid ${BORDER}`,
      }}
    >
      {/* Mode tabs */}
      <div className="flex p-2 gap-1" style={{ borderBottom: `1px solid ${BORDER}` }}>
        {(["paint", "decorate"] as LeftMode[]).map((mode) => {
          const label = mode === "paint" ? "Paint Pixels" : "Decorate Faces";
          const active = state.leftMode === mode;
          return (
            <button
              key={mode}
              onClick={() => onLeftModeChange(mode)}
              className="flex-1 py-1.5 rounded-lg text-xs font-medium transition-all"
              style={{
                background: active ? "rgba(30,100,200,0.25)" : "transparent",
                color: active ? "#7dd4fc" : TEXT_MID,
                border: `1px solid ${active ? "rgba(80,160,255,0.35)" : "transparent"}`,
                boxShadow: active ? "0 0 8px rgba(30,120,200,0.2)" : "none",
              }}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* ── PAINT MODE ── */}
      {state.leftMode === "paint" && (
        <>
          <SectionLabel>Tools</SectionLabel>
          <div className="grid grid-cols-2 gap-1.5 px-2">
            {(
              [
                { id: "brush", label: "Pixel Brush", Icon: Paintbrush },
                { id: "eraser", label: "Eraser", Icon: Eraser },
                { id: "fill", label: "Fill", Icon: PaintBucket },
                { id: "colorpicker", label: "Color Picker", Icon: Pipette },
              ] as { id: ActiveTool; label: string; Icon: React.FC<{ size: number }> }[]
            ).map(({ id, label, Icon }) => {
              const active = state.activeTool === id;
              return (
                <button
                  key={id}
                  onClick={() => onToolChange(id)}
                  className="flex flex-col items-center gap-1 py-2.5 rounded-xl transition-all hover:scale-[1.02]"
                  style={{
                    background: active ? "rgba(30,100,200,0.22)" : "rgba(10,30,70,0.4)",
                    border: `1.5px solid ${active ? "rgba(100,200,255,0.45)" : BORDER}`,
                    boxShadow: active ? "0 0 10px rgba(30,120,220,0.25)" : "none",
                  }}
                  title={label}
                >
                  <Icon size={16} />
                  <span className="text-xs leading-tight text-center" style={{ color: active ? "#7dd4fc" : TEXT_MID }}>
                    {label}
                  </span>
                </button>
              );
            })}
          </div>

          <Divider />

          <SectionLabel>Brush Size</SectionLabel>
          <div className="flex gap-1.5 px-2">
            {([1, 2, 3] as BrushSize[]).map((size) => {
              const active = state.brushSize === size;
              return (
                <button
                  key={size}
                  onClick={() => onBrushSizeChange(size)}
                  className="flex-1 py-1.5 rounded-lg text-xs font-medium transition-all"
                  style={{
                    background: active ? "rgba(30,100,200,0.22)" : "rgba(10,30,70,0.4)",
                    color: active ? "#7dd4fc" : TEXT_MID,
                    border: `1px solid ${active ? "rgba(100,200,255,0.4)" : BORDER}`,
                  }}
                >
                  {size} {size === 1 ? "tile" : "tiles"}
                </button>
              );
            })}
          </div>

          <Divider />

          <SectionLabel>Options</SectionLabel>
          <div className="flex flex-col gap-1.5">
            <Toggle label="Face Only" active={state.faceOnlyPaint} onClick={onToggleFaceOnly} />
            <Toggle label="Mirror Paint" active={state.mirrorPaint} onClick={onToggleMirror} />
          </div>

          <Divider />

          <SectionLabel>Base Palette</SectionLabel>
          <div className="grid grid-cols-4 gap-1.5 px-2">
            {PALETTE_COLORS.map(({ name, hex }) => {
              const active = state.selectedColor === hex;
              return (
                <button
                  key={hex}
                  onClick={() => onColorSelect(hex)}
                  className="aspect-square rounded-lg transition-all hover:scale-110"
                  style={{
                    background: hex,
                    border: active
                      ? "2.5px solid #7dd4fc"
                      : hex === "#FFFFFF"
                      ? "1.5px solid rgba(200,220,255,0.25)"
                      : "1.5px solid transparent",
                    boxShadow: active ? `0 0 10px ${hex}99` : "none",
                  }}
                  title={name}
                />
              );
            })}
          </div>

          {/* Custom color */}
          <div className="flex items-center gap-2 px-3 mt-2">
            <div
              className="size-7 rounded-lg flex items-center justify-center shrink-0"
              style={{ background: state.selectedColor, border: "1.5px solid rgba(200,220,255,0.2)" }}
            />
            <div className="flex-1">
              <p className="text-xs font-mono" style={{ color: TEXT_MID }}>
                {state.selectedColor.toUpperCase()}
              </p>
              <p className="text-xs" style={{ color: TEXT_DIM }}>Selected</p>
            </div>
            <label
              className="text-xs px-2 py-1 rounded-md cursor-pointer transition-colors hover:bg-white/5"
              style={{ color: TEXT_MID, border: `1px solid ${BORDER}` }}
            >
              Custom
              <input type="color" value={state.selectedColor} onChange={(e) => onColorSelect(e.target.value)} className="sr-only" />
            </label>
          </div>

          {/* Recent colors */}
          <SectionLabel>Recent Colors</SectionLabel>
          <div className="flex gap-1.5 px-2 pb-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="flex-1 aspect-square rounded-lg"
                style={{
                  background: "rgba(10,30,70,0.5)",
                  border: `1px dashed ${BORDER}`,
                }}
              />
            ))}
          </div>
        </>
      )}

      {/* ── DECORATE MODE ── */}
      {state.leftMode === "decorate" && (
        <>
          <SectionLabel>Decoration Tools</SectionLabel>
          <div className="grid grid-cols-2 gap-1.5 px-2">
            {[
              { id: "sticker", label: "Sticker", Icon: Sticker },
              { id: "image", label: "Image Upload", Icon: ImagePlus },
              { id: "label", label: "Label", Icon: Type },
              { id: "stamp", label: "Stamp", Icon: Stamp },
              { id: "barcode", label: "Barcode", Icon: Barcode },
              { id: "edition", label: "Edition No.", Icon: Hash },
              { id: "signature", label: "Signature", Icon: PenLine },
            ].map(({ id, label, Icon }) => (
              <button
                key={id}
                className="flex flex-col items-center gap-1 py-2.5 rounded-xl transition-all hover:scale-[1.02]"
                style={{
                  background: "rgba(10,30,70,0.4)",
                  border: `1.5px solid ${BORDER}`,
                  color: TEXT_MID,
                }}
                title={label}
              >
                <Icon size={15} />
                <span className="text-xs leading-tight text-center">{label}</span>
              </button>
            ))}
          </div>

          <Divider />

          <SectionLabel>Sticker Library</SectionLabel>
          <div className="grid grid-cols-2 gap-1 px-2">
            {STICKERS.map(({ id, label, emoji }) => {
              const active = state.selectedSticker === id;
              return (
                <button
                  key={id}
                  onClick={() => onStickerSelect(id)}
                  className="flex items-center gap-2 px-2 py-2 rounded-lg transition-all"
                  style={{
                    background: active ? "rgba(30,100,200,0.22)" : "rgba(10,30,70,0.35)",
                    border: `1px solid ${active ? "rgba(100,200,255,0.4)" : BORDER}`,
                    color: active ? "#7dd4fc" : TEXT_MID,
                  }}
                >
                  <span className="text-sm leading-none">{emoji}</span>
                  <span className="text-xs truncate">{label}</span>
                </button>
              );
            })}
          </div>

          <Divider />

          <SectionLabel>Image Controls</SectionLabel>
          <div className="px-2 flex flex-col gap-1.5 pb-3">
            <button
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs w-full transition-colors hover:bg-white/5"
              style={{ border: `1px solid ${BORDER}`, color: TEXT_MID, background: "rgba(10,30,70,0.4)" }}
            >
              <Upload size={12} />
              Upload Image
            </button>
            <div className="grid grid-cols-2 gap-1">
              {[
                { label: "Fit Tile", Icon: Maximize2 },
                { label: "Fit Face", Icon: Maximize },
                { label: "Crop", Icon: Crop },
                { label: "Move", Icon: Move },
                { label: "Scale", Icon: ZoomIn },
                { label: "Rotate", Icon: RotateCw },
                { label: "Opacity", Icon: SlidersHorizontal },
                { label: "Delete", Icon: Trash2 },
              ].map(({ label, Icon }) => (
                <button
                  key={label}
                  className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs transition-colors hover:bg-white/5"
                  style={{
                    border: `1px solid ${BORDER}`,
                    color: label === "Delete" ? "rgba(220,80,80,0.6)" : TEXT_MID,
                    background: "rgba(10,30,70,0.3)",
                  }}
                >
                  <Icon size={11} />
                  {label}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
