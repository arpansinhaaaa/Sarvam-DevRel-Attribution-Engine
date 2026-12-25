import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DevRel Attribution Engine",
  description:
    "Measure what developer programmes actually produce: connect campaigns, events and ambassadors to real developer outcomes.",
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
