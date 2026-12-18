import Link from "next/link";
import { Suspense } from "react";
import { ChevronLeft, ChevronRight, PenLine, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireUser } from "@/lib/auth";
import { listPosts } from "@/lib/db";
import { formatDate } from "@/lib/format";

const PAGE_SIZE = 10;

export default function BoardPage(props: PageProps<"/">) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <CardTitle className="text-xl">자유게시판</CardTitle>
        <Link href="/posts/new" className={buttonVariants()}>
          <PenLine />
          글쓰기
        </Link>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<ListSkeleton />}>
          <PostList searchParams={props.searchParams} />
        </Suspense>
      </CardContent>
    </Card>
  );
}

async function PostList({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  await requireUser();

  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const requested = Number(typeof sp.page === "string" ? sp.page : 1);
  const page = Number.isInteger(requested) && requested > 0 ? requested : 1;

  const { posts, total } = await listPosts(page, PAGE_SIZE, q || undefined);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const pageHref = (p: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (p > 1) params.set("page", String(p));
    const s = params.toString();
    return s ? `/?${s}` : "/";
  };

  return (
    <div className="flex flex-col gap-4">
      <form action="/" className="flex gap-2">
        <Input name="q" defaultValue={q} placeholder="제목 또는 내용 검색" className="max-w-xs" />
        <Button type="submit" variant="outline">
          <Search />
          검색
        </Button>
        {q && (
          <Link href="/" className={buttonVariants({ variant: "ghost" })}>
            초기화
          </Link>
        )}
      </form>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-16 text-center">번호</TableHead>
            <TableHead>제목</TableHead>
            <TableHead className="w-32">작성자</TableHead>
            <TableHead className="w-28 text-center">작성일</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {posts.length === 0 ? (
            <TableRow>
              <TableCell colSpan={4} className="h-32 text-center text-muted-foreground">
                {q ? "검색 결과가 없습니다." : "아직 게시글이 없습니다. 첫 글을 작성해 보세요!"}
              </TableCell>
            </TableRow>
          ) : (
            posts.map((post) => (
              <TableRow key={post.id}>
                <TableCell className="text-center text-muted-foreground">{post.id}</TableCell>
                <TableCell className="max-w-0">
                  <Link
                    href={`/posts/${post.id}`}
                    className="flex items-center gap-2 font-medium hover:underline"
                  >
                    <span className="truncate">{post.title}</span>
                    {post.comment_count > 0 && (
                      <Badge variant="secondary" className="shrink-0">
                        {post.comment_count}
                      </Badge>
                    )}
                  </Link>
                </TableCell>
                <TableCell className="truncate">{post.author}</TableCell>
                <TableCell className="text-center text-muted-foreground">
                  {formatDate(post.created_at, false)}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>총 {total}개</span>
        <div className="flex items-center gap-2">
          {page > 1 ? (
            <Link href={pageHref(page - 1)} className={buttonVariants({ variant: "outline", size: "sm" })}>
              <ChevronLeft />
              이전
            </Link>
          ) : (
            <Button variant="outline" size="sm" disabled>
              <ChevronLeft />
              이전
            </Button>
          )}
          <span className="px-2">
            {page} / {totalPages}
          </span>
          {page < totalPages ? (
            <Link href={pageHref(page + 1)} className={buttonVariants({ variant: "outline", size: "sm" })}>
              다음
              <ChevronRight />
            </Link>
          ) : (
            <Button variant="outline" size="sm" disabled>
              다음
              <ChevronRight />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-9 animate-pulse rounded-md bg-muted" />
      ))}
    </div>
  );
}
