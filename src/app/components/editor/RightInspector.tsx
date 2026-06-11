import { X, Copy, Lock, FlipHorizontal, ImagePlus, Download, Layers, Trash2, Package } from "lucide-react";
import { EditorState, InspectorTarget } from "./types";

const PANEL_BG = "#080f1e";
const BORDER = "rgba(60,140,220,0.14)";
const TEXT_DIM = "rgba(100,170,240,0.4)";
const TEXT_MID = "rgba(160,210,255,0.7)";
const TEXT_BRIGHT = "#d0eeff";

interface RightInspectorProps {
  state: EditorState;
  onInspectorTargetChange: (target: InspectorTarget) => void;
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

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="px-3 mb-2">
      <p className="text-xs mb-1" style={{ color: TEXT_DIM }}>{label}</p>
      {children}
    </div>
  );
}

function InfoChip({ value }: { value: string }) {
  return (
    <div
      className="px-2.5 py-1.5 rounded-lg text-xs font-mono"
      style={{ background: "rgba(10,30,70,0.5)", border: `1px solid ${BORDER}`, color: TEXT_MID }}
    >
      {value}
    </div>
  );
}

function InputField({ value, placeholder, onChange }: { value?: string; placeholder?: string; onChange?: (v: string) => void }) {
  return (
    <input
      type="text"
      value={value ?? ""}
      placeholder={placeholder}
      onChange={(e) => onChange?.(e.target.value)}
      className="w-full px-2.5 py-1.5 rounded-lg text-xs outline-none transition-colors"
      style={{
        background: "rgba(10,30,70,0.5)",
        border: `1px solid ${BORDER}`,
        color: TEXT_MID,
      }}
    />
  );
}

function SliderField({ label, min = 0, max = 100, value = 50 }: { label: string; min?: number; max?: number; value?: number }) {
  return (
    <div className="px-3 mb-2">
      <div className="flex justify-between mb-1">
        <span className="text-xs" style={{ color: TEXT_DIM }}>{label}</span>
        <span className="text-xs font-mono" style={{ color: TEXT_MID }}>{value}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        defaultValue={value}
        className="w-full h-1 rounded-full appearance-none cursor-pointer"
        style={{ accentColor: "#1a6fa8" }}
      />
    </div>
  );
}

function ActionRow({ actions }: { actions: { label: string; icon?: React.ReactNode; danger?: boolean }[] }) {
  return (
    <div className="flex flex-wrap gap-1.5 px-3">
      {actions.map(({ label, icon, danger }) => (
        <button
          key={label}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs transition-colors hover:opacity-80"
          style={{
            background: danger ? "rgba(180,40,40,0.12)" : "rgba(10,30,70,0.5)",
            border: `1px solid ${danger ? "rgba(220,60,60,0.25)" : BORDER}`,
            color: danger ? "rgba(220,80,80,0.7)" : TEXT_MID,
          }}
        >
          {icon}
          {label}
        </button>
      ))}
    </div>
  );
}

function SelectField({ value, options }: { value: string; options: string[] }) {
  return (
    <div
      className="relative px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between cursor-pointer"
      style={{ background: "rgba(10,30,70,0.5)", border: `1px solid ${BORDER}`, color: TEXT_MID }}
    >
      <span>{value}</span>
      <span style={{ color: TEXT_DIM }}>▾</span>
      <select
        className="absolute inset-0 w-full opacity-0 cursor-pointer"
        defaultValue={value}
      >
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    </div>
  );
}

// ── Tile Inspector ─────────────────────────────────────────────────────────────
function TileInspector({ state }: { state: EditorState }) {
  const tile = state.selectedTile;
  return (
    <>
      <Field label="Face">
        <InfoChip value={tile?.face ?? "—"} />
      </Field>
      <Field label="Tile Position">
        <InfoChip value={tile ? `R${tile.row + 1} / C${tile.col + 1}` : "—"} />
      </Field>
      <Field label="Current Color">
        <div className="flex items-center gap-2">
          <div
            className="size-7 rounded-lg shrink-0"
            style={{ background: state.selectedColor, border: "1.5px solid rgba(200,220,255,0.2)" }}
          />
          <InfoChip value={state.selectedColor.toUpperCase()} />
        </div>
      </Field>
      <Field label="Applied Sticker / Image">
        <InfoChip value={state.selectedSticker ?? "None"} />
      </Field>
      <Divider />
      <ActionRow
        actions={[
          { label: "Clear", icon: <X size={10} />, danger: true },
          { label: "Copy", icon: <Copy size={10} /> },
          { label: "Lock", icon: <Lock size={10} /> },
        ]}
      />
    </>
  );
}

// ── Face Inspector ─────────────────────────────────────────────────────────────
function FaceInspector({ state }: { state: EditorState }) {
  return (
    <>
      <Field label="Face Name">
        <InfoChip value={state.selectedFace ?? "—"} />
      </Field>
      <Field label="Grid Size">
        <InfoChip value="6 × 6" />
      </Field>
      <Field label="Background Color">
        <div className="flex items-center gap-2">
          <div
            className="size-7 rounded-lg shrink-0"
            style={{ background: "#040d1a", border: "1.5px solid rgba(200,220,255,0.2)" }}
          />
          <InfoChip value="#040D1A" />
        </div>
      </Field>
      <Divider />
      <ActionRow
        actions={[
          { label: "Clear Face", icon: <X size={10} />, danger: true },
          { label: "Mirror Face", icon: <FlipHorizontal size={10} /> },
          { label: "Apply Image", icon: <ImagePlus size={10} /> },
          { label: "Export Face", icon: <Download size={10} /> },
        ]}
      />
    </>
  );
}

