import type { Metadata } from "next";
import { Noto_Sans_KR, Pixelify_Sans } from "next/font/google";
import "./globals.css";
import "./corpusmate.css";

const sans = Noto_Sans_KR({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto",
});

const pixel = Pixelify_Sans({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-pixel",
});

export const metadata: Metadata = {
  title: "CorpusMate",
  description: "코퍼스 근거로 확인하는 영어 학습 도구",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${sans.variable} ${pixel.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
