import { Music2, ShoppingBag } from "lucide-react";

export default function ChannelMark({ id }: { id: string }) {
  const icons: Record<string, React.ReactNode> = {
    shopify: <ShoppingBag size={19} strokeWidth={2.5} />,
    amazon: <span className="amazonA">a</span>,
    walmart: (
      <svg width="22" height="22" viewBox="0 0 22 22">
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <path
            key={a}
            transform={"rotate(" + a + " 11 11)"}
            d="M11 3V7"
            stroke="#ffcb42"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
        ))}
      </svg>
    ),
    "tiktok-shop": <Music2 size={18} strokeWidth={3} />,
    ebay: (
      <strong>
        <span style={{ color: "#e3333a" }}>e</span>
        <span style={{ color: "#1776b7" }}>b</span>
        <span style={{ color: "#dfa612" }}>a</span>
        <span style={{ color: "#669c22" }}>y</span>
      </strong>
    ),
    etsy: "E",
  };
  return (
    <span aria-hidden="true" className={"mark " + id}>
      {icons[id]}
    </span>
  );
}
