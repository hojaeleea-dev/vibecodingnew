import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function TitlePage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[radial-gradient(ellipse_at_top,#1e3a5f,#0a0a0a_70%)] p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="font-mono text-4xl font-black tracking-[0.3em] text-sky-300">
            SKYRIFT
          </CardTitle>
          <CardDescription>하늘의 균열에서 내려오는 기계 군단을 막아라</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <Button size="lg" nativeButton={false} render={<Link href="/play" />}>
            게임 시작
          </Button>
          <Button size="lg" variant="secondary" disabled>
            조작법 (준비 중)
          </Button>
          <Button size="lg" variant="secondary" disabled>
            랭킹 (준비 중)
          </Button>
        </CardContent>
        <CardFooter className="justify-center font-mono text-xs text-muted-foreground">
          방향키 이동 · Space 회피 · Z 사격 · X 폭탄 · Esc
        </CardFooter>
      </Card>
    </main>
  );
}
