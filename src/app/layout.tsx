import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OneClick Content — One piece of content. A week of posts. One click.",
  description:
    "Turn a blog post, YouTube video, or raw text into a full week of ready-to-publish social media posts for every platform — with one click.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{const t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
