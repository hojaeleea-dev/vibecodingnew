import Link from "next/link";
import { Suspense } from "react";
import { MessageSquareText } from "lucide-react";
import { UserNav } from "@/components/user-nav";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-10 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-4xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <MessageSquareText className="size-5" />
          DemoBoard
        </Link>
        {/* 세션(쿠키)을 읽는 부분만 요청 시점에 스트리밍 */}
        <Suspense fallback={<div className="h-8 w-40 animate-pulse rounded-md bg-muted" />}>
          <UserNav />
        </Suspense>
      </div>
    </header>
  );
}
