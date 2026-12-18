import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, Pencil } from "lucide-react";
import { deleteComment, deletePost } from "@/app/actions/posts";
import { CommentForm } from "@/components/comment-form";
import { DeleteButton } from "@/components/delete-button";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { requireUser } from "@/lib/auth";
import { getPost, listComments } from "@/lib/db";
import { formatDate } from "@/lib/format";

export default function PostPage(props: PageProps<"/posts/[id]">) {
  return (
    <div className="flex flex-col gap-4">
      <Link href="/" className={buttonVariants({ variant: "ghost", size: "sm", className: "self-start" })}>
        <ArrowLeft />
        목록으로
      </Link>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
        <PostDetail params={props.params} />
      </Suspense>
    </div>
  );
}

async function PostDetail({ params }: { params: PageProps<"/posts/[id]">["params"] }) {
  const user = await requireUser();
  const id = Number((await params).id);
  const post = Number.isInteger(id) ? getPost(id) : undefined;
  if (!post) notFound();

  const comments = listComments(post.id);
  const isOwner = post.user_id === user.id;
  const edited = post.updated_at !== post.created_at;

  return (
    <>
      <Card>
        <CardHeader className="gap-2">
          <CardTitle className="text-2xl break-words">{post.title}</CardTitle>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{post.author}</span>
            <span>{formatDate(post.created_at)}</span>
            {edited && <span>(수정됨 {formatDate(post.updated_at)})</span>}
          </div>
        </CardHeader>
        <Separator />
        <CardContent className="min-h-40 whitespace-pre-wrap break-words leading-7">
          {post.content}
        </CardContent>
        {isOwner && (
          <CardFooter className="justify-end gap-2">
            <Link
              href={`/posts/${post.id}/edit`}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <Pencil />
              수정
            </Link>
            <DeleteButton
              action={deletePost.bind(null, post.id)}
              confirmMessage="이 게시글을 삭제할까요? 댓글도 함께 삭제됩니다."
            />
          </CardFooter>
        )}
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>댓글 {comments.length}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {comments.length > 0 && (
            <ul className="flex flex-col divide-y">
              {comments.map((c) => (
                <li key={c.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-medium">{c.author}</span>
                      <span className="text-muted-foreground">{formatDate(c.created_at)}</span>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap break-words text-sm">{c.content}</p>
                  </div>
                  {c.user_id === user.id && (
                    <DeleteButton
                      action={deleteComment.bind(null, c.id)}
                      confirmMessage="이 댓글을 삭제할까요?"
                      variant="ghost"
                    />
                  )}
                </li>
              ))}
            </ul>
          )}
          <CommentForm postId={post.id} />
        </CardContent>
      </Card>
    </>
  );
}
