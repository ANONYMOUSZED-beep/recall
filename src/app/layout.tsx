import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Recall",
  description: "Saves that come back to you at the moment of need.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">
        <nav className="border-b border-stone-200 bg-white/70 backdrop-blur">
          <div className="mx-auto flex max-w-2xl items-center justify-between px-6 py-3">
            <Link href="/" className="font-semibold tracking-tight text-stone-900">
              Recall
            </Link>
            <div className="flex gap-4 text-sm text-stone-500">
              <Link href="/" className="hover:text-stone-900">
                Relevant now
              </Link>
              <Link href="/all" className="hover:text-stone-900">
                All saves
              </Link>
            </div>
          </div>
        </nav>
        {children}
      </body>
    </html>
  );
}
