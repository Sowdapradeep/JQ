import { ImageResponse } from "next/og";
import { SITE } from "@/features/shell/site";

export const alt = `${SITE.name}: ${SITE.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The default share card for every page that doesn't set its own. */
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
          padding: 72,
          background: "radial-gradient(60% 60% at 60% 40%, #3b2a8f 0%, #03040a 70%)",
          color: "#f4efe9",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 36, fontWeight: 800 }}>
          <div style={{ width: 48, height: 48, borderRadius: 999, background: "#ef572b" }} />
          {SITE.name.toLowerCase()}
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 120, fontWeight: 900, lineHeight: 0.95, letterSpacing: -4 }}>
          <span>real problems,</span>
          <span style={{ color: "#ef572b" }}>solved together.</span>
        </div>
        <div style={{ fontSize: 28, opacity: 0.7 }}>{SITE.description}</div>
      </div>
    ),
    size,
  );
}
