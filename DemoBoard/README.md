# DemoBoard

Next.js 16 (App Router) + TypeScript + shadcn/ui 로 만든 게시판 데모입니다.

## 기능

- 회원가입 / 로그인 / 로그아웃 (아이디 + 비밀번호만 사용)
  - 비밀번호는 bcrypt 해시로 저장, 세션은 httpOnly 쿠키 + DB 세션 토큰(7일)
- 게시판: 목록(페이지네이션, 검색), 글쓰기, 상세, 수정, 삭제 (본인 글만 수정/삭제)
- 댓글 작성 / 삭제 (본인 댓글만 삭제)
- 로그인하지 않으면 모든 게시판 페이지는 `/login` 으로 이동

## 실행

데이터베이스는 [Neon](https://neon.tech) (PostgreSQL)을 사용합니다.
프로젝트 루트에 `.env` 파일을 만들고 접속 문자열을 넣으세요 (`.env` 는 git에 커밋되지 않습니다).

```bash
DATABASE_URL="postgresql://<user>:<password>@<host>/<db>?sslmode=require"
```

```bash
npm install
npm run dev      # http://localhost:3000
```

테이블(users, sessions, posts, comments)은 첫 요청 때 자동으로 생성됩니다.

## 구조

```
src/
  app/
    actions/auth.ts      # 회원가입·로그인·로그아웃 Server Actions
    actions/posts.ts     # 게시글·댓글 Server Actions
    page.tsx             # 게시글 목록
    login/, signup/      # 인증 페이지
    posts/new/           # 글쓰기
    posts/[id]/          # 상세 + 댓글
    posts/[id]/edit/     # 수정
  components/            # 헤더, 폼 등 (ui/ 는 shadcn 컴포넌트)
  lib/
    db.ts                # Neon(PostgreSQL) 스키마와 쿼리
    session.ts           # 세션 쿠키 처리
    auth.ts              # requireUser()
```
