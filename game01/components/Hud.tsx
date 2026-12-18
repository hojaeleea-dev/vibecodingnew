"use client";

import { Pause } from "lucide-react";
import { Button } from "@/components/ui/button";

interface HudProps {
  score: number;
  lives: number;
  stage: number;
  fps: number;
  onPause: () => void;
}

/** 잔기 아이콘 (작은 기체 실루엣) */
function LifeIcon() {
  return (
    <svg viewBox="0 0 12 12" className="size-3" aria-hidden>
      <path d="M6 0 L8 5 L12 8 L12 9 L6 8 L0 9 L0 8 L4 5 Z" fill="#e6edf3" />
    </svg>
  );
}

export function Hud({ score, lives, stage, fps, onPause }: HudProps) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3 font-mono text-xs text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)] sm:text-sm">
      <div className="space-y-1">
        <div>
          SCORE <span className="tabular-nums">{score.toString().padStart(7, "0")}</span>
        </div>
        <div className="flex items-center gap-2 text-white/70">
          <span>STAGE {stage}</span>
          <span className="flex gap-0.5" aria-label={`잔기 ${lives}`}>
            {Array.from({ length: Math.max(0, lives) }, (_, i) => (
              <LifeIcon key={i} />
            ))}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className="tabular-nums text-white/60">{fps} FPS</span>
        <Button
          size="icon-sm"
          variant="secondary"
          className="pointer-events-auto bg-black/40 text-white hover:bg-black/60"
          onClick={onPause}
          aria-label="일시정지"
        >
          <Pause />
        </Button>
      </div>
    </div>
  );
}
