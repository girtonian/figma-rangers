import { useState, useEffect, useRef } from "react";
import {
  EditorState,
  DEFAULT_EDITOR_STATE,
  ActiveTool,
  ActiveView,
  BrushSize,
  FaceLabel,
  InspectorTarget,
  LeftMode,
  SelectedTile,
} from "./editor/types";
import { EditorTopBar } from "./editor/EditorTopBar";
import { LeftToolPanel } from "./editor/LeftToolPanel";
import { RightInspector } from "./editor/RightInspector";
import { ViewSwitcher } from "./editor/ViewSwitcher";
import { FaceGrid2D } from "./editor/FaceGrid2D";
import { StatusBar } from "./editor/StatusBar";
import { PixelCubeHandle } from "./PixelCubeViewer";

interface CubeEditorProps {
  cubeRef: React.RefObject<PixelCubeHandle>;
  onClose: () => void;
}

export function CubeEditor({ cubeRef, onClose }: CubeEditorProps) {
  const [state, setState] = useState<EditorState>(DEFAULT_EDITOR_STATE);
  const stateRef = useRef(state);
  stateRef.current = state;

  const update = (patch: Partial<EditorState>) =>
    setState((prev) => ({ ...prev, ...patch }));

  // Sync paint mode into Three.js whenever relevant state changes
  useEffect(() => {
    const cube = cubeRef.current;
    if (!cube) return;
    if (state.activeView === "3d" && state.leftMode === "paint") {
      cube.setPaintMode({ tool: state.activeTool, color: state.selectedColor });
    } else {
      cube.setPaintMode(null);
    }
  }, [state.activeTool, state.selectedColor, state.activeView, state.leftMode, cubeRef]);

  // Wire color-picker callback; clean up on unmount
  useEffect(() => {
    const cube = cubeRef.current;
    if (!cube) return;
    cube.setOnColorPick((color) => update({ selectedColor: color }));
    return () => {
      cube.setOnColorPick(null);
      cube.setPaintMode(null);
    };
  }, [cubeRef]);

  // Esc closes editor
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const toolHint =
    state.activeTool === "brush"       ? "Paint — click faces"
    : state.activeTool === "eraser"    ? "Erase — click to reset"
    : state.activeTool === "fill"      ? "Fill — click to flood face"
    : /* colorpicker */                  "Pick — click to sample color";

  return (
    /*
     * Root is pointer-events:none so the transparent centre passes all mouse
     * events straight down to the Three.js canvas. Each opaque panel
     * re-enables pointer-events individually.
     */
    <div
      className="absolute inset-0 flex flex-col"
      style={{ zIndex: 50, pointerEvents: "none" }}
    >
      {/* ── Top Bar ── */}
      <div style={{ pointerEvents: "auto" }}>
        <EditorTopBar
          state={state}
          onClose={onClose}
          onProjectNameChange={(name) => update({ projectName: name })}
        />
      </div>

      {/* ── Middle row ── */}
      <div className="flex flex-1 overflow-hidden">

        {/* Left tool panel */}
        <div style={{ pointerEvents: "auto" }}>
          <LeftToolPanel
            state={state}
            onLeftModeChange={(mode: LeftMode) => update({ leftMode: mode })}
            onToolChange={(tool: ActiveTool) => update({ activeTool: tool })}
            onBrushSizeChange={(size: BrushSize) => update({ brushSize: size })}
            onColorSelect={(hex) => update({ selectedColor: hex })}
            onToggleFaceOnly={() => update({ faceOnlyPaint: !state.faceOnlyPaint })}
            onToggleMirror={() => update({ mirrorPaint: !state.mirrorPaint })}
            onStickerSelect={(id) => update({ selectedSticker: id })}
          />
        </div>

        {/* Centre canvas — completely transparent in 3D/anatomy modes */}
        <div className="flex-1 relative">

          {/* View Switcher floats at top-centre, captures its own clicks */}
          <div
            className="absolute top-4 left-0 right-0 flex justify-center z-10"
            style={{ pointerEvents: "none" }}
          >
            <div style={{ pointerEvents: "auto" }}>
              <ViewSwitcher
                activeView={state.activeView}
                onChange={(view: ActiveView) => update({ activeView: view })}
              />
            </div>
          </div>

          {/* 2D mode fills the centre; 3D/anatomy modes are fully transparent */}
          {state.activeView === "2d" ? (
            <div className="absolute inset-0" style={{ pointerEvents: "auto" }}>
              <FaceGrid2D
                activeTool={state.activeTool}
                selectedColor={state.selectedColor}
                selectedFace={state.selectedFace}
                selectedTile={state.selectedTile}
                onTileSelect={(tile: SelectedTile) =>
                  update({ selectedTile: tile, selectedFace: tile.face, inspectorTarget: "tile" })
                }
                onFaceSelect={(face: FaceLabel) =>
                  update({ selectedFace: face, selectedTile: null, inspectorTarget: "face" })
                }
              />
            </div>
          ) : (
            /* Hint chip at the bottom — pointer-events:none so it doesn't block the canvas */
            <div
              className="absolute bottom-6 left-0 right-0 flex justify-center"
              style={{ pointerEvents: "none" }}
            >
              <div
                className="px-4 py-2 rounded-xl text-xs font-mono"
                style={{
                  background: "rgba(4,14,30,0.75)",
                  backdropFilter: "blur(8px)",
                  border: "1px solid rgba(60,140,220,0.2)",
                  color: "rgba(100,180,255,0.45)",
                }}
              >
                {state.activeView === "3d" && state.leftMode === "paint"
                  ? `${toolHint} · drag to rotate · scroll to zoom`
                  : state.activeView === "3d"
                  ? "3D view — drag to rotate · scroll to zoom"
                  : "Anatomy view — showing internal core"}
              </div>
            </div>
          )}
        </div>

        {/* Right inspector panel */}
        <div style={{ pointerEvents: "auto" }}>
          <RightInspector
            state={state}
            onInspectorTargetChange={(target: InspectorTarget) =>
              update({ inspectorTarget: target })
            }
          />
        </div>
      </div>

      {/* ── Status Bar ── */}
      <div style={{ pointerEvents: "auto" }}>
        <StatusBar
          state={state}
          onZoomChange={(zoom) => update({ zoomPercent: zoom })}
        />
      </div>
    </div>
  );
}
