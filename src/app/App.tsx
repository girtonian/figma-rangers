import { useRef, useState, useEffect, useCallback } from "react";
import { PixelCubeViewer, PixelCubeHandle, FaceName, FACE_ORDER } from "./components/PixelCubeViewer";
import { ViewerHUD } from "./components/ViewerHUD";
import { CubeEditor } from "./components/CubeEditor";

export default function App() {
  const cubeRef = useRef<PixelCubeHandle>(null);
  const [selectedFace, setSelectedFace] = useState<FaceName | null>(null);
  const [resetCamera, setResetCamera] = useState(0);
  const [anatomyMode, setAnatomyMode] = useState(false);
  const [editorMode, setEditorMode] = useState(false);

  // Single source of truth for selection — always syncs highlight into the 3D scene
  const selectFace = useCallback((face: FaceName | null) => {
    setSelectedFace((prev) => {
      const next = prev === face ? null : face;
      cubeRef.current?.highlightFace(next);
      return next;
    });
  }, []);

  // Keyboard shortcuts 1–9
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const idx = parseInt(e.key) - 1;
      if (idx >= 0 && idx < FACE_ORDER.length) selectFace(FACE_ORDER[idx]);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [selectFace]);

  return (
    <div
      className="size-full relative overflow-hidden"
      style={{ background: "#060e1a" }}
    >
      {/* Blueprint grid background */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            "repeating-linear-gradient(rgba(100,180,255,0.07) 0px, rgba(100,180,255,0.07) 1px, transparent 1px, transparent 40px), repeating-linear-gradient(90deg, rgba(100,180,255,0.07) 0px, rgba(100,180,255,0.07) 1px, transparent 1px, transparent 40px)",
        }}
      />
      {/* Vignette */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: "radial-gradient(ellipse at center, transparent 40%, #020810 100%)" }}
      />

      <div className="absolute inset-0">
        <PixelCubeViewer
          ref={cubeRef}
          autoSpin={false}
          spinSpeed={0.5}
          resetCamera={resetCamera}
          onFaceSelect={(face) => setSelectedFace(face)} // click handler updates state
        />
      </div>

      <ViewerHUD
        selectedFace={selectedFace}
        onSelectFace={selectFace}
        onMove={(name) => cubeRef.current?.pushMove(name)}
        onScramble={() => { selectFace(null); cubeRef.current?.scramble(); }}
        onReset={() => { cubeRef.current?.reset(); setSelectedFace(null); }}
        anatomyMode={anatomyMode}
        onToggleAnatomy={() => {
          const next = !anatomyMode;
          setAnatomyMode(next);
          cubeRef.current?.showAnatomy(next);
          if (next) selectFace(null);
        }}
        onEditCube={() => setEditorMode(true)}
      />

      {editorMode && (
        <CubeEditor cubeRef={cubeRef} onClose={() => setEditorMode(false)} />
      )}
    </div>
  );
}
