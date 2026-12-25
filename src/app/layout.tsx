import type { Metadata, Viewport } from "next";
import "./globals.css";

const DESCRIPTION =
  "Measure what developer programmes actually produce: connect campaigns, events and ambassadors to real developer outcomes with evidence behind every number.";

export const metadata: Metadata = {
  title: {
    default: "DevRel Attribution Engine",
    template: "%s · DevRel Attribution Engine",
  },
  description: DESCRIPTION,
  applicationName: "DevRel Attribution Engine",
  keywords: [
    "DevRel",
    "developer relations",
    "developer programme analytics",
    "attribution",
    "ambassador programme",
    "Sarvam AI",
  ],
  openGraph: {
    title: "DevRel Attribution Engine",
    description: DESCRIPTION,
    type: "website",
    siteName: "DevRel Attribution Engine",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "DevRel Attribution Engine",
    description: DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#171717",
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
