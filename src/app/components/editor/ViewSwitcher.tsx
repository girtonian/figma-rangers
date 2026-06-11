import { Box, Grid, Layers } from "lucide-react";
import { ActiveView } from "./types";

interface ViewSwitcherProps {
  activeView: ActiveView;
  onChange: (view: ActiveView) => void;
}

const VIEWS: { id: ActiveView; label: string; Icon: React.FC<{ size: number }> }[] = [
  { id: "3d", label: "3D View", Icon: Box },
  { id: "2d", label: "2D Face Grid", Icon: Grid },
  { id: "anatomy", label: "Anatomy", Icon: Layers },
];

export function ViewSwitcher({ activeView, onChange }: ViewSwitcherProps) {
  return (
    <div
      className="flex items-center gap-0.5 rounded-xl p-1"
      style={{
        background: "rgba(4,14,30,0.88)",
        backdropFilter: "blur(12px)",
        border: "1px solid rgba(60,140,220,0.2)",
        boxShadow: "0 4px 24px rgba(0,0,0,0.5)",
      }}
    >
      {VIEWS.map(({ id, label, Icon }) => {
        const active = activeView === id;
        return (
          <button
            key={id}
            onClick={() => onChange(id)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
            style={{
              background: active ? "rgba(30,100,200,0.3)" : "transparent",
              color: active ? "#7dd4fc" : "rgba(120,180,240,0.5)",
              border: `1px solid ${active ? "rgba(80,160,255,0.4)" : "transparent"}`,
              boxShadow: active ? "0 0 10px rgba(30,120,220,0.25)" : "none",
            }}
          >
            <Icon size={12} />
            {label}
          </button>
        );
      })}
    </div>
  );
}
