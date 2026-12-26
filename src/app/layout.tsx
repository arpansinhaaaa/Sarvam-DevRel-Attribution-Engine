import type { Metadata, Viewport } from "next";
import { organizationJsonLd, websiteJsonLd } from "@/lib/seo";
import "./globals.css";

const DESCRIPTION =
  "Measure what developer programmes actually produce: connect campaigns, events and ambassadors to real developer outcomes with evidence behind every number.";

const SITE_URL =
  process.env.APP_URL || "https://devrel-attribution-engine.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "BuildTrail",
    template: "%s · BuildTrail",
  },
  description: DESCRIPTION,
  applicationName: "BuildTrail",
  keywords: [
    "DevRel",
    "developer relations",
    "developer programme analytics",
    "attribution",
    "ambassador programme",
    "Sarvam AI",
  ],
  openGraph: {
    title: "BuildTrail",
    description: DESCRIPTION,
    type: "website",
    siteName: "BuildTrail",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "BuildTrail",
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
  themeColor: "#EEF0F7",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
      </head>
      <body>
        {children}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationJsonLd()).replace(/</g, "\\u003c"),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(websiteJsonLd()).replace(/</g, "\\u003c"),
          }}
        />
      </body>
    </html>
  );
}
