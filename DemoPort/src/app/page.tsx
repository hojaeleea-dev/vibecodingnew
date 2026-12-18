import { ArrowRight, ArrowUpRight, Mail } from "lucide-react";
import { profile, projects, skills } from "@/data/profile";

const nav = [
  { href: "#about", label: "소개" },
  { href: "#skills", label: "기술" },
  { href: "#projects", label: "프로젝트" },
  { href: "#contact", label: "연락처" },
];

function SectionTitle({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="mb-10">
      <p className="font-mono text-sm text-accent">{eyebrow}</p>
      <h2 className="mt-2 text-3xl font-bold tracking-tight">{title}</h2>
    </div>
  );
}

export default function Home() {
  return (
    <>
      <header className="sticky top-0 z-10 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
          <a href="#top" className="font-semibold tracking-tight">
            {profile.name}
            <span className="ml-2 font-mono text-sm font-normal text-muted">{profile.nameEn}</span>
          </a>
          <nav className="hidden gap-6 text-sm text-muted sm:flex">
            {nav.map((item) => (
              <a key={item.href} href={item.href} className="transition-colors hover:text-foreground">
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <main id="top" className="mx-auto w-full max-w-5xl flex-1 px-6">
        {/* Hero */}
        <section className="flex min-h-[calc(100svh-4rem)] flex-col justify-center py-20">
          <p className="font-mono text-sm text-accent">{profile.role}</p>
          <h1 className="mt-4 text-5xl font-bold tracking-tight sm:text-6xl">
            안녕하세요,
            <br />
            {profile.name}입니다.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">{profile.tagline}</p>
          <div className="mt-10 flex flex-wrap gap-3">
            <a
              href={`mailto:${profile.email}`}
              className="inline-flex items-center gap-2 rounded-lg bg-foreground px-5 py-3 text-sm font-medium text-background transition-opacity hover:opacity-85"
            >
              <Mail className="size-4" aria-hidden />
              연락하기
            </a>
            <a
              href="#projects"
              className="inline-flex items-center gap-2 rounded-lg border border-border px-5 py-3 text-sm font-medium transition-colors hover:bg-card"
            >
              프로젝트 보기
              <ArrowRight className="size-4" aria-hidden />
            </a>
          </div>
        </section>

        {/* About */}
        <section id="about" className="border-t border-border py-24">
          <SectionTitle eyebrow="01. About" title="소개" />
          <div className="grid gap-12 md:grid-cols-5">
            <div className="space-y-4 text-lg leading-relaxed text-muted md:col-span-3">
              {profile.about.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            <ul className="space-y-6 md:col-span-2">
              {profile.principles.map((item) => (
                <li key={item.title} className="border-l-2 border-accent pl-4">
                  <p className="font-semibold">{item.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{item.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Skills */}
        <section id="skills" className="border-t border-border py-24">
          <SectionTitle eyebrow="02. Skills" title="기술 스택" />
          <dl className="grid gap-8 sm:grid-cols-2">
            {skills.map((group) => (
              <div key={group.group}>
                <dt className="text-sm font-medium text-muted">{group.group}</dt>
                <dd className="mt-3 flex flex-wrap gap-2">
                  {group.items.map((skill) => (
                    <span
                      key={skill}
                      className={
                        group.group === "주력"
                          ? "rounded-md bg-accent-soft px-3 py-1.5 text-sm font-semibold text-accent"
                          : "rounded-md border border-border bg-card px-3 py-1.5 text-sm"
                      }
                    >
                      {skill}
                    </span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Projects */}
        <section id="projects" className="border-t border-border py-24">
          <SectionTitle eyebrow="03. Projects" title="프로젝트" />
          <div className="grid gap-6 md:grid-cols-2">
            {projects.map((project) => (
              <a
                key={project.title}
                href={project.link}
                target="_blank"
                rel="noreferrer"
                className="group flex flex-col rounded-xl border border-border bg-card p-6 transition-colors hover:border-accent"
              >
                <div className="flex items-start justify-between gap-4">
                  <h3 className="text-xl font-semibold">{project.title}</h3>
                  <ArrowUpRight
                    className="size-5 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent"
                    aria-hidden
                  />
                </div>
                <p className="mt-3 flex-1 leading-relaxed text-muted">{project.description}</p>
                <ul className="mt-6 flex flex-wrap gap-2">
                  {project.tags.map((tag) => (
                    <li key={tag} className="font-mono text-xs text-muted">
                      #{tag}
                    </li>
                  ))}
                </ul>
              </a>
            ))}
          </div>
        </section>

        {/* Contact */}
        <section id="contact" className="border-t border-border py-24">
          <SectionTitle eyebrow="04. Contact" title="연락처" />
          <p className="max-w-xl text-lg leading-relaxed text-muted">
            협업 제안, 프로젝트 문의, 채용 관련 연락 모두 환영합니다. 이메일로 편하게 연락 주세요.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href={`mailto:${profile.email}`}
              className="inline-flex items-center gap-2 rounded-lg bg-foreground px-5 py-3 font-mono text-sm text-background transition-opacity hover:opacity-85"
            >
              <Mail className="size-4" aria-hidden />
              {profile.email}
            </a>
            <a
              href={profile.github}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-border px-5 py-3 text-sm font-medium transition-colors hover:bg-card"
            >
              GitHub
              <ArrowUpRight className="size-4" aria-hidden />
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8 text-center text-sm text-muted">
        © 2026 {profile.name}. Built with Next.js & 바이브코딩.
      </footer>
    </>
  );
}
