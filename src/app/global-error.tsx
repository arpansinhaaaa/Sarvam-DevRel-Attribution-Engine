"use client";

import Link from "next/link";
import { useEffect } from "react";
import { reportClientError } from "@/lib/client-error";

/**
 * Last-resort boundary for errors thrown in the root layout. It replaces the
 * root layout, so it renders its own html/body and uses inline styles instead
 * of Tailwind classes that depend on globals.css.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportClientError(error, "global-error");
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#eef0f7",
          color: "#111827",
          fontFamily: "Inter, system-ui, sans-serif",
          padding: "24px",
        }}
      >
        <main
          style={{
            width: "100%",
            maxWidth: "480px",
            background: "#ffffff",
            border: "1px solid #e3e6eb",
            borderRadius: "20px",
            padding: "32px",
            boxShadow: "0 4px 18px rgba(40, 53, 104, 0.08)",
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: "12px",
              fontWeight: 600,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "#b42318",
            }}
          >
            BuildTrail
          </p>
          <h1
            style={{
              margin: "12px 0 0",
              fontSize: "24px",
              lineHeight: 1.2,
              fontWeight: 600,
            }}
          >
            Something went wrong
          </h1>
          <p
            style={{
              margin: "8px 0 0",
              fontSize: "14px",
              lineHeight: 1.6,
              color: "#5b6472",
            }}
          >
            The workspace could not load. Try again, or return to the home page.
          </p>
          {error.digest ? (
            <p
              style={{
                margin: "12px 0 0",
                fontSize: "12px",
                color: "#5b6472",
              }}
            >
              Reference: {error.digest}
            </p>
          ) : null}
          <div
            style={{
              marginTop: "24px",
              display: "flex",
              gap: "12px",
              flexWrap: "wrap",
            }}
          >
            <button
              type="button"
              onClick={reset}
              style={{
                minHeight: "44px",
                padding: "0 18px",
                borderRadius: "12px",
                border: "1px solid #3347e8",
                background: "#3347e8",
                color: "#ffffff",
                fontSize: "14px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Try again
            </button>
            <Link
              href="/"
              style={{
                minHeight: "44px",
                display: "inline-flex",
                alignItems: "center",
                padding: "0 18px",
                borderRadius: "12px",
                border: "1px solid #e3e6eb",
                background: "#ffffff",
                color: "#111827",
                fontSize: "14px",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              Back to home
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
