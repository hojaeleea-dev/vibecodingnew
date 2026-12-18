"use client";

import { useEffect, useRef } from "react";
import { GameEngine, type EngineCallbacks } from "@/game/engine";

interface GameCanvasProps extends EngineCallbacks {
  onReady?: (engine: GameEngine) => void;
}

/** Canvas를 마운트하고 게임 엔진의 생명주기를 React 컴포넌트에 연결한다. */
export function GameCanvas(props: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // 콜백이 바뀌어도 엔진을 다시 만들지 않도록 ref로 최신 값을 참조한다.
  const latest = useRef(props);
  useEffect(() => {
    latest.current = props;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new GameEngine(canvas, {
      onPauseChange: (v) => latest.current.onPauseChange?.(v),
      onFps: (v) => latest.current.onFps?.(v),
      onScore: (v) => latest.current.onScore?.(v),
      onLives: (v) => latest.current.onLives?.(v),
      onGameOver: (v) => latest.current.onGameOver?.(v),
    });
    engine.start();
    latest.current.onReady?.(engine);
    // 개발 모드에서만 콘솔 디버깅용으로 엔진을 노출한다.
    if (process.env.NODE_ENV !== "production") {
      (window as unknown as { __skyrift?: GameEngine }).__skyrift = engine;
    }
    return () => engine.stop();
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="block h-full w-full [image-rendering:pixelated]"
      aria-label="게임 화면"
    />
  );
}
