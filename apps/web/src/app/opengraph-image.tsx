import BrandGlyph from "@/components/BrandGlyph";
import { ImageResponse } from "next/og";

export const alt = "OpenFeeLedger marketplace fee and margin calculator";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "linear-gradient(118deg,#060f28,#113a9a)",
        color: "white",
        padding: "64px 72px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <BrandGlyph size={54} />
        <div style={{ fontSize: 32, fontWeight: 700 }}>OpenFeeLedger</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.1, maxWidth: 980 }}>
          Compare fees. Protect your margin.
        </div>
        <div style={{ fontSize: 28, color: "#cbd5e1", maxWidth: 920 }}>
          Model an order across six US selling channels or check the 2027 Amazon fee changes against your
          catalog.
        </div>
      </div>
      <div style={{ display: "flex", gap: 24, fontSize: 22, color: "#95caff" }}>
        <span>6 US channels</span>
        <span>Official source URLs</span>
        <span>Unknown costs stay unknown</span>
      </div>
    </div>,
    size,
  );
}
