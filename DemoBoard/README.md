# DemoBoard

Next.js 16 (App Router) + TypeScript + shadcn/ui 로 만든 게시판 데모입니다.

## 기능

- 회원가입 / 로그인 / 로그아웃 (아이디 + 비밀번호만 사용)
  - 비밀번호는 bcrypt 해시로 저장, 세션은 httpOnly 쿠키 + DB 세션 토큰(7일)
- 게시판: 목록(페이지네이션, 검색), 글쓰기, 상세, 수정, 삭제 (본인 글만 수정/삭제)
- 댓글 작성 / 삭제 (본인 댓글만 삭제)
- 로그인하지 않으면 모든 게시판 페이지는 `/login` 으로 이동

## 실행

Node.js 22.13 이상이 필요합니다 (내장 `node:sqlite` 사용, 별도 DB 설치 불필요).

```bash
npm install
npm run dev      # http://localhost:3000
```

DB 파일은 처음 실행 시 `data/demoboard.db` 에 자동 생성됩니다. 초기화하려면 `data` 폴더를 지우면 됩니다.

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
    db.ts                # SQLite 스키마와 쿼리
    session.ts           # 세션 쿠키 처리
    auth.ts              # requireUser()
```
