import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MooMoo quotes",
  description: "Pull latest prices through MooMoo / Futu OpenAPI",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
