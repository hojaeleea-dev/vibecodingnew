import "server-only";
import { neon } from "@neondatabase/serverless";

/**
 * Neon(PostgreSQL) 데이터베이스
 * 접속 문자열은 .env 의 DATABASE_URL 에서 읽는다.
 */
const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  throw new Error("DATABASE_URL 환경 변수가 설정되지 않았습니다. .env 파일을 확인하세요.");
}

const sql = neon(DATABASE_URL);

// ───────────────────────── Schema ─────────────────────────

declare global {
  var __demoboardSchema: Promise<void> | undefined;
}

/** 테이블이 없으면 생성 (프로세스당 한 번만 실행) */
function ensureSchema(): Promise<void> {
  globalThis.__demoboardSchema ??= (async () => {
    await sql`
      CREATE TABLE IF NOT EXISTS users (
        id            SERIAL PRIMARY KEY,
        username      TEXT        NOT NULL,
        password_hash TEXT        NOT NULL,
        created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
      )`;
    // 아이디는 대소문자 구분 없이 유일
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS users_username_lower_idx ON users (lower(username))`;
    await sql`
      CREATE TABLE IF NOT EXISTS sessions (
        token_hash TEXT        PRIMARY KEY,
        user_id    INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at TIMESTAMPTZ NOT NULL
      )`;
    await sql`
      CREATE TABLE IF NOT EXISTS posts (
        id         SERIAL PRIMARY KEY,
        user_id    INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title      TEXT        NOT NULL,
        content    TEXT        NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`;
    await sql`
      CREATE TABLE IF NOT EXISTS comments (
        id         SERIAL PRIMARY KEY,
        post_id    INTEGER     NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
        user_id    INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        content    TEXT        NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`;
    await sql`CREATE INDEX IF NOT EXISTS comments_post_idx ON comments (post_id)`;
  })().catch((err) => {
    globalThis.__demoboardSchema = undefined; // 실패 시 다음 요청에서 재시도
    throw err;
  });
  return globalThis.__demoboardSchema;
}

// ───────────────────────── Users ─────────────────────────

export type UserRow = { id: number; username: string; password_hash: string };

export async function findUserByUsername(username: string): Promise<UserRow | undefined> {
  await ensureSchema();
  const rows = await sql`
    SELECT id, username, password_hash FROM users WHERE lower(username) = lower(${username})`;
  return rows[0] as UserRow | undefined;
}

/** 새 사용자 생성. 아이디가 이미 있으면 null */
export async function insertUser(username: string, passwordHash: string): Promise<number | null> {
  await ensureSchema();
  const rows = await sql`
    INSERT INTO users (username, password_hash) VALUES (${username}, ${passwordHash})
    ON CONFLICT DO NOTHING
    RETURNING id`;
  return rows[0] ? (rows[0].id as number) : null;
}

// ───────────────────────── Sessions ─────────────────────────

export async function insertSession(tokenHash: string, userId: number, expiresAt: Date) {
  await ensureSchema();
  await sql`
    INSERT INTO sessions (token_hash, user_id, expires_at)
    VALUES (${tokenHash}, ${userId}, ${expiresAt.toISOString()})`;
}

export async function findSessionUser(
  tokenHash: string,
): Promise<{ id: number; username: string } | undefined> {
  await ensureSchema();
  const rows = await sql`
    SELECT u.id, u.username FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ${tokenHash} AND s.expires_at > now()`;
  return rows[0] as { id: number; username: string } | undefined;
}

export async function removeSession(tokenHash: string) {
  await ensureSchema();
  await sql`DELETE FROM sessions WHERE token_hash = ${tokenHash} OR expires_at <= now()`;
}

// ───────────────────────── Posts ─────────────────────────

export type PostListItem = {
  id: number;
  title: string;
  author: string;
  created_at: Date;
  comment_count: number;
};

export type Post = {
  id: number;
  user_id: number;
  title: string;
  content: string;
  author: string;
  created_at: Date;
  updated_at: Date;
  edited: boolean;
};

export async function listPosts(
  page: number,
  pageSize: number,
  query?: string,
): Promise<{ posts: PostListItem[]; total: number }> {
  await ensureSchema();
  // 검색어의 %, _ 는 문자 그대로 검색되도록 이스케이프
  const pattern = query ? `%${query.replace(/[\\%_]/g, "\\$&")}%` : null;

  const [countRows, posts] = await Promise.all([
    sql`
      SELECT COUNT(*)::int AS total FROM posts p
      WHERE ${pattern}::text IS NULL OR p.title ILIKE ${pattern} OR p.content ILIKE ${pattern}`,
    sql`
      SELECT p.id, p.title, u.username AS author, p.created_at,
             (SELECT COUNT(*)::int FROM comments c WHERE c.post_id = p.id) AS comment_count
      FROM posts p JOIN users u ON u.id = p.user_id
      WHERE ${pattern}::text IS NULL OR p.title ILIKE ${pattern} OR p.content ILIKE ${pattern}
      ORDER BY p.id DESC
      LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`,
  ]);

  return { posts: posts as PostListItem[], total: countRows[0].total as number };
}

export async function getPost(id: number): Promise<Post | undefined> {
  await ensureSchema();
  const rows = await sql`
    SELECT p.id, p.user_id, p.title, p.content, u.username AS author,
           p.created_at, p.updated_at, (p.updated_at > p.created_at) AS edited
    FROM posts p JOIN users u ON u.id = p.user_id
    WHERE p.id = ${id}`;
  return rows[0] as Post | undefined;
}

export async function insertPost(userId: number, title: string, content: string): Promise<number> {
  await ensureSchema();
  const rows = await sql`
    INSERT INTO posts (user_id, title, content) VALUES (${userId}, ${title}, ${content})
    RETURNING id`;
  return rows[0].id as number;
}

export async function updatePostRow(id: number, title: string, content: string) {
  await ensureSchema();
  await sql`
    UPDATE posts SET title = ${title}, content = ${content}, updated_at = now() WHERE id = ${id}`;
}

export async function deletePostRow(id: number) {
  await ensureSchema();
  await sql`DELETE FROM posts WHERE id = ${id}`;
}

// ───────────────────────── Comments ─────────────────────────

export type Comment = {
  id: number;
  user_id: number;
  author: string;
  content: string;
  created_at: Date;
};

export async function listComments(postId: number): Promise<Comment[]> {
  await ensureSchema();
  const rows = await sql`
    SELECT c.id, c.user_id, u.username AS author, c.content, c.created_at
    FROM comments c JOIN users u ON u.id = c.user_id
    WHERE c.post_id = ${postId}
    ORDER BY c.id ASC`;
  return rows as Comment[];
}

export async function getComment(
  id: number,
): Promise<{ id: number; post_id: number; user_id: number } | undefined> {
  await ensureSchema();
  const rows = await sql`SELECT id, post_id, user_id FROM comments WHERE id = ${id}`;
  return rows[0] as { id: number; post_id: number; user_id: number } | undefined;
}

export async function insertComment(postId: number, userId: number, content: string) {
  await ensureSchema();
  await sql`
    INSERT INTO comments (post_id, user_id, content) VALUES (${postId}, ${userId}, ${content})`;
}

export async function deleteCommentRow(id: number) {
  await ensureSchema();
  await sql`DELETE FROM comments WHERE id = ${id}`;
}
