import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "IF2 Soul-Link Tracker",
  description: "Shared soul-link nuzlocke tracker for Pokémon Infinite Fusion 2: Hoenn",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
