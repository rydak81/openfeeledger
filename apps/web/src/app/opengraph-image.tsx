import { ImageResponse } from "next/og";

export const alt = "OpenFeeLedger marketplace fee and margin calculator";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#020617",
          color: "white",
          padding: "64px 72px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              background: "#0f172a",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div style={{ width: 22, height: 22, borderRadius: 6, background: "#34d399" }} />
          </div>
          <div style={{ fontSize: 32, fontWeight: 700 }}>OpenFeeLedger</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.1, maxWidth: 980 }}>
            Know what every marketplace takes.
          </div>
          <div style={{ fontSize: 28, color: "#cbd5e1", maxWidth: 920 }}>
            Open US fee tables and a profit calculator for Amazon, Walmart, TikTok Shop, eBay, Etsy, and Shopify.
          </div>
        </div>
        <div style={{ display: "flex", gap: 24, fontSize: 22, color: "#6ee7b7" }}>
          <span>6 US marketplaces</span>
          <span>Official source URLs</span>
          <span>Unknown costs stay unknown</span>
        </div>
      </div>
    ),
    size
  );
}
