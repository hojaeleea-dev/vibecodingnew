"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import {
  deleteCommentRow,
  deletePostRow,
  getComment,
  getPost,
  insertComment,
  insertPost,
  updatePostRow,
} from "@/lib/db";

export type PostFormState = { error?: string; title?: string; content?: string } | undefined;

function readPostForm(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();
  let error: string | undefined;
  if (!title) error = "제목을 입력해 주세요.";
  else if (title.length > 100) error = "제목은 100자 이내로 입력해 주세요.";
  else if (!content) error = "내용을 입력해 주세요.";
  else if (content.length > 10000) error = "내용은 10,000자 이내로 입력해 주세요.";
  return { title, content, error };
}

export async function createPost(_prev: PostFormState, formData: FormData): Promise<PostFormState> {
  const user = await requireUser();
  const { title, content, error } = readPostForm(formData);
  if (error) return { error, title, content };

  const id = await insertPost(user.id, title, content);
  revalidatePath("/", "layout");
  redirect(`/posts/${id}`);
}

export async function updatePost(
  postId: number,
  _prev: PostFormState,
  formData: FormData,
): Promise<PostFormState> {
  const user = await requireUser();
  const post = await getPost(postId);
  if (!post) return { error: "게시글을 찾을 수 없습니다." };
  if (post.user_id !== user.id) return { error: "본인이 작성한 글만 수정할 수 있습니다." };

  const { title, content, error } = readPostForm(formData);
  if (error) return { error, title, content };

  await updatePostRow(postId, title, content);
  revalidatePath("/", "layout");
  redirect(`/posts/${postId}`);
}

export async function deletePost(postId: number) {
  const user = await requireUser();
  const post = await getPost(postId);
  if (post && post.user_id === user.id) await deletePostRow(postId);
  revalidatePath("/", "layout");
  redirect("/");
}

export type CommentFormState = { error?: string; ok?: number } | undefined;

export async function addComment(
  postId: number,
  _prev: CommentFormState,
  formData: FormData,
): Promise<CommentFormState> {
  const user = await requireUser();
  const content = String(formData.get("content") ?? "").trim();
  if (!content) return { error: "댓글 내용을 입력해 주세요." };
  if (content.length > 1000) return { error: "댓글은 1,000자 이내로 입력해 주세요." };
  if (!(await getPost(postId))) return { error: "게시글을 찾을 수 없습니다." };

  await insertComment(postId, user.id, content);
  revalidatePath("/", "layout");
  return { ok: Date.now() };
}

export async function deleteComment(commentId: number) {
  const user = await requireUser();
  const comment = await getComment(commentId);
  if (!comment) redirect("/");
  if (comment.user_id === user.id) await deleteCommentRow(commentId);
  revalidatePath("/", "layout");
  redirect(`/posts/${comment.post_id}`);
}
