import type { Metadata } from "next";

export const SITE_URL =
  process.env.APP_URL || "https://devrel-attribution-engine.vercel.app";

export const GITHUB_REPO_URL =
  "https://github.com/arpansinhaaaa/Sarvam-DevRel-Attribution-Engine";

export const GITHUB_ISSUES_URL = `${GITHUB_REPO_URL}/issues`;

export const CONTACT_URL = "https://www.mrsinhaaaa.in/contact";

export function buildPageMetadata(input: {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article";
}): Metadata {
  return {
    title: input.title,
    description: input.description,
    alternates: { canonical: input.path },
    openGraph: {
      title: input.title,
      description: input.description,
      url: input.path,
      type: input.type ?? "website",
      siteName: "BuildTrail",
      locale: "en_IN",
    },
    twitter: {
      card: "summary_large_image",
      title: input.title,
      description: input.description,
    },
  };
}

export function breadcrumbJsonLd(
  items: ReadonlyArray<{ name: string; path: string }>,
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${SITE_URL}${item.path}`,
    })),
  };
}

export function faqJsonLd(
  items: ReadonlyArray<readonly [string, string]>,
) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map(([question, answer]) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "BuildTrail",
    url: SITE_URL,
    sameAs: [GITHUB_REPO_URL],
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "BuildTrail",
    url: SITE_URL,
  };
}

export function softwareApplicationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "BuildTrail",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    description:
      "DevRel attribution engine that connects campaigns, events and ambassadors to verified developer outcomes.",
    url: SITE_URL,
    offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
  };
}
