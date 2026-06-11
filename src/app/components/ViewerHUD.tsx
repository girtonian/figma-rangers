import { RotateCcw, Shuffle, Layers, Pencil } from "lucide-react";
import { FaceName, FACE_INFO, FACE_GROUPS } from "./PixelCubeViewer";

interface ViewerHUDProps {
  selectedFace: FaceName | null;
  onSelectFace: (face: FaceName) => void;
  onMove: (name: string) => void;
  onScramble: () => void;
  onReset: () => void;
  anatomyMode: boolean;
  onToggleAnatomy: () => void;
  onEditCube: () => void;
}

export function ViewerHUD({ selectedFace, onSelectFace, onMove, onScramble, onReset, anatomyMode, onToggleAnatomy, onEditCube }: ViewerHUDProps) {
  const face = selectedFace ? FACE_INFO[selectedFace] : null;

  return (
    <>
      {/* Title */}
      <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-6 py-4 pointer-events-none">
        <div>
          
          <h1 className="text-lg font-semibold tracking-tight" style={{ color: "#d0eeff" }}>Rubik's Cube</h1>
        </div>
        <div className="flex gap-1.5 items-center">
          <span className="size-2 rounded-full animate-pulse" style={{ background: "#38bdf8" }} />
          <span className="text-xs font-mono" style={{ color: "rgba(100,200,255,0.4)" }}>live</span>
        </div>
      </div>

      {/* Right panel — 9-layer selector, grouped */}
      

      {/* Bottom bar */}
      <div
        className="absolute bottom-0 left-0 right-0 flex items-center justify-between px-6 py-4 gap-4"
        style={{ background: "linear-gradient(to top, rgba(2,8,20,0.96) 60%, transparent)" }}
      >
        {/* Left — Scramble + Reset + Anatomy */}
        <div className="flex items-center gap-2">
          <button
            onClick={onScramble}
            disabled={anatomyMode}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-opacity hover:opacity-80 disabled:opacity-30 disabled:cursor-not-allowed"
            style={{ background: "rgba(30,100,200,0.2)", color: "#7dd4fc", border: "1px solid rgba(60,160,255,0.3)" }}
          >
            <Shuffle size={13} />
            Scramble
          </button>
          <button
            onClick={onReset}
            disabled={anatomyMode}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-opacity hover:opacity-80 disabled:opacity-30 disabled:cursor-not-allowed"
            style={{ background: "rgba(10,40,100,0.3)", color: "rgba(100,190,255,0.5)", border: "1px solid rgba(60,140,220,0.2)" }}
          >
            <RotateCcw size={13} />
            Reset
          </button>
          <button
            onClick={onEditCube}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all hover:opacity-90 active:scale-95"
            style={{
              background: "rgba(20,70,160,0.3)",
              color: "#93c5fd",
              border: "1px solid rgba(80,160,255,0.35)",
              boxShadow: "0 0 10px rgba(30,100,200,0.15)",
            }}
          >
            <Pencil size={13} />
            Edit Cube
          </button>
          <button
            onClick={onToggleAnatomy}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all hover:opacity-90 active:scale-95"
            style={
              anatomyMode
                ? {
                    background: "rgba(26,138,170,0.25)",
                    color: "#5ee7ff",
                    border: "1px solid rgba(26,138,170,0.7)",
                    boxShadow: "0 0 14px rgba(26,138,170,0.4)",
                  }
                : {
                    background: "rgba(20,60,120,0.25)",
                    color: "rgba(100,200,255,0.65)",
                    border: "1px solid rgba(60,160,220,0.25)",
                  }
            }
          >
            <Layers size={13} />
            {anatomyMode ? "Hide Anatomy" : "Show Anatomy"}
          </button>
        </div>

        {/* Center — rotation controls */}
        <div className="flex items-center gap-3 flex-1 justify-center">
          {face && selectedFace ? (
            <>
              <button
                onClick={() => onMove(`${selectedFace}'`)}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-bold font-mono transition-all hover:scale-105 active:scale-95"
                style={{ background: face.color + "1e", color: face.color, border: `1.5px solid ${face.color}44` }}
              >
                ↺ <span className="text-xs font-normal opacity-60">CCW</span>
              </button>

              <div className="flex flex-col items-center gap-0.5 min-w-[90px]">
                <span
                  className="text-2xl font-bold font-mono leading-none"
                  style={{ color: face.color, textShadow: `0 0 20px ${face.color}99` }}
                >
                  {selectedFace}
                </span>
                <span className="text-xs" style={{ color: "rgba(100,190,255,0.35)" }}>{face.label}</span>
              </div>

              <button
                onClick={() => { onMove(selectedFace); onMove(selectedFace); }}
                className="flex items-center gap-1 px-3 py-2.5 rounded-xl text-xs font-bold font-mono transition-all hover:scale-105 active:scale-95"
                style={{ background: face.color + "14", color: face.color + "99", border: `1.5px solid ${face.color}33` }}
              >
                ↻↻ <span className="font-normal opacity-60">180°</span>
              </button>

              <button
                onClick={() => onMove(selectedFace)}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-bold font-mono transition-all hover:scale-105 active:scale-95"
                style={{ background: face.color + "28", color: face.color, border: `1.5px solid ${face.color}55` }}
              >
                <span className="text-xs font-normal opacity-60">CW</span> ↻
              </button>
            </>
          ) : (
            <p className="text-xs font-mono tracking-widest uppercase" style={{ color: "rgba(80,160,255,0.25)" }}>
              — select a layer —
            </p>
          )}
        </div>

        {/* Right — hints */}
        <div className="flex flex-col gap-1 items-end pointer-events-none" style={{ minWidth: 120 }}>
          {[["Click / 1–9", "Select layer"], ["Drag", "Rotate view"], ["Scroll", "Zoom"]].map(([k, v]) => (
            <div key={k} className="flex items-center gap-1.5">
              <span
                className="text-xs font-mono px-1.5 py-0.5 rounded"
                style={{ background: "rgba(20,60,120,0.5)", color: "rgba(100,180,255,0.5)" }}
              >
                {k}
              </span>
              <span className="text-xs" style={{ color: "rgba(80,160,255,0.25)" }}>{v}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
