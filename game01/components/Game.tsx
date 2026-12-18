"use client";

import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { GameCanvas } from "@/components/GameCanvas";
import { Hud } from "@/components/Hud";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { START_LIVES } from "@/game/constants";
import type { GameEngine } from "@/game/engine";

function Overlay({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-black/60 p-6 backdrop-blur-sm">
      <Card className="w-full max-w-xs">
        <CardHeader>
          <CardTitle className="text-center tracking-widest">{title}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">{children}</CardContent>
      </Card>
    </div>
  );
}

/** 게임 화면: Canvas + HUD + 일시정지 / 게임오버 오버레이 */
export function Game() {
  const engineRef = useRef<GameEngine | null>(null);
  const [paused, setPaused] = useState(false);
  const [fps, setFps] = useState(0);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(START_LIVES);
  const [finalScore, setFinalScore] = useState<number | null>(null);
  // key를 바꾸면 GameCanvas가 다시 마운트되어 게임이 처음부터 시작된다.
  const [runId, setRunId] = useState(0);

  const restart = () => {
    setPaused(false);
    setFinalScore(null);
    setScore(0);
    setLives(START_LIVES);
    setRunId((n) => n + 1);
  };

  const toTitle = (
    <Button variant="ghost" nativeButton={false} render={<Link href="/" />}>
      타이틀로
    </Button>
  );

  return (
    <div className="relative aspect-[3/4] h-[min(100dvh-2rem,calc((100vw-2rem)*4/3))] overflow-hidden rounded-xl border border-white/10 bg-black shadow-2xl">
      <GameCanvas
        key={runId}
        onReady={(engine) => (engineRef.current = engine)}
        onPauseChange={setPaused}
        onFps={setFps}
        onScore={setScore}
        onLives={setLives}
        onGameOver={setFinalScore}
      />
      <Hud
        score={score}
        lives={lives}
        stage={1}
        fps={fps}
        onPause={() => engineRef.current?.setPaused(true)}
      />

      {paused && finalScore === null && (
        <Overlay title="PAUSED">
          <Button autoFocus onClick={() => engineRef.current?.setPaused(false)}>
            계속하기
          </Button>
          <Button variant="secondary" onClick={restart}>
            재시작
          </Button>
          {toTitle}
        </Overlay>
      )}

      {finalScore !== null && (
        <Overlay title="GAME OVER">
          <p className="mb-2 text-center font-mono text-2xl tabular-nums">
            {finalScore.toLocaleString()}
          </p>
          <Button autoFocus onClick={restart}>
            다시 하기
          </Button>
          {toTitle}
        </Overlay>
      )}
    </div>
  );
}
