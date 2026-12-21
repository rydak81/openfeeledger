export default function BrandGlyph({ size = 38 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 40 40" fill="none">
      <rect x="0.5" y="0.5" width="39" height="39" rx="9" fill="#235BEB" stroke="#598CFF" />
      <path d="m7 25 13 7 13-7v4l-13 7-13-7z" fill="#91C7FF" />
      <path d="m7 18 13 7 13-7v4l-13 7-13-7z" fill="#C6E4FF" />
      <path d="m7 11 13-7 13 7v4l-13 7-13-7z" fill="white" />
      <path d="m14 13 6-3.25L26 13l-6 3.25z" fill="#235BEB" />
    </svg>
  );
}
