// Decorative contours, intentionally separated from the data charts.
export function Contours() {
  return (
    <svg
      aria-hidden="true"
      className="contours"
      viewBox="0 0 340 150"
      preserveAspectRatio="none"
      fill="none"
      strokeWidth=".9"
    >
      {Array.from({ length: 32 }, (_, i) => (
        <path
          key={i}
          stroke={i < 17 ? "#70d4ff" : "#c7d9ff"}
          opacity={0.63 - i * 0.014}
          d={`M -4 ${130 + i * 1.8} C 120 ${15 + i * 7} 167 ${235 - i * 3} 257 ${83 + i * 3} S 354 ${22 + i * 3} 372 ${-65 + i * 5}`}
        />
      ))}
    </svg>
  );
}

export function Gauge({ value }: { value: number }) {
  const ratio = Math.max(0, Math.min(value, 100));
  return (
    <svg aria-hidden="true" viewBox="0 0 64 64" className="gauge">
      {Array.from({ length: 36 }, (_, i) => (
        <path
          d="M32 4V11"
          key={i}
          strokeWidth="3"
          strokeLinecap="round"
          stroke={i < Math.round((36 * ratio) / 100) ? "currentColor" : "#e1e8f4"}
          transform={"rotate(" + i * 10 + " 32 32)"}
        />
      ))}
    </svg>
  );
}

export function Distribution({ fees }: { fees: number[] }) {
  const highest = Math.max(...fees);
  return (
    <span className="distribution" aria-hidden="true">
      {[...fees]
        .sort((a, b) => a - b)
        .map((fee, i) => (
          <i
            key={i}
            style={{ height: highest ? (100 * fee) / highest + "%" : 0, opacity: 0.35 + i * 0.13 }}
          />
        ))}
    </span>
  );
}
