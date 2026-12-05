import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Clutter Cleaner | Smart Vault",
  description:
    "A calmer home for screenshots, receipts, tickets, and all the files you mean to find later.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
