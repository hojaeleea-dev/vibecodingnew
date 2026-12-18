// 사이트에 표시되는 모든 프로필 정보는 이 파일에서 관리합니다.

export const profile = {
  name: "이호재",
  nameEn: "Hojae Lee",
  role: "Python 개발자 · 바이브코더",
  tagline: "Python과 바이브코딩으로 아이디어를 빠르게 제품으로 만듭니다.",
  email: "hojae.leea@gmail.com",
  github: "https://github.com/hojaeleea-dev",
  about: [
    "Python을 주력으로 데이터 처리, 자동화, 웹 백엔드를 개발합니다.",
    "AI 코딩 도구와 함께 일하는 바이브코딩 방식으로, 아이디어를 짧은 시간 안에 동작하는 프로토타입으로 만들고 사용자 피드백에 맞춰 빠르게 다듬습니다.",
    "작게 만들고, 바로 확인하고, 계속 개선하는 것을 가장 중요하게 생각합니다.",
  ],
  principles: [
    { title: "빠른 프로토타입", body: "AI 도구로 첫 버전을 빠르게 만들고 실제로 써 보며 방향을 잡습니다." },
    { title: "검증하며 반복", body: "생성된 코드를 직접 읽고 테스트해 품질을 확인한 뒤 다음 단계로 갑니다." },
    { title: "단순한 구조", body: "나중에 다시 봐도 이해하기 쉬운 코드와 구조를 지향합니다." },
  ],
};

export const skills = [
  { group: "주력", items: ["Python"] },
  { group: "작업 방식", items: ["바이브코딩", "Claude Code", "프롬프트 설계"] },
  { group: "웹 · 데이터", items: ["Next.js", "TypeScript", "PostgreSQL", "Tailwind CSS"] },
  { group: "도구", items: ["Git", "GitHub", "Vercel"] },
];

export const projects = [
  {
    title: "DemoBoard",
    description: "회원가입·로그인과 글쓰기를 지원하는 게시판. 바이브코딩으로 설계부터 배포까지 진행했습니다.",
    tags: ["Next.js", "shadcn/ui", "Neon PostgreSQL"],
    link: "https://github.com/hojaeleea-dev/vibecodingnew/tree/master/DemoBoard",
  },
  {
    title: "DemoPort",
    description: "지금 보고 계신 개발자 프로필 사이트. PRD 작성부터 구현, Vercel 배포까지 AI와 함께 만들었습니다.",
    tags: ["Next.js", "Tailwind CSS", "Vercel"],
    link: "https://github.com/hojaeleea-dev/vibecodingnew/tree/master/DemoPort",
  },
];
