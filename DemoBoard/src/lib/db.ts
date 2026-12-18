import "server-only";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

/**
 * SQLite 데이터베이스 (Node.js 내장 node:sqlite 사용, 별도 네이티브 모듈 불필요)
 * 파일 위치: <프로젝트>/data/demoboard.db
 */
const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "demoboard.db");

declare global {
  var __demoboardDb: DatabaseSync | undefined;
}

function open(): DatabaseSync {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(DB_FILE);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      username      TEXT    NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT    NOT NULL,
      created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT    PRIMARY KEY,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS posts (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title      TEXT    NOT NULL,
      content    TEXT    NOT NULL,
      created_at TEXT    NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS comments (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id    INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      content    TEXT    NOT NULL,
      created_at TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_comments_post ON comments(post_id);
  `);
  return db;
}

// 개발 모드의 HMR에서 연결이 중복 생성되지 않도록 전역에 보관
export const db: DatabaseSync = globalThis.__demoboardDb ?? open();
if (process.env.NODE_ENV !== "production") globalThis.__demoboardDb = db;

// ───────────────────────── Users ─────────────────────────

export type UserRow = { id: number; username: string; password_hash: string };

export function findUserByUsername(username: string): UserRow | undefined {
  return db
    .prepare("SELECT id, username, password_hash FROM users WHERE username = ?")
    .get(username) as UserRow | undefined;
}

export function insertUser(username: string, passwordHash: string): number {
  const result = db
    .prepare("INSERT INTO users (username, password_hash) VALUES (?, ?)")
    .run(username, passwordHash);
  return Number(result.lastInsertRowid);
}

// ───────────────────────── Sessions ─────────────────────────

export function insertSession(tokenHash: string, userId: number, expiresAt: number) {
  db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").run(
    tokenHash,
    userId,
    expiresAt,
  );
}

export function findSessionUser(tokenHash: string): { id: number; username: string } | undefined {
  return db
    .prepare(
      `SELECT u.id, u.username FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > strftime('%s', 'now') * 1000`,
    )
    .get(tokenHash) as { id: number; username: string } | undefined;
}

export function removeSession(tokenHash: string) {
  db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
  db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(Date.now());
}

// ───────────────────────── Posts ─────────────────────────

export type PostListItem = {
  id: number;
  title: string;
  author: string;
  created_at: string;
  comment_count: number;
};

export type Post = {
  id: number;
  user_id: number;
  title: string;
  content: string;
  author: string;
  created_at: string;
  updated_at: string;
};

export function listPosts(
  page: number,
  pageSize: number,
  query?: string,
): { posts: PostListItem[]; total: number } {
  const where = query ? "WHERE p.title LIKE ? OR p.content LIKE ?" : "";
  const args = query ? [`%${query}%`, `%${query}%`] : [];

  const { total } = db
    .prepare(`SELECT COUNT(*) AS total FROM posts p ${where}`)
    .get(...args) as { total: number };

  const posts = db
    .prepare(
      `SELECT p.id, p.title, u.username AS author, p.created_at,
              (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comment_count
       FROM posts p JOIN users u ON u.id = p.user_id
       ${where}
       ORDER BY p.id DESC
       LIMIT ? OFFSET ?`,
    )
    .all(...args, pageSize, (page - 1) * pageSize) as PostListItem[];

  return { posts, total };
}

export function getPost(id: number): Post | undefined {
  return db
    .prepare(
      `SELECT p.id, p.user_id, p.title, p.content, u.username AS author, p.created_at, p.updated_at
       FROM posts p JOIN users u ON u.id = p.user_id
       WHERE p.id = ?`,
    )
    .get(id) as Post | undefined;
}

export function insertPost(userId: number, title: string, content: string): number {
  const result = db
    .prepare("INSERT INTO posts (user_id, title, content) VALUES (?, ?, ?)")
    .run(userId, title, content);
  return Number(result.lastInsertRowid);
}

export function updatePostRow(id: number, title: string, content: string) {
  db.prepare(
    "UPDATE posts SET title = ?, content = ?, updated_at = datetime('now') WHERE id = ?",
  ).run(title, content, id);
}

export function deletePostRow(id: number) {
  db.prepare("DELETE FROM posts WHERE id = ?").run(id);
}

// ───────────────────────── Comments ─────────────────────────

export type Comment = {
  id: number;
  user_id: number;
  author: string;
  content: string;
  created_at: string;
};

export function listComments(postId: number): Comment[] {
  return db
    .prepare(
      `SELECT c.id, c.user_id, u.username AS author, c.content, c.created_at
       FROM comments c JOIN users u ON u.id = c.user_id
       WHERE c.post_id = ?
       ORDER BY c.id ASC`,
    )
    .all(postId) as Comment[];
}

export function getComment(id: number): { id: number; post_id: number; user_id: number } | undefined {
  return db.prepare("SELECT id, post_id, user_id FROM comments WHERE id = ?").get(id) as
    | { id: number; post_id: number; user_id: number }
    | undefined;
}

export function insertComment(postId: number, userId: number, content: string) {
  db.prepare("INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)").run(
    postId,
    userId,
    content,
  );
}

export function deleteCommentRow(id: number) {
  db.prepare("DELETE FROM comments WHERE id = ?").run(id);
}