// ── Sticker Inspector ──────────────────────────────────────────────────────────
function StickerInspector() {
  return (
    <>
      <SliderField label="Position X" min={-100} max={100} value={0} />
      <SliderField label="Position Y" min={-100} max={100} value={0} />
      <SliderField label="Scale" min={10} max={200} value={100} />
      <SliderField label="Rotation" min={0} max={360} value={0} />
      <SliderField label="Opacity" min={0} max={100} value={100} />
      <Divider />
      <Field label="Layer Order">
        <div className="flex items-center gap-2">
          <button
            className="px-2.5 py-1 rounded-lg text-xs"
            style={{ background: "rgba(10,30,70,0.5)", border: `1px solid ${BORDER}`, color: TEXT_MID }}
          >
            ↑ Up
          </button>
          <button
            className="px-2.5 py-1 rounded-lg text-xs"
            style={{ background: "rgba(10,30,70,0.5)", border: `1px solid ${BORDER}`, color: TEXT_MID }}
          >
            ↓ Down
          </button>
          <span className="text-xs font-mono ml-auto" style={{ color: TEXT_DIM }}>
            <Layers size={10} className="inline mr-1" />
            Layer 1
          </span>
        </div>
      </Field>
      <Divider />
      <ActionRow
        actions={[
          { label: "Duplicate", icon: <Copy size={10} /> },
          { label: "Delete", icon: <Trash2 size={10} />, danger: true },
        ]}
      />
    </>
  );
}

// ── Cube Inspector ─────────────────────────────────────────────────────────────
function CubeInspector({ state }: { state: EditorState }) {
  return (
    <>
      <Field label="Cube Name">
        <InputField value={state.cubeName} placeholder="Untitled Cube" />
      </Field>
      <Field label="Base Cube Size">
        <InfoChip value="3 × 3 × 3" />
      </Field>
      <Field label="Theme">
        <SelectField value={state.theme} options={["Blueprint", "Minimal", "Retro", "Neon", "Monochrome"]} />
      </Field>
      <Field label="Material Finish">
        <SelectField value={state.materialFinish} options={["Matte", "Glossy", "Metallic", "Holographic"]} />
      </Field>
      <Divider />
      <Field label="Edition ID">
        <InputField value={state.editionId} placeholder="ED-001" />
      </Field>
      <Field label="Creator Signature">
        <InputField value={state.creatorSignature} placeholder="Your name or handle" />
      </Field>
      <Divider />
      <div className="px-3">
        <button
          className="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-medium transition-all hover:opacity-80"
          style={{
            background: "rgba(30,100,200,0.18)",
            border: `1px solid rgba(80,160,255,0.3)`,
            color: "#7dd4fc",
          }}
        >
          <Package size={12} />
          Preview Packaging
        </button>
      </div>
    </>
  );
}

// ── Root ───────────────────────────────────────────────────────────────────────
const TARGET_LABELS: Record<InspectorTarget, string> = {
  tile: "Tile",
  face: "Face",
  sticker: "Sticker / Image",
  cube: "Cube",
};

export function RightInspector({ state, onInspectorTargetChange }: RightInspectorProps) {
  return (
    <div
      className="flex flex-col overflow-y-auto shrink-0"
      style={{
        width: 240,
        background: PANEL_BG,
        borderLeft: `1px solid ${BORDER}`,
      }}
    >
      {/* Header */}
      <div
        className="px-3 py-2.5 flex items-center justify-between shrink-0"
        style={{ borderBottom: `1px solid ${BORDER}` }}
      >
        <span className="text-xs font-semibold tracking-wide" style={{ color: TEXT_BRIGHT }}>
          Inspector
        </span>
        <div className="flex gap-1">
          {(["tile", "face", "sticker", "cube"] as InspectorTarget[]).map((t) => (
            <button
              key={t}
              onClick={() => onInspectorTargetChange(t)}
              className="px-2 py-0.5 rounded-md text-xs transition-all"
              style={{
                background: state.inspectorTarget === t ? "rgba(30,100,200,0.25)" : "transparent",
                color: state.inspectorTarget === t ? "#7dd4fc" : TEXT_DIM,
                border: `1px solid ${state.inspectorTarget === t ? "rgba(80,160,255,0.35)" : "transparent"}`,
              }}
              title={TARGET_LABELS[t]}
            >
              {t === "sticker" ? "Stk" : TARGET_LABELS[t]}
            </button>
          ))}
        </div>
      </div>

      {/* Context label */}
      <div className="px-3 pt-2.5">
        <div
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full"
          style={{ background: "rgba(30,100,200,0.15)", border: `1px solid rgba(60,150,255,0.2)` }}
        >
          <span className="size-1.5 rounded-full" style={{ background: "#38bdf8" }} />
          <span className="text-xs font-mono" style={{ color: "#7dd4fc" }}>
            {TARGET_LABELS[state.inspectorTarget]}
          </span>
        </div>
      </div>

      <SectionLabel>Properties</SectionLabel>

      {state.inspectorTarget === "tile"    && <TileInspector state={state} />}
      {state.inspectorTarget === "face"    && <FaceInspector state={state} />}
      {state.inspectorTarget === "sticker" && <StickerInspector />}
      {state.inspectorTarget === "cube"    && <CubeInspector state={state} />}
    </div>
  );
}
