import { useState } from "react";
import { ActiveTool, FaceLabel, FACE_LABELS, SelectedTile } from "./types";

const GRID_SIZE = 6;

interface FaceGrid2DProps {
  activeTool: ActiveTool;
  selectedColor: string;
  selectedFace: FaceLabel | null;
  selectedTile: SelectedTile | null;
  onTileSelect: (tile: SelectedTile) => void;
  onFaceSelect: (face: FaceLabel) => void;
}

// Cursor per tool
const TOOL_CURSOR: Record<ActiveTool, string> = {
  brush: "crosshair",
  eraser: "cell",
  fill: "copy",
  colorpicker: "zoom-in",
};

interface FaceGridProps {
  face: FaceLabel;
  isActive: boolean;
  selectedTile: SelectedTile | null;
  activeTool: ActiveTool;
  selectedColor: string;
  onTileClick: (row: number, col: number) => void;
  onFaceClick: () => void;
}

function FaceGrid({ face, isActive, selectedTile, activeTool, selectedColor, onTileClick, onFaceClick }: FaceGridProps) {
  const [hoveredTile, setHoveredTile] = useState<{ row: number; col: number } | null>(null);
  const [paintedCells, setPaintedCells] = useState<Record<string, string>>({});

  const handleTileClick = (row: number, col: number) => {
    if (activeTool === "brush") {
      const key = `${row}-${col}`;
      setPaintedCells((prev) => ({ ...prev, [key]: selectedColor }));
    } else if (activeTool === "eraser") {
      const key = `${row}-${col}`;
      setPaintedCells((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    onTileClick(row, col);
  };

  const isSelectedTile = (row: number, col: number) =>
    selectedTile?.face === face && selectedTile.row === row && selectedTile.col === col;

  return (
    <div
      className="flex flex-col items-center"
      onClick={onFaceClick}
    >
      {/* Face label */}
      <div
        className="px-2 py-0.5 rounded mb-1 text-xs font-semibold font-mono tracking-wider transition-colors"
        style={{
          color: isActive ? "#7dd4fc" : "rgba(100,170,240,0.4)",
          background: isActive ? "rgba(30,100,200,0.18)" : "transparent",
          border: `1px solid ${isActive ? "rgba(80,160,255,0.35)" : "transparent"}`,
        }}
      >
        {face}
      </div>

      {/* Grid */}
      <div
        className="rounded-lg overflow-hidden"
        style={{
          border: `2px solid ${isActive ? "rgba(100,200,255,0.5)" : "rgba(60,120,200,0.2)"}`,
          boxShadow: isActive ? "0 0 14px rgba(30,120,220,0.3)" : "none",
        }}
      >
        {Array.from({ length: GRID_SIZE }).map((_, row) => (
          <div key={row} className="flex">
            {Array.from({ length: GRID_SIZE }).map((_, col) => {
              const key = `${row}-${col}`;
              const painted = paintedCells[key];
              const isSel = isSelectedTile(row, col);
              const isHov = hoveredTile?.row === row && hoveredTile?.col === col;
              return (
                <div
                  key={col}
                  onClick={(e) => { e.stopPropagation(); handleTileClick(row, col); }}
                  onMouseEnter={() => setHoveredTile({ row, col })}
                  onMouseLeave={() => setHoveredTile(null)}
                  className="relative transition-colors"
                  style={{
                    width: 22,
                    height: 22,
                    background: painted ?? (isSel ? "rgba(30,100,200,0.3)" : isHov ? "rgba(20,80,160,0.3)" : "rgba(8,20,50,0.8)"),
                    borderRight: col < GRID_SIZE - 1 ? "1px solid rgba(60,120,200,0.2)" : "none",
                    borderBottom: row < GRID_SIZE - 1 ? "1px solid rgba(60,120,200,0.2)" : "none",
                    cursor: TOOL_CURSOR[activeTool],
                    outline: isSel ? "2px solid rgba(100,200,255,0.8)" : "none",
                    outlineOffset: "-2px",
                    zIndex: isSel ? 1 : 0,
                  }}
                >
                  {isHov && activeTool === "brush" && !painted && (
                    <div
                      className="absolute inset-0 opacity-50"
                      style={{ background: selectedColor }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

// Cube net layout:
//       [Top]
// [Left][Front][Right][Back]
//       [Bottom]
const NET_LAYOUT: (FaceLabel | null)[][] = [
  [null,    "Top",    null,    null   ],
  ["Left",  "Front",  "Right", "Back" ],
  [null,    "Bottom", null,    null   ],
];

export function FaceGrid2D({
  activeTool,
  selectedColor,
  selectedFace,
  selectedTile,
  onTileSelect,
  onFaceSelect,
}: FaceGrid2DProps) {
  return (
    <div className="flex-1 overflow-auto flex items-center justify-center p-8 relative"
      style={{ background: "rgba(2,6,18,0.6)" }}
    >
      <div className="flex flex-col gap-1">
        {NET_LAYOUT.map((row, ri) => (
          <div key={ri} className="flex gap-1">
            {row.map((face, ci) =>
              face ? (
                <FaceGrid
                  key={ci}
                  face={face}
                  isActive={selectedFace === face}
                  selectedTile={selectedTile}
                  activeTool={activeTool}
                  selectedColor={selectedColor}
                  onTileClick={(r, c) => onTileSelect({ face, row: r, col: c })}
                  onFaceClick={() => onFaceSelect(face)}
                />
              ) : (
                <div key={ci} style={{ width: 22 * GRID_SIZE + 4 }} />
              )
            )}
          </div>
        ))}
      </div>

      {/* Legend */}
      <div
        className="absolute bottom-10 right-6 flex flex-col gap-1 text-xs"
        style={{ color: "rgba(80,160,255,0.3)" }}
      >
        <span>Click face → select face</span>
        <span>Click cell → select / paint tile</span>
      </div>
    </div>
  );
}
