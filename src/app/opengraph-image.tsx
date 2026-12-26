import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "BuildTrail — Sign-ups are noise. See who builds.";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#EEF0F7",
          padding: "64px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
            fontSize: "32px",
            fontWeight: 700,
            color: "#111827",
          }}
        >
          <div
            style={{
              width: "48px",
              height: "48px",
              borderRadius: "12px",
              background: "#3347E8",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#FFFFFF",
              fontSize: "24px",
              fontWeight: 700,
            }}
          >
            B
          </div>
          BuildTrail
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: "72px",
              lineHeight: 1.05,
              fontWeight: 700,
              color: "#111827",
              letterSpacing: "-0.04em",
            }}
          >
            <span>Sign-ups are noise.</span>
            <span>See who builds.</span>
          </div>
          <div style={{ fontSize: "28px", color: "#5B6472" }}>
            Connect events, campaigns and ambassadors to real API usage.
          </div>
        </div>
        <div
          style={{
            display: "flex",
            gap: "12px",
            fontSize: "20px",
            fontWeight: 600,
            color: "#3347E8",
          }}
        >
          <span>Verified API activations</span>
          <span>·</span>
          <span>Evidence graph</span>
          <span>·</span>
          <span>Powered by Sarvam AI</span>
        </div>
      </div>
    ),
    size,
  );
}
