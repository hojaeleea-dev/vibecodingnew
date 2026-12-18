import type { Metadata } from "next";
import { Game } from "@/components/Game";

export const metadata: Metadata = {
  title: "플레이 | SKYRIFT",
};

export default function PlayPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-neutral-950 p-4">
      <Game />
    </main>
  );
}
