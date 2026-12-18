import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "이호재 | Python 개발자 · 바이브코더",
  description: "Python과 바이브코딩으로 아이디어를 빠르게 제품으로 만드는 개발자 이호재의 프로필입니다.",
  openGraph: {
    title: "이호재 | Python 개발자 · 바이브코더",
    description: "Python과 바이브코딩으로 아이디어를 빠르게 제품으로 만드는 개발자",
    type: "website",
    locale: "ko_KR",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${geistSans.variable} ${geistMono.variable} h-full scroll-smooth antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
