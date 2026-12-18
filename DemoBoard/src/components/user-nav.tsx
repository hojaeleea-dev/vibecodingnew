import Link from "next/link";
import { LogOut, UserRound } from "lucide-react";
import { logout } from "@/app/actions/auth";
import { Button, buttonVariants } from "@/components/ui/button";
import { getSessionUser } from "@/lib/session";

export async function UserNav() {
  const user = await getSessionUser();

  if (!user) {
    return (
      <nav className="flex items-center gap-2">
        <Link href="/login" className={buttonVariants({ variant: "ghost", size: "sm" })}>
          로그인
        </Link>
        <Link href="/signup" className={buttonVariants({ size: "sm" })}>
          회원가입
        </Link>
      </nav>
    );
  }

  return (
    <nav className="flex items-center gap-3">
      <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <UserRound className="size-4" />
        <span className="font-medium text-foreground">{user.username}</span>님
      </span>
      <form action={logout}>
        <Button type="submit" variant="outline" size="sm">
          <LogOut />
          로그아웃
        </Button>
      </form>
    </nav>
  );
}
