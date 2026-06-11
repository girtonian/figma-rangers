import {
  Box,
  ChevronDown,
  Undo2,
  Redo2,
  HelpCircle,
  MoreHorizontal,
  Eye,
  Share2,
  X,
  Check,
  Clock,
} from "lucide-react";
import { EditorState } from "./types";

interface EditorTopBarProps {
  state: EditorState;
  onClose: () => void;
  onProjectNameChange: (name: string) => void;
}

export function EditorTopBar({ state, onClose, onProjectNameChange }: EditorTopBarProps) {
  const BG = "#080f1e";
  const BORDER = "rgba(60,140,220,0.18)";
  const TEXT_DIM = "rgba(140,200,255,0.45)";
  const TEXT_MID = "rgba(180,220,255,0.75)";
  const TEXT_BRIGHT = "#d0eeff";

  return (
    <div
      className="flex items-center justify-between px-3 shrink-0"
      style={{
        height: 48,
        background: BG,
        borderBottom: `1px solid ${BORDER}`,
      }}
    >
      {/* ── Left cluster ── */}
      <div className="flex items-center gap-1">
        {/* Logo + product */}
        <div className="flex items-center gap-2 pr-3" style={{ borderRight: `1px solid ${BORDER}` }}>
          <div
            className="size-7 flex items-center justify-center rounded-lg shrink-0"
            style={{ background: "rgba(30,100,200,0.25)", border: "1px solid rgba(60,160,255,0.3)" }}
          >
            <Box size={14} color="#7dd4fc" />
          </div>
          <span className="text-xs font-semibold tracking-tight" style={{ color: TEXT_BRIGHT }}>
            Rubik's Cube
          </span>
        </div>

        {/* Project name dropdown */}
        <button
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg ml-2 transition-colors hover:bg-white/5"
          style={{ color: TEXT_MID, border: `1px solid ${BORDER}` }}
        >
          <span className="text-xs font-medium max-w-[140px] truncate">{state.projectName}</span>
          <ChevronDown size={11} style={{ color: TEXT_DIM }} />
        </button>

        {/* Divider */}
        <div className="w-px mx-1.5" style={{ height: 20, background: BORDER }} />

        {/* Undo */}
        <button
          className="size-7 flex items-center justify-center rounded-md transition-colors hover:bg-white/5 disabled:opacity-30"
          title="Undo (⌘Z)"
          style={{ color: TEXT_DIM }}
        >
          <Undo2 size={13} />
        </button>

        {/* Redo */}
        <button
          className="size-7 flex items-center justify-center rounded-md transition-colors hover:bg-white/5 disabled:opacity-30"
          title="Redo (⌘⇧Z)"
          style={{ color: TEXT_DIM }}
        >
          <Redo2 size={13} />
        </button>

        {/* Divider */}
        <div className="w-px mx-1.5" style={{ height: 20, background: BORDER }} />

        {/* Help */}
        <button
          className="size-7 flex items-center justify-center rounded-md transition-colors hover:bg-white/5"
          title="Help"
          style={{ color: TEXT_DIM }}
        >
          <HelpCircle size={13} />
        </button>

        {/* More */}
        <button
          className="size-7 flex items-center justify-center rounded-md transition-colors hover:bg-white/5"
          title="More options"
          style={{ color: TEXT_DIM }}
        >
          <MoreHorizontal size={13} />
        </button>
      </div>

      {/* ── Right cluster ── */}
      <div className="flex items-center gap-2">
        {/* Autosave chip */}
        <div
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full"
          style={{
            background: state.hasUnsavedChanges
              ? "rgba(200,160,40,0.12)"
              : "rgba(40,180,100,0.12)",
            border: `1px solid ${state.hasUnsavedChanges ? "rgba(200,160,40,0.3)" : "rgba(40,180,100,0.3)"}`,
          }}
        >
          {state.hasUnsavedChanges ? (
            <Clock size={10} color="#d4a017" />
          ) : (
            <Check size={10} color="#4ade80" />
          )}
          <span
            className="text-xs font-mono"
            style={{ color: state.hasUnsavedChanges ? "#d4a017" : "#4ade80" }}
          >
            {state.hasUnsavedChanges ? "Unsaved" : "Saved"}
          </span>
        </div>

        {/* Preview */}
        <button
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all hover:opacity-80"
          style={{
            color: TEXT_MID,
            border: `1px solid ${BORDER}`,
            background: "rgba(20,60,120,0.25)",
          }}
        >
          <Eye size={12} />
          Preview
        </button>

        {/* Share */}
        <button
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all hover:opacity-80"
          style={{
            color: TEXT_MID,
            border: `1px solid ${BORDER}`,
            background: "rgba(20,60,120,0.25)",
          }}
        >
          <Share2 size={12} />
          Share
        </button>

        {/* Divider */}
        <div className="w-px" style={{ height: 20, background: BORDER }} />

        {/* Cancel */}
        <button
          onClick={onClose}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all hover:opacity-80"
          style={{ color: "rgba(120,180,255,0.5)", background: "transparent" }}
        >
          <X size={12} />
          Cancel
        </button>

        {/* Save */}
        <button
          className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold transition-all hover:opacity-90 active:scale-95"
          style={{
            background: "linear-gradient(135deg, #1a6fa8, #0e4d7a)",
            color: "#d0eeff",
            border: "1px solid rgba(100,200,255,0.3)",
            boxShadow: "0 0 12px rgba(30,120,200,0.3)",
          }}
        >
          Save
        </button>
      </div>
    </div>
  );
}
