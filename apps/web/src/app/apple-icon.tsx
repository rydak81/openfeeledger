import BrandGlyph from "@/components/BrandGlyph";
import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(<BrandGlyph size={180} />, size);
}
