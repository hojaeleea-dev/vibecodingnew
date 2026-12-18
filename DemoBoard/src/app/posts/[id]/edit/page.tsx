import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { updatePost } from "@/app/actions/posts";
import { PostForm } from "@/components/post-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { getPost } from "@/lib/db";

export const metadata = { title: "글 수정 · DemoBoard" };

export default function EditPostPage(props: PageProps<"/posts/[id]/edit">) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">글 수정</CardTitle>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<div className="h-96 animate-pulse rounded-md bg-muted" />}>
          <EditForm params={props.params} />
        </Suspense>
      </CardContent>
    </Card>
  );
}

async function EditForm({ params }: { params: PageProps<"/posts/[id]/edit">["params"] }) {
  const user = await requireUser();
  const id = Number((await params).id);
  const post = Number.isInteger(id) ? await getPost(id) : undefined;
  if (!post) notFound();
  if (post.user_id !== user.id) redirect(`/posts/${post.id}`);

  return (
    <PostForm
      action={updatePost.bind(null, post.id)}
      initial={{ title: post.title, content: post.content }}
      submitLabel="수정 완료"
      cancelHref={`/posts/${post.id}`}
    />
  );
}
