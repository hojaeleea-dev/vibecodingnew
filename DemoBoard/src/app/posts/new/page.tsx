import { Suspense } from "react";
import { createPost } from "@/app/actions/posts";
import { PostForm } from "@/components/post-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "글쓰기 · DemoBoard" };

export default function NewPostPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">글쓰기</CardTitle>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<div className="h-96 animate-pulse rounded-md bg-muted" />}>
          <NewPostForm />
        </Suspense>
      </CardContent>
    </Card>
  );
}

async function NewPostForm() {
  await requireUser();
  return <PostForm action={createPost} submitLabel="등록" cancelHref="/" />;
}
