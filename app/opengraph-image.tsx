import { ImageResponse } from "next/og";

export const alt =
  "Mudassar Majeed — Software Engineer, Full-Stack & AI Applications";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        gap: 24,
        width: "100%",
        height: "100%",
        background: "#202526",
        color: "#f6f9f8",
        fontSize: 88,
        letterSpacing: -4,
      }}
    >
      <div
        style={{
          display: "flex",
          background: "#83dfb5",
          color: "#153527",
          borderRadius: 36,
          padding: "0 36px 16px",
          fontWeight: 700,
        }}
      >
        m.
      </div>
      Mudassar Majeed
      <div style={{ fontSize: 38, letterSpacing: 0, color: "#bcd0c9" }}>
        Software Engineer · Full-Stack &amp; AI Applications
      </div>
    </div>,
    size,
  );
}
